import { z } from "zod";
import { AppError } from "../utils/appError.js";

const serviceSchema = z.enum(["standard", "express"]);
const paise = z.number().int().nonnegative();
const date = z.string().datetime();
const rateSchema = z.object({
  service: serviceSchema,
  amountPaise: paise,
  distanceKm: z.number().finite().nonnegative(),
  promiseAt: date,
  priceBreakdown: z.object({
    basePaise: paise,
    distanceSurchargePaise: paise,
    weightSurchargePaise: paise,
  }),
  deliveryEstimate: z.object({ earliestAt: date, latestAt: date }),
}).refine((rate) =>
  Object.values(rate.priceBreakdown).reduce((total, value) => total + value, 0) === rate.amountPaise &&
  rate.deliveryEstimate.latestAt === rate.promiseAt &&
  Date.parse(rate.deliveryEstimate.earliestAt) <= Date.parse(rate.promiseAt),
);

const quoteSchema = z.object({
  chargeableGrams: z.number().int().positive(),
  rates: z.array(rateSchema),
  unavailableServices: z.array(z.object({
    service: serviceSchema,
    code: z.string(),
    message: z.string(),
  })).default([]),
});

export type ShippingService = z.infer<typeof serviceSchema>;
export type ShippingOption = z.infer<typeof rateSchema>;
export type ShippingSnapshot = ShippingOption & {
  originPin: string;
  destinationPin: string;
  weightGrams: number;
  chargeableGrams: number;
};

export async function getSimulatorRates(input: {
  originPin: string;
  destinationPin: string;
  weightGrams: number;
}) {
  const baseUrl = process.env.SHIPPING_SIMULATOR_URL;
  const token = process.env.SHIPPING_SIMULATOR_API_TOKEN;
  if (!baseUrl || !token) {
    throw new AppError("Delivery rates are temporarily unavailable. Please retry.", "SHIPPING_UNAVAILABLE", 503);
  }

  let result: z.SafeParseReturnType<unknown, z.infer<typeof quoteSchema>>;
  try {
    const response = await fetch(new URL("/api/quotes", baseUrl), {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(input),
      signal: AbortSignal.timeout(12_000),
      redirect: "error",
    });
    if (response.status === 422) {
      await response.body?.cancel();
      throw new AppError("Delivery is unavailable for this address and parcel.", "SHIPPING_NOT_SERVICEABLE", 422);
    }
    if (!response.ok) {
      await response.body?.cancel();
      throw new Error("Shipping simulator request failed");
    }
    result = quoteSchema.safeParse(await response.json());
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError("Delivery rates are temporarily unavailable. Please retry.", "SHIPPING_UNAVAILABLE", 503);
  }
  if (!result.success) {
    throw new AppError("Delivery rates are temporarily unavailable. Please retry.", "SHIPPING_UNAVAILABLE", 503);
  }
  return result.data;
}
