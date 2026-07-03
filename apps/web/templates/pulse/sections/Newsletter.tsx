'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Mail, CheckCircle2 } from 'lucide-react';
import { EditableText } from '@/components/editor/editable-text';

interface NewsletterProps {
  heading?: string;
  description?: string;
  successMessage?: string;
  placeholder?: string;
  buttonText?: string;
  buttonLoadingText?: string;
  legalText?: string;
}

export default function Newsletter({
  heading = 'Stay in the Loop',
  description = 'Subscribe to our newsletter and get 10% off your first purchase. Plus, be the first to know about new arrivals and exclusive offers.',
  successMessage = 'Thanks for subscribing! Check your inbox.',
  placeholder = 'Enter your email address',
  buttonText = 'Subscribe',
  buttonLoadingText = 'Subscribing...',
  legalText = 'By subscribing, you agree to our Privacy Policy and Terms of Service.',
}: NewsletterProps) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success'>('idle');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setStatus('loading');
    setTimeout(() => {
      setStatus('success');
      setEmail('');
      setTimeout(() => setStatus('idle'), 5000);
    }, 1000);
  };

  return (
    <section className="py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="relative rounded-[40px] overflow-hidden bg-white border border-gray-200 shadow-sm p-10 md:p-16 flex flex-col items-center text-center"
      >
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/5 rounded-full blur-[80px] pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-500/5 rounded-full blur-[80px] pointer-events-none" />

        <div className="w-16 h-16 bg-blue-500/10 text-blue-600 rounded-full flex items-center justify-center mb-6 relative z-10">
          <Mail className="w-8 h-8" />
        </div>

        <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-gray-900 mb-4 relative z-10">
          <EditableText propKey="heading" tagName="span">{heading}</EditableText>
        </h2>

        <p className="text-gray-500 text-lg max-w-xl mb-10 relative z-10">
          <EditableText propKey="description">{description}</EditableText>
        </p>

        <form onSubmit={handleSubmit} className="w-full max-w-md relative z-10">
          {status === 'success' ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex items-center justify-center gap-2 p-4 bg-emerald-500/10 text-emerald-600 rounded-full border border-emerald-500/20"
            >
              <CheckCircle2 className="w-5 h-5" />
              <span className="font-medium"><EditableText propKey="successMessage" tagName="span">{successMessage}</EditableText></span>
            </motion.div>
          ) : (
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="email"
                placeholder={placeholder}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={status === 'loading'}
                className="flex-1 h-14 px-6 rounded-full border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-shadow text-gray-900 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={status === 'loading'}
                className="h-14 px-8 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 text-white font-medium shadow-md hover:shadow-lg transition-all w-full sm:w-auto disabled:opacity-50"
              >
                {status === 'loading' ? buttonLoadingText : buttonText}
              </button>
            </div>
          )}
          <p className="text-xs text-gray-500 mt-4">
            <EditableText propKey="legalText">{legalText}</EditableText>
          </p>
        </form>
      </motion.div>
    </section>
  );
}
