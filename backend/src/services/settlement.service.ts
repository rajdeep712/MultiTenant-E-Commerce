import { randomBytes } from "crypto";

import prisma from "../db/prisma.js";
import { resolveSettlementBankLast4 } from "../integrations/cashfree/vendorProfile.js";
import { AppError } from "../utils/appError.js";

const DAY_MS = 24 * 60 * 60 * 1000;

const round2 = (n: number): number => Math.round(n * 100) / 100;

const returnDaysFor = (order: {
  returnPeriodDays: number;
  items: { returnPeriodDays: number }[];
}) =>
  Math.max(
    order.returnPeriodDays,
    ...order.items.map((item) => item.returnPeriodDays),
  );

const eligibleAtFor = (deliveredAt: Date, returnDays: number) =>
  new Date(deliveredAt.getTime() + returnDays * DAY_MS);

const bankLast4From = (bankDetails: unknown) => {
  const details = (bankDetails || {}) as Record<string, unknown>;
  return resolveSettlementBankLast4(
    typeof details.accountNumber === "string" ? details.accountNumber : null,
  );
};

export interface SettlementListItem {
  id: string;
  orderNumber: string;
  amount: number;
  refundedAmount: number;
  currency: string;
  status: string;
  eligibleAt: string;
  deliveredAt: string | null;
  settledAt: string | null;
  reference: string | null;
  bankLast4: string | null;
  createdAt: string;
  orderStatus: string;
  paymentStatus: string;
  buyerName: string;
}

export interface SettlementPage {
  settlements: SettlementListItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  summary: {
    pendingAmount: number;
    successAmount: number;
    cancelledAmount: number;
    pendingCount: number;
    successCount: number;
    cancelledCount: number;
  };
}

export interface SettlementRefundLine {
  id: string;
  itemName: string | null;
  amount: number;
  currency: string;
  status: string;
  reason: string | null;
  reference: string | null;
  requestedAt: string | null;
  completedAt: string | null;
}

export interface SettlementDetail {
  id: string;
  orderNumber: string;
  amount: number;
  refundedAmount: number;
  grossAmount: number;
  currency: string;
  status: string;
  eligibleAt: string;
  deliveredAt: string | null;
  settledAt: string | null;
  reference: string | null;
  bankLast4: string | null;
  createdAt: string;
  orderStatus: string;
  paymentStatus: string;
  buyerName: string;
  breakdown: {
    subtotal: number;
    shippingAmount: number;
    taxAmount: number;
    discountAmount: number;
    orderTotal: number;
  };
  refunds: SettlementRefundLine[];
}

export interface SettlementSweepResult {
  settled: number;
  totalAmount: number;
  bankLast4s: string[];
  sweptAt: string;
}

const SETTLEMENT_STATUSES = [
  "PENDING",
  "SUCCESS",
  "CANCELLED",
  "REVERSED",
] as const;

export const getSettlements = async (
  storeId: string,
  options: { page: number; limit: number; status?: string },
): Promise<SettlementPage> => {
  const { page, limit } = options;
  const status = SETTLEMENT_STATUSES.includes(
    (options.status || "").toUpperCase() as (typeof SETTLEMENT_STATUSES)[number],
  )
    ? options.status!.toUpperCase()
    : undefined;

  const where = { storeId, ...(status ? { status: status as never } : {}) };

  const [rows, total, grouped] = await Promise.all([
    prisma.settlement.findMany({
      where,
      orderBy: [{ eligibleAt: "desc" }, { createdAt: "desc" }],
      skip: (page - 1) * limit,
      take: limit,
      include: {
        order: {
          select: {
            orderNumber: true,
            status: true,
            paymentStatus: true,
            deliveredAt: true,
            returnPeriodDays: true,
            items: { select: { returnPeriodDays: true } },
            buyer: { select: { name: true } },
          },
        },
        store: {
          select: {
            owner: {
              select: {
                sellerApplication: { select: { bankDetails: true } },
              },
            },
          },
        },
      },
    }),
    prisma.settlement.count({ where }),
    prisma.settlement.groupBy({
      by: ["status"],
      where: { storeId },
      _sum: { amount: true },
      _count: { _all: true },
    }),
  ]);

  const summary = {
    pendingAmount: 0,
    successAmount: 0,
    cancelledAmount: 0,
    pendingCount: 0,
    successCount: 0,
    cancelledCount: 0,
  };

  for (const row of grouped) {
    const amount = round2(Number(row._sum.amount ?? 0));
    if (row.status === "SUCCESS") {
      summary.successAmount += amount;
      summary.successCount += row._count._all;
    } else if (row.status === "CANCELLED" || row.status === "REVERSED") {
      summary.cancelledAmount += amount;
      summary.cancelledCount += row._count._all;
    } else {
      summary.pendingAmount += amount;
      summary.pendingCount += row._count._all;
    }
  }

  return {
    settlements: rows.map((row) => {
      const returnDays = returnDaysFor(row.order);
      return {
        id: row.id,
        orderNumber: row.order.orderNumber,
        amount: round2(Number(row.amount)),
        refundedAmount: round2(Number(row.refundedAmount)),
        currency: row.currency,
        status: row.status,
        eligibleAt: (
          row.order.deliveredAt
            ? eligibleAtFor(row.order.deliveredAt, returnDays)
            : row.eligibleAt
        ).toISOString(),
        deliveredAt: row.order.deliveredAt?.toISOString() ?? null,
        settledAt: row.settledAt?.toISOString() ?? null,
        reference: row.reference,
        bankLast4: bankLast4From(
          row.store.owner.sellerApplication?.bankDetails,
        ),
        createdAt: row.createdAt.toISOString(),
        orderStatus: row.order.status,
        paymentStatus: row.order.paymentStatus,
        buyerName: row.order.buyer?.name ?? "Guest",
      };
    }),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
    summary: {
      ...summary,
      pendingAmount: round2(summary.pendingAmount),
      successAmount: round2(summary.successAmount),
      cancelledAmount: round2(summary.cancelledAmount),
    },
  };
};

export const getSettlementDetail = async (
  storeId: string,
  settlementId: string,
): Promise<SettlementDetail> => {
  const row = await prisma.settlement.findFirst({
    where: { id: settlementId, storeId },
    include: {
      order: {
        select: {
          orderNumber: true,
          status: true,
          paymentStatus: true,
          deliveredAt: true,
          subtotal: true,
          taxAmount: true,
          shippingAmount: true,
          discountAmount: true,
          totalAmount: true,
          buyer: { select: { name: true } },
          refunds: {
            orderBy: { createdAt: "desc" },
            select: {
              id: true,
              status: true,
              amount: true,
              currency: true,
              cfRefundId: true,
              reason: true,
              initiatedAt: true,
              completedAt: true,
              orderItem: {
                select: {
                  variant: {
                    select: {
                      name: true,
                      productGroup: { select: { title: true } },
                    },
                  },
                },
              },
            },
          },
        },
      },
      store: {
        select: {
          owner: {
            select: {
              sellerApplication: { select: { bankDetails: true } },
            },
          },
        },
      },
    },
  });

  if (!row) {
    throw new AppError(
      "Settlement not found.",
      "SETTLEMENT_NOT_FOUND",
      404,
    );
  }

  const amount = round2(Number(row.amount));
  const refundedAmount = round2(Number(row.refundedAmount));

  return {
    id: row.id,
    orderNumber: row.order.orderNumber,
    amount,
    refundedAmount,
    grossAmount: round2(amount + refundedAmount),
    currency: row.currency,
    status: row.status,
    eligibleAt: row.eligibleAt.toISOString(),
    deliveredAt: row.order.deliveredAt?.toISOString() ?? null,
    settledAt: row.settledAt?.toISOString() ?? null,
    reference: row.reference,
    bankLast4: bankLast4From(
      row.store.owner.sellerApplication?.bankDetails,
    ),
    createdAt: row.createdAt.toISOString(),
    orderStatus: row.order.status,
    paymentStatus: row.order.paymentStatus,
    buyerName: row.order.buyer?.name ?? "Guest",
    breakdown: {
      subtotal: round2(Number(row.order.subtotal)),
      shippingAmount: round2(Number(row.order.shippingAmount)),
      taxAmount: round2(Number(row.order.taxAmount)),
      discountAmount: round2(Number(row.order.discountAmount)),
      orderTotal: round2(Number(row.order.totalAmount)),
    },
    refunds: row.order.refunds.map((refund) => {
      const variant = refund.orderItem?.variant;
      const itemName = variant
        ? variant.productGroup.title === variant.name
          ? variant.productGroup.title
          : [variant.productGroup.title, variant.name]
              .filter(Boolean)
              .join(" · ")
        : null;

      return {
        id: refund.id,
        itemName: itemName || null,
        amount: round2(Number(refund.amount)),
        currency: refund.currency,
        status: refund.status,
        reason: refund.reason,
        reference: refund.cfRefundId,
        requestedAt: refund.initiatedAt?.toISOString() ?? null,
        completedAt: refund.completedAt?.toISOString() ?? null,
      };
    }),
  };
};

/**
 * Simulated settlement sweep. This is intentionally database-only: Cashfree's
 * test environment does not support on-demand settlement payouts.
 *
 * An order becomes eligible only after it has been delivered and the longest
 * product return window in that order has closed. Refunded/cancelled orders are
 * excluded because their settlement is already REVERSED/CANCELLED.
 */
export const settleEligibleSettlements = async (
  options: { storeId?: string } = {},
): Promise<SettlementSweepResult> => {
  const now = new Date();

  const pending = await prisma.settlement.findMany({
    where: {
      status: "PENDING",
      ...(options.storeId ? { storeId: options.storeId } : {}),
      order: {
        is: {
          paymentStatus: "PAID",
          status: "DELIVERED",
          deliveredAt: { not: null },
          refunds: {
            none: { status: { in: ["PENDING", "PROCESSING"] } },
          },
        },
      },
    },
    select: {
      id: true,
      amount: true,
      order: {
        select: {
          deliveredAt: true,
          returnPeriodDays: true,
          items: { select: { returnPeriodDays: true } },
        },
      },
      store: {
        select: {
          owner: {
            select: {
              sellerApplication: { select: { bankDetails: true } },
            },
          },
        },
      },
    },
  });

  let settled = 0;
  let totalAmount = 0;
  const bankLast4s = new Set<string>();

  for (const settlement of pending) {
    const deliveredAt = settlement.order.deliveredAt;
    if (!deliveredAt) continue;

    const returnDays = returnDaysFor(settlement.order);
    const eligibleAt = eligibleAtFor(deliveredAt, returnDays);
    if (eligibleAt.getTime() > now.getTime()) continue;

    const updated = await prisma.settlement.updateMany({
      where: { id: settlement.id, status: "PENDING" },
      data: {
        status: "SUCCESS",
        eligibleAt,
        settledAt: now,
        reference: `stl_${randomBytes(6).toString("hex")}`,
      },
    });

    if (updated.count === 0) continue;

    settled += 1;
    totalAmount += Number(settlement.amount);

    const last4 = bankLast4From(
      settlement.store.owner.sellerApplication?.bankDetails,
    );
    if (last4) bankLast4s.add(last4);
  }

  return {
    settled,
    totalAmount: round2(totalAmount),
    bankLast4s: [...bankLast4s],
    sweptAt: now.toISOString(),
  };
};
