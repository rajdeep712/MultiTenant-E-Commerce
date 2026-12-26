import { randomBytes } from "crypto";

import { Prisma } from "../../generated/prisma/client.js";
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

  const statusFilter = status
    ? Prisma.sql`AND s.status::text = ${status}`
    : Prisma.empty;
  const skip = (page - 1) * limit;

  const rows = await prisma.$queryRaw<
    Array<{
      total: number;
      summary:
        | Array<{ status: string; amount: unknown; count: number }>
        | null;
      bank_details: unknown;
      rows:
        | Array<{
            id: string;
            order_number: string;
            amount: unknown;
            refunded_amount: unknown;
            currency: string;
            status: string;
            eligible_at: string;
            delivered_at: string | null;
            settled_at: string | null;
            reference: string | null;
            created_at: string;
            order_status: string;
            payment_status: string;
            buyer_name: string | null;
            return_days: number;
          }>
        | null;
    }>
  >(Prisma.sql`
    SELECT
      (
        SELECT count(*)::int
        FROM "Settlement" s
        WHERE s."storeId" = ${storeId}
          ${statusFilter}
      ) AS total,
      (
        SELECT json_agg(
          json_build_object(
            'status', grouped.status,
            'amount', grouped.amount,
            'count', grouped.count
          )
        )
        FROM (
          SELECT
            s.status::text AS status,
            SUM(s.amount) AS amount,
            count(*)::int AS count
          FROM "Settlement" s
          WHERE s."storeId" = ${storeId}
          GROUP BY s.status
        ) grouped
      ) AS summary,
      (
        SELECT sa."bankDetails"
        FROM "Store" st
        JOIN "User" u ON u.id = st."ownerId"
        JOIN "SellerApplication" sa ON sa."userId" = u.id
        WHERE st.id = ${storeId}
        LIMIT 1
      ) AS bank_details,
      COALESCE((
        SELECT json_agg(
          json_build_object(
            'id', page.id,
            'order_number', page.order_number,
            'amount', page.amount,
            'refunded_amount', page.refunded_amount,
            'currency', page.currency,
            'status', page.status,
            'eligible_at', page.eligible_at,
            'delivered_at', page.delivered_at,
            'settled_at', page.settled_at,
            'reference', page.reference,
            'created_at', page.created_at,
            'order_status', page.order_status,
            'payment_status', page.payment_status,
            'buyer_name', page.buyer_name,
            'return_days', page.return_days
          )
        )
        FROM (
          SELECT
            s.id,
            o."orderNumber" AS order_number,
            s.amount,
            s."refundedAmount" AS refunded_amount,
            s.currency,
            s.status::text AS status,
            s."eligibleAt" AS eligible_at,
            o."deliveredAt" AS delivered_at,
            s."settledAt" AS settled_at,
            s.reference,
            s."createdAt" AS created_at,
            o.status::text AS order_status,
            o."paymentStatus"::text AS payment_status,
            u.name AS buyer_name,
            GREATEST(
              o."returnPeriodDays",
              COALESCE((
                SELECT MAX(oi."returnPeriodDays")
                FROM "OrderItem" oi
                WHERE oi."orderId" = o.id
              ), o."returnPeriodDays")
            ) AS return_days
          FROM "Settlement" s
          JOIN "Order" o ON o.id = s."orderId"
          LEFT JOIN "User" u ON u.id = o."buyerId"
          WHERE s."storeId" = ${storeId}
            ${statusFilter}
          ORDER BY s."createdAt" DESC, s."eligibleAt" DESC
          LIMIT ${limit}::int OFFSET ${skip}::int
        ) page
      ), '[]'::json) AS rows
  `);

  const result = rows[0];
  const bankLast4 = bankLast4From(result?.bank_details ?? null);
  const summary = {
    pendingAmount: 0,
    successAmount: 0,
    cancelledAmount: 0,
    pendingCount: 0,
    successCount: 0,
    cancelledCount: 0,
  };

  for (const row of result?.summary ?? []) {
    const amount = round2(Number(row.amount ?? 0));
    if (row.status === "SUCCESS") {
      summary.successAmount += amount;
      summary.successCount += row.count;
    } else if (row.status === "CANCELLED" || row.status === "REVERSED") {
      summary.cancelledAmount += amount;
      summary.cancelledCount += row.count;
    } else {
      summary.pendingAmount += amount;
      summary.pendingCount += row.count;
    }
  }

  const total = result?.total ?? 0;

  return {
    settlements: (result?.rows ?? []).map((row) => {
      const deliveredAt = row.delivered_at
        ? new Date(row.delivered_at)
        : null;
      const eligibleAt = deliveredAt
        ? eligibleAtFor(deliveredAt, row.return_days)
        : new Date(row.eligible_at);
      return {
        id: row.id,
        orderNumber: row.order_number,
        amount: round2(Number(row.amount)),
        refundedAmount: round2(Number(row.refunded_amount)),
        currency: row.currency,
        status: row.status,
        eligibleAt: eligibleAt.toISOString(),
        deliveredAt: deliveredAt?.toISOString() ?? null,
        settledAt: row.settled_at ? new Date(row.settled_at).toISOString() : null,
        reference: row.reference,
        bankLast4,
        createdAt: new Date(row.created_at).toISOString(),
        orderStatus: row.order_status,
        paymentStatus: row.payment_status,
        buyerName: row.buyer_name ?? "Guest",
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
