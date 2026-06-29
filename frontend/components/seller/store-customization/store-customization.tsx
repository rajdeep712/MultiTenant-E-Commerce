'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, Feather, Check, ArrowRight, Sparkles } from 'lucide-react';
import TemplateCard from './template-card';
import CraftEditor from './craft-editor';
import type { TemplateName } from './helpers';
import { TEMPLATE_META } from './helpers';

type Phase = 'select-template' | 'select-preset' | 'editing';

export default function StoreCustomization() {
  const [phase, setPhase] = useState<Phase>('select-template');
  const [template, setTemplate] = useState<TemplateName | null>(null);
  const [preset, setPreset] = useState<string | null>(null);

  const handleSelectTemplate = (t: TemplateName) => {
    setTemplate(t);
    setPhase('select-preset');
  };

  const handleSelectPreset = (p: string) => {
    setPreset(p);
    setPhase('editing');
  };

  const handleBack = () => {
    if (phase === 'select-preset') {
      setPhase('select-template');
      setTemplate(null);
    }
  };

  const handleSave = () => {
    const data = { template, preset, updatedAt: new Date().toISOString() };
    alert('Configuration saved! (API integration pending)\n\n' + JSON.stringify(data, null, 2));
  };

  return (
    <AnimatePresence mode="wait">
      {phase === 'select-template' && (
        <motion.div
          key="select-template"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-6"
        >
          <div className="max-w-3xl w-full text-center mb-12">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-semibold uppercase tracking-wider mb-6">
              <Sparkles className="w-3.5 h-3.5" /> Step 1 of 2
            </div>
            <h1 className="text-4xl font-bold text-gray-900 mb-3">Choose Your Store Template</h1>
            <p className="text-gray-500 text-lg">Select a visual theme for your storefront. You can customize sections and content in the next step.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl w-full">
            {Object.entries(TEMPLATE_META).map(([key, meta]) => (
              <TemplateCard
                key={key}
                title={meta.name}
                description={meta.description}
                accentColor={meta.accentColor}
                icon={
                  key === 'pulse' ? (
                    <Zap className="w-10 h-10" />
                  ) : (
                    <Feather className="w-10 h-10" />
                  )
                }
                onClick={() => handleSelectTemplate(key as TemplateName)}
              />
            ))}
          </div>
        </motion.div>
      )}

      {phase === 'select-preset' && template && (
        <motion.div
          key="select-preset"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-6"
        >
          <button onClick={handleBack} className="self-start max-w-3xl w-full mb-8 text-sm text-gray-400 hover:text-gray-700 transition-colors">
            ← Back to templates
          </button>
          <div className="max-w-3xl w-full text-center mb-12">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-semibold uppercase tracking-wider mb-6">
              <Sparkles className="w-3.5 h-3.5" /> Step 2 of 2
            </div>
            <h1 className="text-4xl font-bold text-gray-900 mb-3">Choose Demo Data</h1>
            <p className="text-gray-500 text-lg">Select a preset to pre-populate your store with sample products and content. You can edit everything later.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl w-full">
            {TEMPLATE_META[template].presets.map((p) => (
              <motion.button
                key={p.key}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleSelectPreset(p.key)}
                className="relative flex flex-col items-center p-8 rounded-2xl border-2 border-gray-200 bg-white hover:border-gray-300 hover:shadow-md transition-all text-center cursor-pointer"
              >
                <h3 className="text-lg font-bold text-gray-900 mb-1">{p.label}</h3>
                <p className="text-xs text-gray-500">{p.description}</p>
                <div className="mt-4 flex items-center gap-1.5 text-blue-600 text-xs font-medium">
                  Customize <ArrowRight className="w-3 h-3" />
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
            onSave={handleSave}
            onBack={handleBack}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
