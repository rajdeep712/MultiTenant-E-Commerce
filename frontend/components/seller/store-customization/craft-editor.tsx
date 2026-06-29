'use client';

import React, { useCallback, useState, createElement, useMemo } from 'react';
import { Editor, Frame, Element, useEditor, useNode, ROOT_NODE } from '@craftjs/core';
import { Save, Layers, Plus, PanelRightOpen, PanelLeftOpen } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';

import { pulseResolver, pulseSectionList, PulseHeroComponent, PulseAnnouncementBarComponent, PulseNavbarComponent, PulseCategoriesComponent, PulsePromoBannerComponent, PulseFeaturedProductsComponent, PulseBentoFeaturesComponent, PulseStatisticsComponent, PulseTestimonialsComponent, PulseFAQComponent, PulseNewsletterComponent, PulseFooterComponent } from './pulse-sections';
import { aetherResolver, aetherSectionList, AetherHeroComponent, AetherAnnouncementBarComponent, AetherNavbarComponent, AetherFeaturedCategoriesComponent, AetherCollectionBannerComponent, AetherFeaturedProductsComponent, AetherBrandStoryComponent, AetherFeatureGridComponent, AetherTestimonialsComponent, AetherFAQComponent, AetherContactComponent, AetherNewsletterComponent, AetherFooterComponent } from './aether-sections';
import type { TemplateName } from './helpers';
import { getPresetData, TEMPLATE_META } from './helpers';
import { EditorEnabledContext } from '@/components/editor/editor-context';
import { CustomCursor } from '@/components/editor/custom-cursor';

const Container = ({ children }: { children?: React.ReactNode }) => {
  const { connectors } = useNode();
  return <div ref={(ref) => { if (ref) connectors.connect(ref); }} className="min-h-screen bg-white">{children}</div>;
};
Container.craft = { displayName: 'Container', props: {}, isCanvas: true, rules: { canMoveIn: () => true, canDrag: () => false, canDelete: () => false } };

function buildFrameContent(template: string, preset: string) {
  if (template === 'pulse') {
    const data = getPresetData('pulse', preset);
    return [
      <PulseAnnouncementBarComponent key="announce" visible text="Free shipping on orders over $75. Shop now →" />,
      <PulseNavbarComponent key="navbar" visible />,
      <PulseHeroComponent key="hero" visible tagline={data?.heroTagline} heading={data?.heroHeading} description={data?.heroDescription} heroImage={data?.heroImage} />,
      <PulseCategoriesComponent key="categories" visible />,
      <PulsePromoBannerComponent key="promo" visible heading={data?.bannerHeading} text={data?.bannerText} bannerImage={data?.bannerImage} />,
      <PulseFeaturedProductsComponent key="featured-products" visible products={data?.products?.slice(0, 4) || []} />,
      <PulseBentoFeaturesComponent key="features" visible />,
      <PulseStatisticsComponent key="stats" visible />,
      <PulseTestimonialsComponent key="testimonials" visible />,
      <PulseFAQComponent key="faq" visible />,
      <PulseNewsletterComponent key="newsletter" visible />,
      <PulseFooterComponent key="footer" visible />,
    ];
  }
  const data = getPresetData('aether', preset);
  return [
    <AetherAnnouncementBarComponent key="announce" visible />,
    <AetherNavbarComponent key="navbar" visible />,
    <AetherHeroComponent key="hero" visible tagline={data?.heroTagline} heading={data?.heroHeading} description={data?.heroDescription} heroImage={data?.heroImage} />,
          <AetherFeaturedCategoriesComponent key="categories" visible />,
    <AetherCollectionBannerComponent key="banner" visible heading={data?.bannerHeading} text={data?.bannerText} bannerImage={data?.bannerImage} />,
    <AetherFeaturedProductsComponent key="featured-products" visible products={data?.products?.slice(0, 4) || []} />,
    <AetherBrandStoryComponent key="brand-story" visible storyText={data?.brandStoryText} storyImage={data?.storyImage} />,
    <AetherFeatureGridComponent key="feature-grid" visible />,
    <AetherTestimonialsComponent key="testimonials" visible />,
    <AetherFAQComponent key="faq" visible />,
    <AetherContactComponent key="contact" visible />,
    <AetherNewsletterComponent key="newsletter" visible />,
    <AetherFooterComponent key="footer" visible />,
  ];
}

function SettingsPanel() {
  const { selectedNodeId, nodes } = useEditor((state) => ({
    selectedNodeId: [...(state.events.selected || [])][0] || null,
    nodes: state.nodes,
  }));

  if (!selectedNodeId || !nodes[selectedNodeId]) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center px-6">
        <div className="p-3 rounded-xl bg-gray-50 border border-gray-100 mb-4">
          <Layers className="w-6 h-6 text-gray-300" />
        </div>
        <p className="text-sm font-medium text-gray-500 mb-1">No Section Selected</p>
        <p className="text-[11px] text-gray-400 max-w-[180px]">Click on a section in the canvas to edit its settings.</p>
      </div>
    );
  }

  const node = nodes[selectedNodeId];
  const Settings = node.related?.settings;
  if (!Settings) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center px-6">
        <p className="text-sm text-gray-400">No settings for this section.</p>
      </div>
    );
  }

  return (
    <ScrollArea className="h-full">
      <Settings />
    </ScrollArea>
  );
}

function BlockPicker({ sectionList, resolver }: { sectionList: typeof pulseSectionList; resolver: Record<string, any> }) {
  const { actions, query, nodes } = useEditor((state) => ({
    nodes: state.nodes,
  }));

  const compToKey = useMemo(() => {
    const m = new Map<any, string>();
    Object.entries(resolver).forEach(([k, v]) => m.set(v, k));
    return m;
  }, [resolver]);

  const presentTypes = new Set<string>();
  Object.values(nodes).forEach((node) => {
    const key = compToKey.get(node.data.type);
    if (key && node.data.props?.visible !== false) presentTypes.add(key);
  });

  const handleAdd = useCallback((type: string) => {
    const Component = resolver[type];
    if (!Component) return;

    // If a hidden node of this type exists, just re-show it in place
    const existingHidden = Object.entries(nodes).find(
      ([, node]) => compToKey.get(node.data.type) === type && node.data.props?.visible === false
    );
    if (existingHidden) {
      actions.setProp(existingHidden[0], (p: any) => { p.visible = true; });
      return;
    }

    // Otherwise add a fresh node
    const nodeTree = query.parseReactElement(createElement(Component, { visible: true })).toNodeTree();
    const rootNode = query.node(ROOT_NODE).get();
    const canvasId = rootNode.data.linkedNodes?.['root-canvas'];
    if (!canvasId) return;
    actions.addNodeTree(nodeTree, canvasId);
  }, [actions, query, resolver, nodes, compToKey]);

  return (
    <div className="p-4 space-y-2 overflow-y-auto max-h-[calc(100vh-120px)]">
      <h3 className="text-[10px] uppercase tracking-widest font-semibold text-gray-400 mb-3">Sections</h3>
      {sectionList.map((s) => {
        const isPresent = presentTypes.has(s.type);
        return (
          <button
            key={s.type}
            onClick={() => !isPresent && handleAdd(s.type)}
            disabled={isPresent}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-sm transition-colors ${
              isPresent
                ? 'text-gray-300 cursor-not-allowed'
                : 'hover:bg-gray-100 text-gray-700 hover:text-gray-900'
            }`}
          >
            <span className={`text-base ${isPresent ? 'opacity-30' : ''}`}>{s.icon}</span>
            <span className={`flex-1 font-medium ${isPresent ? 'opacity-50' : ''}`}>{s.name}</span>
            <Plus className={`w-3.5 h-3.5 ${isPresent ? 'text-gray-200' : 'text-gray-400'}`} />
          </button>
        );
      })}
    </div>
  );
}

export default function CraftEditor({ template, preset, onSave, onBack }: { template: TemplateName; preset: string; onSave: () => void; onBack: () => void }) {
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);

  const resolver = template === 'pulse' ? pulseResolver : aetherResolver;
  const sectionList = template === 'pulse' ? pulseSectionList : aetherSectionList;

  const meta = TEMPLATE_META[template];
  const presetLabel = meta.presets.find((p) => p.key === preset)?.label || preset;

  return (
    <Editor resolver={{ Container, ...resolver }} enabled={true}>
      <style>{`@keyframes dash-rotate{to{stroke-dashoffset:-24}}[data-editor-canvas] *{cursor:none!important}`}</style>
      <EditorEnabledContext.Provider value={true}>
      <div className="h-screen flex flex-col bg-gray-50">
        <div className="h-14 bg-white border-b border-gray-200 flex items-center justify-between px-4 shrink-0 z-50">
          <div className="flex items-center gap-3">
            <button onClick={onBack} className="text-xs text-gray-400 hover:text-gray-700 transition-colors">← Back</button>
            <div className="w-px h-6 bg-gray-200" />
            <button onClick={() => setLeftOpen((v) => !v)} className={`p-1.5 rounded-lg transition-colors ${leftOpen ? 'bg-gray-100 text-gray-700' : 'text-gray-400 hover:text-gray-600'}`}>
              <PanelLeftOpen className="w-4 h-4" />
            </button>
            <span className="text-sm font-semibold text-gray-900 ml-2">{meta.name}</span>
            <span className="text-[10px] uppercase tracking-wider text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">{presetLabel}</span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setRightOpen((v) => !v)} className={`p-1.5 rounded-lg transition-colors ${rightOpen ? 'bg-gray-100 text-gray-700' : 'text-gray-400 hover:text-gray-600'}`}>
              <PanelRightOpen className="w-4 h-4" />
            </button>
            <div className="w-px h-6 bg-gray-200" />
            <button onClick={onSave} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-xl hover:bg-blue-700 transition-colors">
              <Save className="w-4 h-4" /> Save
            </button>
          </div>
        </div>
        <div className="flex-1 flex overflow-hidden">
          {leftOpen && (
            <div className="w-56 border-r border-gray-200 bg-white shrink-0 overflow-y-auto" data-lenis-prevent>
              <BlockPicker sectionList={sectionList} resolver={resolver} />
            </div>
          )}
          <div className="flex-1 overflow-y-auto bg-gray-100" data-lenis-prevent data-editor-canvas>
            <div className="max-w-7xl mx-auto my-8 shadow-xl rounded-2xl overflow-hidden border border-gray-200">
              <Frame>
                <Element is={Container} canvas id="root-canvas">
                  {buildFrameContent(template, preset)}
                </Element>
              </Frame>
            </div>
          </div>
          {rightOpen && (
            <div className="w-72 border-l border-gray-200 bg-white shrink-0 overflow-y-auto" data-lenis-prevent>
              <SettingsPanel />
            </div>
          )}
        </div>
      </div>
      <CustomCursor />
      </EditorEnabledContext.Provider>
    </Editor>
  );
}
