'use client';

import { useEffect, useState, useCallback } from 'react';

export function CustomCursor() {
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [label, setLabel] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    const target = e.target as HTMLElement;
    const canvas = document.querySelector('[data-editor-canvas]');
    if (!canvas || !canvas.contains(target)) {
      setVisible(false);
      return;
    }

    const sectionEl = target.closest('[data-section-label]');
    const sectionLabel = sectionEl?.getAttribute('data-section-label') || null;

    setPos({ x: e.clientX, y: e.clientY });
    setLabel(sectionLabel);
    setVisible(true);
  }, []);

  useEffect(() => {
    document.addEventListener('mousemove', handleMouseMove);
    return () => document.removeEventListener('mousemove', handleMouseMove);
  }, [handleMouseMove]);

  if (!visible) return null;

  return (
    <div
      style={{
        position: 'fixed',
        left: pos.x,
        top: pos.y,
        pointerEvents: 'none',
        zIndex: 99999,
        transform: 'translate(0, 0)',
      }}
    >
      <svg width="20" height="24" viewBox="0 0 20 24" fill="none">
        <path
          d="M2 2 L16 8 L10 19 Z"
          fill="black"
          stroke="black"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
      {label && (
        <div
          style={{
            position: 'absolute',
            left: 18,
            top: -2,
            whiteSpace: 'nowrap',
            background: 'black',
            color: 'white',
            fontSize: 10,
            padding: '2px 8px',
            borderRadius: 4,
            fontWeight: 600,
            letterSpacing: '0.05em',
            textTransform: 'uppercase',
          }}
        >
          {label}
        </div>
      )}
    </div>
  );
}
