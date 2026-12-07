"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";

const OVERLAYS: Record<string, ComponentType> = {
  pulse: dynamic(() => import("./overlays/pulse")),
  aether: dynamic(() => import("./overlays/aether")),
};

export function getTemplateOverlays(template: string): ComponentType {
  return OVERLAYS[template] ?? OVERLAYS.pulse;
}
