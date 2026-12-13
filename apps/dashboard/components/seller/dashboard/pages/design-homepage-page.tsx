"use client";

import { useEffect, useState } from "react";
import {
  Eye,
  LayoutTemplate,
  Maximize2,
  Minimize2,
  Pencil,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { api } from "@/lib/api";
import { useDashboard } from "@/stores/dashboard-store";
import type { StoreDesign } from "@/lib/dashboard-types";
import {
  WEB_URL,
  currentPresetLabel,
  getDesignTemplate,
} from "./design-data";

export function DesignHomepagePage({
  openEditor = false,
  template,
  preset,
  title = "Homepage",
  subtitle = "Edit your storefront in the editor. The preview stays on this page.",
}: {
  openEditor?: boolean;
  template?: string;
  preset?: string;
  title?: string;
  subtitle?: string;
}) {
  const activeStore = useDashboard((state) => state.activeStore);
  const [design, setDesign] = useState<StoreDesign | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [editing, setEditing] = useState(openEditor);
  const [requestedTemplate, setRequestedTemplate] = useState(template);
  const [requestedPreset, setRequestedPreset] = useState(preset);
  const [version, setVersion] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    if (!activeStore) {
      setLoading(false);
      setError(false);
      return;
    }

    let active = true;
    if (!design) setLoading(true);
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
    // `design` is read only to avoid a loading flash on refresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeStore, reloadKey]);

  useEffect(() => {
    let origin = WEB_URL;
    try {
      origin = new URL(WEB_URL).origin;
    } catch {
      // Keep the raw value. It only matters for the message check.
    }

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== origin) return;
      if (event.data?.type !== "marketly:design-saved") return;

      toast.success("Store design saved.");
      setEditing(false);
      setRequestedTemplate(undefined);
      setRequestedPreset(undefined);
      setVersion((value) => value + 1);
      setReloadKey((key) => key + 1);
    };

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    if (!fullscreen) return;

    const previousOverflow = document.body.style.overflow;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setFullscreen(false);
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [fullscreen]);

  if (loading) {
    return (
      <div className="grid gap-5 xl:grid-cols-[300px_minmax(0,1fr)]">
        <div className="space-y-4">
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
        <Skeleton className="h-[560px] w-full" />
      </div>
    );
  }

  if (error || !design) {
    return (
      <Card className="border-border shadow-sm">
        <CardContent className="p-4">
          <WidgetError
            label="store design"
            onRetry={() => setReloadKey((key) => key + 1)}
          />
        </CardContent>
      </Card>
    );
  }

  const currentTemplate = getDesignTemplate(design.store.template);
  const presetLabel = currentPresetLabel(
    currentTemplate.key,
    design.store.preset,
  );

  const editorParams = new URLSearchParams({ storeId: design.store.id });
  if (requestedTemplate) editorParams.set("template", requestedTemplate);
  if (requestedPreset) editorParams.set("preset", requestedPreset);

  const editorUrl = `${WEB_URL}/seller/store-editor?${editorParams.toString()}`;
  const storefrontUrl = `${WEB_URL}/store/${encodeURIComponent(
    design.store.slug,
  )}?v=${version}`;
  const frameUrl = editing ? editorUrl : storefrontUrl;
  const shownUrl = editing
    ? "Store editor"
    : `${WEB_URL.replace(/^https?:\/\//, "")}/store/${design.store.slug}`;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-foreground">{title}</h1>
        <p className="text-sm text-muted-foreground">{subtitle}</p>
      </div>

      <div className="grid gap-5 xl:grid-cols-[300px_minmax(0,1fr)]">
        <div className="space-y-4">
          <Card className="border-border shadow-sm">
            <CardContent className="space-y-4 p-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <LayoutTemplate className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Current template
                  </p>
                  <p className="text-sm font-bold text-foreground">
                    {currentTemplate.name}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 rounded-lg bg-muted/60 p-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Preset</span>
                  <span className="font-medium text-foreground">
                    {presetLabel}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Design</span>
                  <span className="font-medium text-foreground">
                    {design.store.hasCustomization ? "Customized" : "Default"}
                  </span>
                </div>
              </div>

              {editing ? (
                <button
                  type="button"
                  onClick={() => {
                    setEditing(false);
                    setVersion((value) => value + 1);
                  }}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted"
                >
                  <Eye className="h-3.5 w-3.5" /> Show storefront
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90"
                >
                  <Pencil className="h-3.5 w-3.5" /> Edit homepage
                </button>
              )}
            </CardContent>
          </Card>

          <Card className="border-border shadow-sm">
            <CardContent className="space-y-2 p-4">
              <p className="text-xs font-semibold text-foreground">
                How editing works
              </p>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Click Edit homepage. The editor opens here. It is the same
                editor you used during store setup.
              </p>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Change sections, colors and text. Click Save. The storefront
                shows the new design after the save finishes.
              </p>
            </CardContent>
          </Card>
        </div>

        <Card
          className={`overflow-hidden border-border shadow-sm ${
            fullscreen
              ? "fixed inset-0 z-[100] flex h-screen flex-col rounded-none border-0 bg-background"
              : ""
          }`}
        >
          <div className="flex shrink-0 items-center gap-2 border-b border-border bg-muted/50 px-3 py-2">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-red-400/80" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
            </div>
            <div className="ml-2 min-w-0 flex-1 truncate rounded-md border border-border bg-background px-2.5 py-1 font-mono text-[10px] text-muted-foreground">
              {shownUrl}
            </div>
            <button
              type="button"
              onClick={() => setVersion((value) => value + 1)}
              title="Reload preview"
              aria-label="Reload preview"
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setFullscreen((value) => !value)}
              title={fullscreen ? "Exit fullscreen" : "Fullscreen preview"}
              aria-label={fullscreen ? "Exit fullscreen" : "Fullscreen preview"}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              {fullscreen ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          <div className={fullscreen ? "relative flex-1" : "relative"}>
            {editing && (
              <div className="pointer-events-none absolute left-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-background/90 px-2.5 py-1 text-[10px] font-medium text-foreground shadow-sm backdrop-blur">
                <Pencil className="h-3 w-3 text-muted-foreground" />
                Editor is open in this frame
              </div>
            )}
            <iframe
              key={`${
                editing ? "edit" : "view"
              }-${version}-${requestedTemplate ?? ""}-${requestedPreset ?? ""}`}
              src={frameUrl}
              title={editing ? "Store template editor" : "Storefront preview"}
              className="block h-[calc(100vh-15rem)] min-h-[520px] w-full border-0 bg-white"
            />
          </div>
        </Card>
      </div>
    </div>
  );
}
