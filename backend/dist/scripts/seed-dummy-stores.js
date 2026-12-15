import "dotenv/config";
import bcrypt from "bcrypt";
import prisma from "../src/db/prisma.js";
import { BusinessType, PlatformRole, Provider, SellerVerificationStatus, } from "../generated/prisma/client.js";
// All dummy seller accounts share this password.
const PASSWORD = "Test@1234";
const DUMMIES = [
    {
        name: "Rohit Sharma",
        email: "sharma.electronics@marketly.test",
        phone: "+919000000001",
        businessType: BusinessType.SMALL_BUSINESS,
        storeName: "Sharma Electronics",
        storeSlug: "sharma-electronics",
        storeDescription: "Your trusted destination for the latest electronics and mobile accessories.",
        address: {
            fullAddress: "12 MG Road, Near City Mall",
            district: "Jaipur",
            city: "Jaipur",
            state: "Rajasthan",
            pinCode: "302001",
        },
        bank: {
            accountHolderName: "Rohit Sharma",
            accountNumber: "50100234567890",
            ifscCode: "HDFC0001234",
        },
        extraInfo: {
            gstNumber: "08ABCDE1234F1Z5",
            ownerName: "Rohit Sharma",
            panNumber: "ABCDE1234F",
            businessName: "Sharma Electronics",
            tradeLicenseNumber: "",
        },
        categories: ["electronics", "phones-accessories"],
    },
    {
        name: "Neha Kapoor",
        email: "urban.threads@marketly.test",
        phone: "+919000000002",
        businessType: BusinessType.BRAND,
        storeName: "Urban Threads",
        storeSlug: "urban-threads",
        storeDescription: "Contemporary fashion and premium bags for the modern wardrobe.",
        address: {
            fullAddress: "45 Linking Road, Bandra West",
            district: "Mumbai Suburban",
            city: "Mumbai",
            state: "Maharashtra",
            pinCode: "400050",
        },
        bank: {
            accountHolderName: "Neha Kapoor",
            accountNumber: "99887766554433",
            ifscCode: "ICIC0005678",
        },
        extraInfo: {
            legalEntityName: "Urban Threads Apparel Pvt Ltd",
            brandName: "Urban Threads",
            panNumber: "FGHIJ5678K",
            gstNumber: "27FGHIJ5678K1Z2",
        },
        categories: ["fashion", "bags-luggage"],
    },
    {
        name: "Arjun Nair",
        email: "green.basket@marketly.test",
        phone: "+919000000003",
        businessType: BusinessType.INDIVIDUAL,
        storeName: "Green Basket Organics",
        storeSlug: "green-basket-organics",
        storeDescription: "Fresh, organic produce and wellness essentials sourced directly from farms.",
        address: {
            fullAddress: "8 Organic Farm Lane, Kothrud",
            district: "Pune",
            city: "Pune",
            state: "Maharashtra",
            pinCode: "411038",
        },
        bank: {
            accountHolderName: "Arjun Nair",
            accountNumber: "11223344556677",
            ifscCode: "SBIN0007890",
        },
        extraInfo: {
            fullLegalName: "Arjun Nair",
            panNumber: "KLMNO9012P",
        },
        categories: ["food", "health"],
    },
    {
        name: "Vikram Singh",
        email: "fitpro.sports@marketly.test",
        phone: "+919000000004",
        businessType: BusinessType.COMPANY,
        storeName: "FitPro Sports",
        storeSlug: "fitpro-sports",
        storeDescription: "High-performance sports gear and fitness equipment for every athlete.",
        address: {
            fullAddress: "90 Sector 18",
            district: "Gautam Buddh Nagar",
            city: "Noida",
            state: "Uttar Pradesh",
            pinCode: "201301",
        },
        bank: {
            accountHolderName: "FitPro Sports Pvt Ltd",
            accountNumber: "55667788990011",
            ifscCode: "UTIB0002345",
        },
        extraInfo: {
            companyLegalName: "FitPro Sports Private Limited",
            cin: "U12345UP2019PTC123456",
            panNumber: "PQRST3456U",
            gstNumber: "09PQRST3456U1Z8",
        },
        categories: ["sports", "health"],
    },
    {
        name: "Ananya Das",
        email: "paper.quill@marketly.test",
        phone: "+919000000005",
        businessType: BusinessType.SMALL_BUSINESS,
        storeName: "Paper & Quill",
        storeSlug: "paper-and-quill",
        storeDescription: "Books, stationery and office supplies for readers, writers and creators.",
        address: {
            fullAddress: "23 College Street",
            district: "Kolkata",
            city: "Kolkata",
            state: "West Bengal",
            pinCode: "700073",
        },
        bank: {
            accountHolderName: "Ananya Das",
            accountNumber: "66778899001122",
            ifscCode: "AXIS0003456",
        },
        extraInfo: {
            gstNumber: "19UVWXY7890Z1Z3",
            ownerName: "Ananya Das",
            panNumber: "UVWXY7890Z",
            businessName: "Paper & Quill",
            tradeLicenseNumber: "WB/TC/2021/4567",
        },
        categories: ["books", "stationery", "office"],
    },
];
async function main() {
    console.log("Seeding dummy stores...\n");
    const passwordHash = await bcrypt.hash(PASSWORD, 12);
    // Reuse the look of an existing, fully customized store so dummies render the same.
    const templateSource = await prisma.store.findFirst({
        where: { editorState: { not: null } },
        select: { template: true, preset: true, editorState: true, logo: true },
    });
    if (!templateSource) {
        console.log("! No customized store found to copy template from — using defaults.\n");
    }
    for (const d of DUMMIES) {
        const existingUser = await prisma.user.findUnique({
            where: { email: d.email },
        });
        if (existingUser) {
            console.log(`↷ Skipped ${d.storeName} — user ${d.email} already exists`);
            continue;
        }
        const existingSlug = await prisma.store.findUnique({
            where: { slug: d.storeSlug },
        });
        if (existingSlug) {
            console.log(`↷ Skipped ${d.storeName} — slug "${d.storeSlug}" in use`);
            continue;
        }
        await prisma.$transaction(async (tx) => {
            const user = await tx.user.create({
                data: {
                    name: d.name,
                    email: d.email,
                    phone: d.phone,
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
                    businessType: d.businessType,
                    storeName: d.storeName,
                    storeSlug: d.storeSlug,
                    storeDescription: d.storeDescription,
                    businessEmail: d.email,
                    businessPhone: d.phone,
                    businessAddress: d.address,
                    bankDetails: d.bank,
                    extraInfo: d.extraInfo,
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
                    name: d.storeName,
                    slug: d.storeSlug,
                    description: d.storeDescription,
                    logo: templateSource?.logo ?? null,
                    categories: d.categories,
                    template: templateSource?.template ?? "pulse",
                    preset: templateSource?.preset ?? null,
                    editorState: templateSource?.editorState ?? null,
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
            console.log(`✓ ${d.storeName} — ${d.email} / ${store.slug}`);
        });
    }
    const total = await prisma.store.count();
    console.log(`\nDone. Total stores in DB: ${total}`);
}
main()
    .catch((error) => {
    console.error(error);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
