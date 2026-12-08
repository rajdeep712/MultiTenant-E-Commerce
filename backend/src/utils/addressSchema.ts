import { z } from "zod";

const phoneRegex = /^[6-9]\d{9}$/;
const pincodeRegex = /^[1-9]\d{5}$/;

const optionalPhoneSchema = z.preprocess(
  (value) =>
    typeof value === "string" && value.trim() === "" ? null : value,
  z
    .string()
    .trim()
    .regex(phoneRegex, "Enter a valid 10-digit mobile number")
    .nullable()
    .optional(),
);

const coordinateSchema = (min: number, max: number) =>
  z.preprocess(
    (value) => (value === "" || value === null ? undefined : value),
    z.coerce
      .number()
      .min(min, `Value must be at least ${min}`)
      .max(max, `Value must be at most ${max}`)
      .optional(),
  );

const addressBaseSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must contain at least 2 characters")
    .max(100, "Name cannot exceed 100 characters"),
  phone: z
    .string()
    .trim()
    .regex(phoneRegex, "Enter a valid 10-digit mobile number"),
  alternatePhone: optionalPhoneSchema,
  line1: z
    .string()
    .trim()
    .min(3, "Flat, house or building details are required")
    .max(200, "Address line cannot exceed 200 characters"),
  area: z
    .string()
    .trim()
    .min(2, "Area, sector or locality is required")
    .max(200, "Area cannot exceed 200 characters"),
  city: z
    .string()
    .trim()
    .min(2, "City is required")
    .max(100, "City cannot exceed 100 characters"),
  state: z
    .string()
    .trim()
    .min(2, "State is required")
    .max(100, "State cannot exceed 100 characters"),
  pincode: z.string().trim().regex(pincodeRegex, "Enter a valid 6-digit PIN code"),
  country: z.string().trim().max(60).optional(),
  latitude: coordinateSchema(-90, 90),
  longitude: coordinateSchema(-180, 180),
  type: z.enum(["HOME", "WORK"]).optional(),
  isDefault: z.boolean().optional(),
});

export const createAddressSchema = addressBaseSchema.extend({
  type: z.enum(["HOME", "WORK"]).default("HOME"),
});

export const updateAddressSchema = addressBaseSchema.partial();

export type CreateAddressInput = z.infer<typeof createAddressSchema>;
export type UpdateAddressInput = z.infer<typeof updateAddressSchema>;
