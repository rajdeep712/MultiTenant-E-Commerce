export const WEB_URL =
  process.env.NEXT_PUBLIC_WEB_URL || "https://marketly.local";

export interface DesignPreset {
  key: string;
  label: string;
}

export interface DesignTemplate {
  key: "pulse" | "aether";
  name: string;
  description: string;
  accent: string;
  image: string;
  presets: DesignPreset[];
}

export const DESIGN_TEMPLATES: DesignTemplate[] = [
  {
    key: "pulse",
    name: "Pulse",
    description:
      "Vibrant, bold storefront with rich visuals and interactive sections. Best for electronics, fashion, and lifestyle brands.",
    accent: "#2563eb",
    image: "/templates/pulse/preview.jpg",
    presets: [
      { key: "electronics", label: "Electronics" },
      { key: "fashion", label: "Fashion" },
      { key: "home", label: "Home & Living" },
      { key: "beauty", label: "Beauty" },
    ],
  },
  {
    key: "aether",
    name: "Aether",
    description:
      "Minimal, elegant storefront with premium typography and refined spacing. Best for luxury, furniture, and artisanal brands.",
    accent: "#0B0805",
    image: "/templates/aether/preview.jpg",
    presets: [
      { key: "fashion", label: "Fashion" },
      { key: "electronics", label: "Electronics" },
      { key: "furniture", label: "Furniture" },
      { key: "beauty", label: "Beauty" },
    ],
  },
];

export const getDesignTemplate = (key: string) =>
  DESIGN_TEMPLATES.find((template) => template.key === key) ??
  DESIGN_TEMPLATES[0];

export const currentPresetLabel = (templateKey: string, preset: string) => {
  const template = getDesignTemplate(templateKey);
  return (
    template.presets.find((item) => item.key === preset)?.label ?? preset
  );
};

export const previewPresetFor = (templateKey: string, currentPreset: string) => {
  const template = getDesignTemplate(templateKey);
  return template.presets.some((item) => item.key === currentPreset)
    ? currentPreset
    : template.presets[0].key;
};

export const templatePreviewUrl = (
  templateKey: string,
  preset: string,
) =>
  `${WEB_URL}/template-preview/${encodeURIComponent(templateKey)}?preset=${previewPresetFor(templateKey, preset)}`;
