// import { PrismaClient, CategoryType } from "@prisma/client";
import "dotenv/config"
import prisma from "../src/db/prisma.js"
import { CategoryType } from "../generated/prisma/client.js";
// const prisma = new PrismaClient();

const categories = {

    Electronics: [
        // "Mobiles",
        // "Laptops",
        // "Tablets",
        // "Desktop PCs",
        // "Monitors",
        // "Printers",
        // "Computer Accessories",
        // "Networking Devices",
        // "Storage Devices",
        // "Cameras",
        // "Camera Accessories",
        // "Smart Watches",
        // "Audio",
        // "Headphones & Earphones",
        // "Speakers",
        // "Televisions",
        // "Streaming Devices",
        // "Home Audio",
        // "Gaming Consoles",
        // "Gaming Accessories",
        // "Smart Home Devices",
        // "Power Banks",
        // "Chargers & Cables",
        // "Wearable Accessories",
        "Trimmers"
    ],

    // Fashion: [
    //     "Men's Clothing",
    //     "Women's Clothing",
    //     "Kids' Clothing",
    //     "Men's Footwear",
    //     "Women's Footwear",
    //     "Kids' Footwear",
    //     "Watches",
    //     "Bags & Luggage",
    //     "Wallets",
    //     "Jewellery",
    //     "Fashion Accessories",
    //     "Sunglasses",
    // ],

    // Appliances: [
    //     "Refrigerators",
    //     "Washing Machines",
    //     "Air Conditioners",
    //     "Air Coolers",
    //     "Water Purifiers",
    //     "Microwave Ovens",
    //     "Chimneys",
    //     "Induction Cooktops",
    //     "Vacuum Cleaners",
    //     "Geysers",
    //     "Fans",
    //     "Sewing Machines",
    // ],

    // "Kitchen & Dining": [
    //     "Cookware",
    //     "Bakeware",
    //     "Kitchen Tools",
    //     "Dinnerware",
    //     "Drinkware",
    //     "Food Storage",
    //     "Kitchen Storage",
    //     "Gas Stoves",
    //     "Small Kitchen Appliances",
    // ],

    // "Beauty & Personal Care": [
    //     "Makeup",
    //     "Skin Care",
    //     "Hair Care",
    //     "Grooming",
    //     "Fragrances",
    //     "Personal Hygiene",
    //     "Beauty Tools",
    // ],

    // Health: [
    //     "Vitamins & Supplements",
    //     "Medical Equipment",
    //     "Healthcare Devices",
    //     "Personal Care Appliances",
    //     "First Aid",
    // ],

    // "Sports & Fitness": [
    //     "Exercise Equipment",
    //     "Cricket",
    //     "Football",
    //     "Badminton",
    //     "Cycling",
    //     "Outdoor Sports",
    //     "Yoga",
    //     "Camping & Hiking",
    //     "Swimming",
    // ],

    // "Toys & Baby": [
    //     "Baby Care",
    //     "Baby Gear",
    //     "Toys",
    //     "Educational Toys",
    //     "Ride-ons",
    //     "School Supplies",
    // ],

    // "Musical Instruments": [
    //     "Guitars",
    //     "Keyboards",
    //     "Drums",
    //     "Wind Instruments",
    //     "Studio Equipment",
    // ],

    // "Garden & Outdoor": [
    //     "Gardening Tools",
    //     "Plants & Seeds",
    //     "Outdoor Furniture",
    //     "BBQ & Grills",
    //     "Pest Control",
    // ],

    // "Books & Stationery": [
    //     "Fiction",
    //     "Non-fiction",
    //     "Academic Books",
    //     "Competitive Exam Books",
    //     "Children's Books",
    //     "Notebooks",
    //     "Office Supplies",
    //     "Art Supplies",
    // ],
};

function slugify(text: string) {
    return text
        .toLowerCase()
        .replace(/&/g, "and")
        .replace(/\+/g, "plus")
        .replace(/'/g, "")
        .replace(/[^a-z0-9\s-]/g, "")
        .trim()
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-");
}

async function main() {
    console.log("Seeding Categories...");

    for (const [parentName, children] of Object.entries(categories)) {
        // Create parent category
        const parent = await prisma.category.upsert({
            where: {
                slug: slugify(parentName),
            },
            update: {
                name: parentName,
                type: CategoryType.GROUP,
                parentId: null,
            },
            create: {
                name: parentName,
                slug: slugify(parentName),
                type: CategoryType.GROUP,
            },
        });

        console.log(`✓ ${parent.name}`);

        // Create all child categories
        for (const childName of children) {
            await prisma.category.upsert({
                where: {
                    slug: slugify(childName),
                },
                update: {
                    name: childName,
                    type: CategoryType.LEAF,
                    parentId: parent.id,
                },
                create: {
                    name: childName,
                    slug: slugify(childName),
                    type: CategoryType.LEAF,
                    parentId: parent.id,
                },
            });

            console.log(`   └── ${childName}`);
        }
    }

    console.log("\nCategories Seeded Successfully!");
}

main()
    .catch(console.error)
    .finally(async () => {
        await prisma.$disconnect();
    });