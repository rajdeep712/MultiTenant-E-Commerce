'use client';

import { useEffect, useState } from 'react';

const M_PATH = 'M 30 140 L 30 20 L 90 85 L 150 20 L 150 140';

export function LoadingSplash({ onComplete }: { onComplete: () => void }) {
  const [phase, setPhase] = useState<'draw' | 'glow'>('draw');

  useEffect(() => {
    const t1 = setTimeout(() => setPhase('glow'), 1400);
    const t2 = setTimeout(() => onComplete(), 3200);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [onComplete]);

  return (
    <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-background">
      <style>{`
        @keyframes draw-m {
          0% { stroke-dashoffset: 500; }
          100% { stroke-dashoffset: 0; }
        }
        @keyframes glow-pulse {
          0%, 100% {
            filter: drop-shadow(0 0 6px var(--glow-color));
            opacity: 0.8;
          }
          50% {
            filter: drop-shadow(0 0 28px var(--glow-color));
            opacity: 1;
          }
        }
        @keyframes fade-out {
          0% { opacity: 1; }
          100% { opacity: 0; }
        }
      `}</style>

      <svg
        width="180"
        height="160"
        viewBox="0 0 180 160"
        className={`${phase === 'glow' ? 'animate-[glow-pulse_1.2s_ease-in-out_infinite]' : ''}`}
        style={{
          animation: phase === 'draw' ? 'draw-m 1.4s ease-out forwards' : undefined,
          '--glow-color': 'var(--accent, rgba(45,192,136,0.3))',
        } as React.CSSProperties}
      >
        <path
          d={M_PATH}
          fill="none"
          stroke="var(--accent, #2dc088)"
          strokeWidth="16"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={
            phase === 'draw'
              ? { strokeDasharray: 500, strokeDashoffset: 500 }
              : { strokeDasharray: 500, strokeDashoffset: 0 }
          }
        />
      </svg>

      {phase === 'glow' && (
        <div
          className="mt-6 flex items-center gap-1.5"
          style={{
            animation: 'glow-pulse 1.2s ease-in-out infinite',
            '--glow-color': 'var(--accent, rgba(45,192,136,0.3))',
          } as React.CSSProperties}
        >
          <span className="h-2 w-2 rounded-full bg-[var(--accent,#2dc088)]" />
          <span className="h-2 w-2 rounded-full bg-[var(--accent,#2dc088)] opacity-60" />
          <span className="h-2 w-2 rounded-full bg-[var(--accent,#2dc088)] opacity-30" />
        </div>
      )}
    </div>
  );
}
