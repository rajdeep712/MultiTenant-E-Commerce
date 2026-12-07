import "dotenv/config";
import pg from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/index.js";
async function testConnection() {
    console.log("🔌 Testing Neon database connection...\n");
    console.log("DATABASE_URL:", process.env.DATABASE_URL?.replace(/:[^@]+@/, ":****@") || "NOT SET");
    console.log("");
    // Step 1: Test raw pg connection
    console.log("1️⃣  Testing raw pg Pool connection...");
    const pool = new pg.Pool({
        connectionString: process.env.DATABASE_URL,
    });
    try {
        const client = await pool.connect();
        const res = await client.query("SELECT NOW() as time, current_database() as db, version() as version");
        console.log("   ✅ Raw pg connected!");
        console.log(`   📅 Server time: ${res.rows[0].time}`);
        console.log(`   🗄️  Database: ${res.rows[0].db}`);
        console.log(`   🐘 Version: ${res.rows[0].version.split(",")[0]}`);
        client.release();
    }
    catch (err) {
        console.log(`   ❌ Raw pg FAILED: ${err.message}`);
        await pool.end();
        process.exit(1);
    }
    // Step 2: Test Prisma client via adapter
    console.log("\n2️⃣  Testing Prisma Client via @prisma/adapter-pg...");
    const adapter = new PrismaPg(pool);
    const prisma = new PrismaClient({ adapter });
    try {
        // Simple raw query
        const result = await prisma.$queryRaw `SELECT NOW() as now`;
        console.log(`   ✅ Prisma connected! Server time: ${result[0].now}`);
        // Check tables
        const tables = await prisma.$queryRaw `
      SELECT table_name FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `;
        console.log(`\n3️⃣  Tables found (${tables.length}):`);
        if (tables.length === 0) {
            console.log("   ⚠️  No tables! Run: npx prisma db push");
        }
        else {
            tables.forEach((t) => console.log(`   📋 ${t.table_name}`));
        }
        // Try counting users
        try {
            const userCount = await prisma.user.count();
            console.log(`\n4️⃣  User count: ${userCount}`);
        }
        catch (e) {
            console.log(`\n4️⃣  ⚠️  User table query failed (table might not exist): ${e.message.split("\n")[0]}`);
        }
    }
    catch (err) {
        console.log(`   ❌ Prisma FAILED: ${err.message}`);
    }
    finally {
        await prisma.$disconnect();
        await pool.end();
    }
    console.log("\n✨ Done.");
}
testConnection();
