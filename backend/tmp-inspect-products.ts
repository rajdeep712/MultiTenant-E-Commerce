import "dotenv/config";
import prisma from "./src/db/prisma.js";

const groups = await prisma.productGroup.findMany({
  take: 80,
  orderBy: { createdAt: "desc" },
  select: {
    id: true, title: true, slug: true, brand: true, description: true,
    manufacturer: true, warranty: true, hasVariants: true, tags: true, shippingWeight: true,
    category: { select: { name: true, type: true, parent: { select: { name: true } } } },
    store: { select: { name: true, slug: true, logo: true, banner: true } },
    variants: { select: { name: true, variantValue: true, sku: true, specifications: true, returnPeriodDays: true, status: true, variantStatus: true, actualPrice: true, sellingPrice: true, inventory: { select: { quantity: true } }, images: { select: { url: true, isCover: true } } } },
  },
});
console.log("COUNT", groups.length);
for (const g of groups) {
  if (g.manufacturer || g.warranty) {
    console.log("SAMPLE", JSON.stringify(g, null, 2));
  }
}
const cats = await prisma.category.findMany({ where: { type: "GROUP" }, take: 20, select: { name: true, type: true, children: { where: { type: "LEAF" }, take: 4, select: { name: true } } } });
console.log("CATS", JSON.stringify(cats, null, 2));
const stores = await prisma.store.findMany({ take: 5, select: { name: true, slug: true, logo: true, banner: true } });
console.log("STORES", JSON.stringify(stores, null, 2));
await prisma.$disconnect();
