import { z } from "zod";

const floorToMinute = (date: Date) =>
  new Date(Math.floor(date.getTime() / 60000) * 60000);

const optionalDate = z
  .union([z.string(), z.null()])
  .optional()
  .refine(
    (value) => !value || !Number.isNaN(new Date(value).getTime()),
    "Enter a valid date and time.",
  )
  .transform((value) => (value ? new Date(value) : null));

const couponBaseSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Coupon name is required.")
    .max(120, "Coupon name cannot exceed 120 characters."),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(2, "Coupon code must be at least 2 characters.")
    .max(30, "Coupon code cannot exceed 30 characters.")
    .regex(
      /^[A-Z0-9][A-Z0-9_-]*$/,
      "Use only letters, numbers, hyphens, and underscores.",
    ),
  description: z
    .string()
    .trim()
    .max(500, "Description cannot exceed 500 characters.")
    .optional()
    .default(""),
  discountType: z.enum(["PERCENTAGE", "FIXED"]),
  discountValue: z
    .number()
    .positive("Discount must be greater than zero.")
    .max(99999999, "Discount is too large."),
  maxDiscountAmount: z
    .number()
    .positive("Maximum discount must be greater than zero.")
    .max(99999999, "Maximum discount is too large.")
    .nullable()
    .optional(),
  scope: z.enum(["ALL", "CATEGORIES", "VARIANTS"]),
  categoryIds: z
    .array(z.string().min(1))
    .max(50, "Select up to 50 categories.")
    .optional()
    .default([]),
  variantIds: z
    .array(z.string().min(1))
    .max(100, "Select up to 100 product variants.")
    .optional()
    .default([]),
  startsAt: optionalDate,
  endsAt: optionalDate,
});

type CouponFormData = z.infer<typeof couponBaseSchema>;

const validateCoupon = (
  data: CouponFormData,
  ctx: z.RefinementCtx,
  rejectPastDates: boolean,
) => {
  if (data.discountType === "PERCENTAGE" && data.discountValue > 100) {
    ctx.addIssue({
      code: "custom",
      path: ["discountValue"],
      message: "Percentage discount cannot exceed 100%.",
    });
  }

  if (data.discountType === "FIXED" && data.maxDiscountAmount != null) {
    ctx.addIssue({
      code: "custom",
      path: ["maxDiscountAmount"],
      message: "Maximum discount applies only to percentage coupons.",
    });
  }

  if (rejectPastDates) {
    const now = floorToMinute(new Date());
    if (
      data.startsAt &&
      floorToMinute(data.startsAt).getTime() < now.getTime()
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["startsAt"],
        message: "Start date and time cannot be in the past.",
      });
    }

    if (data.endsAt && floorToMinute(data.endsAt).getTime() < now.getTime()) {
      ctx.addIssue({
        code: "custom",
        path: ["endsAt"],
        message: "End date and time cannot be in the past.",
      });
    }
  }

  if (
    data.startsAt &&
    data.endsAt &&
    data.endsAt.getTime() <= data.startsAt.getTime()
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["endsAt"],
      message: "End date must be after the start date.",
    });
  }

  if (data.scope === "CATEGORIES" && data.categoryIds.length === 0) {
    ctx.addIssue({
      code: "custom",
      path: ["categoryIds"],
      message: "Select at least one category.",
    });
  }

  if (data.scope === "VARIANTS" && data.variantIds.length === 0) {
    ctx.addIssue({
      code: "custom",
      path: ["variantIds"],
      message: "Select at least one product variant.",
    });
  }
};

export const createCouponSchema = couponBaseSchema.superRefine((data, ctx) =>
  validateCoupon(data, ctx, true),
);

export const updateCouponSchema = couponBaseSchema.superRefine((data, ctx) =>
  validateCoupon(data, ctx, false),
);

export const updateCouponStatusSchema = z.object({
  isActive: z.boolean(),
});
