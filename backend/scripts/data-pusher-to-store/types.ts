/**
 * Standard interface representing a product review inside combine.json.
 * Made flexible to support missing createdAt fields safely.
 */
export interface JSONReview {
    userId: string;
    userName: string;
    rating: number;
    title: string | null;
    comment: string | null;
    isVerifiedPurchase: boolean;
    helpfulCount: number;
    createdAt?: string; // Optional to prevent failure if missing in data files
}

/**
 * Standard interface for the main combine.json structure.
 * Handles both UPPERCASE and camelCase variations of key data properties.
 */
export interface JSONCombine {
    TITLE: string;
    SLUG: string;
    BRAND: string;
    CATEGORY: string;
    SEO_TITLE: string | null;
    SEO_DESCRIPTION: string | null;
    DESCRIPTION: string | null;
    shippingWeight?: string | number; // camelCase string/number representation
    SHIPPING_WEIGHT?: string | number; // Uppercase fallback string/number representation
    AVERAGE_RATING?: number;
    TOTAL_RATINGS?: number;
    TOTAL_REVIEWS?: number;
    TAGS: string[];
    MANUFACTURER_INFO: Record<string, any> | null;
    WARRANTY: Record<string, any> | null;
    has_variants: boolean;
    REVIEWS?: JSONReview[];
}

/**
 * Image item format within details.json.
 */
export interface JSONImage {
    public_id: string;
    url: string;
}

/**
 * Inventory configuration within details.json.
 */
export interface JSONInventory {
    quantity: number;
    lowStockThreshold: number;
}

/**
 * Standard interface for details.json found in variant directories.
 * Prices are modeled as string | number to handle stringified prices like "74990".
 */
export interface JSONDetails {
    SKU: string;
    NAME: string;
    ACTUAL_PRICE: string | number;
    DISCOUNTED_PRICE: string | number;
    returnPeriodDays?: number | string | null;
    VARIANT_VALUE: string | null;
    SPECIFICATIONS: Record<string, any> | null;
    IMAGES: JSONImage[];
    INVENTORY?: JSONInventory; // Optional to safeguard against missing inventory nodes
}

/**
 * Combined folder details representing a product group folder pending import.
 */
export interface LoadedProduct {
    folderPath: string;
    categoryFolder: string;
    combine: JSONCombine;
    variants: JSONDetails[];
}

/**
 * Statistics accumulator for tracking import task completions.
 */
export interface ImportStats {
    imported: number;
    skipped: number;
    failed: number;
}