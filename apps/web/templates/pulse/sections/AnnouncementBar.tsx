'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { EditableText } from '@/components/editor/editable-text';

export const DEFAULT_PULSE_ANNOUNCEMENT = 'Free shipping on orders over ₹499.';

interface AnnouncementBarProps {
  visible: boolean;
  onClose: () => void;
  text?: string;
}

export default function AnnouncementBar({
  visible,
  onClose,
  text = DEFAULT_PULSE_ANNOUNCEMENT,
}: AnnouncementBarProps) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          className="bg-gradient-to-r from-blue-600 to-purple-600 text-white py-2.5 px-4 relative z-50 text-center text-sm"
        >
          <div className="max-w-7xl mx-auto flex items-center justify-center">
            <p className="font-medium">
              <EditableText propKey="text" tagName="span">{text}</EditableText>
            </p>
            <button
              onClick={onClose}
              aria-label="Dismiss announcement"
              className="absolute right-4 top-1/2 -translate-y-1/2 p-1 hover:bg-white/20 rounded-full transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
