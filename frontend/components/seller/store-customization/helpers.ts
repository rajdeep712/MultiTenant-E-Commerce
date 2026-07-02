'use client';

import React from 'react';
import { Monitor, ShoppingBag, Home, Sparkles, Sofa } from 'lucide-react';
import { PRESETS as PULSE_PRESETS } from '@/templates/pulse/data';
import { PRESETS as AETHER_PRESETS } from '@/templates/aether/data';

export type TemplateName = 'pulse' | 'aether';

export interface PresetOption {
  key: string;
  label: string;
  description: string;
}

export const TEMPLATE_META = {
  pulse: {
    name: 'Pulse',
    description: 'Vibrant, bold storefront with rich visuals and interactive sections. Best for electronics, fashion, and lifestyle brands.',
    accentColor: '#2563eb',
    presets: [
      { key: 'electronics', label: 'Electronics', description: 'Tech gadgets, headphones, smartwatches' },
      { key: 'fashion', label: 'Fashion', description: 'Apparel, accessories, urban wear' },
      { key: 'home', label: 'Home & Living', description: 'Home decor, kitchen, furniture' },
      { key: 'beauty', label: 'Beauty', description: 'Skincare, makeup, wellness' },
    ] as PresetOption[],
  },
  aether: {
    name: 'Aether',
    description: 'Minimal, elegant storefront with premium typography and refined spacing. Best for luxury, furniture, and artisanal brands.',
    accentColor: '#0B0805',
    presets: [
      { key: 'fashion', label: 'Fashion', description: 'Designer apparel, accessories' },
      { key: 'electronics', label: 'Electronics', description: 'Premium tech, minimalist gadgets' },
      { key: 'furniture', label: 'Furniture', description: 'Modern furniture, home decor' },
      { key: 'beauty', label: 'Beauty', description: 'Luxury skincare, cosmetics' },
    ] as PresetOption[],
  },
};

export const PRESET_ICONS: Record<string, React.ReactNode> = {
  electronics: React.createElement(Monitor, { className: 'w-4 h-4' }),
  fashion: React.createElement(ShoppingBag, { className: 'w-4 h-4' }),
  home: React.createElement(Home, { className: 'w-4 h-4' }),
  beauty: React.createElement(Sparkles, { className: 'w-4 h-4' }),
  furniture: React.createElement(Sofa, { className: 'w-4 h-4' }),
};

export function getPresetData(template: TemplateName, presetKey: string) {
  if (template === 'pulse') {
    return (PULSE_PRESETS as Record<string, any>)[presetKey];
  }
  return (AETHER_PRESETS as Record<string, any>)[presetKey];
}
