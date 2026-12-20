import "dotenv/config";
import bcrypt from "bcrypt";
import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import prisma from "../src/db/prisma.js";
import {
  BusinessType,
  CategoryType,
  PlatformRole,
  Provider,
  SellerVerificationStatus,
  StoreRole,
} from "../generated/prisma/client.js";
import {
  createVendorForApplication,
  waitForVendorResult,
} from "../src/services/vendor.service.js";

const DATA_ROOT =
  process.env.DATASET_ROOT ?? "C:/Users/rajde/Documents/LANGGRAPH/DATA";
const SELLER_PASSWORD = "12345678";

interface DatasetDefinition {
  folder: string;
  parentSlug: string;
  storeSlug: string;
  storeName: string;
  storeDescription: string;
  createStore: boolean;
}

const DATASETS: DatasetDefinition[] = [
  {
    folder: "Books",
    parentSlug: "books",
    storeSlug: "paper-and-quill",
    storeName: "Paper & Quill",
    storeDescription:
      "Books, stationery and office supplies for readers, writers and creators.",
    createStore: false,
  },
  {
    folder: "sports & Fitness",
    parentSlug: "sports-fitness",
    storeSlug: "fitpro-sports",
    storeName: "FitPro Sports",
    storeDescription:
      "High-performance sports gear and fitness equipment for every athlete.",
    createStore: false,
  },
  {
    folder: "Furniture",
    parentSlug: "furniture",
    storeSlug: "furniture-gallery",
    storeName: "Furniture Gallery",
    storeDescription:
      "Thoughtfully crafted furniture and home essentials for every room.",
    createStore: true,
  },
  {
    folder: "Beauty",
    parentSlug: "beauty",
    storeSlug: "glow-beauty",
    storeName: "Glow Beauty",
    storeDescription:
      "Everyday skincare, makeup and personal care picks from trusted brands.",
    createStore: true,
  },
  {
    folder: "Home",
    parentSlug: "home",
    storeSlug: "home-essentials",
    storeName: "Home Essentials",
    storeDescription:
      "Practical home, kitchen and decor essentials for modern living.",
    createStore: true,
  },
  {
    folder: "Toys & baby care",
    parentSlug: "toys-baby-care",
    storeSlug: "tiny-tots-toys",
    storeName: "Tiny Tots Toys",
    storeDescription:
      "Fun learning toys and gentle baby care essentials for little ones.",
    createStore: true,
  },
  {
    folder: "Auto Accessories",
    parentSlug: "auto-accessories",
    storeSlug: "auto-accessories-hub",
    storeName: "Auto Accessories Hub",
    storeDescription:
      "Car and bike accessories, care products and travel essentials.",
    createStore: true,
  },
];

const slugify = (text: string): string =>
  text
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const datasetCategories = async (
  folder: string,
): Promise<{ name: string; slug: string }[]> => {
  const folderPath = path.join(DATA_ROOT, folder);
  const entries = await fs.readdir(folderPath, { withFileTypes: true });
  const categories = new Map<string, { name: string; slug: string }>();

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const productPath = path.join(folderPath, entry.name);
    const combinePath = path.join(productPath, "combine.json");
    let combine: any;
    try {
      combine = JSON.parse(await fs.readFile(combinePath, "utf8"));
    } catch {
      continue;
    }
    const children = await fs.readdir(productPath, { withFileTypes: true });
    let hasVariant = false;
    for (const child of children) {
      if (!child.isDirectory()) continue;
      try {
        await fs.access(path.join(productPath, child.name, "details.json"));
        hasVariant = true;
        break;
      } catch {
        // not a variant folder
      }
    }
    if (!hasVariant) continue;
    const name = String(combine.CATEGORY ?? "").trim();
    if (!name) {
      throw new Error(`Missing CATEGORY in ${combinePath}`);
    }
    categories.set(name, { name, slug: slugify(name) });
  }

  return [...categories.values()].sort((a, b) =>
    a.name.localeCompare(b.name),
  );
};

const ensureCategory = async (
  name: string,
  slug: string,
  parentId: string,
) => {
  const byName = await prisma.category.findUnique({ where: { name } });
  if (byName) {
    if (byName.slug !== slug || byName.parentId !== parentId) {
      throw new Error(
        `Category name conflict for "${name}": existing slug/parent differs`,
      );
    }
    return { category: byName, created: false };
  }

  const bySlug = await prisma.category.findUnique({ where: { slug } });
  if (bySlug) {
    throw new Error(
      `Category slug conflict for "${slug}": already used by "${bySlug.name}"`,
    );
  }

  const category = await prisma.category.create({
    data: {
      name,
      slug,
      type: CategoryType.LEAF,
      parentId,
    },
  });
  return { category, created: true };
};

const randomHex = (bytes: number): string =>
  crypto.randomBytes(bytes).toString("hex");

const randomDigits = (length: number): string => {
  let result = "";
  for (let index = 0; index < length; index += 1) {
    result += crypto.randomInt(0, 10);
  }
  return result;
};

const OWNER_NAMES = [
  "Aarav Mehta",
  "Diya Kapoor",
  "Kabir Malhotra",
  "Ishita Rao",
  "Rohan Verma",
  "Ananya Iyer",
];

const CITIES = [
  { city: "Jaipur", state: "Rajasthan", district: "Jaipur", pinCode: "302001" },
  { city: "Pune", state: "Maharashtra", district: "Pune", pinCode: "411001" },
  { city: "Indore", state: "Madhya Pradesh", district: "Indore", pinCode: "452001" },
  { city: "Kochi", state: "Kerala", district: "Ernakulam", pinCode: "682001" },
  { city: "Lucknow", state: "Uttar Pradesh", district: "Lucknow", pinCode: "226001" },
];

const createStoreWithOwner = async (input: {
  name: string;
  slug: string;
  description: string;
  categories: string[];
  templateSource: {
    template: string | null;
    preset: string | null;
    editorState: string | null;
    logo: string | null;
  } | null;
}) => {
  const passwordHash = await bcrypt.hash(SELLER_PASSWORD, 12);
  const ownerName =
    OWNER_NAMES[crypto.randomInt(0, OWNER_NAMES.length)];
  const email = `${input.slug.replace(/-/g, ".")}.${randomHex(3)}@marketly.test`;
  const phone = `+9198${randomDigits(8)}`;
  const location = CITIES[crypto.randomInt(0, CITIES.length)];
  const accountNumber = `501${randomDigits(10)}`;
  const ifscCode = `HDFC000${randomDigits(4)}`;
  const panNumber = `ABCDE${randomDigits(4)}F`;
  const gstNumber = `${randomDigits(2)}ABCDE${randomDigits(4)}F1Z${randomDigits(1)}`;

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        name: ownerName,
        email,
        phone,
        password: passwordHash,
        platformRole: PlatformRole.BUYER,
        provider: Provider.LOCAL,
        isVerified: true,
        isActive: true,
      },
    });

    const application = await tx.sellerApplication.create({
      data: {
        userId: user.id,
        businessType: BusinessType.SMALL_BUSINESS,
        storeName: input.name,
        storeSlug: input.slug,
        storeDescription: input.description,
        businessEmail: email,
        businessPhone: phone,
        businessAddress: {
          fullAddress: `${randomDigits(2)} Market Road`,
          district: location.district,
          city: location.city,
          state: location.state,
          pinCode: location.pinCode,
        },
        bankDetails: {
          accountHolderName: ownerName,
          accountNumber,
          ifscCode,
        },
        extraInfo: {
          ownerName,
          businessName: input.name,
          panNumber,
          gstNumber,
        },
        verificationStatus: SellerVerificationStatus.APPROVED,
        submissionCount: 1,
        reviewedAt: new Date(),
        lastSubmissionAt: new Date(),
        currentSubmissionId: null,
      },
    });

    await tx.sellerOnboarding.create({
      data: {
        userId: user.id,
        sellerApplicationId: application.id,
        businessInfo: true,
        documents: true,
        reviewDone: true,
        reviewAccept: true,
        storeSetup: true,
        customization: true,
        completed: true,
      },
    });

    const store = await tx.store.create({
      data: {
        name: input.name,
        slug: input.slug,
        description: input.description,
        logo: input.templateSource?.logo ?? null,
        categories: input.categories,
        template: input.templateSource?.template ?? "pulse",
        preset: input.templateSource?.preset ?? null,
        editorState: input.templateSource?.editorState ?? null,
        ownerId: user.id,
        sellerApplicationId: application.id,
        members: {
          create: {
            userId: user.id,
            role: StoreRole.OWNER,
            permissions: { all: true },
          },
        },
      },
    });

    return { store, owner: user, applicationId: application.id };
  });
};

const main = async () => {
  const parentCategories = await prisma.category.findMany({
    where: { parentId: null },
    select: { id: true, name: true, slug: true },
  });
  const parentBySlug = new Map(
    parentCategories.map((category) => [category.slug, category]),
  );

  const templateSource = await prisma.store.findFirst({
    where: { editorState: { not: null } },
    select: {
      template: true,
      preset: true,
      editorState: true,
      logo: true,
    },
  });

  const datasetSlugs = new Map<string, string[]>();
  let categoriesCreated = 0;

  for (const dataset of DATASETS) {
    const parent = parentBySlug.get(dataset.parentSlug);
    if (!parent) {
      throw new Error(`Missing parent category "${dataset.parentSlug}"`);
    }

    const leafSlugs = new Set<string>();
    const categories = await datasetCategories(dataset.folder);
    for (const category of categories) {
      const result = await ensureCategory(
        category.name,
        category.slug,
        parent.id,
      );
      if (result.created) categoriesCreated += 1;
      leafSlugs.add(result.category.slug);
    }
    datasetSlugs.set(dataset.storeSlug, [
      dataset.parentSlug,
      ...[...leafSlugs].sort(),
    ]);
    console.log(
      `[categories] ${dataset.folder}: ${categories.length} leaf categories`,
    );
  }

  const existingStores = await prisma.store.findMany({
    select: { id: true, name: true, slug: true, categories: true },
  });
  const storeBySlug = new Map(
    existingStores.map((store) => [store.slug, store]),
  );

  const summary: Array<Record<string, unknown>> = [];
  for (const dataset of DATASETS) {
    const categories = datasetSlugs.get(dataset.storeSlug) ?? [];
    let store = storeBySlug.get(dataset.storeSlug);

    if (!store) {
      if (!dataset.createStore) {
        throw new Error(
          `Required existing store "${dataset.storeSlug}" (${dataset.storeName}) not found`,
        );
      }
      const created = await createStoreWithOwner({
        name: dataset.storeName,
        slug: dataset.storeSlug,
        description: dataset.storeDescription,
        categories,
        templateSource,
      });
      store = {
        id: created.store.id,
        name: created.store.name,
        slug: created.store.slug,
        categories: created.store.categories,
      };
      storeBySlug.set(created.store.slug, store);
      let vendorId: string | null = null;
      let vendorStatus: string | null = null;
      try {
        let vendorResult = await createVendorForApplication(
          created.applicationId,
          `migrate-vendor-${created.applicationId}`,
        );
        if (!vendorResult.terminal) {
          vendorResult = await waitForVendorResult(created.applicationId);
        }
        const vendorRecord = await prisma.sellerApplication.findUnique({
          where: { id: created.applicationId },
          select: { cashfreeVendorId: true, cashfreeVendorStatus: true },
        });
        vendorId = vendorRecord?.cashfreeVendorId ?? null;
        vendorStatus = vendorRecord?.cashfreeVendorStatus ?? vendorResult.status;
        console.log(
          `[vendor] ${created.store.slug} vendorId=${vendorId ?? "missing"} status=${vendorStatus ?? "unknown"}`,
        );
      } catch (error) {
        console.error(
          `[vendor] failed for ${created.store.slug}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
      summary.push({
        store: created.store.name,
        slug: created.store.slug,
        id: created.store.id,
        ownerEmail: created.owner.email,
        created: true,
        categories: categories.length,
        vendorId,
        vendorStatus,
      });
      console.log(
        `[store] created ${created.store.name} (${created.store.slug}) owner=${created.owner.email}`,
      );
    } else {
      summary.push({
        store: store.name,
        slug: store.slug,
        id: store.id,
        created: false,
        categories: categories.length,
      });
      console.log(
        `[store] existing ${store.name} (${store.slug}) id=${store.id}`,
      );
    }

    const current = store.categories ?? [];
    const same =
      current.length === categories.length &&
      current.every((value, index) => value === categories[index]);
    if (!same) {
      await prisma.store.update({
        where: { id: store.id },
        data: { categories },
      });
      console.log(
        `[store] updated categories for ${store.slug}: ${categories.length} entries`,
      );
    }
  }

  console.log(
    `\nStores/categories ready. Categories created: ${categoriesCreated}.`,
  );
  console.log(JSON.stringify(summary, null, 2));
};

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
