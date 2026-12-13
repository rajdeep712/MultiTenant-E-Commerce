"use client";

import { useEffect, useState } from "react";
import { LoaderIcon } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import CraftEditor, { EDITOR_STATE_KEY } from "./craft-editor";
import { TEMPLATE_META, type TemplateName } from "./helpers";

interface DesignStore {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
  template: TemplateName;
  preset: string;
  editorState: string | null;
  hasCustomization: boolean;
}

const isTemplate = (value: string): value is TemplateName =>
  value === "pulse" || value === "aether";

const firstPreset = (template: TemplateName) =>
  TEMPLATE_META[template].presets[0]?.key ?? "";

/**
 * Edit the current store design. It renders the same editor as the onboarding
 * flow. The dashboard shows it inside the browser frame on the right.
 */
export default function StoreEditor({
  storeId,
  template,
  preset,
}: {
  storeId: string;
  template?: string;
  preset?: string;
}) {
  const [design, setDesign] = useState<DesignStore | null>(null);
  const [selectedTemplate, setSelectedTemplate] =
    useState<TemplateName>(isTemplate(template ?? "") ? (template as TemplateName) : "pulse");
  const [selectedPreset, setSelectedPreset] = useState(preset ?? "");
  const [initialState, setInitialState] = useState<string | null>(null);
  const [editorKey, setEditorKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!storeId) {
      setError(true);
      setLoading(false);
      return;
    }

    // Every request from this editor must use the store that the dashboard has
    // open. The cookie is shared, so only the store id is needed.
    api.defaults.headers.common["x-store-id"] = storeId;

    let active = true;
    setLoading(true);
    setError(false);

    api
      .get("/dashboard/design")
      .then((response) => {
        if (!active) return;

        const store = response.data.data.store as DesignStore;
        const nextTemplate = isTemplate(template ?? "")
          ? (template as TemplateName)
          : store.template;
        const nextPreset = preset || store.preset || firstPreset(nextTemplate);
        const sameDesign =
          nextTemplate === store.template && nextPreset === store.preset;

        setDesign(store);
        setSelectedTemplate(nextTemplate);
        setSelectedPreset(nextPreset);
        setInitialState(sameDesign ? store.editorState : null);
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
  }, [storeId, template, preset]);

  const handleTemplateChange = (next: TemplateName) => {
    const presets = TEMPLATE_META[next].presets;
    const nextPreset = presets.some((item) => item.key === selectedPreset)
      ? selectedPreset
      : firstPreset(next);

    setSelectedTemplate(next);
    setSelectedPreset(nextPreset);
    setInitialState(null);
  };

  const handlePresetChange = (next: string) => {
    setSelectedPreset(next);
    setInitialState(null);
  };

  const handleReset = async () => {
    try {
      const response = await api.get("/dashboard/design");
      const store = response.data.data.store as DesignStore;
      const nextTemplate = isTemplate(store.template)
        ? store.template
        : selectedTemplate;
      const nextPreset = TEMPLATE_META[nextTemplate].presets.some(
        (item) => item.key === store.preset,
      )
        ? store.preset
        : firstPreset(nextTemplate);

      setDesign(store);
      setSelectedTemplate(nextTemplate);
      setSelectedPreset(nextPreset);
      setInitialState(store.editorState);

      try {
        window.localStorage.removeItem(EDITOR_STATE_KEY);
      } catch {}

      setEditorKey((value) => value + 1);
      toast.success("Loaded the saved design.");
    } catch {
      toast.error("Couldn't load the saved design.");
    }
  };

  const handleSaved = () => {
    if (window.parent !== window) {
      window.parent.postMessage(
        { type: "marketly:design-saved" },
        window.location.origin,
      );
      return;
    }

    window.location.href = "/dashboard/design/homepage";
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <LoaderIcon className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error || !design) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-2 bg-background px-6 text-center">
        <p className="text-sm font-semibold text-foreground">
          Could not open the editor.
        </p>
        <p className="text-xs text-muted-foreground">
          Open it from the dashboard Design page and try again.
        </p>
      </div>
    );
  }

  return (
    <CraftEditor
      key={storeId}
      template={selectedTemplate}
      preset={selectedPreset}
      storeLogo={design.logo}
      storeName={design.name}
      onTemplateChange={handleTemplateChange}
      onPresetChange={handlePresetChange}
      initialState={initialState}
      saveEndpoint="/dashboard/design"
      saveMethod="patch"
      onSaved={handleSaved}
      onReset={handleReset}
      editorKey={editorKey}
    />
  );
}
