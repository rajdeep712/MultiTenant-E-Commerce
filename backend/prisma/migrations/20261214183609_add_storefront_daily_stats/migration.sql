-- AlterTable
ALTER TABLE "StoreDailyStat" ADD COLUMN     "storefrontPageViews" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "storefrontVisitors" INTEGER NOT NULL DEFAULT 0;
