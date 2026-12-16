"use client";

import { useEffect, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { History, Loader2, Save, TicketPercent } from "lucide-react";
import { toast } from "sonner";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CouponDateTimePicker } from "./coupon-date-time-picker";
import {
  CouponCategoryPicker,
  CouponVariantPicker,
} from "./coupon-target-picker";
import { api } from "@/lib/api";
import { useDashboard } from "@/stores/dashboard-store";
import { cn } from "@/lib/utils";
import type {
  CouponDiscountType,
  CouponScope,
  CouponTargetCategory,
  CouponTargetVariant,
} from "@/lib/dashboard-types";

interface CouponFormSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => void;
}

interface CouponFormState {
  name: string;
  code: string;
  description: string;
  discountType: CouponDiscountType;
  discountValue: string;
  maxDiscountAmount: string;
  scope: CouponScope;
  categories: CouponTargetCategory[];
  variants: CouponTargetVariant[];
  startsAt: Date | null;
  endsAt: Date | null;
}

const initialForm = (): CouponFormState => ({
  name: "",
  code: "",
  description: "",
  discountType: "PERCENTAGE",
  discountValue: "10",
  maxDiscountAmount: "",
  scope: "ALL",
  categories: [],
  variants: [],
  startsAt: null,
  endsAt: null,
});

const SCOPES: { value: CouponScope; label: string }[] = [
  { value: "ALL", label: "All products" },
  { value: "CATEGORIES", label: "Categories" },
  { value: "VARIANTS", label: "Variants" },
];

const DISCOUNT_TYPES: { value: CouponDiscountType; label: string }[] = [
  { value: "PERCENTAGE", label: "Percentage" },
  { value: "FIXED", label: "Fixed amount" },
];

const COUPON_DRAFT_PREFIX = "marketly.dashboard.coupon-draft.v1";
const COUPON_DRAFT_VERSION = 1;

const draftKey = (storeId: string) => `${COUPON_DRAFT_PREFIX}:${storeId}`;

const floorToMinute = (date: Date) =>
  new Date(Math.floor(date.getTime() / 60000) * 60000);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const readDate = (value: unknown) => {
  if (typeof value !== "string") return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const readCategory = (value: unknown): CouponTargetCategory | null => {
  if (!isRecord(value)) return null;
  const { id, name, type, parentName } = value;
  if (typeof id !== "string" || typeof name !== "string") return null;
  if (type !== "GROUP" && type !== "LEAF") return null;
  return {
    id,
    name,
    type,
    parentName: typeof parentName === "string" ? parentName : null,
  };
};

const readVariant = (value: unknown): CouponTargetVariant | null => {
  if (!isRecord(value)) return null;
  const {
    id,
    name,
    sku,
    variantValue,
    price,
    stock,
    image,
    productGroupId,
    productTitle,
    productSlug,
  } = value;
  if (
    typeof id !== "string" ||
    typeof name !== "string" ||
    typeof sku !== "string" ||
    typeof price !== "number" ||
    !Number.isFinite(price) ||
    typeof stock !== "number" ||
    !Number.isFinite(stock) ||
    typeof productGroupId !== "string" ||
    typeof productTitle !== "string" ||
    typeof productSlug !== "string"
  ) {
    return null;
  }
  return {
    id,
    name,
    sku,
    variantValue: typeof variantValue === "string" ? variantValue : null,
    price,
    stock,
    image: typeof image === "string" ? image : null,
    productGroupId,
    productTitle,
    productSlug,
  };
};

const hasDraftContent = (form: CouponFormState) => {
  const empty = initialForm();
  return (
    form.name.trim().length > 0 ||
    form.code.trim().length > 0 ||
    form.description.trim().length > 0 ||
    form.discountType !== empty.discountType ||
    form.discountValue !== empty.discountValue ||
    form.maxDiscountAmount !== empty.maxDiscountAmount ||
    form.scope !== empty.scope ||
    form.categories.length > 0 ||
    form.variants.length > 0 ||
    Boolean(form.startsAt) ||
    Boolean(form.endsAt)
  );
};

const readDraft = (storeId: string): CouponFormState | null => {
  try {
    const raw = window.localStorage.getItem(draftKey(storeId));
    if (!raw) return null;

    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed) || parsed.version !== COUPON_DRAFT_VERSION) {
      return null;
    }

    const empty = initialForm();
    const scope: CouponScope =
      parsed.scope === "CATEGORIES" || parsed.scope === "VARIANTS"
        ? parsed.scope
        : "ALL";
    const discountType: CouponDiscountType =
      parsed.discountType === "FIXED" ? "FIXED" : "PERCENTAGE";

    return {
      name:
        typeof parsed.name === "string"
          ? parsed.name.slice(0, 120)
          : empty.name,
      code:
        typeof parsed.code === "string"
          ? parsed.code
              .toUpperCase()
              .replace(/[^A-Z0-9_-]/g, "")
              .slice(0, 30)
          : empty.code,
      description:
        typeof parsed.description === "string"
          ? parsed.description.slice(0, 500)
          : empty.description,
      discountType,
      discountValue:
        typeof parsed.discountValue === "string"
          ? parsed.discountValue
          : empty.discountValue,
      maxDiscountAmount:
        typeof parsed.maxDiscountAmount === "string"
          ? parsed.maxDiscountAmount
          : empty.maxDiscountAmount,
      scope,
      categories: Array.isArray(parsed.categories)
        ? parsed.categories
            .map(readCategory)
            .filter((item): item is CouponTargetCategory => Boolean(item))
            .slice(0, 50)
        : [],
      variants: Array.isArray(parsed.variants)
        ? parsed.variants
            .map(readVariant)
            .filter((item): item is CouponTargetVariant => Boolean(item))
            .slice(0, 100)
        : [],
      startsAt: readDate(parsed.startsAt),
      endsAt: readDate(parsed.endsAt),
    };
  } catch {
    return null;
  }
};

const writeDraft = (storeId: string, form: CouponFormState) => {
  try {
    window.localStorage.setItem(
      draftKey(storeId),
      JSON.stringify({
        version: COUPON_DRAFT_VERSION,
        ...form,
        startsAt: form.startsAt?.toISOString() ?? null,
        endsAt: form.endsAt?.toISOString() ?? null,
      }),
    );
  } catch {
    return;
  }
};

const clearDraft = (storeId: string) => {
  try {
    window.localStorage.removeItem(draftKey(storeId));
  } catch {
    return;
  }
};

function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor} className="text-xs">
        {label}
      </Label>
      {children}
      {error ? (
        <p className="text-[11px] text-destructive">{error}</p>
      ) : hint ? (
        <p className="text-[10px] text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

export function CouponFormSheet({
  open,
  onOpenChange,
  onCreated,
}: CouponFormSheetProps) {
  const activeStore = useDashboard((state) => state.activeStore);
  const [form, setForm] = useState<CouponFormState>(initialForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [mountedScopes, setMountedScopes] = useState<CouponScope[]>(["ALL"]);
  const [draftRestored, setDraftRestored] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [draftStoreId, setDraftStoreId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setHydrated(false);
      setDraftStoreId(null);
      return;
    }

    const stored = activeStore ? readDraft(activeStore) : null;
    const next = stored ?? initialForm();
    setForm(next);
    setMountedScopes([next.scope]);
    setErrors({});
    setSubmitting(false);
    setDraftRestored(Boolean(stored));
    setDraftStoreId(activeStore || null);
    setHydrated(true);
  }, [activeStore, open]);

  useEffect(() => {
    if (
      !open ||
      !activeStore ||
      !hydrated ||
      draftStoreId !== activeStore
    ) {
      return;
    }

    if (hasDraftContent(form)) {
      writeDraft(activeStore, form);
    } else {
      clearDraft(activeStore);
    }
  }, [activeStore, draftStoreId, form, hydrated, open]);

  const update = (patch: Partial<CouponFormState>) =>
    setForm((current) => ({ ...current, ...patch }));

  const selectScope = (scope: CouponScope) => {
    update({ scope });
    setMountedScopes((current) =>
      current.includes(scope) ? current : [...current, scope],
    );
  };

  const discardDraft = () => {
    if (activeStore) clearDraft(activeStore);
    setForm(initialForm());
    setMountedScopes(["ALL"]);
    setErrors({});
    setDraftRestored(false);
  };

  const validate = () => {
    const next: Record<string, string> = {};
    const code = form.code.trim();
    const discount = Number(form.discountValue);
    const maxDiscount = Number(form.maxDiscountAmount);

    if (!form.name.trim()) next.name = "Coupon name is required.";
    if (form.name.trim().length > 120) {
      next.name = "Coupon name cannot exceed 120 characters.";
    }
    if (!code) {
      next.code = "Coupon code is required.";
    } else if (!/^[A-Z0-9][A-Z0-9_-]*$/.test(code)) {
      next.code = "Use only letters, numbers, hyphens, and underscores.";
    } else if (code.length < 2 || code.length > 30) {
      next.code = "Coupon code must be 2 to 30 characters.";
    }
    if (!form.discountValue.trim() || !Number.isFinite(discount)) {
      next.discountValue = "Enter a valid discount.";
    } else if (discount <= 0) {
      next.discountValue = "Discount must be greater than zero.";
    } else if (form.discountType === "PERCENTAGE" && discount > 100) {
      next.discountValue = "Percentage discount cannot exceed 100%.";
    }
    if (form.discountType === "PERCENTAGE" && form.maxDiscountAmount.trim()) {
      if (!Number.isFinite(maxDiscount)) {
        next.maxDiscountAmount = "Enter a valid maximum discount.";
      } else if (maxDiscount <= 0) {
        next.maxDiscountAmount = "Maximum discount must be greater than zero.";
      } else if (maxDiscount > 99999999) {
        next.maxDiscountAmount = "Maximum discount is too large.";
      }
    }
    if (form.scope === "CATEGORIES" && form.categories.length === 0) {
      next.categories = "Select at least one category.";
    }
    if (form.scope === "VARIANTS" && form.variants.length === 0) {
      next.variants = "Select at least one product variant.";
    }

    const now = floorToMinute(new Date());
    if (
      form.startsAt &&
      floorToMinute(form.startsAt).getTime() < now.getTime()
    ) {
      next.startsAt = "Start date and time cannot be in the past.";
    }
    if (form.endsAt && floorToMinute(form.endsAt).getTime() < now.getTime()) {
      next.endsAt = "End date and time cannot be in the past.";
    }
    if (
      form.startsAt &&
      form.endsAt &&
      form.endsAt.getTime() <= form.startsAt.getTime()
    ) {
      next.endsAt = "End date must be after the start date.";
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting || !validate()) return;

    setSubmitting(true);
    setErrors({});

    try {
      await api.post("/dashboard/coupons", {
        name: form.name.trim(),
        code: form.code.trim(),
        description: form.description.trim(),
        discountType: form.discountType,
        discountValue: Number(form.discountValue),
        maxDiscountAmount:
          form.discountType === "PERCENTAGE" &&
          form.maxDiscountAmount.trim()
            ? Number(form.maxDiscountAmount)
            : null,
        scope: form.scope,
        categoryIds:
          form.scope === "CATEGORIES"
            ? form.categories.map((category) => category.id)
            : [],
        variantIds:
          form.scope === "VARIANTS"
            ? form.variants.map((variant) => variant.id)
            : [],
        startsAt: form.startsAt?.toISOString() ?? null,
        endsAt: form.endsAt?.toISOString() ?? null,
      });

      const storeId = draftStoreId || activeStore || null;
      if (storeId) clearDraft(storeId);
      setHydrated(false);
      setDraftStoreId(null);
      setDraftRestored(false);
      toast.success("Coupon created.");
      onCreated();
      onOpenChange(false);
    } catch (error) {
      const response = (
        error as {
          response?: {
            data?: {
              message?: string;
              data?: { errors?: Record<string, string> };
            };
          };
        }
      ).response?.data;
      const serverErrors = { ...(response?.data?.errors ?? {}) };
      if (serverErrors.categoryIds) {
        serverErrors.categories = serverErrors.categoryIds;
      }
      if (serverErrors.variantIds) {
        serverErrors.variants = serverErrors.variantIds;
      }
      setErrors({
        ...serverErrors,
        form: response?.message ?? "Could not create this coupon.",
      });
      toast.error(response?.message ?? "Could not create this coupon.");
    } finally {
      setSubmitting(false);
    }
  };

  const endMinimum = form.startsAt
    ? new Date(form.startsAt.getTime() + 60_000)
    : undefined;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-hidden p-0 sm:max-w-[42rem]">
        <form
          onSubmit={submit}
          className="flex min-h-0 flex-1 flex-col gap-0"
        >
          <SheetHeader className="border-b border-border">
            <SheetTitle className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted">
                <TicketPercent className="h-4 w-4" />
              </span>
              Create coupon
            </SheetTitle>
            <SheetDescription>
              Set the offer, choose what it applies to, and optionally add a
              validity window. Unsaved progress stays on this device until the
              coupon is created.
            </SheetDescription>
          </SheetHeader>

          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4">
            {errors.form && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {errors.form}
              </div>
            )}

            {draftRestored && (
              <div className="flex items-start gap-2 rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-xs text-sky-700 dark:text-sky-300">
                <History className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <p className="flex-1">
                  Unsaved draft restored. Your progress is saved locally until
                  you create this coupon.
                </p>
                <button
                  type="button"
                  onClick={discardDraft}
                  className="text-[10px] font-semibold text-sky-700 underline underline-offset-2 hover:text-sky-900 dark:text-sky-300 dark:hover:text-sky-100"
                >
                  Discard
                </button>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Coupon name" htmlFor="coupon-name" error={errors.name}>
                <Input
                  id="coupon-name"
                  value={form.name}
                  onChange={(event) => update({ name: event.target.value })}
                  placeholder="Summer sale"
                  maxLength={120}
                  aria-invalid={Boolean(errors.name)}
                />
              </Field>
              <Field
                label="Coupon code"
                htmlFor="coupon-code"
                error={errors.code}
                hint="Customers enter this code at checkout."
              >
                <Input
                  id="coupon-code"
                  value={form.code}
                  onChange={(event) =>
                    update({
                      code: event.target.value
                        .toUpperCase()
                        .replace(/[^A-Z0-9_-]/g, "")
                        .slice(0, 30),
                    })
                  }
                  placeholder="SAVE20"
                  maxLength={30}
                  aria-invalid={Boolean(errors.code)}
                />
              </Field>
            </div>

            <Field
              label="Description"
              htmlFor="coupon-description"
              hint="Optional. Shown only in your dashboard."
            >
              <Textarea
                id="coupon-description"
                value={form.description}
                onChange={(event) =>
                  update({ description: event.target.value })
                }
                placeholder="20% off all summer products"
                rows={3}
                maxLength={500}
              />
            </Field>

            <div className="space-y-1.5">
              <Label className="text-xs">Discount</Label>
              <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
                <Select
                  value={form.discountType}
                  onValueChange={(value) => {
                    if (value) update({ discountType: value });
                  }}
                  items={DISCOUNT_TYPES}
                  modal={false}
                >
                  <SelectTrigger aria-label="Discount type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DISCOUNT_TYPES.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="relative">
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.discountValue}
                    onChange={(event) =>
                      update({ discountValue: event.target.value })
                    }
                    className="h-9 pr-12"
                    aria-invalid={Boolean(errors.discountValue)}
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                    {form.discountType === "PERCENTAGE" ? "%" : "INR"}
                  </span>
                </div>
              </div>
              {errors.discountValue && (
                <p className="text-[11px] text-destructive">
                  {errors.discountValue}
                </p>
              )}
            </div>

            {form.discountType === "PERCENTAGE" && (
              <Field
                label="Discount up to"
                htmlFor="coupon-max-discount"
                error={errors.maxDiscountAmount}
                hint="Optional. Cap the total discount this coupon can give. Leave empty for no cap."
              >
                <div className="relative">
                  <Input
                    id="coupon-max-discount"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.maxDiscountAmount}
                    onChange={(event) =>
                      update({ maxDiscountAmount: event.target.value })
                    }
                    placeholder="No cap"
                    className="h-9 pr-12"
                    aria-invalid={Boolean(errors.maxDiscountAmount)}
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                    INR
                  </span>
                </div>
              </Field>
            )}

            <div className="space-y-2">
              <Label className="text-xs">Applies to</Label>
              <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-border p-1">
                {SCOPES.map((scope) => (
                  <button
                    key={scope.value}
                    type="button"
                    aria-pressed={form.scope === scope.value}
                    onClick={() => selectScope(scope.value)}
                    className={cn(
                      "rounded-md px-2 py-1.5 text-xs font-medium transition",
                      form.scope === scope.value
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    {scope.label}
                  </button>
                ))}
              </div>
            </div>

            {form.scope === "ALL" && (
              <div className="rounded-lg border border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
                This coupon applies to every product in this store.
              </div>
            )}

            {mountedScopes.includes("CATEGORIES") && (
              <div
                className="space-y-1.5"
                hidden={form.scope !== "CATEGORIES"}
              >
                <Label className="text-xs">
                  Categories{" "}
                  {form.categories.length > 0 &&
                    `(${form.categories.length} selected)`}
                </Label>
                <CouponCategoryPicker
                  selected={form.categories}
                  onChange={(categories) =>
                    update({ categories, scope: "CATEGORIES" })
                  }
                />
                {errors.categories && (
                  <p className="text-[11px] text-destructive">
                    {errors.categories}
                  </p>
                )}
              </div>
            )}

            {mountedScopes.includes("VARIANTS") && (
              <div className="space-y-1.5" hidden={form.scope !== "VARIANTS"}>
                <Label className="text-xs">
                  Product variants{" "}
                  {form.variants.length > 0 &&
                    `(${form.variants.length} selected)`}
                </Label>
                <CouponVariantPicker
                  selected={form.variants}
                  onChange={(variants) =>
                    update({ variants, scope: "VARIANTS" })
                  }
                />
                {errors.variants && (
                  <p className="text-[11px] text-destructive">
                    {errors.variants}
                  </p>
                )}
              </div>
            )}

            <div className="space-y-2">
              <div>
                <Label className="text-xs">Validity</Label>
                <p className="mt-1 text-[10px] text-muted-foreground">
                  Leave the start date empty to activate this coupon as soon as
                  you save it. Leave the end date empty for no expiry. Past
                  dates and times cannot be selected. Times are in IST.
                </p>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <Field label="Starts" error={errors.startsAt}>
                  <CouponDateTimePicker
                    value={form.startsAt}
                    onChange={(startsAt) =>
                      update({
                        startsAt,
                        ...(startsAt &&
                        form.endsAt &&
                        form.endsAt.getTime() <= startsAt.getTime()
                          ? { endsAt: null }
                          : {}),
                      })
                    }
                    placeholder="Starts immediately"
                  />
                </Field>
                <Field label="Ends" error={errors.endsAt}>
                  <CouponDateTimePicker
                    value={form.endsAt}
                    onChange={(endsAt) => update({ endsAt })}
                    placeholder="No end date"
                    defaultTime="23:59"
                    minDateTime={endMinimum}
                  />
                </Field>
              </div>
            </div>
          </div>

          <SheetFooter className="border-t border-border">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                <Save className="h-3 w-3" />
                Draft saves automatically
              </p>
              <div className="flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  disabled={submitting}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  Create coupon
                </Button>
              </div>
            </div>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
