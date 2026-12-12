-- Remember the first seller confirmation so a confirmed order can never be
-- cancelled, even after the seller moves it back to pending with Undo.
ALTER TABLE "Order" ADD COLUMN "confirmedOnceAt" TIMESTAMP(3);
