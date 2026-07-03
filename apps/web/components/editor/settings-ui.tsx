'use client';

import React, { useRef, useCallback, useEffect } from 'react';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { useActiveEdit } from './active-edit-context';

export function SettingsPanel({ title, visible, onToggle, children }: { title: string; visible: boolean; onToggle: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <div className="px-4 py-5 space-y-5">
      {/* Section header card */}
      <div className="flex items-center justify-between bg-muted -mx-4 -mt-5 px-4 py-3 border-b border-border">
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">{visible ? 'Visible' : 'Hidden'}</span>
          <Switch
            checked={visible}
            onCheckedChange={onToggle}
            className="data-[state=checked]:bg-primary data-[state=unchecked]:bg-muted-foreground/30"
          />
        </div>
      </div>
      <div className="space-y-4">
        {children}
      </div>
    </div>
  );
}

export function SettingsSection({ title, icon, children }: { title?: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="space-y-3">
      {title && (
        <div className="flex items-center gap-1.5">
          {icon && <span className="text-muted-foreground">{icon}</span>}
          <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">{title}</span>
        </div>
      )}
      <div className="space-y-3 bg-muted/80 rounded-xl px-3.5 py-3 border border-border">
        {children}
      </div>
    </div>
  );
}

const fieldNameFromLabel = (label: string) =>
  label.toLowerCase().replace(/[^a-z0-9]+/g, '');

export function TextField({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  const { active } = useActiveEdit();
  const fieldName = fieldNameFromLabel(label);
  const isActive = active?.propKey.toLowerCase() === fieldName;
  const divRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isActive && divRef.current) {
      divRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [isActive]);

  return (
    <div ref={divRef} data-field-name={fieldName} className="space-y-1">
      <label className={`block text-[11px] font-medium tracking-wide transition-colors ${isActive ? 'text-foreground' : 'text-muted-foreground'}`}>{label}</label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full h-9 px-3 text-sm bg-background border rounded-lg text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all ${isActive ? 'border-primary ring-2 ring-primary/20' : 'border-border focus:border-foreground/30'}`}
      />
    </div>
  );
}

export function TextAreaField({ label, value, onChange, placeholder, rows = 3 }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; rows?: number }) {
  const { active } = useActiveEdit();
  const fieldName = fieldNameFromLabel(label);
  const isActive = active?.propKey.toLowerCase() === fieldName;
  const divRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (isActive && divRef.current) {
      divRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [isActive]);

  const resize = useCallback((el: HTMLTextAreaElement) => {
    el.style.height = 'auto';
    el.style.height = el.scrollHeight + 'px';
  }, []);

  useEffect(() => {
    if (textareaRef.current) resize(textareaRef.current);
  }, [value, resize]);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onChange(e.target.value);
    resize(e.target);
  };

  return (
    <div ref={divRef} data-field-name={fieldName} className="space-y-1">
      <label className={`block text-[11px] font-medium tracking-wide transition-colors ${isActive ? 'text-foreground' : 'text-muted-foreground'}`}>{label}</label>
      <textarea
        ref={textareaRef}
        value={value}
        onChange={handleChange}
        placeholder={placeholder}
        rows={rows}
        className={`w-full px-3 py-2 text-sm bg-background border rounded-lg text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all resize-none overflow-hidden ${isActive ? 'border-primary ring-2 ring-primary/20' : 'border-border focus:border-foreground/30'}`}
      />
    </div>
  );
}

export { ImageUpload } from './image-upload';
