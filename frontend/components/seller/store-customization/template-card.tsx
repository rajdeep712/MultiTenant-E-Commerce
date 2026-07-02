'use client';

import React, { useRef, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';

interface TemplateCardProps {
  title: string;
  description: string;
  accentColor: string;
  imageSrc: string;
  videoSrc: string;
  selected?: boolean;
  onClick?: () => void;
}

export default function TemplateCard({
  title,
  description,
  accentColor,
  imageSrc,
  videoSrc,
  selected = false,
  onClick,
}: TemplateCardProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [hovered, setHovered] = useState(false);

  const handleMouseEnter = useCallback(() => {
    setHovered(true);
    const video = videoRef.current;
    if (!video) return;
    if (!video.src) {
      video.src = videoSrc;
      video.load();
    }
    video.play();
  }, [videoSrc]);

  const handleMouseLeave = useCallback(() => {
    setHovered(false);
    videoRef.current?.pause();
  }, []);

  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`relative flex flex-col items-center rounded-2xl border-2 text-center transition-all cursor-pointer overflow-hidden bg-background ${
        selected
          ? 'border-primary bg-primary/5 shadow-lg shadow-foreground/10'
          : 'border-border hover:border-foreground/20 hover:shadow-md'
      }`}
    >
      {selected && (
        <div className="absolute top-3 right-3 z-20 w-7 h-7 bg-primary rounded-full flex items-center justify-center">
          <Check className="w-3.5 h-3.5 text-primary-foreground" />
        </div>
      )}

      {/* Preview area */}
      <div className="w-full aspect-video relative bg-muted overflow-hidden">
        {/* Static image — visible when not hovering */}
        <img
          src={imageSrc}
          alt={title}
          className="absolute inset-0 w-full h-full object-cover"
          style={{ display: hovered ? 'none' : 'block' }}
        />

        {/* Video — visible when hovering */}
        <video
          ref={videoRef}
          muted
          loop
          playsInline
          preload="none"
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          style={{ display: hovered ? 'block' : 'none' }}
        />
      </div>

      <div className="w-full p-5 space-y-1.5">
        <h3 className="text-lg font-bold text-foreground font-display">{title}</h3>
        <p className="text-xs text-muted-foreground leading-relaxed">{description}</p>
      </div>

      <div className="w-full h-1" style={{ backgroundColor: accentColor }} />
    </motion.button>
  );
}
