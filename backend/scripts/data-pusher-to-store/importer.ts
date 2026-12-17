import { LoadedProduct, JSONDetails, JSONReview } from './types.js';
import { logger } from './utils.js';

import { Prisma, PrismaClient } from '../../generated/prisma/index.js';
import { ProductStatus, VariantStatus } from '../../generated/prisma/client.js';

type TxClient = Parameters<Parameters<PrismaClient['$transaction']>[0]>[0];

export class ProductImporter {
    constructor(private prisma: PrismaClient) { }

    /**
     * Imports a single product folder inside one atomic database transaction.
     * If any step fails (variants, images, inventory, reviews) the entire operation rolls back.
     * If any SKU already exists in the database for the given store, skips the entire product import.
     */
    async importProduct(product: LoadedProduct, storeId: string, categoryId: string): Promise<'IMPORTED' | 'SKIPPED' | 'FAILED'> {
        try {
            const skus = product.variants.map((v) => v.SKU);

            // 1. Skip entire ProductGroup if ANY variant SKU already exists in the system FOR THIS STORE
            const existingVariantsCount = await this.prisma.productVariant.count({
                where: {
                    sku: { in: skus },
                    productGroup: {
                        storeId: storeId
                    }
                }
            });

            if (existingVariantsCount > 0) {
                logger.warn(
                    `Skipping import for ProductGroup "${product.combine.TITLE}" (${product.combine.SLUG}). One or more variant SKUs already exist for store ID: "${storeId}".`
                );
                return 'SKIPPED';
            }

            // Safe numeric parsed conversion fallback for shipping weight
            const rawWeight = product.combine.shippingWeight ?? product.combine.SHIPPING_WEIGHT ?? 0;
            const parsedWeight = typeof rawWeight === 'string' ? parseFloat(rawWeight) : rawWeight;
            const finalWeight = isNaN(parsedWeight) ? 0 : parsedWeight;

            // 2. Perform database persistence inside an isolation-safe Prisma Transaction
            await this.prisma.$transaction(async (tx: TxClient) => {
                // A. Insert the main ProductGroup record
                const createdProductGroup = await tx.productGroup.create({
                    data: {
                        storeId,
                        categoryId,
                        title: product.combine.TITLE,
                        slug: product.combine.SLUG,
                        brand: product.combine.BRAND,
                        seoTitle: product.combine.SEO_TITLE,
                        seoDescription: product.combine.SEO_DESCRIPTION,
                        description: product.combine.DESCRIPTION,
                        shippingWeight: new Prisma.Decimal(finalWeight),
                        averageRating: product.combine.AVERAGE_RATING ?? 0,
                        totalRatings: product.combine.TOTAL_RATINGS ?? 0,
                        totalReviews: product.combine.TOTAL_REVIEWS ?? 0,
                        tags: product.combine.TAGS ?? [],
                        manufacturer: product.combine.MANUFACTURER_INFO ?? undefined,
                        warranty: product.combine.WARRANTY ?? undefined,
                        hasVariants: product.combine.has_variants,
                        status: ProductStatus.DRAFT // Default to Draft as set in schema
                    }
                });

                // B. Ensure Users exist before constructing Reviews to satisfy schema FK constraints
                if (product.combine.REVIEWS && product.combine.REVIEWS.length > 0) {
                    await this.ensureUsersExist(tx, product.combine.REVIEWS);
                    await this.createReviews(tx, createdProductGroup.id, product.combine.REVIEWS);
                }

                // C. Process each product variant
                for (const variantData of product.variants) {
                    // Parse stringified numeric variables to decimal compliant numbers safely
                    const actualPriceParsed = typeof variantData.ACTUAL_PRICE === 'string'
                        ? parseFloat(variantData.ACTUAL_PRICE.replace(/[^0-9.]/g, ''))
                        : variantData.ACTUAL_PRICE;

                    const sellingPriceParsed = typeof variantData.DISCOUNTED_PRICE === 'string'
                        ? parseFloat(variantData.DISCOUNTED_PRICE.replace(/[^0-9.]/g, ''))
                        : variantData.DISCOUNTED_PRICE;

                    const returnPeriodCandidate = variantData.returnPeriodDays === null || variantData.returnPeriodDays === undefined || variantData.returnPeriodDays === ''
                        ? NaN
                        : Number(variantData.returnPeriodDays);
                    const returnPeriodDays = [0, 7, 14].includes(returnPeriodCandidate)
                        ? returnPeriodCandidate
                        : 7;

                    const createdVariant = await tx.productVariant.create({
                        data: {
                            productGroupId: createdProductGroup.id,
                            sku: variantData.SKU,
                            name: variantData.NAME,
                            variantValue: variantData.VARIANT_VALUE,
                            actualPrice: new Prisma.Decimal(isNaN(actualPriceParsed) ? 0 : actualPriceParsed),
                            sellingPrice: new Prisma.Decimal(isNaN(sellingPriceParsed) ? 0 : sellingPriceParsed),
                            returnPeriodDays,
                            specifications: variantData.SPECIFICATIONS ?? undefined,
                            status: ProductStatus.PUBLISHED,
                            variantStatus: VariantStatus.IN_STOCK // Schema inventory default setting
                        }
                    });

                    // D. Store images with proper cover flags
                    if (variantData.IMAGES && variantData.IMAGES.length > 0) {
                        await this.createImages(tx, createdVariant.id, variantData.IMAGES);
                    }

                    // E. Establish variant stock properties with flexible safety fallback
                    const inventoryConfig = variantData.INVENTORY ?? { quantity: 50, lowStockThreshold: 5 };
                    await this.createInventory(tx, createdVariant.id, inventoryConfig);
                }
            });

            logger.info(`Successfully imported ProductGroup: "${product.combine.TITLE}" with ${product.variants.length} variant(s).`);
            return 'IMPORTED';

        } catch (error) {
            logger.error(`Failed importing folder structure inside transaction for "${product.combine.TITLE}":`, error);
            return 'FAILED';
        }
    }

    /**
     * Generates ProductReview database rows.
     */
    private async createReviews(
        tx: TxClient,
        productGroupId: string,
        reviews: JSONReview[]
    ): Promise<void> {
        const reviewDataInput: Prisma.ProductReviewCreateManyInput[] = reviews.map((review) => {
            const reviewDate = review.createdAt ? new Date(review.createdAt) : new Date();
            return {
                productGroupId,
                userId: review.userId,
                userName: review.userName,
                rating: review.rating,
                title: review.title,
                comment: review.comment,
                isVerifiedPurchase: review.isVerifiedPurchase,
                helpfulCount: review.helpfulCount,
                createdAt: isNaN(reviewDate.getTime()) ? new Date() : reviewDate,
                updatedAt: isNaN(reviewDate.getTime()) ? new Date() : reviewDate
            };
        });

        await tx.productReview.createMany({
            data: reviewDataInput
        });
    }

    /**
     * Ensures review creators are tracked inside the referenced database 'User' entity to avoid FK conflicts.
     * If a User does not exist, they are generated on demand.
     */
    private async ensureUsersExist(tx: TxClient, reviews: JSONReview[]): Promise<void> {
        const uniqueUsers = Array.from(new Map(reviews.map(r => [r.userId, r])).values());

        for (const reviewer of uniqueUsers) {
            await tx.user.upsert({
                where: { id: reviewer.userId },
                update: {},
                create: {
                    id: reviewer.userId,
                    name: reviewer.userName,
                    email: `${reviewer.userId}@marketly-temp-domain.com` // Ensure required email field is satisfied
                }
            });
        }
    }

    /**
     * Generates ProductImage database records, correctly setting isCover flags.
     */
    private async createImages(
        tx: TxClient,
        variantId: string,
        images: { public_id: string; url: string }[]
    ): Promise<void> {
        const imageDataInput: Prisma.ProductImageCreateManyInput[] = images.map((image, index) => ({
            productVariantId: variantId,
            publicId: image.public_id,
            url: image.url,
            isCover: index === 0 // First image gets isCover = true, others false
        }));

        await tx.productImage.createMany({
            data: imageDataInput
        });
    }

    /**
     * Generates a single inventory tracking record per variant.
     */
    private async createInventory(
        tx: TxClient,
        variantId: string,
        inventoryData: { quantity: number; lowStockThreshold: number }
    ): Promise<void> {
        await tx.inventory.create({
            data: {
                productVariantId: variantId,
                quantity: inventoryData.quantity,
                lowStockThreshold: inventoryData.lowStockThreshold
            }
        });
    }
}