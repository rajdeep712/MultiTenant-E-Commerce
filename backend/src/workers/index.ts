import "dotenv/config";
import "./documentVerification.worker.js";
import "./vendorCreation.worker.js";
import "./cashfreeWebhook.worker.js";
import "./checkout-stock-hold.worker.js";
import "./settlement.worker.js";
import "./acceptanceSla.worker.js";
import "./storeRating.worker.js";
import "./productImport.worker.js";
import "./searchSync.worker.js";
import "./cartSync.worker.js";
import { scheduleSettlementSweep } from "../jobs/settlement.job.js";

void scheduleSettlementSweep().catch((error) => {
  console.error("Could not schedule settlement sweep:", error);
});

console.log(
  "Document verification, vendor creation, Cashfree webhook, checkout holds, settlement, order acceptance SLA, store rating, product import, search sync and cart sync workers started",
);
