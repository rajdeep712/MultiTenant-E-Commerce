"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  ExternalLink,
  LayoutTemplate,
  Pencil,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { api } from "@/lib/api";
import { useDashboard } from "@/stores/dashboard-store";
import type { StoreDesign } from "@/lib/dashboard-types";
import {
  DESIGN_TEMPLATES,
  WEB_URL,
  currentPresetLabel,
  getDesignTemplate,
  previewPresetFor,
  templatePreviewUrl,
} from "./design-data";

function CardSkeleton() {
  return (
    <Card className="overflow-hidden border-border shadow-sm">
      <Skeleton className="aspect-[16/7] w-full rounded-none" />
      <CardContent className="space-y-2.5 p-3.5">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-3/4" />
        <div className="flex gap-2">
          <Skeleton className="h-7 flex-1" />
          <Skeleton className="h-7 flex-1" />
        </div>
      </CardContent>
    </Card>
  );
}

export function DesignTemplatesPage() {
  const activeStore = useDashboard((state) => state.activeStore);
  const [design, setDesign] = useState<StoreDesign | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!activeStore) {
      setLoading(false);
      setError(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(false);

    api
      .get("/dashboard/design")
      .then((response) => {
        if (!active) return;
        setDesign(response.data.data as StoreDesign);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError(true);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeStore, reloadKey]);

  const currentTemplate = getDesignTemplate(design?.store.template ?? "pulse");
  const currentPreset = currentPresetLabel(
    currentTemplate.key,
    design?.store.preset ?? "",
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-foreground">Templates</h1>
        <p className="text-sm text-muted-foreground">
          Preview a template in a new tab. Use it to open the editor on this page.
        </p>
      </div>

      {loading ? (
        <>
          <Skeleton className="h-20 w-full" />
          <div className="grid gap-4 md:grid-cols-2">
            <CardSkeleton />
            <CardSkeleton />
          </div>
        </>
      ) : error || !design ? (
        <Card className="border-border shadow-sm">
          <CardContent className="p-4">
            <WidgetError
              label="store design"
              onRetry={() => setReloadKey((key) => key + 1)}
            />
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="border-border shadow-sm">
            <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="h-12 w-20 flex-shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
                  <img
                    src={`${WEB_URL}${currentTemplate.image}`}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Current template
                  </p>
                  <p className="text-sm font-bold text-foreground">
                    {currentTemplate.name}{" "}
                    <span className="font-normal text-muted-foreground">
                      · {currentPreset}
                    </span>
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {design.store.hasCustomization
                      ? "You have customized this template."
                      : "This template uses the default design."}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={templatePreviewUrl(
                    currentTemplate.key,
                    design.store.preset,
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium text-foreground hover:bg-muted"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Preview
                </a>
                <Link
                  href="/design/homepage?edit=1"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90"
                >
                  <Pencil className="h-3.5 w-3.5" /> Edit current template
                </Link>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            {DESIGN_TEMPLATES.map((template) => {
              const isCurrent = template.key === currentTemplate.key;
              const preset = previewPresetFor(
                template.key,
                design.store.preset,
              );

              return (
                <Card
                  key={template.key}
                  className={`overflow-hidden border shadow-sm ${
                    isCurrent ? "border-primary/50" : "border-border"
                  }`}
                >
                  <div className="relative aspect-[16/7] overflow-hidden bg-muted">
                    <img
                      src={`${WEB_URL}${template.image}`}
                      alt={`${template.name} template preview`}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                    {isCurrent && (
                      <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-[10px] font-semibold text-primary-foreground shadow-sm">
                        <Check className="h-3 w-3" /> Current
                      </span>
                    )}
                  </div>
                  <CardContent className="space-y-2.5 p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h2 className="text-sm font-bold text-foreground">
                          {template.name}
                        </h2>
                        <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                          {template.description}
                        </p>
                      </div>
                      <span
                        className="mt-1 h-2.5 w-2.5 flex-shrink-0 rounded-full"
                        style={{ backgroundColor: template.accent }}
                      />
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {template.presets.slice(0, 3).map((item) => (
                        <span
                          key={item.key}
                          className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground"
                        >
                          {item.label}
                        </span>
                      ))}
                      {template.presets.length > 3 && (
                        <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                          +{template.presets.length - 3}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2 pt-0.5">
                      <a
                        href={templatePreviewUrl(
                          template.key,
                          preset,
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
                      >
                        <ExternalLink className="h-3.5 w-3.5" /> Preview
                      </a>
                      <Link
                        href={`/design/homepage?edit=1&template=${template.key}&preset=${preset}`}
                        className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90"
                      >
                        <LayoutTemplate className="h-3.5 w-3.5" />
                        {isCurrent ? "Edit template" : "Use template"}
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <p className="text-xs font-medium text-muted-foreground">
            More templates coming soon.
          </p>

          <p className="text-xs leading-relaxed text-muted-foreground">
            Preview shows the template with demo products and content. It does
            not use your store data or change your store. Choose Use template to
            open the editor and save the new design.
          </p>
        </>
      )}
    </div>
  );
}
