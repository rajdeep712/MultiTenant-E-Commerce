import { motion, AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';

interface AnnouncementBarProps {
  visible: boolean;
  onClose: () => void;
}

export default function AnnouncementBar({ visible, onClose }: AnnouncementBarProps) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          id="announcement-bar-container"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          className="fixed top-0 left-0 right-0 text-xs tracking-wider uppercase py-2.5 px-4 text-center text-white select-none z-50 flex items-center justify-center overflow-hidden bg-[#0B0805]"
        >
          <span id="announcement-bar-text" className="font-sans font-medium">
            Free Express Shipping on Orders Over $300
          </span>
          <button
            id="announcement-bar-close-btn"
            onClick={onClose}
            className="absolute right-4 p-1 rounded-full text-white/70 hover:text-white hover:bg-white/10 transition-colors duration-200"
            aria-label="Dismiss announcement"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
