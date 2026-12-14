import "dotenv/config";
import bcrypt from "bcrypt";
import prisma from "../src/db/prisma.js";
import {
  OrderStatus,
  PaymentStatus,
  PlatformRole,
  PayoutStatus,
  Provider,
} from "../generated/prisma/client.js";

// ─────────────────────────────────────────────────────────────────────────────
// Seeds dashboard data (orders, daily stats, payouts) for the store owned by
// dipayandashupta@gmail.com ("SK Traders"), using that store's REAL products.
// Idempotent: re-running removes previously seeded rows and recreates them.
// ─────────────────────────────────────────────────────────────────────────────

const TARGET_EMAIL = "dipayandashupta@gmail.com";
const BUYER_PASSWORD = "Test@1234";
const ORDER_PREFIX = "SK-SEED-";
const PAYOUT_PREFIX = "SK-SEED-PAY-";
const ORDER_COUNT = 260;
const STAT_DAYS = 400;
const ORDER_HISTORY_DAYS = 400;
const PAYOUT_COUNT = 18;
const DAY_MS = 24 * 60 * 60 * 1000;

interface Buyer {
  name: string;
  email: string;
  phone: string;
}

// Core named buyers (stable emails for manual testing) …
const NAMED_BUYERS: Buyer[] = [
  { name: "Rahul Sharma", email: "buyer.rahul@marketly.test", phone: "+919100000001" },
  { name: "Priya Mehra", email: "buyer.priya@marketly.test", phone: "+919100000002" },
  { name: "Amit Kumar", email: "buyer.amit@marketly.test", phone: "+919100000003" },
  { name: "Sneha Roy", email: "buyer.sneha@marketly.test", phone: "+919100000004" },
  { name: "Vivek Patel", email: "buyer.vivek@marketly.test", phone: "+919100000005" },
  { name: "Anita Singh", email: "buyer.anita@marketly.test", phone: "+919100000006" },
  { name: "Dev Chauhan", email: "buyer.dev@marketly.test", phone: "+919100000007" },
  { name: "Meera Nair", email: "buyer.meera@marketly.test", phone: "+919100000008" },
  { name: "Karan Gupta", email: "buyer.karan@marketly.test", phone: "+919100000009" },
  { name: "Divya Joshi", email: "buyer.divya@marketly.test", phone: "+919100000010" },
];

// … plus a generated pool so the Customers page paginates meaningfully.
const EXTRA_FIRST_NAMES = [
  "Aarav", "Vivaan", "Aditya", "Vihaan", "Arjun", "Sai", "Reyansh", "Ayaan",
  "Krishna", "Ishaan", "Ananya", "Diya", "Aadhya", "Saanvi", "Pari", "Anika",
  "Navya", "Myra", "Sara", "Riya", "Kabir", "Rohan", "Neha", "Pooja", "Tanvi",
  "Manish", "Ravi", "Suresh", "Deepa", "Kavya",
];
const EXTRA_LAST_NAMES = [
  "Verma", "Reddy", "Iyer", "Chopra", "Bose", "Malhotra", "Kapoor", "Desai",
  "Menon", "Rao", "Kulkarni", "Bhat", "Pillai", "Ghosh", "Sinha", "Mishra",
];

const GENERATED_BUYERS: Buyer[] = EXTRA_FIRST_NAMES.map((first, index) => {
  const last = EXTRA_LAST_NAMES[index % EXTRA_LAST_NAMES.length];
  const n = NAMED_BUYERS.length + index + 1; // keep phone/email numbering unique
  const slug = `${first}${n}`.toLowerCase();
  return {
    name: `${first} ${last}`,
    email: `buyer.${slug}@marketly.test`,
    phone: `+9192${String(n).padStart(8, "0")}`,
  };
});

const BUYERS: Buyer[] = [...NAMED_BUYERS, ...GENERATED_BUYERS];

const CITIES = [
  { city: "Mumbai", state: "Maharashtra", pin: "400050" },
  { city: "Delhi", state: "Delhi", pin: "110001" },
  { city: "Bengaluru", state: "Karnataka", pin: "560001" },
  { city: "Kolkata", state: "West Bengal", pin: "700001" },
  { city: "Pune", state: "Maharashtra", pin: "411001" },
  { city: "Jaipur", state: "Rajasthan", pin: "302001" },
];

// Weighted status distribution for a realistic-looking store.
const STATUS_POOL: OrderStatus[] = [
  ...Array(80).fill(OrderStatus.DELIVERED),
  ...Array(24).fill(OrderStatus.SHIPPED),
  ...Array(30).fill(OrderStatus.PROCESSING),
  ...Array(14).fill(OrderStatus.PENDING),
  ...Array(8).fill(OrderStatus.CANCELLED),
  ...Array(6).fill(OrderStatus.RETURNED),
];

const PAYMENT_METHODS = ["RAZORPAY", "UPI", "CARD", "NETBANKING"] as const;

const randomFrom = <T>(arr: T[], rng: () => number): T =>
  arr[Math.floor(rng() * arr.length)];

const intBetween = (min: number, max: number, rng: () => number): number =>
  Math.floor(rng() * (max - min + 1)) + min;

const shuffle = <T>(arr: T[], rng: () => number): T[] => {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

// Deterministic PRNG (mulberry32) so repeated seeding yields stable graphs.
const mulberry32 = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// Every order is paid up front (new orders arrive with payment confirmed).
// Cancelled / returned orders have been refunded to the buyer.
const paymentForStatus = (status: OrderStatus): PaymentStatus => {
  switch (status) {
    case OrderStatus.CANCELLED:
    case OrderStatus.RETURNED:
      return PaymentStatus.REFUNDED;
    default:
      return PaymentStatus.PAID;
  }
};

const utcDay = (date: Date): Date =>
  new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));

async function main() {
  console.log("Seeding dashboard data for SK Traders...\n");

  const owner = await prisma.user.findUnique({ where: { email: TARGET_EMAIL } });
  if (!owner) {
    console.error(`! No user found for ${TARGET_EMAIL}. Aborting.`);
    process.exit(1);
  }

  const store = await prisma.store.findFirst({
    where: { ownerId: owner.id },
    select: { id: true, name: true, slug: true },
  });
  if (!store) {
    console.error(`! No store found for ${TARGET_EMAIL}. Aborting.`);
    process.exit(1);
  }

  const variants = await prisma.productVariant.findMany({
    where: { productGroup: { storeId: store.id } },
    select: { id: true, sellingPrice: true, name: true },
  });
  if (variants.length === 0) {
    console.error(`! Store "${store.name}" has no product variants. Aborting.`);
    process.exit(1);
  }
  console.log(
    `✓ Store "${store.name}" (${store.slug}) — ${variants.length} variants`,
  );

  const rng = mulberry32(store.slug.length * 7919 + store.id.length);

  // ── Buyers ────────────────────────────────────────────────────────────────
  if (ORDER_COUNT < BUYERS.length) {
    console.error(
      `! ORDER_COUNT (${ORDER_COUNT}) is smaller than the buyer pool ` +
        `(${BUYERS.length}); every customer needs at least one order. Aborting.`,
    );
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(BUYER_PASSWORD, 12);
  const buyers = [];
  for (const buyer of BUYERS) {
    const user = await prisma.user.upsert({
      where: { email: buyer.email },
      update: {
        password: passwordHash,
        platformRole: PlatformRole.BUYER,
        provider: Provider.LOCAL,
        isVerified: true,
        isActive: true,
        phone: buyer.phone,
      },
      create: {
        name: buyer.name,
        email: buyer.email,
        phone: buyer.phone,
        password: passwordHash,
        platformRole: PlatformRole.BUYER,
        provider: Provider.LOCAL,
        isVerified: true,
        isActive: true,
      },
    });
    buyers.push(user);
  }
  console.log(`✓ ${buyers.length} buyer accounts ready (password: ${BUYER_PASSWORD})`);

  // Shuffle once, then hand out buyers round-robin so EVERY buyer appears in at
  // least one order — guaranteeing each customer account is represented.
  const buyerPool = shuffle(buyers, rng);

  // ── Clear previously seeded rows ───────────────────────────────────────────
  const deletedOrders = await prisma.order.deleteMany({
    where: { storeId: store.id, orderNumber: { startsWith: ORDER_PREFIX } },
  });
  const deletedPayouts = await prisma.payout.deleteMany({
    where: { storeId: store.id, reference: { startsWith: PAYOUT_PREFIX } },
  });
  await prisma.storeDailyStat.deleteMany({ where: { storeId: store.id } });
  console.log(
    `↻ Removed ${deletedOrders.count} seeded orders, ${deletedPayouts.count} seeded payouts, and daily stats`,
  );

  // ── Orders + items ──────────────────────────────────────────────────────────
  const now = Date.now();
  const nowRef = new Date(now);
  const mondayStart = new Date(nowRef);
  mondayStart.setHours(0, 0, 0, 0);
  mondayStart.setDate(mondayStart.getDate() - ((nowRef.getDay() + 6) % 7));
  const mondayMs = mondayStart.getTime();

  // ~45% of orders land in the current week so the "Orders This Week" chart is populated.
  const pickOrderDate = (): Date => {
    if (rng() < 0.45 && now > mondayMs) {
      return new Date(mondayMs + Math.floor(rng() * (now - mondayMs)));
    }
    return new Date(now - Math.floor(rng() * ORDER_HISTORY_DAYS * DAY_MS));
  };

  const orderPayloads: {
    orderNumber: string;
    storeId: string;
    buyerId: string;
    subtotal: number;
    taxAmount: number;
    shippingAmount: number;
    discountAmount: number;
    totalAmount: number;
    currency: string;
    status: OrderStatus;
    paymentStatus: PaymentStatus;
    paymentMethod: string | null;
    paymentReference: string | null;
    gatewayOrderId: string | null;
    paidAt: Date | null;
    refundReference: string | null;
    refundedAt: Date | null;
    shippingAddress: Record<string, string>;
    createdAt: Date;
    items: { variantId: string; quantity: number; unitPrice: number; total: number }[];
  }[] = [];

  for (let i = 0; i < ORDER_COUNT; i++) {
    const createdAt = pickOrderDate();
    const buyer = buyerPool[i % buyerPool.length];
    const status = randomFrom(STATUS_POOL, rng);
    const location = randomFrom(CITIES, rng);

    const itemCount = intBetween(1, 4, rng);
    const chosen = new Set<number>();
    const items: (typeof orderPayloads)[number]["items"] = [];
    while (chosen.size < Math.min(itemCount, variants.length)) {
      chosen.add(intBetween(0, variants.length - 1, rng));
    }

    let itemsTotal = 0;
    for (const index of chosen) {
      const variant = variants[index];
      const quantity = intBetween(1, 3, rng);
      const unitPrice = Number(variant.sellingPrice);
      const lineTotal = Math.round(unitPrice * quantity * 100) / 100;
      itemsTotal += lineTotal;
      items.push({ variantId: variant.id, quantity, unitPrice, total: lineTotal });
    }

    const orderNumber = `${ORDER_PREFIX}${String(i + 1).padStart(4, "0")}`;
    const subtotal = Math.round(itemsTotal * 100) / 100;
    const taxAmount = Math.round(subtotal * 0.18 * 100) / 100;
    const shippingAmount = subtotal >= 5000 ? 0 : 49;
    const discountAmount = 0;
    const paymentStatus = paymentForStatus(status);
    const isRefunded = paymentStatus === PaymentStatus.REFUNDED;
    // Paid shortly after the order was placed.
    const paidAt = new Date(createdAt.getTime() + intBetween(1, 90, rng) * 60_000);

    orderPayloads.push({
      orderNumber,
      storeId: store.id,
      buyerId: buyer.id,
      subtotal,
      taxAmount,
      shippingAmount,
      discountAmount,
      totalAmount:
        Math.round((subtotal + taxAmount + shippingAmount - discountAmount) * 100) /
        100,
      currency: "INR",
      status,
      paymentStatus,
      paymentMethod:
        paymentStatus === PaymentStatus.PAID ||
        paymentStatus === PaymentStatus.REFUNDED
          ? randomFrom([...PAYMENT_METHODS], rng)
          : null,
      paymentReference: `pay_${orderNumber.toLowerCase()}`,
      gatewayOrderId: `order_${orderNumber.toLowerCase()}`,
      paidAt,
      refundReference: isRefunded ? `rfnd_${orderNumber.toLowerCase()}` : null,
      refundedAt: isRefunded
        ? new Date(paidAt.getTime() + intBetween(1, 6, rng) * DAY_MS)
        : null,
      shippingAddress: {
        name: buyer.name,
        phone: buyer.phone ?? "",
        line1: `${intBetween(1, 200, rng)} Main Street`,
        city: location.city,
        state: location.state,
        pincode: location.pin,
        country: "India",
      },
      createdAt,
      items,
    });
  }

  const createdOrders = await prisma.order.createManyAndReturn({
    data: orderPayloads.map(({ items, ...order }) => order),
    select: { id: true, orderNumber: true, createdAt: true },
  });

  const idByNumber = new Map(createdOrders.map((o) => [o.orderNumber, o.id]));

  const itemRows = orderPayloads.flatMap((order) =>
    order.items.map((item) => ({
      orderId: idByNumber.get(order.orderNumber)!,
      variantId: item.variantId,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      total: item.total,
    })),
  );
  await prisma.orderItem.createMany({ data: itemRows });
  console.log(
    `✓ Created ${createdOrders.length} orders with ${itemRows.length} items`,
  );

  // ── Daily stats ─────────────────────────────────────────────────────────────
  const revenueByDay = new Map<string, { orders: number; revenue: number }>();
  for (const order of orderPayloads) {
    const key = utcDay(order.createdAt).toISOString().slice(0, 10);
    const entry = revenueByDay.get(key) ?? { orders: 0, revenue: 0 };
    entry.orders += 1;
    if (order.status !== OrderStatus.CANCELLED && order.status !== OrderStatus.RETURNED) {
      entry.revenue += order.totalAmount;
    }
    revenueByDay.set(key, entry);
  }

  const statRows: {
    storeId: string;
    date: Date;
    visitors: number;
    pageViews: number;
    storefrontVisitors: number;
    storefrontPageViews: number;
    orders: number;
    revenue: number;
  }[] = [];

  for (let d = STAT_DAYS - 1; d >= 0; d--) {
    const date = utcDay(new Date(now - d * DAY_MS));
    const key = date.toISOString().slice(0, 10);
    const dayData = revenueByDay.get(key) ?? { orders: 0, revenue: 0 };
    const visitors = intBetween(60, 140, rng) + dayData.orders * intBetween(3, 9, rng);
    const pageViews = visitors * intBetween(2, 4, rng);
    const storefrontVisitors = Math.round(visitors * intBetween(45, 70, rng) / 100);
    statRows.push({
      storeId: store.id,
      date,
      visitors,
      pageViews,
      storefrontVisitors,
      storefrontPageViews: Math.round(pageViews * storefrontVisitors / visitors),
      orders: dayData.orders,
      revenue: Math.round(dayData.revenue * 100) / 100,
    });
  }

  await prisma.storeDailyStat.createMany({ data: statRows });
  console.log(`✓ Created ${statRows.length} daily stat rows`);

  // ── Payouts ─────────────────────────────────────────────────────────────────
  const payoutRows = [];
  for (let i = 0; i < PAYOUT_COUNT; i++) {
    const createdAt = new Date(now - Math.floor(rng() * 365 * DAY_MS));
    const roll = rng();
    const status =
      roll < 0.66
        ? PayoutStatus.PAID
        : roll < 0.83
          ? PayoutStatus.PROCESSING
          : PayoutStatus.PENDING;
    payoutRows.push({
      storeId: store.id,
      amount: intBetween(3000, 45000, rng),
      status,
      method: rng() < 0.5 ? "UPI" : "Bank Transfer",
      reference: `${PAYOUT_PREFIX}${String(i + 1).padStart(3, "0")}`,
      createdAt,
      paidAt: status === PayoutStatus.PAID ? createdAt : null,
    });
  }

  await prisma.payout.createMany({ data: payoutRows });
  console.log(`✓ Created ${payoutRows.length} payouts`);

  console.log("\nDone. Dashboard data seeded for SK Traders.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
