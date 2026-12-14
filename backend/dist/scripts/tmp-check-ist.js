import "dotenv/config";
import { getAnalyticsRevenueTrend, getAnalyticsSalesHours, } from "../src/services/dashboard.service.js";
const STORE_ID = "cmrcfnnk2000bug5qpokmx158";
async function main() {
    // Exactly what the controller builds for ?start=2026-12-13&end=2026-12-13
    const start = new Date("2026-12-13T00:00:00.000+05:30");
    const endExclusive = new Date("2026-12-14T00:00:00.000+05:30");
    const trend = await getAnalyticsRevenueTrend(STORE_ID, start, endExclusive);
    console.log("range:", trend.range);
    console.log("buckets:", trend.points.map((p) => `${p.date} ${p.label} orders=${p.orders}`));
    const hours = await getAnalyticsSalesHours(STORE_ID, start, endExclusive);
    console.log("hours:", hours.points.filter((p) => p.orders > 0).map((p) => `${p.label}h=${p.orders}`));
}
main().then(() => process.exit(0), (err) => {
    console.error(err);
    process.exit(1);
});
