import type React from 'react';

export interface TemplateModule {
  resolver: Record<string, any>;
  sectionList: { name: string; type: string; icon: string }[];
  buildFrameContent(preset: string, storeLogo?: string | null): React.ReactElement[];
}

const registry: Record<string, () => Promise<TemplateModule>> = {
  pulse: () => import('./pulse-editor-data').then((m) => ({
    resolver: m.pulseResolver,
    sectionList: m.pulseSectionList,
    buildFrameContent: m.buildPulseFrameContent,
  })),
  aether: () => import('./aether-editor-data').then((m) => ({
    resolver: m.aetherResolver,
    sectionList: m.aetherSectionList,
    buildFrameContent: m.buildAetherFrameContent,
  })),
};

export function loadTemplateModule(template: string): Promise<TemplateModule> {
  const loader = registry[template];
  if (!loader) throw new Error(`Unknown template: ${template}`);
  return loader();
}
