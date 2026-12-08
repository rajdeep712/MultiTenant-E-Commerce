"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import axios from "axios";
import {
  Briefcase,
  Check,
  Home,
  Loader2,
  LocateFixed,
  MapPin,
  Search,
} from "lucide-react";
import { toast } from "sonner";

import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import {
  EMPTY_ADDRESS_FORM,
  addressToFormValues,
  type Address,
  type AddressFormValues,
  type AddressType,
  type LocationSuggestion,
} from "@/lib/addresses";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";

const LocationMap = dynamic(() => import("./location-map"), {
  ssr: false,
  loading: () => <Skeleton className="h-64 w-full rounded-xl" />,
});

const phoneRegex = /^[6-9]\d{9}$/;
const pincodeRegex = /^[1-9]\d{5}$/;
const lockedFieldClass = "cursor-not-allowed bg-muted/30";

type FormErrors = Partial<Record<keyof AddressFormValues, string>>;

function validateForm(values: AddressFormValues): FormErrors {
  const errors: FormErrors = {};

  if (values.name.trim().length < 2) {
    errors.name = "Enter the recipient's name.";
  }

  if (!phoneRegex.test(values.phone.trim())) {
    errors.phone = "Enter a valid 10-digit mobile number.";
  }

  if (
    values.alternatePhone.trim() &&
    !phoneRegex.test(values.alternatePhone.trim())
  ) {
    errors.alternatePhone = "Enter a valid 10-digit mobile number.";
  }

  if (values.line1.trim().length < 3) {
    errors.line1 = "Enter flat, house or building details.";
  }

  if (values.area.trim().length < 2) {
    errors.area = "Select a location on the map to fill the area.";
  }

  if (values.city.trim().length < 2) {
    errors.city = "Select a location on the map to fill the city.";
  }

  if (values.state.trim().length < 2) {
    errors.state = "Select a location on the map to fill the state.";
  }

  if (!pincodeRegex.test(values.pincode.trim())) {
    errors.pincode = "Select a location on the map to fill a valid PIN code.";
  }

  return errors;
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-[11px] text-destructive">{message}</p>;
}

export function AddressFormDialog({
  open,
  onOpenChange,
  initialAddress,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialAddress: Address | null;
  onSaved: (address: Address) => void;
}) {
  const [form, setForm] = useState<AddressFormValues>(EMPTY_ADDRESS_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeSuggestion, setActiveSuggestion] = useState(-1);

  const [reverseLoading, setReverseLoading] = useState(false);
  const [locating, setLocating] = useState(false);

  const isEditing = Boolean(initialAddress);
  const hasCoordinates =
    typeof form.latitude === "number" && typeof form.longitude === "number";

  useEffect(() => {
    if (!open) return;

    setForm(
      initialAddress
        ? addressToFormValues(initialAddress)
        : { ...EMPTY_ADDRESS_FORM },
    );
    setErrors({});
    setSearchQuery("");
    setSuggestions([]);
    setSearchError(null);
    setShowSuggestions(false);
    setActiveSuggestion(-1);
  }, [open, initialAddress]);

  useEffect(() => {
    if (!open || searchQuery.trim().length < 3) {
      setSuggestions([]);
      setSearching(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);
      setSearchError(null);

      try {
        const response = await api.get("/location/autocomplete", {
          params: { q: searchQuery.trim() },
          signal: controller.signal,
        });
        setSuggestions(response.data.data || []);
        setShowSuggestions(true);
        setActiveSuggestion(-1);
      } catch (error) {
        if (!axios.isCancel(error)) {
          setSuggestions([]);
          setSearchError(
            "Address search is unavailable. Tap the map to set the location.",
          );
        }
      } finally {
        setSearching(false);
      }
    }, 350);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, searchQuery]);

  const updateField = <K extends keyof AddressFormValues>(
    key: K,
    value: AddressFormValues[K],
  ) => {
    setForm((previous) => ({ ...previous, [key]: value }));
    setErrors((previous) => ({ ...previous, [key]: undefined }));
  };

  const reverseGeocode = async (latitude: number, longitude: number) => {
    setReverseLoading(true);

    try {
      const response = await api.get("/location/reverse", {
        params: { lat: latitude, lon: longitude },
      });
      const location = response.data.data as LocationSuggestion;

      setForm((previous) => ({
        ...previous,
        latitude,
        longitude,
        area:
          location.area ||
          location.city ||
          location.line1 ||
          location.displayName?.split(",")[0]?.trim() ||
          previous.area,
        city: location.city || previous.city,
        state: location.state || previous.state,
        pincode: location.pincode || previous.pincode,
        country: location.country || previous.country,
      }));
      setErrors((previous) => ({
        ...previous,
        area: undefined,
        city: undefined,
        state: undefined,
        pincode: undefined,
      }));
    } catch {
      toast.error(
        "Could not fill the address for this pin. Move the pin or search for the locality.",
      );
    } finally {
      setReverseLoading(false);
    }
  };

  const handleMapPick = (latitude: number, longitude: number) => {
    setForm((previous) => ({ ...previous, latitude, longitude }));
    void reverseGeocode(latitude, longitude);
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Location access is not supported by this browser.");
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        handleMapPick(position.coords.latitude, position.coords.longitude);
        setLocating(false);
      },
      () => {
        toast.error(
          "Could not access your location. Allow location access or drop a pin on the map.",
        );
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  };

  const selectSuggestion = (suggestion: LocationSuggestion) => {
    setForm((previous) => ({
      ...previous,
      area: suggestion.area || previous.area,
      city: suggestion.city || previous.city,
      state: suggestion.state || previous.state,
      pincode: suggestion.pincode || previous.pincode,
      country: suggestion.country || previous.country,
      latitude: suggestion.latitude || null,
      longitude: suggestion.longitude || null,
    }));
    setErrors((previous) => ({
      ...previous,
      area: undefined,
      city: undefined,
      state: undefined,
      pincode: undefined,
    }));
    setSearchQuery("");
    setSuggestions([]);
    setShowSuggestions(false);
    setActiveSuggestion(-1);
  };

  const handleSearchKeyDown = (
    event: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveSuggestion((previous) =>
        Math.min(previous + 1, suggestions.length - 1),
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveSuggestion((previous) => Math.max(previous - 1, 0));
    } else if (event.key === "Enter" && activeSuggestion >= 0) {
      event.preventDefault();
      const suggestion = suggestions[activeSuggestion];
      if (suggestion) selectSuggestion(suggestion);
    } else if (event.key === "Escape") {
      setShowSuggestions(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    const nextErrors = validateForm(form);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      toast.error("Please fix the highlighted fields.");
      return;
    }

    setSubmitting(true);

    const payload = {
      name: form.name.trim(),
      phone: form.phone.trim(),
      alternatePhone: form.alternatePhone.trim() || null,
      line1: form.line1.trim(),
      area: form.area.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      pincode: form.pincode.trim(),
      country: form.country.trim() || "India",
      latitude: form.latitude ?? undefined,
      longitude: form.longitude ?? undefined,
      type: form.type,
      isDefault: form.isDefault,
    };

    try {
      const response = initialAddress
        ? await api.patch(`/addresses/${initialAddress.id}`, payload)
        : await api.post("/addresses", payload);

      if (!response.data.success) {
        toast.error(response.data.message || "Could not save the address.");
        return;
      }

      toast.success(
        initialAddress ? "Address updated." : "Address saved successfully.",
      );
      onSaved(response.data.data as Address);
      onOpenChange(false);
    } catch (error: any) {
      const message =
        error?.response?.data?.message ||
        "Could not save the address. Please try again.";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const suggestionsVisible =
    showSuggestions && (searching || suggestions.length > 0 || searchError);

  const selectedType = useMemo(() => form.type, [form.type]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-lenis-prevent
        onWheel={(event) => event.stopPropagation()}
        className="max-h-[92vh] overflow-y-auto overscroll-contain sm:max-w-2xl"
      >
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit address" : "Add a new address"}
          </DialogTitle>
          <DialogDescription>
            Save a delivery address for a faster checkout.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="address-search">Search locality</Label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="address-search"
                value={searchQuery}
                onChange={(event) => {
                  setSearchQuery(event.target.value);
                  setShowSuggestions(true);
                }}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() =>
                  window.setTimeout(() => setShowSuggestions(false), 150)
                }
                onKeyDown={handleSearchKeyDown}
                placeholder="Search for area, sector or locality"
                className="pl-9"
                autoComplete="off"
                aria-autocomplete="list"
                aria-expanded={Boolean(suggestionsVisible)}
                aria-controls="address-suggestions"
              />

              {suggestionsVisible && (
                <div
                  id="address-suggestions"
                  role="listbox"
                  className="absolute z-30 mt-1 w-full overflow-hidden rounded-lg border border-border bg-popover shadow-xl"
                >
                  {searching && (
                    <div className="flex items-center gap-2 px-3 py-2.5 text-xs text-muted-foreground">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Searching addresses...
                    </div>
                  )}

                  {!searching &&
                    suggestions.map((suggestion, index) => (
                      <button
                        key={`${suggestion.placeId}-${index}`}
                        type="button"
                        role="option"
                        aria-selected={activeSuggestion === index}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => selectSuggestion(suggestion)}
                        className={cn(
                          "flex w-full items-start gap-2.5 px-3 py-2.5 text-left transition-colors hover:bg-accent",
                          activeSuggestion === index && "bg-accent",
                        )}
                      >
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        <span className="text-xs leading-relaxed">
                          {suggestion.displayName}
                        </span>
                      </button>
                    ))}

                  {!searching && searchError && (
                    <p className="px-3 py-2.5 text-xs text-muted-foreground">
                      {searchError}
                    </p>
                  )}
                </div>
              )}
            </div>
            <p className="text-[11px] text-muted-foreground">
              Select a suggestion or tap the map to fill area, city, state,
              PIN code and country.
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <Label>Pin your delivery location</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleUseCurrentLocation}
                disabled={locating}
                className="cursor-pointer disabled:cursor-not-allowed"
              >
                {locating ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <LocateFixed className="mr-1.5 h-3.5 w-3.5" />
                )}
                Use my location
              </Button>
            </div>

            <div className="relative overflow-hidden rounded-xl border border-border">
              <LocationMap
                latitude={form.latitude}
                longitude={form.longitude}
                onPick={handleMapPick}
              />
              {reverseLoading && (
                <div className="absolute bottom-3 left-3 z-[500] flex items-center gap-2 rounded-full bg-background/95 px-3 py-1.5 text-[11px] shadow">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Finding address...
                </div>
              )}
              {!hasCoordinates && (
                <div className="pointer-events-none absolute inset-x-3 top-3 z-[500] rounded-lg bg-background/95 px-3 py-2 text-[11px] shadow">
                  Tap the map to drop a pin. Drag it to adjust.
                </div>
              )}
            </div>
            {hasCoordinates && (
              <p className="font-mono text-[10px] text-muted-foreground">
                {form.latitude?.toFixed(5)}, {form.longitude?.toFixed(5)}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="address-name">
                Full name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="address-name"
                value={form.name}
                onChange={(event) => updateField("name", event.target.value)}
                placeholder="Recipient name"
                aria-invalid={Boolean(errors.name)}
                autoComplete="name"
              />
              <FieldError message={errors.name} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="address-phone">
                Mobile number <span className="text-destructive">*</span>
              </Label>
              <Input
                id="address-phone"
                value={form.phone}
                onChange={(event) =>
                  updateField(
                    "phone",
                    event.target.value.replace(/\D/g, "").slice(0, 10),
                  )
                }
                placeholder="10-digit mobile number"
                inputMode="numeric"
                aria-invalid={Boolean(errors.phone)}
                autoComplete="tel"
              />
              <FieldError message={errors.phone} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="address-alternate">
                Alternate mobile{" "}
                <span className="text-muted-foreground">(optional)</span>
              </Label>
              <Input
                id="address-alternate"
                value={form.alternatePhone}
                onChange={(event) =>
                  updateField(
                    "alternatePhone",
                    event.target.value.replace(/\D/g, "").slice(0, 10),
                  )
                }
                placeholder="Alternate mobile number"
                inputMode="numeric"
                aria-invalid={Boolean(errors.alternatePhone)}
              />
              <FieldError message={errors.alternatePhone} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="address-line1">
                Flat / house / building{" "}
                <span className="text-destructive">*</span>
              </Label>
              <Input
                id="address-line1"
                value={form.line1}
                onChange={(event) => updateField("line1", event.target.value)}
                placeholder="Flat no., building, street"
                aria-invalid={Boolean(errors.line1)}
                autoComplete="address-line1"
              />
              <FieldError message={errors.line1} />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="address-area">
                Area / sector / locality{" "}
                <span className="text-destructive">*</span>
              </Label>
              <Input
                id="address-area"
                value={form.area}
                readOnly
                placeholder="Select a location on the map"
                aria-invalid={Boolean(errors.area)}
                aria-readonly="true"
                className={lockedFieldClass}
                autoComplete="address-line2"
              />
              <FieldError message={errors.area} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="address-city">
                City <span className="text-destructive">*</span>
              </Label>
              <Input
                id="address-city"
                value={form.city}
                readOnly
                placeholder="Auto-filled from map"
                aria-invalid={Boolean(errors.city)}
                aria-readonly="true"
                className={lockedFieldClass}
                autoComplete="address-level2"
              />
              <FieldError message={errors.city} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="address-state">
                State <span className="text-destructive">*</span>
              </Label>
              <Input
                id="address-state"
                value={form.state}
                readOnly
                placeholder="Auto-filled from map"
                aria-invalid={Boolean(errors.state)}
                aria-readonly="true"
                className={lockedFieldClass}
                autoComplete="address-level1"
              />
              <FieldError message={errors.state} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="address-pincode">
                PIN code <span className="text-destructive">*</span>
              </Label>
              <Input
                id="address-pincode"
                value={form.pincode}
                readOnly
                placeholder="Auto-filled from map"
                inputMode="numeric"
                aria-invalid={Boolean(errors.pincode)}
                aria-readonly="true"
                className={lockedFieldClass}
                autoComplete="postal-code"
              />
              <FieldError message={errors.pincode} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="address-country">Country</Label>
              <Input
                id="address-country"
                value={form.country}
                readOnly
                placeholder="Auto-filled from map"
                aria-readonly="true"
                className={lockedFieldClass}
                autoComplete="country-name"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Address type</Label>
              <div className="flex gap-2">
                {(
                  [
                    { value: "HOME", label: "Home", icon: Home },
                    { value: "WORK", label: "Work", icon: Briefcase },
                  ] as {
                    value: AddressType;
                    label: string;
                    icon: typeof Home;
                  }[]
                ).map((option) => {
                  const Icon = option.icon;
                  const active = selectedType === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => updateField("type", option.value)}
                      className={cn(
                        "flex h-9 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border text-sm transition-colors",
                        active
                          ? "border-foreground bg-foreground text-background"
                          : "border-border bg-background text-muted-foreground hover:bg-accent",
                      )}
                      aria-pressed={active}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-end pb-1">
              <button
                type="button"
                role="checkbox"
                aria-checked={form.isDefault}
                onClick={() => updateField("isDefault", !form.isDefault)}
                className="flex cursor-pointer items-center gap-2.5 rounded-md text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                <span
                  className={cn(
                    "flex h-4 w-4 items-center justify-center rounded border transition-colors",
                    form.isDefault
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-background",
                  )}
                >
                  {form.isDefault && <Check className="h-3 w-3" />}
                </span>
                Set as default address
              </button>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
              className="cursor-pointer disabled:cursor-not-allowed"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              className="cursor-pointer disabled:cursor-not-allowed"
            >
              {submitting && (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              )}
              {submitting
                ? "Saving..."
                : isEditing
                  ? "Save changes"
                  : "Save address"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
