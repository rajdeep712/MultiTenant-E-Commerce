-- Who cancelled the order: "BUYER" or "SELLER".
ALTER TABLE "Order" ADD COLUMN "cancelledBy" TEXT;
