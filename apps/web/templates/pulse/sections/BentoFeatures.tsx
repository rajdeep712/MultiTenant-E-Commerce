'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Zap, RotateCcw, Users, Lock, Leaf } from 'lucide-react';
import { EditableText } from '@/components/editor/editable-text';

interface BentoFeaturesProps {
  heading?: string;
  subheading?: string;
  feature1Title?: string;
  feature1Desc?: string;
  feature2Title?: string;
  feature2Desc?: string;
  feature3Value?: string;
  feature3Desc?: string;
  feature4Title?: string;
  feature4Desc?: string;
  feature5Title?: string;
  feature5Desc?: string;
}

const slideUp = {
  hidden: { opacity: 0, y: 40 },
  visible: {
    opacity: 1, y: 0,
    transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] as const }
  }
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1, delayChildren: 0.1 }
  }
};

export default function BentoFeatures({
  heading = 'Why Choose PULSE?',
  subheading = "We don't just sell products; we deliver an experience crafted with obsession for quality and service.",
  feature1Title = 'Lightning Fast Delivery',
  feature1Desc = 'Order today, get it tomorrow. Our optimized logistics network ensures your package arrives when you need it.',
  feature2Title = '30-Day Returns',
  feature2Desc = 'Not completely satisfied? Return it within 30 days for a full refund, no questions asked.',
  feature3Value = '500K+',
  feature3Desc = 'Happy Customers Worldwide',
  feature4Title = 'Secure Checkout',
  feature4Desc = 'State-of-the-art encryption ensures your payment details are completely safe and secure.',
  feature5Title = 'Sustainability First',
  feature5Desc = 'Eco-friendly packaging and carbon-neutral shipping on every order to protect our planet.',
}: BentoFeaturesProps) {
  return (
    <section className="py-24 bg-background overflow-hidden relative">
      <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-blue-500/5 rounded-full blur-[120px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-100px' }}
          variants={slideUp}
          className="text-center mb-16"
        >
          <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-gray-900 mb-4"><EditableText propKey="heading" tagName="span">{heading}</EditableText></h2>
          <p className="text-gray-500 text-lg max-w-2xl mx-auto"><EditableText propKey="subheading">{subheading}</EditableText></p>
        </motion.div>

        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={staggerContainer}
          className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6 auto-rows-[240px]"
        >
          <motion.div
            variants={slideUp}
            className="md:col-span-2 lg:col-span-2 row-span-1 bg-white rounded-[32px] p-8 border border-gray-200 shadow-sm flex items-center relative overflow-hidden group hover:border-blue-400/30 transition-colors"
          >
            <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl group-hover:bg-blue-500/20 transition-colors" />
            <div className="relative z-10 pr-32">
              <div className="w-14 h-14 rounded-2xl bg-blue-500/10 flex items-center justify-center mb-6 text-blue-600">
                <Zap className="w-7 h-7" />
              </div>
              <h3 className="text-2xl font-bold mb-2 text-gray-900"><EditableText propKey="feature1Title" tagName="span">{feature1Title}</EditableText></h3>
              <p className="text-gray-500"><EditableText propKey="feature1Desc">{feature1Desc}</EditableText></p>
            </div>
          </motion.div>

          <motion.div
            variants={slideUp}
            className="md:col-span-1 lg:col-span-1 row-span-1 bg-white rounded-[32px] p-8 border border-gray-200 shadow-sm relative overflow-hidden group hover:border-purple-400/30 transition-colors"
          >
            <div className="w-12 h-12 rounded-2xl bg-purple-500/10 flex items-center justify-center mb-6 text-purple-600">
              <RotateCcw className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold mb-2 text-gray-900"><EditableText propKey="feature2Title" tagName="span">{feature2Title}</EditableText></h3>
            <p className="text-gray-500 text-sm"><EditableText propKey="feature2Desc">{feature2Desc}</EditableText></p>
          </motion.div>

          <motion.div
            variants={slideUp}
            className="md:col-span-1 lg:col-span-1 row-span-1 bg-gradient-to-r from-blue-600 to-purple-600 rounded-[32px] p-8 shadow-lg text-white relative overflow-hidden flex flex-col justify-between"
          >
            <div className="absolute inset-0 bg-black/10 mix-blend-overlay" />
            <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-white mb-6">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-3xl font-bold mb-1"><EditableText propKey="feature3Value" tagName="span">{feature3Value}</EditableText></h3>
              <p className="text-blue-100 font-medium text-sm"><EditableText propKey="feature3Desc">{feature3Desc}</EditableText></p>
            </div>
          </motion.div>

          <motion.div
            variants={slideUp}
            className="md:col-span-2 lg:col-span-2 row-span-1 bg-white rounded-[32px] p-8 border border-gray-200 shadow-sm relative overflow-hidden group hover:border-emerald-400/30 transition-colors flex items-center"
          >
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 flex items-center justify-center mr-6 text-emerald-600 flex-shrink-0">
              <Lock className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-xl font-bold mb-2 text-gray-900"><EditableText propKey="feature4Title" tagName="span">{feature4Title}</EditableText></h3>
              <p className="text-gray-500 text-sm max-w-sm"><EditableText propKey="feature4Desc">{feature4Desc}</EditableText></p>
              <div className="flex gap-2 mt-4 opacity-50">
                <div className="h-8 w-12 bg-gray-100 rounded flex items-center justify-center text-xs">Visa</div>
                <div className="h-8 w-12 bg-gray-100 rounded flex items-center justify-center text-xs">MC</div>
                <div className="h-8 w-12 bg-gray-100 rounded flex items-center justify-center text-xs">PP</div>
              </div>
            </div>
          </motion.div>

          <motion.div
            variants={slideUp}
            className="md:col-span-1 lg:col-span-2 row-span-1 bg-white rounded-[32px] p-8 border border-gray-200 shadow-sm relative overflow-hidden group hover:border-orange-400/30 transition-colors"
          >
            <div className="w-14 h-14 rounded-2xl bg-orange-500/10 flex items-center justify-center mb-6 text-orange-600">
              <Leaf className="w-7 h-7" />
            </div>
            <h3 className="text-2xl font-bold mb-2 text-gray-900"><EditableText propKey="feature5Title" tagName="span">{feature5Title}</EditableText></h3>
            <p className="text-gray-500"><EditableText propKey="feature5Desc">{feature5Desc}</EditableText></p>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
