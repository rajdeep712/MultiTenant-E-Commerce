import "dotenv/config";
import prisma from "../src/db/prisma.js";
import { ensureTypesenseCollections } from "../src/lib/typesense.js";
import { syncProductsBatchToSearch, syncStoreToSearch, } from "../src/services/search-sync.service.js";
const main = async () => {
    await ensureTypesenseCollections();
    const groups = await prisma.productGroup.findMany({
        where: { status: "PUBLISHED" },
        select: { id: true },
        orderBy: { createdAt: "asc" },
    });
    const result = await syncProductsBatchToSearch(groups.map((group) => group.id));
    const stores = await prisma.store.findMany({
        where: { isActive: true },
        select: { id: true },
    });
    for (const store of stores) {
        await syncStoreToSearch(store.id);
    }
    console.log(`Typesense backfill complete: ${result.synced} products synced, ${result.deleted} removed, ${stores.length} stores synced.`);
};
void main()
    .catch((error) => {
    console.error("Typesense backfill failed:", error);
    process.exitCode = 1;
})
    .finally(async () => {
    await prisma.$disconnect();
});
