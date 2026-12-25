import "dotenv/config";
import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { v2 as cloudinary } from "cloudinary";

const DATA_ROOT =
  process.env.DATASET_ROOT ?? "C:/Users/rajde/Documents/LANGGRAPH/DATA";
const IMAGE_CONCURRENCY = Number(process.env.IMAGE_CONCURRENCY ?? 8);
const UPLOAD_RETRIES = 5;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

type JsonObject = Record<string, any>;

interface DatasetConfig {
  folder: string;
  cloudinaryFolder: string;
  categoryMap?: Record<string, string>;
  classifyBook?: boolean;
  uniqueSkus?: boolean;
  weightFallbackByCategory?: Record<string, number>;
}

const FASHION_WEIGHT_FALLBACK: Record<string, number> = {
  "Belts & Wallets": 0.15,
  "Mens-watches": 0.15,
  "Mens-sunglasses": 0.12,
  "Mens-fashion accessories": 0.12,
  "Mens-innerwear": 0.15,
  "Mens-shirts": 0.3,
  "T-Shirts": 0.25,
  "Mens-jeans & trousers": 0.55,
  "Shorts": 0.3,
  "Mens-activewear": 0.4,
  "Mens-jackets & coats": 0.7,
  "Mens-sweaters & hoodies": 0.55,
  "Mens-shoes": 0.9,
  "Mens-sandals & slippers": 0.45,
  "Ethnic Wear": 0.5,
  "Dresses": 0.35,
  "Ethnic Sets": 0.7,
  "Kurtas & Kurtis": 0.35,
  "Sarees": 0.45,
  "Tops & T-Shirts": 0.25,
  "Womens-shirts": 0.3,
  "Womens-jeans & trousers": 0.45,
  "Womens-fashion accessories": 0.18,
  "Womens-activewear": 0.35,
  "Womens-shoes": 0.85,
  "Womens-sandals & slippers": 0.4,
};

const DATASETS: DatasetConfig[] = [
  {
    folder: "Books",
    cloudinaryFolder: "Books",
    classifyBook: true,
  },
  {
    folder: "Beauty",
    cloudinaryFolder: "Beauty",
    categoryMap: {
      hair_oil: "Hair Oil",
      shampoo: "Shampoo",
      skin_treatment: "Skin Treatment",
      perfume: "Perfume",
      nail_polish: "Nail Polish",
      mascara: "Mascara",
      lip_balm: "Lip Balm",
      lipstick: "Lipstick",
      compact: "Compact Powder",
      sunscreen: "Sunscreen",
      make_up_remover: "Makeup Remover",
      face_pack: "Face Pack",
      hair_treatment: "Hair Treatment",
      moisturizer_cream: "Moisturizer & Cream",
      foundation: "Foundation",
      hair_serum: "Hair Serum",
      kajal: "Kajal",
      eye_liner: "Eye Liner",
    },
  },
  {
    folder: "Home",
    cloudinaryFolder: "Home",
    categoryMap: {
      wall_clock: "Wall Clock",
      bath_towel: "Bath Towel",
      air_freshener: "Home Air Freshener",
      pillow: "Pillow",
      rice_light: "Rice Light",
      curtain: "Curtain",
      bottle: "Water Bottle",
      lunch_box: "Lunch Box",
      cookware_set: "Cookware Set",
      bedsheet: "Bedsheet",
      mat: "Bathroom & Floor Mat",
      artificial_plant: "Artificial Plant",
      cushion_pillow_cover: "Cushion & Pillow Cover",
      table_lamp: "Table Lamp",
      home_cleaning_set: "Home Cleaning Set",
      painting: "Painting",
      mug: "Mug",
      container: "Storage Container",
      laundry_basket: "Laundry Basket",
      mop_cleaning_wipe: "Mop & Cleaning Wipe",
      kitchen_rack: "Kitchen Rack",
      condiment_set: "Condiment Set",
    },
  },
  {
    folder: "Toys & baby care",
    cloudinaryFolder: "Toys-Baby-Care",
    categoryMap: {
      action_figure: "Action Figure",
      baby_bottle: "Baby Bottle",
      mosquito_net: "Mosquito Net",
      remote_control_toy: "Remote Control Toy",
      block_construction: "Building Blocks",
      stuffed_toy: "Stuffed Toy",
      diaper: "Baby Diaper",
      baby_carrier_cuddler: "Baby Carrier & Cuddler",
      learning_toy: "Learning Toy",
      doll_doll_house: "Doll & Doll House",
      puzzle: "Puzzle",
      bedding_set: "Baby Bedding Set",
      vehicle_pull_along: "Pull-Along Vehicle",
      bath_tub: "Baby Bath Tub",
      cycle: "Kids Cycle",
      board_game: "Board Game",
      stroller_pram: "Stroller & Pram",
      chair: "Kids Chair",
      wipe: "Baby Wipe",
      walker: "Baby Walker",
      moisturizer_cream: "Baby Moisturizer Cream",
    },
  },
  {
    folder: "Auto Accessories",
    cloudinaryFolder: "Auto-Accessories",
    categoryMap: {
      air_freshener: "Car Air Freshener",
      car_cradle: "Car Mobile Cradle",
      vacuum_cleaner: "Car Vacuum Cleaner",
      sun_shade: "Car Sun Shade",
      two_wheeler_cover: "Two Wheeler Cover",
      vehicle_camera_system: "Vehicle Camera System",
      bike_mobile_holder: "Bike Mobile Holder",
      vehicle_washing_cloth: "Vehicle Washing Cloth",
      tire_air_pump: "Tire Air Pump",
      vehicle_mirror: "Vehicle Mirror",
      car_pillow_cushion: "Car Pillow Cushion",
      car_charger: "Car Charger",
      vehicle_starter_motor: "Vehicle Starter Motor",
      car_pressure_washer: "Car Pressure Washer",
      rope: "Tow Rope",
      helmet: "Helmet",
      battery_jumper_cable: "Battery Jumper Cable",
      seatbelt_cover: "Seatbelt Cover",
      vehicle_washing_liquid: "Vehicle Washing Liquid",
      chain_cleaner_degreaser: "Chain Cleaner & Degreaser",
      sport_glove: "Riding Gloves",
      car_seat_cover: "Car Seat Cover",
    },
  },
  {
    folder: "Men Fashion",
    cloudinaryFolder: "Men-Fashion",
    uniqueSkus: true,
    weightFallbackByCategory: FASHION_WEIGHT_FALLBACK,
    categoryMap: {
      belt: "Belts & Wallets",
      brief: "Mens-innerwear",
      cap: "Mens-fashion accessories",
      cargo: "Mens-jeans & trousers",
      ethnic_set: "Ethnic Wear",
      jacket: "Mens-jackets & coats",
      jean: "Mens-jeans & trousers",
      sandal: "Mens-sandals & slippers",
      shirt: "Mens-shirts",
      shoe: "Mens-shoes",
      short: "Shorts",
      slipper_flip_flop: "Mens-sandals & slippers",
      sock: "Mens-fashion accessories",
      sunglass: "Mens-sunglasses",
      sweatshirt: "Mens-sweaters & hoodies",
      t_shirt: "T-Shirts",
      track_pant: "Mens-activewear",
      trouser: "Mens-jeans & trousers",
      wallet_card_wallet: "Belts & Wallets",
      watch: "Mens-watches",
    },
  },
  {
    folder: "Women fashion",
    cloudinaryFolder: "Women-Fashion",
    uniqueSkus: true,
    weightFallbackByCategory: FASHION_WEIGHT_FALLBACK,
    categoryMap: {
      blouse: "Tops & T-Shirts",
      dress: "Dresses",
      dupatta: "Womens-fashion accessories",
      ethnic_set: "Ethnic Sets",
      jumpsuit: "Dresses",
      kurta: "Kurtas & Kurtis",
      legging: "Womens-jeans & trousers",
      lehenga_choli: "Ethnic Sets",
      patiala: "Womens-jeans & trousers",
      salwar_kurta_dupatta: "Ethnic Sets",
      sari: "Sarees",
      shirt: "Womens-shirts",
      t_shirt: "Tops & T-Shirts",
      top: "Tops & T-Shirts",
      trouser: "Womens-jeans & trousers",
    },
  },
];

const readJson = async <T = JsonObject>(file: string): Promise<T> =>
  JSON.parse(await fs.readFile(file, "utf8")) as T;

const writeJson = async (file: string, data: unknown) => {
  await fs.writeFile(file, JSON.stringify(data, null, 4), "utf8");
};

const slugify = (text: string): string =>
  text
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/\+/g, "plus")
    .replace(/_/g, " ")
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/ /g, "-")
    .replace(/-+/g, "-");

const round2 = (value: number) => Math.round(value * 100) / 100;

const parseWeight = (value: unknown): number | null => {
  if (value === null || value === undefined) return null;
  const text = String(value).trim().toLowerCase().replace(/,/g, "");
  const match = text.match(/^([0-9]+(?:\.[0-9]+)?)\s*(kg|g|gm|gr)\b/);
  if (!match) return null;
  const amount = Number(match[1]);
  if (!Number.isFinite(amount)) return null;
  return match[2] === "kg" ? amount : amount / 1000;
};

const WEIGHT_KEYS = new Set([
  "weight",
  "net weight",
  "product weight",
  "package weight",
]);

const extractVariantWeight = (variant: JsonObject): number | null => {
  let max: number | null = null;
  const specs = variant.SPECIFICATIONS;
  if (!specs || typeof specs !== "object") return null;
  for (const section of Object.values(specs)) {
    if (!section || typeof section !== "object") continue;
    for (const [key, value] of Object.entries(section as JsonObject)) {
      if (!WEIGHT_KEYS.has(key.trim().toLowerCase())) continue;
      const weight = parseWeight(value);
      if (weight !== null && (max === null || weight > max)) max = weight;
    }
  }
  return max;
};

const computeShippingWeight = (variants: JsonObject[]): number => {
  let max = 0;
  for (const variant of variants) {
    const weight = extractVariantWeight(variant);
    if (weight !== null && weight > max) max = weight;
  }
  return round2(max);
};

const parsePrice = (value: unknown): number | null => {
  if (value === null || value === undefined || value === "") return null;
  const cleaned = String(value).replace(/[^0-9.]/g, "");
  if (!cleaned) return null;
  const amount = Number(cleaned);
  return Number.isFinite(amount) && amount > 0 ? amount : null;
};

const median = (values: number[]): number => {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
};

const classifyBook = (title: string): string => {
  const text = title.toLowerCase();
  const has = (words: string[]) => words.some((word) => text.includes(word));

  if (has(["biography", "autobiography", "wings of fire", "101 hastiyan"])) {
    return "Biographies & Memoirs";
  }
  if (has(["sunderkand", "spirituality", "hanuman", "mythology"])) {
    return "Religion & Spirituality";
  }
  if (has(["atomic habits", "ikigai", "think and grow rich", "self help", "motivational"])) {
    return "Self-Help & Wellness";
  }
  if (
    has([
      "stock market",
      "trading",
      "investing",
      "investment",
      "warren buffett",
      "business",
      "startup",
      "psychology of money",
      "zero to one",
      "richest man",
      "getting rich",
      "economy",
      "arthavyavastha",
      "wealth",
      "finance",
    ])
  ) {
    return "Business & Finance";
  }
  if (
    has(["general knowledge", "book of knowledge"]) &&
    has(["for kids", "for children", "encyclopedia for children"])
  ) {
    return "Children's & Young Adult Books";
  }
  if (has(["general knowledge", "gk book"])) {
    return "General Knowledge";
  }
  if (
    has([
      "irodov",
      "iit jee",
      "jee",
      "neet",
      "upsc",
      "ias ",
      "ncert",
      "cbse",
      "english grammar",
      "wren & martin",
      "exam preparation",
      "competitive",
    ])
  ) {
    return "Competitive Exam Preparation";
  }
  if (
    has([
      "panchatantra",
      "colouring",
      "coloring",
      "princess",
      "moral stor",
      "story book",
      "for kids",
      "for children",
      "children stories",
      "picture story",
    ])
  ) {
    return "Children's & Young Adult Books";
  }
  if (
    has([
      "novel",
      "sherlock",
      "october junction",
      "revenge of odessa",
      "time machine",
      "tunnel to summer",
      "yaar papa",
      "manga",
      "naruto",
      "solo leveling",
      "my status as an assassin",
      "fiction",
      "romance",
      "thriller",
      "classic",
    ])
  ) {
    return "Fiction & Literature";
  }
  return "General Books";
};

const buildFallbackPrices = (allVariants: JsonObject[]) => {
  const actuals = allVariants
    .map((variant) => parsePrice(variant.ACTUAL_PRICE))
    .filter((value): value is number => value !== null);
  const discounted = allVariants
    .map((variant) => parsePrice(variant.DISCOUNTED_PRICE))
    .filter((value): value is number => value !== null);
  return {
    actual: Math.round(median(actuals)),
    discounted: Math.round(median(discounted)),
  };
};

type UploadedImage = { public_id: string; url: string };

const uploadCache = new Map<string, UploadedImage>();

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const uploadOne = async (
  sourceUrl: string,
  sku: string,
  index: number,
  cloudinaryFolder: string,
): Promise<UploadedImage | null> => {
  const folder = `marketly/products/${cloudinaryFolder}/${sku}`;
  const publicId = `${folder}/${index + 1}`;
  const cached = uploadCache.get(publicId);
  if (cached) return cached;

  let delay = 2000;
  for (let attempt = 1; attempt <= UPLOAD_RETRIES; attempt += 1) {
    try {
      const result = await cloudinary.uploader.upload(sourceUrl, {
        folder,
        public_id: String(index + 1),
        overwrite: false,
        resource_type: "image",
      });
      const uploaded = {
        public_id: result.public_id,
        url: result.secure_url ?? result.url,
      };
      uploadCache.set(publicId, uploaded);
      return uploaded;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (/already exists/i.test(message)) {
        try {
          const existing = await cloudinary.api.resource(publicId, {
            resource_type: "image",
          });
          const uploaded = {
            public_id: existing.public_id,
            url: existing.secure_url ?? existing.url,
          };
          uploadCache.set(publicId, uploaded);
          return uploaded;
        } catch (resourceError) {
          console.warn(`Could not load existing asset ${publicId}:`, resourceError instanceof Error ? resourceError.message : resourceError);
        }
      }
      if (attempt === UPLOAD_RETRIES) {
        console.error(`Upload failed after ${attempt} attempts for ${publicId}: ${message}`);
        return null;
      }
      await sleep(delay);
      delay *= 2;
    }
  }
  return null;
};

const mapLimit = async <T, R>(
  items: T[],
  limit: number,
  worker: (item: T, index: number) => Promise<R>,
): Promise<R[]> => {
  const results = new Array<R>(items.length);
  let cursor = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) {
      const index = cursor;
      cursor += 1;
      if (index >= items.length) return;
      results[index] = await worker(items[index], index);
    }
  });
  await Promise.all(runners);
  return results;
};

const processDataset = async (config: DatasetConfig, limit?: number) => {
  const datasetDir = path.join(DATA_ROOT, config.folder);
  const entries = (await fs.readdir(datasetDir, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

  interface PreparedProduct {
    productDir: string;
    combinePath: string;
    combine: JsonObject;
    variantFiles: { file: string; data: JsonObject }[];
    variants: JsonObject[];
    title: string;
    brand: string;
    category: string;
    variantCategory: string | null;
    slug: string;
    shippingWeight: number;
  }

  const prepared: PreparedProduct[] = [];
  const usedSlugs = new Set<string>();
  const skippedEmpty: string[] = [];

  for (const dirName of entries) {
    const productDir = path.join(datasetDir, dirName);
    const combinePath = path.join(productDir, "combine.json");
    let combine: JsonObject;
    try {
      combine = await readJson(combinePath);
    } catch {
      console.warn(`Missing/unreadable combine.json in ${productDir}`);
      continue;
    }

    const subEntries = (await fs.readdir(productDir, { withFileTypes: true }))
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();
    const variantFiles: { file: string; data: JsonObject }[] = [];
    for (const variantDir of subEntries) {
      const detailsPath = path.join(productDir, variantDir, "details.json");
      try {
        variantFiles.push({ file: detailsPath, data: await readJson(detailsPath) });
      } catch {
        // Variant folder without details.json is ignored.
      }
    }
    if (variantFiles.length === 0) {
      skippedEmpty.push(dirName);
      continue;
    }

    const variants = variantFiles.map((entry) => entry.data);
    const first = variants[0];
    const title = String(
      combine.SEO_TITLE ?? first.NAME ?? dirName,
    ).trim();

    let brand = String(first.BRAND ?? combine.BRAND ?? "").trim();
    if (!brand) {
      const tags = Array.isArray(combine.TAGS) ? combine.TAGS : [];
      const publisherIndex = tags.findIndex(
        (tag: unknown) => String(tag).trim().toLowerCase() === "publisher",
      );
      if (publisherIndex >= 0 && publisherIndex + 1 < tags.length) {
        brand = String(tags[publisherIndex + 1]).trim();
      }
    }
    if (!brand) brand = "Unbranded";

    let category: string;
    if (config.classifyBook) {
      category = classifyBook(title);
    } else {
      const rawCategory = String(first.CATEGORY ?? "").trim();
      if (rawCategory) {
        const mapped = config.categoryMap?.[rawCategory];
        if (!mapped) {
          throw new Error(
            `Unmapped category "${rawCategory}" in ${config.folder}/${dirName}`,
          );
        }
        category = mapped;
      } else {
        const existingCategory = String(combine.CATEGORY ?? "").trim();
        const mappedValues = new Set(Object.values(config.categoryMap ?? {}));
        if (!existingCategory || !mappedValues.has(existingCategory)) {
          throw new Error(
            `Unmapped category "${rawCategory}" in ${config.folder}/${dirName}`,
          );
        }
        category = existingCategory;
      }
    }

    const rawVariantCategory =
      first.VARIANT_CATEGORY !== undefined
        ? first.VARIANT_CATEGORY
        : combine.VARIANT_CATEGORY;
    const variantCategoryText =
      rawVariantCategory === undefined || rawVariantCategory === null
        ? ""
        : String(rawVariantCategory).trim();
    const variantCategory =
      variantCategoryText && variantCategoryText.toLowerCase() !== "null"
        ? variantCategoryText
        : null;

    const baseSlug = slugify(title) || slugify(dirName) || "product";
    let slug = baseSlug;
    if (usedSlugs.has(slug)) {
      const skuPart = String(first.SKU ?? "").trim().toLowerCase();
      slug = skuPart ? `${baseSlug}-${skuPart}` : `${baseSlug}-2`;
      let suffix = 2;
      while (usedSlugs.has(slug)) {
        slug = `${baseSlug}-${skuPart || "duplicate"}-${suffix}`;
        suffix += 1;
      }
    }
    usedSlugs.add(slug);

    const measuredWeight = computeShippingWeight(variants);
    const fallbackWeight = config.weightFallbackByCategory?.[category] ?? 0;
    const shippingWeight = measuredWeight >= 0.02 ? measuredWeight : fallbackWeight;

    prepared.push({
      productDir,
      combinePath,
      combine,
      variantFiles,
      variants,
      title,
      brand,
      category,
      variantCategory,
      slug,
      shippingWeight,
    });
  }

  if (config.uniqueSkus) {
    const usedSkus = new Set<string>();
    for (const product of prepared) {
      for (const variant of product.variants) {
        const original = String(variant.SKU ?? "").trim();
        if (!original) continue;
        let sku = original;
        if (usedSkus.has(sku)) {
          const suffix = crypto
            .createHash("sha1")
            .update(product.productDir)
            .digest("hex")
            .slice(0, 4)
            .toUpperCase();
          sku = `${original}-${suffix}`;
          let index = 2;
          while (usedSkus.has(sku)) {
            sku = `${original}-${suffix}-${index}`;
            index += 1;
          }
        }
        variant.SKU = sku;
        usedSkus.add(sku);
      }
    }
  }

  const allVariants = prepared.flatMap((product) => product.variants);
  const fallback = buildFallbackPrices(allVariants);
  const toProcess = limit ? prepared.slice(0, limit) : prepared;

  console.log(
    `\n[${config.folder}] products=${prepared.length} empty=${skippedEmpty.length} images=${allVariants.reduce((sum, v) => sum + (Array.isArray(v.IMAGES) ? v.IMAGES.length : 0), 0)} fallbackPrices=${JSON.stringify(fallback)}`,
  );

  let processed = 0;
  let imagesUploaded = 0;
  let imagesAlready = 0;
  let imagesFailed = 0;
  let priceFixes = 0;

  for (const product of toProcess) {
    const { combine, variants, variantFiles } = product;

    combine.TITLE = product.title;
    combine.BRAND = product.brand;
    combine.CATEGORY = product.category;
    combine.VARIANT_CATEGORY = product.variantCategory;
    combine.SLUG = product.slug;
    combine.shippingWeight = String(product.shippingWeight);
    combine.has_variants = variants.length > 1;
    combine.number_of_variants = variants.length;
    if (!Array.isArray(combine.TAGS)) combine.TAGS = [];

    const uploadJobs: {
      variantIndex: number;
      imageIndex: number;
      sourceUrl: string;
      sku: string;
    }[] = [];

    variants.forEach((variant, variantIndex) => {
      const sku = String(variant.SKU ?? "").trim();
      if (!sku) throw new Error(`Missing SKU in ${product.productDir}`);

      let actual = parsePrice(variant.ACTUAL_PRICE);
      let discounted = parsePrice(variant.DISCOUNTED_PRICE);
      if (actual === null && discounted === null) {
        actual = fallback.actual || 1;
        discounted = actual;
        priceFixes += 1;
      } else if (actual === null) {
        actual = discounted;
        priceFixes += 1;
      } else if (discounted === null) {
        discounted = actual;
        priceFixes += 1;
      }
      variant.ACTUAL_PRICE = String(actual);
      variant.DISCOUNTED_PRICE = String(discounted);

      const existingReturn = Number(variant.returnPeriodDays);
      if (![0, 7, 14].includes(existingReturn)) {
        variant.returnPeriodDays = [0, 7, 14][crypto.randomInt(0, 3)];
      }

      delete variant.BRAND;
      delete variant.CATEGORY;
      delete variant.VARIANT_CATEGORY;

      const images = Array.isArray(variant.IMAGES) ? variant.IMAGES : [];
      variant.IMAGES = images;
      images.forEach((image: any, imageIndex: number) => {
        if (typeof image === "string") {
          uploadJobs.push({
            variantIndex,
            imageIndex,
            sourceUrl: image,
            sku,
          });
        } else if (image && typeof image === "object") {
          delete image.secure_url;
          if (image.public_id) imagesAlready += 1;
        }
      });
    });

    const uploadResults = await mapLimit(
      uploadJobs,
      IMAGE_CONCURRENCY,
      async (job) => {
        const uploaded = await uploadOne(
          job.sourceUrl,
          job.sku,
          job.imageIndex,
          config.cloudinaryFolder,
        );
        return { ...job, uploaded };
      },
    );

    for (const result of uploadResults) {
      const variant = variants[result.variantIndex];
      if (result.uploaded) {
        variant.IMAGES[result.imageIndex] = result.uploaded;
        imagesUploaded += 1;
      } else {
        imagesFailed += 1;
      }
    }

    for (let index = 0; index < variantFiles.length; index += 1) {
      await writeJson(variantFiles[index].file, variants[index]);
    }
    await writeJson(product.combinePath, combine);

    processed += 1;
    if (processed % 5 === 0 || processed === toProcess.length) {
      console.log(
        `[${config.folder}] ${processed}/${toProcess.length} products processed; images uploaded=${imagesUploaded} already=${imagesAlready} failed=${imagesFailed}`,
      );
    }
  }

  console.log(
    `[${config.folder}] DONE processed=${processed} imagesUploaded=${imagesUploaded} imagesAlready=${imagesAlready} imagesFailed=${imagesFailed} priceFixes=${priceFixes}`,
  );
  return { processed, imagesUploaded, imagesFailed };
};

const main = async () => {
  const args = process.argv.slice(2);
  const datasetArg = args.find((arg) => arg.startsWith("--dataset="));
  const limitArg = args.find((arg) => arg.startsWith("--limit="));
  const datasetName = datasetArg?.split("=")[1];
  const limit = limitArg ? Number(limitArg.split("=")[1]) : undefined;

  if (!process.env.CLOUDINARY_CLOUD_NAME) {
    throw new Error("Cloudinary environment variables are missing.");
  }

  const targets = datasetName
    ? DATASETS.filter(
        (config) =>
          config.folder.toLowerCase() === datasetName.toLowerCase() ||
          config.cloudinaryFolder.toLowerCase() === datasetName.toLowerCase(),
      )
    : DATASETS;
  if (targets.length === 0) {
    throw new Error(`Unknown dataset "${datasetName}"`);
  }

  const summary: Record<string, unknown> = {};
  for (const config of targets) {
    summary[config.folder] = await processDataset(config, limit);
  }
  console.log("\nTRANSFORM SUMMARY", JSON.stringify(summary, null, 2));
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
