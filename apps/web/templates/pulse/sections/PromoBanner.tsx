'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { EditableText } from '@/components/editor/editable-text';

interface PromoBannerProps {
  bannerImage: string;
  bannerHeading: string;
  bannerText: string;
  onCtaClick: () => void;
  buttonText?: string;
}

export default function PromoBanner({ bannerImage, bannerHeading, bannerText, onCtaClick, buttonText = 'Shop the Sale' }: PromoBannerProps) {
  return (
    <section className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6 }}
        className="relative rounded-[40px] overflow-hidden bg-gradient-to-r from-blue-600 to-purple-600 text-white p-10 md:p-16 flex flex-col md:flex-row items-center justify-between shadow-xl"
      >
        <div className="absolute inset-0 opacity-20 pointer-events-none">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white rounded-full blur-[80px]" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-white rounded-full blur-[80px]" />
        </div>

        <div className="relative z-10 max-w-xl text-center md:text-left mb-8 md:mb-0">
          <span className="inline-block px-4 py-1.5 rounded-full bg-white/20 backdrop-blur-md text-sm font-bold tracking-wider uppercase mb-6">
            <EditableText propKey="heading" tagName="span">{bannerHeading}</EditableText>
          </span>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold leading-tight mb-4">
            <EditableText propKey="text" tagName="span">{bannerText}</EditableText>
          </h2>
        </div>

        <div className="relative z-10 flex-shrink-0">
          <button
            onClick={onCtaClick}
            className="h-14 px-8 bg-white text-purple-600 hover:bg-gray-100 rounded-full text-lg shadow-xl hover:scale-105 transition-transform font-medium inline-flex items-center"
          >
            <EditableText propKey="buttonText" tagName="span">{buttonText}</EditableText>
          </button>
        </div>
      </motion.div>
    </section>
  );
}
