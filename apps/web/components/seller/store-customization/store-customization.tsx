'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Monitor, ShoppingBag, Home, Sparkles, Sofa, Check, ChevronLeft } from 'lucide-react';
import { api } from '@/lib/api';
import TemplateCard from './template-card';
import CraftEditor from './craft-editor';
import type { TemplateName } from './helpers';
import { TEMPLATE_META } from './helpers';

type Phase = 'select-template' | 'select-preset' | 'editing';

const STORAGE_KEY = 'seller-store-customization';

const TEMPLATE_MEDIA: Record<TemplateName, { image: string; video: string }> = {
  pulse: {
    image: '/templates/pulse/preview.jpg',
    video: '/templates/pulse/preview.mp4',
  },
  aether: {
    image: '/templates/aether/preview.jpg',
    video: '/templates/aether/preview.mp4',
  },
};

const PRESET_ICONS: Record<string, React.ReactNode> = {
  electronics: <Monitor className="w-8 h-8" />,
  fashion: <ShoppingBag className="w-8 h-8" />,
  home: <Home className="w-8 h-8" />,
  beauty: <Sparkles className="w-8 h-8" />,
  furniture: <Sofa className="w-8 h-8" />,
};

const STEPS = [
  { label: 'Template', phase: 'select-template' as Phase },
  { label: 'Content', phase: 'select-preset' as Phase },
];

function StepIndicator({ currentPhase }: { currentPhase: Phase }) {
  return (
    <div className="flex items-center gap-0">
      {STEPS.map((step, i) => {
        const isActive = step.phase === currentPhase;
        const isCompleted = (i === 0 && currentPhase !== 'select-template');
        return (
          <React.Fragment key={step.label}>
            {i > 0 && (
              <div className={`w-8 h-px ${isCompleted || isActive ? 'bg-foreground/30' : 'bg-border'}`} />
            )}
            <div className="flex items-center gap-2">
              <div className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors ${
                isCompleted ? 'bg-foreground' :
                isActive ? 'border-2 border-foreground' :
                'border-2 border-border'
              }`}>
                {isCompleted ? (
                  <Check className="w-3 h-3 text-background" />
                ) : (
                  <span className={`text-[10px] font-semibold ${
                    isActive ? 'text-foreground' : 'text-muted-foreground'
                  }`}>{i + 1}</span>
                )}
              </div>
              <span className={`text-xs font-medium hidden sm:inline ${
                isActive || isCompleted ? 'text-foreground' : 'text-muted-foreground'
              }`}>{step.label}</span>
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
}

export default function StoreCustomization() {
  const router = useRouter();

  const [phase, setPhase] = useState<Phase>('select-template');
  const [template, setTemplate] = useState<TemplateName | null>(null);
  const [preset, setPreset] = useState<string | null>(null);
  const [storeLogo, setStoreLogo] = useState<string | null>(null);
  const [storeName, setStoreName] = useState('');
  const [hydrated, setHydrated] = useState(false);

  // Check status → redirect if wrong page → then hydrate
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const res = await api.get("/seller/status");
        if (cancelled) return;
        const page = res.data.data?.pageToRender;

        if (page === "customization") {
          const logo = res.data.data?.store?.logo;
          if (logo) setStoreLogo(logo);
          const name = res.data.data?.sellerApplication?.storeName || res.data.data?.store?.name || '';
          if (name) setStoreName(name);

          const stored = localStorage.getItem(STORAGE_KEY);
          if (stored) {
            try {
              const data = JSON.parse(stored);
              if (data.phase && data.template) {
                setPhase(data.phase);
                setTemplate(data.template as TemplateName);
                if (data.preset) setPreset(data.preset);
              }
            } catch {}
          }
          setHydrated(true);
        } else if (page === "completed") {
          router.replace("/seller/dashboard");
        } else if (page === "store-setup") {
          router.replace("/seller/store-setup");
        } else {
          router.replace("/");
        }
      } catch {
        if (!cancelled) router.replace("/");
      }
    })();

    return () => { cancelled = true; };
  }, [router]);

  // Persist to localStorage on state changes
  useEffect(() => {
    if (!hydrated) return;
    const state = { phase, template, preset };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [phase, template, preset, hydrated]);

  const handleSelectTemplate = useCallback((t: TemplateName) => {
    setTemplate(t);
    setPhase('select-preset');
  }, []);

  const handleSelectPreset = useCallback((p: string) => {
    setPreset(p);
    setPhase('editing');
  }, []);

  const handleBack = useCallback(() => {
    if (phase === 'select-preset') {
      setPhase('select-template');
      setTemplate(null);
    }
  }, [phase]);

  const handleTemplateChange = useCallback((newTemplate: TemplateName) => {
    const presets = TEMPLATE_META[newTemplate].presets;
    const validPreset = (preset && presets.find(p => p.key === preset))
      ? preset
      : presets[0].key;
    setTemplate(newTemplate);
    setPreset(validPreset);
  }, [preset]);

  const handlePresetChange = useCallback((newPreset: string) => {
    setPreset(newPreset);
  }, []);

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-5 h-5 rounded-full border-2 border-foreground/30 border-t-foreground animate-spin" />
      </div>
    );
  }

  return (
    <>
      {/* Minimal nav bar — Marketly logo only */}
      {phase !== 'editing' && (
        <div className="sticky top-0 z-50 bg-background/80 backdrop-blur-md px-6 h-12 flex items-center">
          <span className="font-display text-base text-foreground tracking-tight">{storeName || 'Marketly'}</span>
        </div>
      )}

      <AnimatePresence mode="wait">
        {phase === 'select-template' && (
          <motion.div
            key="select-template"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="min-h-[calc(100vh-3rem)] bg-background flex flex-col items-center px-6 py-12"
          >
            <div className="max-w-3xl w-full text-center mb-10">
              <div className="flex justify-center mb-5">
                <StepIndicator currentPhase={phase} />
              </div>
              <h1 className="text-4xl font-bold text-foreground font-display mb-3">
                Choose Your Store Template
              </h1>
              <p className="text-muted-foreground text-lg max-w-xl mx-auto">
                Select a visual theme for your storefront. You can customize sections and content in the next step.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl w-full">
              {Object.entries(TEMPLATE_META).map(([key, meta]) => {
                const media = TEMPLATE_MEDIA[key as TemplateName];
                return (
                  <TemplateCard
                    key={key}
                    title={meta.name}
                    description={meta.description}
                    accentColor={meta.accentColor}
                    imageSrc={media.image}
                    videoSrc={media.video}
                    onClick={() => handleSelectTemplate(key as TemplateName)}
                  />
                );
              })}
            </div>
          </motion.div>
        )}

        {phase === 'select-preset' && template && (
          <motion.div
            key="select-preset"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="min-h-[calc(100vh-3rem)] bg-background flex flex-col items-center px-6 py-12"
          >
            <div className="max-w-2xl w-full mb-6">
              <button onClick={handleBack} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                ← Back to templates
              </button>
            </div>
            <div className="max-w-2xl w-full text-center mb-10">
              <div className="flex justify-center mb-5">
                <StepIndicator currentPhase={phase} />
              </div>
              <div className="flex items-center justify-center gap-2 mb-4">
                <div
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: TEMPLATE_META[template].accentColor }}
                />
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {TEMPLATE_META[template].name} Template
                </span>
              </div>
              <h1 className="text-4xl font-bold text-foreground font-display mb-3">
                Choose Demo Data
              </h1>
              <p className="text-muted-foreground text-lg max-w-lg mx-auto">
                Select a preset to pre-populate your store with sample products and content. You can edit everything later.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 max-w-2xl w-full">
              {TEMPLATE_META[template].presets.map((p) => (
                <motion.button
                  key={p.key}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleSelectPreset(p.key)}
                  className="relative flex flex-col items-center p-7 rounded-2xl border-2 border-border bg-card hover:border-foreground/30 hover:shadow-lg transition-all text-center cursor-pointer group"
                >
                  <div
                    className="w-16 h-16 rounded-2xl flex items-center justify-center mb-5 transition-transform group-hover:scale-105"
                    style={{ backgroundColor: TEMPLATE_META[template].accentColor + '15', color: TEMPLATE_META[template].accentColor }}
                  >
                    {PRESET_ICONS[p.key] || <Monitor className="w-8 h-8" />}
                  </div>
                  <h3 className="text-lg font-bold text-foreground mb-1 font-display">{p.label}</h3>
                  <p className="text-xs text-muted-foreground/80 leading-relaxed">{p.description}</p>
                  <div className="mt-5 flex items-center gap-1 text-xs font-medium text-foreground/60 group-hover:text-foreground transition-colors">
                    Customize <ChevronLeft className="w-3 h-3 rotate-180" />
                  </div>
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}

        {phase === 'editing' && template && preset && (
          <motion.div
            key="editing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <CraftEditor
              template={template}
              preset={preset}
              storeLogo={storeLogo}
              storeName={storeName}
              onTemplateChange={handleTemplateChange}
              onPresetChange={handlePresetChange}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
