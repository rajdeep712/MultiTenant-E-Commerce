'use client';

import { lazy, Suspense, useContext } from 'react';
import { EditorEnabledContext } from './editor-context';

const EditableTextInner = lazy(() => import('./editable-text-inner'));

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
  const Tag = tagName as any;

  if (!isEditor) {
    return <Tag className={className}>{children}</Tag>;
  }

  return (
    <Suspense fallback={<Tag className={className}>{children}</Tag>}>
      <EditableTextInner
        propKey={propKey}
        tagName={tagName}
        className={className ?? ''}
        placeholder={placeholder ?? ''}
        multiline={multiline}
      >
        {children}
      </EditableTextInner>
    </Suspense>
  );
}
