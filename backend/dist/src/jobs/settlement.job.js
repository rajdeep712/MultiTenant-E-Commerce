import { settlementQueue } from "../queues/settlement.queue.js";
import { settleEligibleSettlements, } from "../services/settlement.service.js";
/**
 * Daily simulated settlement sweep at 11:00 AM India time. No Cashfree
 * on-demand settlement/payout API is called.
 */
export const SETTLEMENT_SWEEP_CRON = "0 11 * * *";
export const SETTLEMENT_SWEEP_TIMEZONE = "Asia/Kolkata";
export async function scheduleSettlementSweep() {
    // Remove any previously scheduled hourly sweep so an old repeat definition
    // cannot keep running alongside the new daily 11:00 schedule.
    const existing = await settlementQueue.getRepeatableJobs();
    await Promise.all(existing
        .filter((job) => job.name === "settlement-sweep")
        .map((job) => settlementQueue.removeRepeatableByKey(job.key)));
    const data = { triggeredAt: new Date().toISOString() };
    return settlementQueue.add("settlement-sweep", data, {
        repeat: {
            pattern: SETTLEMENT_SWEEP_CRON,
            tz: SETTLEMENT_SWEEP_TIMEZONE,
        },
    });
}
/** Same logic as the cron, exposed for the global-admin on-demand trigger. */
export async function runSettlementSweepNow() {
    return settleEligibleSettlements();
}
