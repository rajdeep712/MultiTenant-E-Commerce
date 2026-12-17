import { config } from 'dotenv';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { findProductFolders, loadProductFolder, CategoryCache, logger } from './utils.js';
import { ProductImporter } from './importer.js';
import { ImportStats } from './types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

config({ path: path.resolve(__dirname, '../../.env') });

const { default: prisma } = await import('../../src/db/prisma.js');

// Constants
const STORE_ID = 'cmrcfnnk2000bug5qpokmx158';
const BASE_DATA_DIR = path.join(__dirname, 'DATA');
const CATEGORY_FILTER = process.argv[2]?.trim().toLowerCase();

async function main() {
    const stats: ImportStats = { imported: 0, skipped: 0, failed: 0 };

    try {
        logger.info('--- Marketly Dynamic Production Importer Starting ---');

        // 1. Verify Prisma Client connection
        await prisma.$connect();
        logger.info('Prisma client connected successfully to the database context.');

        // 2. Load and cache Category entities
        const categoryCache = new CategoryCache(prisma);
        await categoryCache.initialize();

        // 3. Scan directory to identify product targets
        logger.info(`Scanning data base directory target: "${BASE_DATA_DIR}"...`);
        const folders = await findProductFolders(BASE_DATA_DIR);
        logger.info(`Discovered ${folders.length} raw product data directories.`);

        // 4. Instantiate transactional import logic core
        const importer = new ProductImporter(prisma);

        // 5. Sequentially parse & import products
        for (const { productPath, categoryName } of folders) {
            if (CATEGORY_FILTER && categoryName.toLowerCase() !== CATEGORY_FILTER) {
                continue;
            }

            const loadedProduct = await loadProductFolder(productPath, categoryName);
            if (!loadedProduct) {
                stats.failed++;
                continue;
            }

            // Map using combine.CATEGORY configuration
            let targetCategory = categoryCache.get(loadedProduct.combine.CATEGORY);

            // Fallback matching to Category directory name
            if (!targetCategory && categoryName) {
                targetCategory = categoryCache.get(categoryName);
            }

            if (!targetCategory) {
                logger.error(
                    `Import aborted. Category name/slug not found in database: "${loadedProduct.combine.CATEGORY}" (and no fallback category matched for folder segment "${categoryName}").`
                );
                stats.failed++;
                continue;
            }

            // Execute atomic transaction for single product group
            const result = await importer.importProduct(loadedProduct, STORE_ID, targetCategory.id);

            if (result === 'IMPORTED') {
                stats.imported++;
            } else if (result === 'SKIPPED') {
                stats.skipped++;
            } else {
                stats.failed++;
            }
        }

        // 6. Print summary statistics
        logger.info('==============================================');
        logger.info('           IMPORT SUMMARY REPORT             ');
        logger.info('==============================================');
        logger.info(` Imported:  ${stats.imported}`);
        logger.info(` Skipped:   ${stats.skipped}`);
        logger.info(` Failed:    ${stats.failed}`);
        logger.info('==============================================');

    } catch (error) {
        logger.error('Fatal unhandled error caught during the import orchestration routine:', error);
        process.exit(1);
    } finally {
        await prisma.$disconnect();
        logger.info('Database client disconnected securely.');
    }
}

// Fire standard run execution
main().catch((err) => {
    logger.error('Unhandled script runtime failure:', err);
    process.exit(1);
});