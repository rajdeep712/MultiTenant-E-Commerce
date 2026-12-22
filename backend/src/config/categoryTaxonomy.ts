export interface CategoryTaxonomyLeaf {
  name: string;
  slug: string;
  legacySlugs: string[];
}

export interface CategoryTaxonomyParent {
  name: string;
  slug: string;
  leaves: CategoryTaxonomyLeaf[];
}

const leaf = (
  name: string,
  slug: string,
  legacySlugs: string[] = [],
): CategoryTaxonomyLeaf => ({ name, slug, legacySlugs });

export const CATEGORY_TAXONOMY: CategoryTaxonomyParent[] = [
  {
    name: "Electronics",
    slug: "electronics",
    leaves: [
      leaf("Mobile Phones", "mobile-phones", ["mobiles"]),
      leaf("Laptops", "laptops", ["laptops"]),
      leaf("Tablets", "tablets", ["tablets"]),
      leaf("Televisions", "televisions", ["televisions"]),
      leaf("Audio Devices", "audio-devices"),
      leaf("Cameras", "cameras"),
      leaf("Wearables", "wearables"),
      leaf("Mobile Accessories", "mobile-accessories"),
      leaf("Computer Accessories", "computer-accessories"),
      leaf("Computer Components", "computer-components"),
      leaf("Storage Devices", "storage-devices"),
      leaf("Networking", "networking"),
      leaf("Gaming", "gaming"),
      leaf("Smart Home", "smart-home"),
      leaf("Printers & Scanners", "printers-and-scanners"),
    ],
  },
  {
    name: "Appliances",
    slug: "appliances",
    leaves: [
      leaf("Air Conditioners", "air-conditioners", ["air-conditioners"]),
      leaf("Refrigerators", "refrigerators"),
      leaf("Washing Machines", "washing-machines"),
      leaf("Kitchen Appliances", "kitchen-appliances"),
      leaf("Fans & Coolers", "fans-and-coolers"),
      leaf("Water Purifiers", "water-purifiers"),
      leaf("Vacuum Cleaners", "vacuum-cleaners"),
      leaf("Geysers & Heaters", "geysers-and-heaters"),
      leaf("Irons & Steamers", "irons-and-steamers"),
      leaf("Small Appliances", "small-appliances"),
    ],
  },
  {
    name: "Men's Fashion",
    slug: "mens-fashion",
    leaves: [
      leaf("T-Shirts", "t-shirts"),
      leaf("Mens-shirts", "mens-shirts"),
      leaf("Mens-jeans & trousers", "mens-jeans-and-trousers"),
      leaf("Shorts", "shorts"),
      leaf("Ethnic Wear", "ethnic-wear"),
      leaf("Mens-jackets & coats", "mens-jackets-and-coats"),
      leaf("Mens-sweaters & hoodies", "mens-sweaters-and-hoodies"),
      leaf("Mens-suits & blazers", "mens-suits-and-blazers"),
      leaf("Mens-innerwear", "mens-innerwear"),
      leaf("Mens-sleepwear", "mens-sleepwear"),
      leaf("Mens-activewear", "mens-activewear"),
      leaf("Mens-shoes", "mens-shoes"),
      leaf("Mens-sandals & slippers", "mens-sandals-and-slippers"),
      leaf("Bags", "bags"),
      leaf("Mens-gloves", "mens-gloves"),
      leaf("Mens-watches", "mens-watches"),
      leaf("Belts & Wallets", "belts-and-wallets"),
      leaf("Mens-sunglasses", "mens-sunglasses"),
      leaf("Mens-fashion accessories", "mens-fashion-accessories"),
    ],
  },
  {
    name: "Women's Fashion",
    slug: "womens-fashion",
    leaves: [
      leaf("Tops & T-Shirts", "tops-and-t-shirts"),
      leaf("Womens-shirts", "womens-shirts"),
      leaf("Dresses", "dresses"),
      leaf("Kurtas & Kurtis", "kurtas-and-kurtis"),
      leaf("Sarees", "sarees"),
      leaf("Ethnic Sets", "ethnic-sets"),
      leaf("Womens-jeans & trousers", "womens-jeans-and-trousers"),
      leaf("Skirts & Shorts", "skirts-and-shorts"),
      leaf("Womens-jackets & coats", "womens-jackets-and-coats"),
      leaf("Womens-sweaters & hoodies", "womens-sweaters-and-hoodies"),
      leaf("Womens-suits & blazers", "womens-suits-and-blazers"),
      leaf("Womens-innerwear", "womens-innerwear"),
      leaf("Womens-sleepwear", "womens-sleepwear"),
      leaf("Womens-activewear", "womens-activewear"),
      leaf("Womens-shoes", "womens-shoes"),
      leaf("Womens-sandals & slippers", "womens-sandals-and-slippers"),
      leaf("Handbags", "handbags"),
      leaf("Jewellery", "jewellery"),
      leaf("Womens-gloves", "womens-gloves"),
      leaf("Womens-watches", "womens-watches"),
      leaf("Womens-sunglasses", "womens-sunglasses"),
      leaf("Womens-fashion accessories", "womens-fashion-accessories"),
      leaf("Maternity Wear", "maternity-wear"),
    ],
  },
  {
    name: "Beauty",
    slug: "beauty",
    leaves: [
      leaf("Makeup", "makeup", [
        "compact-powder",
        "eye-liner",
        "foundation",
        "kajal",
        "lipstick",
        "mascara",
        "makeup-remover",
      ]),
      leaf("Skin Care", "skin-care", [
        "face-pack",
        "lip-balm",
        "moisturizer-and-cream",
        "skin-treatment",
        "sunscreen",
      ]),
      leaf("Hair Care", "hair-care", [
        "hair-oil",
        "hair-serum",
        "hair-treatment",
        "shampoo",
      ]),
      leaf("Fragrance", "fragrance", ["perfume"]),
      leaf("Nail Care", "nail-care", ["nail-polish"]),
      leaf("Bath & Body", "bath-and-body"),
      leaf("Beauty Tools", "beauty-tools"),
      leaf("Beauty Accessories", "beauty-accessories"),
    ],
  },
  {
    name: "Home",
    slug: "home",
    leaves: [
      leaf("Bedding", "bedding", [
        "bedsheet",
        "cushion-and-pillow-cover",
        "pillow",
      ]),
      leaf("Bath", "bath", ["bath-towel", "bathroom-and-floor-mat"]),
      leaf("Kitchenware", "kitchenware", [
        "condiment-set",
        "cookware-set",
        "lunch-box",
        "mug",
        "water-bottle",
      ]),
      leaf("Home Decor", "home-decor", [
        "artificial-plant",
        "curtain",
        "painting",
        "wall-clock",
      ]),
      leaf("Lighting", "lighting", ["rice-light", "table-lamp"]),
      leaf("Cleaning Supplies", "cleaning-supplies", [
        "home-cleaning-set",
        "mop-and-cleaning-wipe",
      ]),
      leaf("Storage & Organization", "storage-and-organization", [
        "kitchen-rack",
        "storage-container",
      ]),
      leaf("Laundry", "laundry", ["laundry-basket"]),
      leaf("Home Fragrance", "home-fragrance", ["home-air-freshener"]),
      leaf("Home Accessories", "home-accessories"),
    ],
  },
  {
    name: "Toys & Baby Care",
    slug: "toys-baby-care",
    leaves: [
      leaf("Action Figures", "action-figures", ["action-figure"]),
      leaf("Dolls & Playsets", "dolls-and-playsets", ["doll-and-doll-house"]),
      leaf("Plush Toys", "plush-toys", ["stuffed-toy"]),
      leaf("Games & Puzzles", "games-and-puzzles", ["board-game", "puzzle"]),
      leaf("Building Toys", "building-toys", ["building-blocks"]),
      leaf("Learning Toys", "learning-toys", ["learning-toy"]),
      leaf("RC Toys", "rc-toys", ["remote-control-toy"]),
      leaf("Ride-On Toys", "ride-on-toys", [
        "kids-cycle",
        "pull-along-vehicle",
      ]),
      leaf("Kids Furniture", "kids-furniture", ["kids-chair"]),
      leaf("Baby Care", "baby-care", [
        "baby-bath-tub",
        "baby-diaper",
        "baby-moisturizer-cream",
        "baby-wipe",
      ]),
      leaf("Baby Feeding", "baby-feeding", ["baby-bottle"]),
      leaf("Baby Gear", "baby-gear", [
        "baby-carrier-and-cuddler",
        "baby-walker",
        "stroller-and-pram",
      ]),
      leaf("Baby Bedding", "baby-bedding", [
        "baby-bedding-set",
        "mosquito-net",
      ]),
    ],
  },
  {
    name: "Auto Accessories",
    slug: "auto-accessories",
    leaves: [
      leaf("Car Interior", "car-interior", [
        "car-air-freshener",
        "car-pillow-cushion",
        "car-seat-cover",
        "car-sun-shade",
        "seatbelt-cover",
      ]),
      leaf("Car Electronics", "car-electronics", [
        "car-charger",
        "car-mobile-cradle",
        "vehicle-camera-system",
      ]),
      leaf("Bike Accessories", "bike-accessories", ["bike-mobile-holder"]),
      leaf("Vehicle Parts", "vehicle-parts", [
        "vehicle-mirror",
        "vehicle-starter-motor",
      ]),
      leaf("Safety Gear", "safety-gear", ["helmet", "riding-gloves"]),
      leaf("Cleaning & Care", "cleaning-and-care", [
        "car-pressure-washer",
        "car-vacuum-cleaner",
        "chain-cleaner-and-degreaser",
        "vehicle-washing-cloth",
        "vehicle-washing-liquid",
      ]),
      leaf("Tyre Accessories", "tyre-accessories", ["tire-air-pump"]),
      leaf("Emergency Tools", "emergency-tools", [
        "battery-jumper-cable",
        "tow-rope",
      ]),
      leaf("Vehicle Covers", "vehicle-covers", ["two-wheeler-cover"]),
      leaf("Exterior Accessories", "exterior-accessories"),
    ],
  },
  {
    name: "Sports & Fitness",
    slug: "sports-fitness",
    leaves: [
      leaf("Sports Footwear", "sports-footwear", ["shoe"]),
      leaf("Sports Gloves", "sports-gloves", ["sport-glove"]),
      leaf("Fitness Equipment", "fitness-equipment", ["ab-exerciser"]),
      leaf("Sports Equipment", "sports-equipment", ["ball", "bat", "racquet"]),
      leaf("Weights", "weights", ["bar", "dumbbell", "free-weight"]),
      leaf("Fitness Accessories", "fitness-accessories", [
        "foam-roller",
        "resistance-tube",
        "skipping-rope",
      ]),
      leaf("Sports Bags", "sports-bags", ["duffel-bag"]),
      leaf("Sports Accessories", "sports-accessories", ["bottle"]),
      leaf("Sports Kits", "sports-kits", ["kit"]),
      leaf("Fitness Trackers", "fitness-trackers", ["smart-band-tag"]),
      leaf("Yoga Mats", "yoga-mats", ["sport-mat"]),
      leaf("Sports Supports", "sports-supports", ["support"]),
      leaf("Outdoor Equipment", "outdoor-equipment"),
      leaf("Protective Gear", "protective-gear"),
      leaf("Cycling Accessories", "cycling-accessories"),
      leaf("Swimming Gear", "swimming-gear"),
    ],
  },
  {
    name: "Furniture",
    slug: "furniture",
    leaves: [
      leaf("Beds & Mattresses", "beds-and-mattresses", [
        "bed",
        "bed-mattress",
      ]),
      leaf("Wardrobes", "wardrobes", ["collapsible-wardrobe", "wardrobe-closet"]),
      leaf("Tables", "tables", [
        "portable-laptop-table",
        "coffee-table",
        "dressing-table",
        "side-table",
      ]),
      leaf("Dining Furniture", "dining-furniture", ["dining-set"]),
      leaf("Chairs & Seating", "chairs-and-seating", [
        "bean-bag",
        "office-study-chair",
        "outdoor-chair",
        "recliner",
      ]),
      leaf("Sofas", "sofas", ["sofa-sectional"]),
      leaf("Shelves & Racks", "shelves-and-racks", ["book-shelf", "rack-shelf"]),
      leaf("Storage Furniture", "storage-furniture", ["shoe-rack"]),
      leaf("TV Units", "tv-units", ["tv-entertainment-unit"]),
      leaf("Office Furniture", "office-furniture"),
      leaf("Outdoor Furniture", "outdoor-furniture"),
      leaf("Kitchen Furniture", "kitchen-furniture", ["kitchen-trolley"]),
    ],
  },
  {
    name: "Books",
    slug: "books",
    leaves: [
      leaf("Biographies", "biographies", ["biographies-and-memoirs"]),
      leaf("Business", "business", ["business-and-finance"]),
      leaf("Children's Books", "childrens-books", [
        "childrens-and-young-adult-books",
      ]),
      leaf("Exam Prep", "exam-prep", ["competitive-exam-preparation"]),
      leaf("Fiction", "fiction", ["fiction-and-literature"]),
      leaf("General Knowledge", "general-knowledge", ["general-knowledge"]),
      leaf("Religion", "religion", ["religion-and-spirituality"]),
      leaf("Self-Help", "self-help", ["self-help-and-wellness"]),
      leaf("Academic Books", "academic-books"),
      leaf("Science & Technology", "science-and-technology"),
      leaf("History & Politics", "history-and-politics"),
      leaf("Arts & Crafts", "arts-and-crafts"),
      leaf("Cookbooks", "cookbooks"),
      leaf("Travel", "travel"),
      leaf("Health & Wellness", "health-and-wellness"),
    ],
  },
];

export const CATEGORY_PARENT_SLUGS = CATEGORY_TAXONOMY.map(
  (parent) => parent.slug,
);

export const CATEGORY_LEAF_SLUGS = CATEGORY_TAXONOMY.flatMap((parent) =>
  parent.leaves.map((item) => item.slug),
);

export const CATEGORY_LEAF_SLUG_SET = new Set(CATEGORY_LEAF_SLUGS);

export const CATEGORY_PARENT_BY_LEAF_SLUG = new Map<string, string>(
  CATEGORY_TAXONOMY.flatMap((parent) =>
    parent.leaves.map((item) => [item.slug, parent.slug] as const),
  ),
);

const CATEGORY_ORDER = new Map<string, number>();
{
  let index = 0;
  for (const parent of CATEGORY_TAXONOMY) {
    CATEGORY_ORDER.set(`GROUP:${parent.slug}`, index++);
    for (const item of parent.leaves) {
      CATEGORY_ORDER.set(`LEAF:${item.slug}`, index++);
    }
  }
}

export const getTaxonomyCategoryOrder = (
  type: string,
  slug: string,
): number => CATEGORY_ORDER.get(`${type}:${slug}`) ?? Number.MAX_SAFE_INTEGER;

export const LEGACY_CATEGORY_TARGET_BY_SLUG = new Map<string, string>(
  CATEGORY_TAXONOMY.flatMap((parent) =>
    parent.leaves.flatMap((item) =>
      item.legacySlugs.map((legacySlug) => [legacySlug, item.slug] as const),
    ),
  ),
);

export const getParentSlugForCategorySlug = (
  slug: string,
): string | undefined => {
  if (CATEGORY_PARENT_SLUGS.includes(slug)) return slug;
  return CATEGORY_PARENT_BY_LEAF_SLUG.get(slug);
};

export const getLeafSlugsForCategorySlug = (slug: string): string[] => {
  const parent = CATEGORY_TAXONOMY.find((item) => item.slug === slug);
  if (parent) return parent.leaves.map((item) => item.slug);
  return CATEGORY_LEAF_SLUG_SET.has(slug) ? [slug] : [];
};
