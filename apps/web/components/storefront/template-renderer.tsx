"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { TemplateRendererProps } from "@/lib/storefront-types";

const RENDERERS: Record<string, ComponentType<TemplateRendererProps>> = {
  pulse: dynamic(() => import("./renderers/pulse")),
  aether: dynamic(() => import("./renderers/aether")),
};

export function getTemplateRenderer(
  template: string,
): ComponentType<TemplateRendererProps> {
  return RENDERERS[template] ?? RENDERERS.pulse;
}
