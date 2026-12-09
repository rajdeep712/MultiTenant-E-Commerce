import { Request, Response } from "express";

import { runSettlementSweepNow } from "../jobs/settlement.job.js";
import { successResponse } from "../utils/apiResponse.js";

/**
 * On-demand trigger for the same sweep the 11:00 IST cron runs. Exposed for
 * the global admin panel; no Cashfree payout/on-demand settlement API is used.
 */
export const runSettlementSweepController = async (
  _req: Request,
  res: Response,
) => {
  const result = await runSettlementSweepNow();
  return res
    .status(200)
    .json(successResponse("Settlement sweep completed.", result));
};
