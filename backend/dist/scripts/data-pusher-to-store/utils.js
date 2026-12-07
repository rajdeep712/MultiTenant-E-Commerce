import * as fs from 'fs/promises';
import * as path from 'path';
/**
 * Lightweight, production-grade custom console logger.
 */
export const logger = {
    info: (message, ...meta) => {
        console.log(`[INFO] [${new Date().toISOString()}] ${message}`, ...meta);
    },
    warn: (message, ...meta) => {
        console.warn(`[WARN] [${new Date().toISOString()}] ${message}`, ...meta);
    },
    error: (message, ...meta) => {
        console.error(`[ERROR] [${new Date().toISOString()}] ${message}`, ...meta);
    }
};
/**
 * Safely parses and reads a JSON file using fs/promises.
 */
export async function readJSON(filePath) {
    try {
        const rawData = await fs.readFile(filePath, 'utf-8');
        return JSON.parse(rawData);
    }
    catch (error) {
        logger.error(`Failed to read/parse JSON file at path: ${filePath}`);
        throw error;
    }
}
/**
 * Parses the DATA/ directory structure:
 * DATA/
 * Electronics/
 * ASUS ExpertBook P1.../
 * combine.json
 * COMHGYAF7ERRZG9F/
 * details.json
 */
export async function findProductFolders(baseDir) {
    const resolvedPaths = [];
    try {
        const categories = await fs.readdir(baseDir, { withFileTypes: true });
        for (const categoryDir of categories) {
            if (!categoryDir.isDirectory())
                continue;
            const categoryPath = path.join(baseDir, categoryDir.name);
            const productDirs = await fs.readdir(categoryPath, { withFileTypes: true });
            for (const productDir of productDirs) {
                if (!productDir.isDirectory())
                    continue;
                const productPath = path.join(categoryPath, productDir.name);
                resolvedPaths.push({ productPath, categoryName: categoryDir.name });
            }
        }
    }
    catch (error) {
        logger.error(`Error scanning base directory structural paths in "${baseDir}":`, error);
    }
    return resolvedPaths;
}
/**
 * Loads and coordinates standard combine.json and nested subdirectories containing details.json.
 */
export async function loadProductFolder(folderPath, categoryFolder) {
    try {
        const combinePath = path.join(folderPath, 'combine.json');
        const combineExists = await fs.access(combinePath).then(() => true).catch(() => false);
        if (!combineExists) {
            logger.warn(`Skipping folder directory. Missing combine.json in: ${folderPath}`);
            return null;
        }
        const combineData = await readJSON(combinePath);
        const subDirs = await fs.readdir(folderPath, { withFileTypes: true });
        const variants = [];
        for (const item of subDirs) {
            if (item.isDirectory()) {
                const detailsPath = path.join(folderPath, item.name, 'details.json');
                const detailsExists = await fs.access(detailsPath).then(() => true).catch(() => false);
                if (detailsExists) {
                    const detailData = await readJSON(detailsPath);
                    variants.push(detailData);
                }
            }
        }
        if (variants.length === 0) {
            logger.warn(`No valid variant details.json found inside product directory: ${folderPath}`);
            return null;
        }
        return {
            folderPath,
            categoryFolder,
            combine: combineData,
            variants
        };
    }
    catch (err) {
        logger.error(`Error loading structured product content from folder: ${folderPath}`, err);
        return null;
    }
}
/**
 * Helper class for Category Caching. Loads from database once to avoid N+1 queries.
 */
export class CategoryCache {
    prisma;
    cache = new Map();
    constructor(prisma) {
        this.prisma = prisma;
    }
    /**
     * Initializes cache by pulling active category records.
     */
    async initialize() {
        logger.info('Initializing category cache...');
        const categories = await this.prisma.category.findMany();
        for (const category of categories) {
            // Map both name (lowercased) and slug for high reliability matches
            this.cache.set(category.name.toLowerCase().trim(), category);
            this.cache.set(category.slug.toLowerCase().trim(), category);
        }
        logger.info(`Category cache loaded. Cached ${this.cache.size} unique category representations.`);
    }
    /**
     * Find a category from the memory cache using the raw category label.
     */
    get(categoryIdentifier) {
        const key = categoryIdentifier.toLowerCase().trim();
        return this.cache.get(key);
    }
}
