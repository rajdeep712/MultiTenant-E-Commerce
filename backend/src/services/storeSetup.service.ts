import prisma from "../db/prisma.js";
import { uploadImage } from "../utils/cloudinary/uploadImage.js";
import { invalidateStore } from "./catalog-cache.service.js";
import { invalidateAnalyticsVerifiedAt } from "./analytics-window.service.js";
import { successResponse, errorResponse } from "../utils/apiResponse.js";
import { STORE_CATEGORIES } from "../constants/storeCategories.js";
import { processLogo } from "../utils/processLogo.js";
import axios from "axios";

export const getStoreCategories = async () => {
  return successResponse("Store categories fetched.", STORE_CATEGORIES);
};

export const proceedToStoreSetup = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      sellerApplication: true,
      sellerOnboarding: true,
    },
  });

  if (!user || !user.sellerApplication || !user.sellerOnboarding) {
    return errorResponse("Seller application not found.", "NOT_FOUND", 401);
  }

  await prisma.sellerOnboarding.update({
    where: { id: user.sellerOnboarding.id },
    data: { reviewAccept: true },
  });

  return successResponse("Proceed to store setup.", {
    storeName: user.sellerApplication.storeName,
    storeSlug: user.sellerApplication.storeSlug,
    storeDescription: user.sellerApplication.storeDescription,
  });
};

export const generateLogos = async (
  storeName: string,
  categories?: string[],
  description?: string,
) => {
  const categoryText = categories && categories.length > 0
    ? `The store sells: ${categories.join(", ")}.`
    : "";

  const variations = [
    `Create a premium horizontal logo for an ecommerce brand named "${storeName}".

      ${categoryText}
      Store description:
      ${description || "Not provided"}

      Requirements:
      - The store name "${storeName}" must be clearly readable and be the main focus.
      - Place a clean, memorable icon to the LEFT of the text.
      - The overall logo must have a 4:1 aspect ratio (wide horizontal rectangle), suitable for a website navbar.
      - Modern SaaS branding style similar to Shopify, Stripe, Notion or Vercel.
      - Flat vector design.
      - Clean typography.
      - Minimal color palette.
      - No gradients.
      - No mockups.
      - No shadows.
      - No background elements.
      - Centered composition.
      - High contrast.
      - Pure white background.`,


    `Design a clean horizontal brand logo for "${storeName}".

    ${categoryText}
    Store description:
    ${description || "Not provided"}

    Requirements:
    - Include a simple geometric icon inspired by the business category.
    - Place the icon on the left and the brand name on the right.
    - The store name must be large, readable and professionally typeset.
    - Use bold modern sans-serif typography.
    - 4:1 aspect ratio layout optimized for website headers and footers.
    - Flat vector illustration.
    - Minimalistic.
    - Pure white background.
    - No 3D effects.
    - No decorative shapes.
    - No watermark.
    - No extra text.
    - Professional startup branding style.`,


    `Create a premium ecommerce brand identity logo for "${storeName}".

    ${categoryText}
    Store description:
    ${description || "Not provided"}

    Design requirements:
    - The logo should consist of a distinctive minimal icon and the full store name.
    - The icon should appear to the left of the text.
    - The logo must have a 4:1 aspect ratio, horizontal, clean and balanced for a website navigation bar.
    - Make the typography elegant, modern and highly readable.
    - Use a flat vector style with crisp edges.
    - Avoid circles surrounding the icon unless necessary.
    - Avoid badges, emblems, labels or business card mockups.
    - No background graphics.
    - No perspective.
    - Pure white background.
    - Looks like a real technology or ecommerce company logo.`,
  ];

  const results = await Promise.all(
    variations.map(async (prompt) => {
      try {
        const res = await axios.post(
          "https://red-credit-6613.rajdeeppa53.workers.dev",
          {
            prompt,
          },
          {
            headers: {
              Authorization: `Bearer ${process.env.CLOUDFLARE_API_KEY}`,
              "Content-Type": "application/json",
            },
            responseType: "arraybuffer",
          }
        );
  
        const base64 = Buffer.from(res.data).toString("base64");
  
        return `data:image/png;base64,${base64}`;
      } catch (error) {
        console.error(error);
        return "";
      }
    })
  );

  const validImages = results.filter(Boolean);

  if (validImages.length === 0) {
    return errorResponse(
      "Failed to generate logos. Please try uploading instead.",
      "GENERATION_FAILED",
      500,
    );
  }

  return successResponse("Logos generated.", validImages);
};

export const setupStore = async (
  userId: string,
  logoBuffer: Buffer,
  categories: string[],
) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      sellerApplication: {
        include: {
          currentSubmission: {
            select: { status: true, processedAt: true },
          },
        },
      },
      sellerOnboarding: true,
    },
  });

  if (!user || !user.sellerApplication || !user.sellerOnboarding) {
    return errorResponse("Seller application not found.", "NOT_FOUND", 404);
  }

  const app = user.sellerApplication;
  const approvedAt =
    app.verificationStatus === "APPROVED"
      ? (app.currentSubmission?.processedAt ?? app.reviewedAt)
      : null;

  if (app.verificationStatus === "APPROVED" && !approvedAt) {
    return errorResponse(
      "Store approval timestamp is missing. Please contact support.",
      "VERIFICATION_TIME_UNAVAILABLE",
      409,
    );
  }

  const logoResult = await uploadImage(logoBuffer, "store-logos");

  const [store] = await prisma.$transaction([
    prisma.store.create({
      data: {
        name: app.storeName!,
        slug: app.storeSlug!,
        description: app.storeDescription,
        logo: logoResult.url,
        banner: null,
        categories,
        ownerId: userId,
        sellerApplicationId: app.id,
        verifiedAt: approvedAt,
        members: {
          create: {
            userId,
            role: "OWNER",
            permissions: {"all": true},
          },
        },
      },
    }),
  
    prisma.sellerOnboarding.update({
      where: { id: user.sellerOnboarding.id },
      data: { storeSetup: true },
    }),
  ]);

  await invalidateStore({ storeId: store.id, slug: store.slug });
  await invalidateAnalyticsVerifiedAt(store.id);

  return successResponse("Store created successfully.", {
    storeId: store.id,
    storeName: store.name,
    storeSlug: store.slug,
    logo: store.logo,
  });
};

export const saveStoreCustomization = async (
  userId: string,
  data: { template: string; preset: string; editorState: string },
) => {
  // Resolve store via onboarding chain — no frontend identifier trusted
  const onboarding = await prisma.sellerOnboarding.findUnique({
    where: { userId },
    include: {
      user: {
        include: {
          sellerApplication: { select: { storeSlug: true } },
        },
      },
    },
  });

  const storeSlug = onboarding?.user?.sellerApplication?.storeSlug;
  if (!storeSlug) {
    return errorResponse("Onboarding or store application not found.", "ONBOARDING_NOT_FOUND", 404);
  }

  const store = await prisma.store.findFirst({
    where: { slug: storeSlug, ownerId: userId },
  });

  if (!store) {
    return errorResponse("Store not found.", "STORE_NOT_FOUND", 401);
  }

  await prisma.store.update({
    where: { id: store.id },
    data: {
      template: data.template,
      preset: data.preset,
      editorState: data.editorState,
    },
  });

  await invalidateStore({ storeId: store.id, slug: store.slug });

  // Set customization + completed flags on first save only
  if (!onboarding.customization) {
    await prisma.sellerOnboarding.update({
      where: { userId },
      data: { customization: true, completed: true },
    });
  }

  return successResponse("Customization saved successfully.", {
    storeId: store.id,
    template: data.template,
    preset: data.preset,
  });
};
