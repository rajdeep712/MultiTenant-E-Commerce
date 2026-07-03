import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, Check } from 'lucide-react';
import { EditableText } from '@/components/editor/editable-text';

interface NewsletterProps {
  badgeText?: string;
  heading?: string;
  description?: string;
  placeholder?: string;
  buttonText?: string;
  successMessage?: string;
}

export default function Newsletter({ badgeText = 'The Dispatch', heading = 'Subtle releases. Seasonal essays. Direct to your inbox.', description = 'Subscribe to receive notice of limited production series, structural guidelines, and exclusive seasonal codes. No noise, ever.', placeholder = 'Enter your email address', buttonText = 'Subscribe', successMessage = 'You have joined the dispatch. Welcome to the Aether ecosystem.' }: NewsletterProps) {
  const [email, setEmail] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setIsSubmitted(true);
      setEmail('');
      setTimeout(() => setIsSubmitted(false), 5000);
    }, 1200);
  };

  return (
    <section id="newsletter-section" className="py-28 bg-white border-t border-[#ECE8E3] relative overflow-hidden select-none">
      
      {/* Soft abstract backdrop circles to convey luxurious organic texturing */}
      <div id="newsletter-bg-glow" className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-[#FAFAF8] pointer-events-none z-0" />

      <div id="newsletter-inner" className="relative max-w-4xl mx-auto px-6 text-center z-10 space-y-8">
        
        <div id="newsletter-meta" className="space-y-4">
          <span className="text-[10px] tracking-[0.25em] font-medium uppercase text-[#60564C] block">
            <EditableText propKey="badgeText" tagName="span">{badgeText}</EditableText>
          </span>
          <h2
            id="newsletter-title"
            className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-[#0B0805] max-w-2xl mx-auto leading-[1.1] font-['Space_Grotesk']"
          >
            <EditableText propKey="heading" tagName="span">{heading}</EditableText>
          </h2>
          <p className="text-xs sm:text-sm text-[#60564C] max-w-md mx-auto leading-relaxed font-sans pt-1">
            <EditableText propKey="description" tagName="span">{description}</EditableText>
          </p>
        </div>

        {/* Minimal input form */}
        <div id="newsletter-form-wrapper" className="max-w-md mx-auto pt-4">
          <form id="storefront-newsletter-form" onSubmit={handleSubscribe} className="relative flex flex-col sm:flex-row items-stretch sm:items-center space-y-3 sm:space-y-0 sm:space-x-3">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={placeholder}
              className="flex-1 px-5 py-4 rounded-[14px] bg-[#FAFAF8] border border-[#ECE8E3] placeholder-[#60564C]/40 text-sm text-[#0B0805] transition-all focus:outline-none focus:border-[#0B0805] focus:ring-1 focus:ring-[#0B0805]"
              disabled={isSubmitting || isSubmitted}
            />
            <button
              type="submit"
              disabled={isSubmitting || isSubmitted}
              className="px-6 py-4 rounded-[14px] text-xs font-semibold uppercase tracking-widest text-white transition-all duration-300 hover:shadow-lg disabled:opacity-50 cursor-pointer flex items-center justify-center space-x-2 bg-teal-700"
            >
              {isSubmitting ? (
                <span className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <EditableText propKey="buttonText" tagName="span">{buttonText}</EditableText>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </form>

          {/* Success message banner */}
          <AnimatePresence>
            {isSubmitted && (
              <motion.div
                id="newsletter-success-toast"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mt-4 p-4 rounded-[14px] bg-emerald-50 border border-emerald-100 text-emerald-800 flex items-center justify-center space-x-3 text-xs font-medium text-left"
              >
                <Check className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <EditableText propKey="successMessage" tagName="span">{successMessage}</EditableText>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

      </div>
    </section>
  );
}
