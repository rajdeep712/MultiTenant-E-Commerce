'use client';

import React, { useCallback, useState, createElement, useMemo, useEffect, useRef } from 'react';
import { Editor, Frame, Element, useEditor, useNode, ROOT_NODE } from '@craftjs/core';
import { Save, Layers, Plus, PanelRightOpen, PanelLeftOpen, ChevronDown, Check, LoaderIcon, RotateCcw } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu';

import { loadTemplateModule } from './template-loader';
import type { TemplateModule } from './template-loader';
import type { TemplateName } from './helpers';
import { TEMPLATE_META, PRESET_ICONS } from './helpers';
import { EditorEnabledContext } from '@/components/editor/editor-context';
import { ActiveEditProvider } from '@/components/editor/active-edit-context';
import { CustomCursor } from '@/components/editor/custom-cursor';
import { api } from '@/lib/api';

const Container = ({ children }: { children?: React.ReactNode }) => {
  const { connectors } = useNode();
  return <div ref={(ref) => { if (ref) connectors.connect(ref); }} className="min-h-screen bg-background">{children}</div>;
};
Container.craft = { displayName: 'Container', props: {}, isCanvas: true, rules: { canMoveIn: () => true, canDrag: () => false, canDelete: () => false } };

function SettingsPanel() {
  const { selectedNodeId, nodes } = useEditor((state) => ({
    selectedNodeId: [...(state.events.selected || [])][0] || null,
    nodes: state.nodes,
  }));

  if (!selectedNodeId || !nodes[selectedNodeId]) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center px-6">
        <div className="p-3 rounded-xl bg-muted border border-border mb-4">
          <Layers className="w-6 h-6 text-muted-foreground" />
        </div>
        <p className="text-sm font-medium text-muted-foreground mb-1">No Section Selected</p>
        <p className="text-[11px] text-muted-foreground/60 max-w-[180px]">Click on a section in the canvas to edit its settings.</p>
      </div>
    );
  }

  const node = nodes[selectedNodeId];
  const Settings = node.related?.settings;
  if (!Settings) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center px-6">
        <p className="text-sm text-muted-foreground">No settings for this section.</p>
      </div>
    );
  }

  return (
    <ScrollArea className="h-full">
      <Settings />
    </ScrollArea>
  );
}

function BlockPicker({ sectionList, resolver }: { sectionList: TemplateModule['sectionList']; resolver: Record<string, any> }) {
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

    const existingHidden = Object.entries(nodes).find(
      ([, node]) => compToKey.get(node.data.type) === type && node.data.props?.visible === false
    );
    if (existingHidden) {
      actions.setProp(existingHidden[0], (p: any) => { p.visible = true; });
      return;
    }

    const nodeTree = query.parseReactElement(createElement(Component, { visible: true })).toNodeTree();
    const rootNode = query.node(ROOT_NODE).get();
    const canvasId = rootNode.data.linkedNodes?.['root-canvas'];
    if (!canvasId) return;
    actions.addNodeTree(nodeTree, canvasId);
  }, [actions, query, resolver, nodes, compToKey]);

  return (
    <div className="p-4 space-y-2 overflow-y-auto max-h-[calc(100vh-120px)]">
      <h3 className="text-[10px] uppercase tracking-widest font-semibold text-muted-foreground mb-3">Sections</h3>
      {sectionList.map((s) => {
        const isPresent = presentTypes.has(s.type);
        return (
          <button
            key={s.type}
            onClick={() => !isPresent && handleAdd(s.type)}
            disabled={isPresent}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-sm transition-colors ${isPresent
              ? 'text-muted-foreground/40 cursor-not-allowed'
              : 'hover:bg-accent text-muted-foreground hover:text-foreground'
              }`}
          >
            <span className={`text-base ${isPresent ? 'opacity-30' : ''}`}>{s.icon}</span>
            <span className={`flex-1 font-medium ${isPresent ? 'opacity-50' : ''}`}>{s.name}</span>
            <Plus className={`w-3.5 h-3.5 ${isPresent ? 'text-muted-foreground/30' : 'text-muted-foreground'}`} />
          </button>
        );
      })}
    </div>
  );
}

export const EDITOR_STATE_KEY = 'seller-store-editor-state';

function EditorStateLoader({ initialState }: { initialState?: string | null }) {
  const { actions } = useEditor();

  useEffect(() => {
    // When a state is passed in, this is an edit session. An empty value means
    // start from the preset, not from the onboarding draft in localStorage.
    if (initialState !== undefined) {
      if (initialState) {
        try {
          actions.deserialize(initialState);
        } catch {}
      }
      return;
    }

    const saved = localStorage.getItem(EDITOR_STATE_KEY);
    if (saved) {
      try {
        actions.deserialize(saved);
      } catch {}
    }
  }, [actions, initialState]);

  return null;
}

function SaveIndicator() {
  const { query, nodes } = useEditor((state) => ({
    nodes: state.nodes,
  }));
  const [status, setStatus] = useState<'draft' | 'editing'>('draft');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedRef = useRef<string>('');
  const readyRef = useRef(false);

  useEffect(() => {
    let current: string;
    try { current = query.serialize(); } catch { return; }

    if (!readyRef.current) {
      lastSavedRef.current = current;
      readyRef.current = true;
      return;
    }

    if (current === lastSavedRef.current) return;

    setStatus('editing');

    if (timerRef.current) clearTimeout(timerRef.current);

    timerRef.current = setTimeout(() => {
      try {
        localStorage.setItem(EDITOR_STATE_KEY, current);
        lastSavedRef.current = current;
      } catch {}
      setStatus('draft');
    }, 300);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [nodes, query]);

  return (
    <div className="flex items-center gap-1.5 px-3 text-xs">
      {status === 'editing' ? (
        <>
          <LoaderIcon className="w-3 h-3 text-foreground animate-spin" />
          <span className="text-foreground font-medium">Editing...</span>
        </>
      ) : (
        <>
          <Check className="w-3.5 h-3.5 text-muted-foreground/40" />
          <span className="text-muted-foreground/40">Draft</span>
        </>
      )}
    </div>
  );
}

function ResetButton({
  onReset,
}: {
  onReset: () => Promise<void> | void;
}) {
  const [resetting, setResetting] = useState(false);

  const handleClick = async () => {
    setResetting(true);
    try {
      await onReset();
    } finally {
      setResetting(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={resetting}
      title="Discard local changes and load the saved design"
      className="flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-wait disabled:opacity-60"
    >
      {resetting ? (
        <LoaderIcon className="w-3.5 h-3.5 animate-spin" />
      ) : (
        <RotateCcw className="w-3.5 h-3.5" />
      )}
      {resetting ? 'Loading...' : 'Reset to saved'}
    </button>
  );
}

function SaveButton({
  template,
  preset,
  endpoint = '/seller/save-customization',
  method = 'post',
  redirectUrl = '/dashboard',
  onSaved,
}: {
  template: string;
  preset: string;
  endpoint?: string;
  method?: 'post' | 'patch';
  redirectUrl?: string;
  onSaved?: () => void;
}) {
  const { query } = useEditor();
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      const editorState = query.serialize();
      await api.request({
        url: endpoint,
        method,
        data: { template, preset, editorState },
      });

      if (onSaved) onSaved();
      else window.location.href = redirectUrl;
    } catch {
      setSaving(false);
    }
  };

  return (
    <button
      onClick={handleSave}
      disabled={saving}
      className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl transition-colors bg-primary text-primary-foreground hover:bg-primary/90 ${saving ? 'opacity-70 cursor-not-allowed' : ''}`}
    >
      {saving ? <LoaderIcon className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
      {saving ? 'Saving...' : 'Save'}
    </button>
  );
}

export default function CraftEditor({ template, preset, storeLogo, storeName, onTemplateChange, onPresetChange, initialState, saveEndpoint, saveMethod, saveRedirectUrl, onSaved, onReset, editorKey = 0 }: {
  template: TemplateName;
  preset: string;
  storeLogo?: string | null;
  storeName?: string;
  onTemplateChange: (t: TemplateName) => void;
  onPresetChange: (p: string) => void;
  /** Pass a saved layout to edit it. Pass null to ignore the local draft. */
  initialState?: string | null;
  saveEndpoint?: string;
  saveMethod?: 'post' | 'patch';
  saveRedirectUrl?: string;
  onSaved?: () => void;
  onReset?: () => Promise<void> | void;
  editorKey?: number;
}) {
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [module, setModule] = useState<TemplateModule | null>(null);
  const [moduleLoading, setModuleLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setModuleLoading(true);
    setModule(null);
    loadTemplateModule(template).then((m) => {
      if (!cancelled) {
        setModule(m);
        setModuleLoading(false);
      }
    });
    return () => { cancelled = true; };
  }, [template]);

  const meta = TEMPLATE_META[template];
  const presetLabel = meta.presets.find((p) => p.key === preset)?.label || preset;

  if (moduleLoading || !module) {
    return (
      <div className="h-screen flex items-center justify-center bg-background">
        <LoaderIcon className="w-6 h-6 text-muted-foreground animate-spin" />
      </div>
    );
  }

  return (
    <Editor resolver={{ Container, ...module.resolver }} enabled={true} key={template + '-' + preset + '-' + (storeLogo || 'none') + '-' + editorKey}>
      <style>{`@keyframes dash-rotate{to{stroke-dashoffset:-24}}[data-editor-canvas] *{cursor:none!important}`}</style>
      <EditorStateLoader initialState={initialState} />
      <ActiveEditProvider>
      <EditorEnabledContext.Provider value={true}>
        <div className="h-screen flex flex-col bg-background">
          <div className="h-14 bg-background border-b border-border flex items-center justify-between px-4 shrink-0 z-50">
            <div className="flex items-center gap-3">
              <span className="font-display text-sm font-semibold text-foreground tracking-tight mr-1">{storeName || 'Marketly'}</span>
              <div className="w-px h-6 bg-border" />
              <button onClick={() => setLeftOpen((v) => !v)} className={`p-1.5 rounded-lg transition-colors ${leftOpen ? 'bg-accent text-foreground' : 'text-muted-foreground hover:text-foreground'}`}>
                <PanelLeftOpen className="w-4 h-4" />
              </button>
              <DropdownMenu>
                <DropdownMenuTrigger className="inline-flex items-center gap-1 text-sm font-semibold text-foreground ml-2 focus:outline-none">
                  {meta.name} <ChevronDown className="w-3 h-3 text-muted-foreground" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="rounded-xl">
                  {Object.entries(TEMPLATE_META).map(([key, m]) => (
                    <DropdownMenuItem key={key} onClick={() => onTemplateChange(key as TemplateName)} className="text-sm rounded-lg gap-2">
                      <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: m.accentColor }} />
                      {m.name}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              <DropdownMenu>
                <DropdownMenuTrigger className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground bg-muted px-2 py-0.5 rounded-full focus:outline-none">
                  {presetLabel} <ChevronDown className="w-2.5 h-2.5" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="rounded-xl">
                  {meta.presets.map((p) => (
                    <DropdownMenuItem key={p.key} onClick={() => onPresetChange(p.key)} className="text-xs gap-2 rounded-lg">
                      <span className="text-muted-foreground">{PRESET_ICONS[p.key]}</span>
                      {p.label}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            <div className="flex items-center gap-2">
              {initialState !== undefined && onReset && <ResetButton onReset={onReset} />}
              <SaveIndicator />
              <button onClick={() => setRightOpen((v) => !v)} className={`p-1.5 rounded-lg transition-colors ${rightOpen ? 'bg-accent text-foreground' : 'text-muted-foreground hover:text-foreground'}`}>
                <PanelRightOpen className="w-4 h-4" />
              </button>
              <div className="w-px h-6 bg-border" />
              <SaveButton
                template={template}
                preset={preset}
                endpoint={saveEndpoint}
                method={saveMethod}
                redirectUrl={saveRedirectUrl}
                onSaved={onSaved}
              />
            </div>
          </div>
          <div className="flex-1 flex overflow-hidden">
            {leftOpen && (
              <div className="w-56 border-r border-border bg-background shrink-0 overflow-y-auto" data-lenis-prevent>
                <BlockPicker sectionList={module.sectionList} resolver={module.resolver} />
              </div>
            )}
            <div className="flex-1 overflow-y-auto bg-muted" data-lenis-prevent data-editor-canvas>
              <div className="max-w-7xl mx-auto my-8 shadow-xl rounded-2xl overflow-hidden border border-border">
                <Frame>
                  <Element is={Container} canvas id="root-canvas">
                    {module.buildFrameContent(preset, storeLogo)}
                  </Element>
                </Frame>
              </div>
            </div>
            {rightOpen && (
              <div className="w-72 border-l border-border bg-background shrink-0 overflow-y-auto" data-lenis-prevent>
                <SettingsPanel />
              </div>
            )}
          </div>
        </div>
        <CustomCursor />
      </EditorEnabledContext.Provider>
      </ActiveEditProvider>
    </Editor>
  );
}
