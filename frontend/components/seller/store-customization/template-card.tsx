'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';

interface TemplateCardProps {
  title: string;
  description: string;
  accentColor: string;
  icon: React.ReactNode;
  selected?: boolean;
  onClick?: () => void;
}

export default function TemplateCard({
  title,
  description,
  accentColor,
  icon,
  selected = false,
  onClick,
}: TemplateCardProps) {
  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={`relative flex flex-col items-center justify-center p-10 rounded-3xl border-2 text-center transition-all cursor-pointer ${
        selected
          ? 'border-blue-600 bg-blue-50 shadow-lg shadow-blue-200/40'
          : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-md'
      }`}
    >
      {selected && (
        <div className="absolute top-4 right-4 w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
          <Check className="w-4 h-4 text-white" />
        </div>
      )}
      <div
        className="w-20 h-20 rounded-2xl flex items-center justify-center mb-6"
        style={{ backgroundColor: accentColor + '15', color: accentColor }}
      >
        {icon}
      </div>
      <h3 className="text-xl font-bold text-gray-900 mb-2">{title}</h3>
      <p className="text-sm text-gray-500 max-w-xs">{description}</p>
    </motion.button>
  );
}
