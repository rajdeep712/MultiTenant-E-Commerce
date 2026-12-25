import "dotenv/config";
import bcrypt from "bcrypt";
import prisma from "../src/db/prisma.js";
import {
  BusinessType,
  PlatformRole,
  Provider,
  SellerVerificationStatus,
} from "../generated/prisma/client.js";

const PASSWORD = "Test@1234";

const FASHION_STORES = [
  {
    name: "Kabir Malhotra",
    email: "metro.men@marketly.test",
    phone: "+919000000101",
    businessType: BusinessType.BRAND,
    storeName: "Metro Men",
    storeSlug: "metro-men",
    storeDescription:
      "Sharp everyday fashion, footwear and accessories for the modern man.",
    address: {
      fullAddress: "31 Fashion Street, Lower Parel",
      district: "Mumbai City",
      city: "Mumbai",
      state: "Maharashtra",
      pinCode: "400013",
    },
    bank: {
      accountHolderName: "Metro Men Retail Pvt Ltd",
      accountNumber: "50200123456789",
      ifscCode: "HDFC0002345",
    },
    extraInfo: {
      legalEntityName: "Metro Men Retail Pvt Ltd",
      brandName: "Metro Men",
      panNumber: "LMNOP1234Q",
      gstNumber: "27LMNOP1234Q1Z6",
    },
    categories: [
      "mens-fashion",
      "belts-and-wallets",
      "mens-innerwear",
      "mens-fashion-accessories",
      "mens-jeans-and-trousers",
      "ethnic-wear",
      "mens-jackets-and-coats",
      "mens-sandals-and-slippers",
      "mens-shirts",
      "mens-shoes",
      "shorts",
      "mens-sunglasses",
      "mens-sweaters-and-hoodies",
      "t-shirts",
      "mens-activewear",
      "mens-watches",
    ],
    theme: {
      tagline: "MEN'S FASHION",
      heading: "Style That Moves With You.",
      description:
        "Everyday tees, sharp shirts, denim, footwear and accessories curated for the modern man.",
      heroImage:
        "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1200&h=800&fit=crop&auto=format",
      promoHeading: "The New Season Edit",
      promoText:
        "Refresh your wardrobe with easy layers, clean sneakers and everyday essentials built for repeat wear.",
      promoImage:
        "https://images.unsplash.com/photo-1445205170230-053b83016050?w=1800&h=600&fit=crop&auto=format",
      products: [
        ["Classic Plaid Shirt", "₹1,299", "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=600&h=600&fit=crop&auto=format"],
        ["Everyday Sneakers", "₹1,999", "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&h=400&fit=crop&auto=format"],
        ["Leather Weekender", "₹2,499", "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=400&h=400&fit=crop&auto=format"],
      ],
    },
  },
  {
    name: "Ananya Kapoor",
    email: "aurelia.women@marketly.test",
    phone: "+919000000102",
    businessType: BusinessType.BRAND,
    storeName: "Aurelia Women",
    storeSlug: "aurelia-women",
    storeDescription:
      "Contemporary and ethnic fashion curated for the modern woman.",
    address: {
      fullAddress: "18 Indiranagar 100 Feet Road",
      district: "Bengaluru Urban",
      city: "Bengaluru",
      state: "Karnataka",
      pinCode: "560038",
    },
    bank: {
      accountHolderName: "Aurelia Women Fashion Pvt Ltd",
      accountNumber: "50200987654321",
      ifscCode: "ICIC0002345",
    },
    extraInfo: {
      legalEntityName: "Aurelia Women Fashion Pvt Ltd",
      brandName: "Aurelia Women",
      panNumber: "QRSTU5678V",
      gstNumber: "29QRSTU5678V1Z4",
    },
    categories: [
      "womens-fashion",
      "tops-and-t-shirts",
      "dresses",
      "womens-fashion-accessories",
      "ethnic-sets",
      "kurtas-and-kurtis",
      "womens-jeans-and-trousers",
      "sarees",
      "womens-shirts",
    ],
    theme: {
      tagline: "WOMEN'S FASHION",
      heading: "Grace In Every Look.",
      description:
        "Contemporary dresses, breezy tops, kurtas, ethnic sets, sarees and accessories for every occasion.",
      heroImage:
        "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=1200&h=800&fit=crop&auto=format",
      promoHeading: "Festive & Everyday Favourites",
      promoText:
        "From handpicked ethnic sets to easy day dresses and sarees, find pieces that feel unmistakably you.",
      promoImage:
        "https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=1800&h=600&fit=crop&auto=format",
      products: [
        ["Floral Wrap Dress", "₹1,499", "https://images.unsplash.com/photo-1496747611176-843222e1e57c?w=600&h=600&fit=crop&auto=format"],
        ["Printed Ethnic Kurta", "₹999", "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?w=400&h=400&fit=crop&auto=format"],
        ["Woven Handbag", "₹1,299", "https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=400&h=400&fit=crop&auto=format"],
      ],
    },
  },
];

type FashionTheme = (typeof FASHION_STORES)[number]["theme"];

function withFashionTheme(raw: string | null, theme: FashionTheme): string | null {
  if (!raw) return null;
  try {
    const state = JSON.parse(raw) as Record<string, unknown>;
    for (const node of Object.values(state)) {
      const record = node as {
        type?: { resolvedName?: string };
        props?: Record<string, unknown>;
      } | null;
      if (!record?.props || !record.type?.resolvedName) continue;
      if (record.type.resolvedName === "PulseAnnouncementBar") {
        record.props.text = "Free shipping on orders over ₹999. Shop now →";
      }
      if (record.type.resolvedName === "PulseHero") {
        record.props.tagline = theme.tagline;
        record.props.heading = theme.heading;
        record.props.description = theme.description;
        record.props.heroImage = theme.heroImage;
        const [first, second, third] = theme.products;
        record.props.product1Name = first[0];
        record.props.product1Price = first[1];
        record.props.product1Image = first[2];
        record.props.product2Name = second[0];
        record.props.product2Price = second[1];
        record.props.product2Image = second[2];
        record.props.product3Name = third[0];
        record.props.product3Price = third[1];
        record.props.product3Image = third[2];
      }
      if (record.type.resolvedName === "PulsePromoBanner") {
        record.props.heading = theme.promoHeading;
        record.props.text = theme.promoText;
        record.props.bannerImage = theme.promoImage;
      }
    }
    return JSON.stringify(state);
  } catch {
    return raw;
  }
}

async function main() {
  const passwordHash = await bcrypt.hash(PASSWORD, 12);
  const templateSource = await prisma.store.findFirst({
    where: { editorState: { not: null } },
    select: { template: true, preset: true, editorState: true, logo: true },
  });

  for (const entry of FASHION_STORES) {
    const existingUser = await prisma.user.findUnique({
      where: { email: entry.email },
    });
    if (existingUser) {
      console.log(`Skipped ${entry.storeName}: user ${entry.email} already exists`);
      continue;
    }

    const existingSlug = await prisma.store.findUnique({
      where: { slug: entry.storeSlug },
    });
    if (existingSlug) {
      console.log(`Skipped ${entry.storeName}: slug ${entry.storeSlug} already exists`);
      continue;
    }

    await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: entry.name,
          email: entry.email,
          phone: entry.phone,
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
          businessType: entry.businessType,
          storeName: entry.storeName,
          storeSlug: entry.storeSlug,
          storeDescription: entry.storeDescription,
          businessEmail: entry.email,
          businessPhone: entry.phone,
          businessAddress: entry.address,
          bankDetails: entry.bank,
          extraInfo: entry.extraInfo,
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

      await tx.store.create({
        data: {
          name: entry.storeName,
          slug: entry.storeSlug,
          description: entry.storeDescription,
          logo: templateSource?.logo ?? null,
          categories: entry.categories,
          template: templateSource?.template ?? "pulse",
          preset: templateSource?.preset ?? null,
          editorState: withFashionTheme(
            templateSource?.editorState ?? null,
            entry.theme,
          ),
          ownerId: user.id,
          sellerApplicationId: application.id,
          members: {
            create: {
              userId: user.id,
              role: "OWNER",
              permissions: { all: true },
            },
          },
        },
      });
    });

    console.log(`Created ${entry.storeName}: ${entry.email} / ${PASSWORD}`);
  }

  console.log(`Total stores in DB: ${await prisma.store.count()}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
