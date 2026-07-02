'use client';

import { useState, useRef, useCallback, useContext, useEffect } from 'react';
import { useNode } from '@craftjs/core';
import { EditorEnabledContext } from './editor-context';
import { useActiveEdit } from './active-edit-context';

interface EditableTextProps {
  propKey: string;
  children: React.ReactNode;
  tagName?: string;
  className?: string;
  placeholder?: string;
  multiline?: boolean;
}

export function EditableText({
  propKey,
  children,
  tagName = 'span',
  className,
  placeholder,
  multiline = false,
}: EditableTextProps) {
  const isEditor = useContext(EditorEnabledContext);

  if (!isEditor) {
    const Tag = tagName as any;
    return <Tag className={className}>{children}</Tag>;
  }

  return (
    <EditableTextInner
      propKey={propKey}
      tagName={tagName}
      className={className ?? ''}
      placeholder={placeholder ?? ''}
      multiline={multiline}
    >
      {children}
    </EditableTextInner>
  );
}

function EditableTextInner({
  propKey,
  children,
  tagName,
  className,
  placeholder,
  multiline,
}: Required<Pick<EditableTextProps, 'propKey' | 'tagName' | 'className' | 'placeholder' | 'multiline'>> & { children: React.ReactNode }) {
  const { actions: { setProp }, props: nodeProps, nodeId } = useNode((node) => ({
    props: node.data.props,
    selected: node.events.selected,
    nodeId: node.id,
  }));
  const { setActive } = useActiveEdit();

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
  const hasPropValue = nodeProps[propKey] !== undefined && nodeProps[propKey] !== null;

  const currentValue = hasPropValue ? nodeProps[propKey] : undefined;
  const displayValue = currentValue ?? children;

  const handleClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setDraft(String(displayValue));
    setEditing(true);
    setActive({ nodeId, propKey });
  }, [displayValue, nodeId, propKey, setActive]);

  useEffect(() => {
    if (editing) {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [editing]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const value = e.target.value;
    setDraft(value);
    setProp((p: any) => { p[propKey] = value; });
  }, [propKey, setProp]);

  const stopEditing = useCallback(() => {
    setEditing(false);
    setActive(null);
  }, [setActive]);

  const save = useCallback(() => {
    const trimmed = draft.trim();
    if (trimmed !== String(displayValue)) {
      setProp((p: any) => { p[propKey] = trimmed; });
    }
    stopEditing();
  }, [draft, displayValue, propKey, setProp, stopEditing]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !multiline) {
      e.preventDefault();
      save();
    }
    if (e.key === 'Escape') {
      setDraft(String(displayValue));
      stopEditing();
    }
  }, [save, multiline, displayValue, stopEditing]);

  if (editing) {
    const inputClass = `${className || ''} border-0 border-b-2 border-blue-400 bg-transparent outline-none px-0 py-0 w-full`;
    if (multiline) {
      return (
        <textarea
          ref={inputRef as any}
          value={draft}
          onChange={handleChange}
          onBlur={save}
          onKeyDown={handleKeyDown}
          className={`${inputClass} resize-none`}
          placeholder={placeholder}
          rows={2}
        />
      );
    }
    return (
      <input
        ref={inputRef as any}
        type="text"
        value={draft}
        onChange={handleChange}
        onBlur={save}
        onKeyDown={handleKeyDown}
        className={inputClass}
        placeholder={placeholder}
      />
    );
  }

  const Tag = tagName as any;
  return (
    <Tag
      onClick={handleClick}
      className={`${className || ''} cursor-text hover:outline-1 hover:outline-dashed hover:outline-gray-400 transition-all duration-150`}
      title="Click to edit"
    >
      {displayValue}
    </Tag>
  );
}
