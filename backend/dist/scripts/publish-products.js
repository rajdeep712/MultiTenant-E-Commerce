import "dotenv/config";
import prisma from "../src/db/prisma.js";
// Makes every draft product group visible on the public marketplace.
async function main() {
    const before = await prisma.productGroup.count({
        where: { status: "DRAFT" },
    });
    if (before === 0) {
        console.log("No draft products to publish.");
    }
    else {
        const { count } = await prisma.productGroup.updateMany({
            where: { status: "DRAFT" },
            data: { status: "PUBLISHED" },
        });
        console.log(`Published ${count} product group(s).`);
    }
    const published = await prisma.productGroup.count({
        where: { status: "PUBLISHED" },
    });
    console.log(`Total published product groups: ${published}`);
}
main()
    .catch((error) => {
    console.error(error);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
