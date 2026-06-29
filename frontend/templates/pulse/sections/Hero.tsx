'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, ShieldCheck, RefreshCw, HeadphonesIcon } from 'lucide-react';
import { EditableText } from '@/components/editor/editable-text';

interface HeroProps {
  heroTagline: string;
  heroHeading: string;
  heroDescription: string;
  heroImage: string;
  onCtaClick: () => void;
  onSecondaryCtaClick?: () => void;
  ctaText?: string;
  secondaryCtaText?: string;
  badge1Text?: string;
  badge2Text?: string;
  badge3Text?: string;
  product1Name?: string;
  product1Price?: string;
  product1Image?: string;
  product2Name?: string;
  product2Price?: string;
  product2Image?: string;
  product3Name?: string;
  product3Price?: string;
  product3Image?: string;
}

const slideUp = {
  hidden: { opacity: 0, y: 40 },
  visible: {
    opacity: 1, y: 0,
    transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] as const }
  }
};

const floatAnimation = {
  y: [0, -15, 0],
  transition: { duration: 4, repeat: Infinity, ease: 'easeInOut' as const }
};

const floatAnimationReverse = {
  y: [0, 15, 0],
  transition: { duration: 4.5, repeat: Infinity, ease: 'easeInOut' as const }
};

export default function Hero({ heroTagline, heroHeading, heroDescription, onCtaClick, onSecondaryCtaClick, ctaText = 'Shop Now', secondaryCtaText = 'Explore Categories', badge1Text = 'Secure Payment', badge2Text = 'Free Returns', badge3Text = '24/7 Support', product1Name = 'Aero Headphones', product1Price = '₹2,999', product1Image = 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&h=600&fit=crop&auto=format', product2Name = 'Smartwatch X', product2Price = '₹1,999', product2Image = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&h=400&fit=crop&auto=format', product3Name = 'Urban Backpack', product3Price = '₹1,299', product3Image = 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&h=400&fit=crop&auto=format' }: HeroProps) {
  return (
    <section className="relative min-h-[90vh] flex items-center overflow-hidden bg-white">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div
          animate={{ x: [0, 50, 0], y: [0, -30, 0] }}
          transition={{ duration: 15, repeat: Infinity, ease: 'linear' }}
          className="absolute -top-64 -right-32 w-[600px] h-[600px] bg-blue-500/10 rounded-full blur-[100px]"
        />
        <motion.div
          animate={{ x: [0, -40, 0], y: [0, 50, 0] }}
          transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
          className="absolute -bottom-40 -left-20 w-[500px] h-[500px] bg-purple-500/10 rounded-full blur-[100px]"
        />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 w-full grid lg:grid-cols-2 gap-12 items-center py-20">
        <div className="max-w-2xl">
          <motion.div
            initial="hidden"
            animate="visible"
            variants={{
              hidden: { opacity: 0 },
              visible: { opacity: 1, transition: { staggerChildren: 0.2 } }
            }}
          >
            <motion.div variants={slideUp} className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 text-blue-600 font-medium text-sm mb-6 border border-blue-500/20">
              <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
              <EditableText propKey="tagline" tagName="span">{heroTagline}</EditableText>
            </motion.div>

            <motion.h1 variants={slideUp} className="text-6xl sm:text-7xl lg:text-[88px] font-bold tracking-tighter leading-[1.05] mb-6 text-gray-900">
              <EditableText propKey="heading" tagName="span">{heroHeading}</EditableText>
            </motion.h1>

            <motion.p variants={slideUp} className="text-lg sm:text-xl text-gray-500 mb-10 leading-relaxed max-w-lg">
              <EditableText propKey="description">{heroDescription}</EditableText>
            </motion.p>

            <motion.div variants={slideUp} className="flex flex-wrap items-center gap-4 mb-12">
              <button
                onClick={onCtaClick}
                className="h-14 px-8 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 text-white text-base hover:opacity-90 transition-opacity font-medium inline-flex items-center"
              >
                <EditableText propKey="ctaText" tagName="span">{ctaText}</EditableText> <ArrowRight className="ml-2 w-5 h-5" />
              </button>
              <button
                onClick={onSecondaryCtaClick}
                className="h-14 px-8 rounded-full text-base border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 font-medium inline-flex items-center"
              >
                <EditableText propKey="secondaryCtaText" tagName="span">{secondaryCtaText}</EditableText>
              </button>
            </motion.div>

            <motion.div variants={slideUp} className="flex items-center gap-6 sm:gap-8 pt-6 border-t border-gray-200/60">
              <div className="flex items-center gap-2 text-sm font-medium text-gray-500">
                <ShieldCheck className="w-5 h-5 text-blue-600" /> <EditableText propKey="badge1Text" tagName="span">{badge1Text}</EditableText>
              </div>
              <div className="flex items-center gap-2 text-sm font-medium text-gray-500">
                <RefreshCw className="w-5 h-5 text-blue-600" /> <EditableText propKey="badge2Text" tagName="span">{badge2Text}</EditableText>
              </div>
              <div className="flex items-center gap-2 text-sm font-medium text-gray-500 hidden sm:flex">
                <HeadphonesIcon className="w-5 h-5 text-blue-600" /> <EditableText propKey="badge3Text" tagName="span">{badge3Text}</EditableText>
              </div>
            </motion.div>
          </motion.div>
        </div>

        <div className="relative h-[600px] hidden lg:block perspective-1000">
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 1, ease: 'easeOut' }}
            className="absolute inset-0 w-full h-full"
          >
            <motion.div
              animate={floatAnimation}
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 bg-white rounded-[32px] p-4 shadow-xl z-20 border border-gray-200/50 rotate-[-2deg] hover:rotate-0 transition-transform duration-500 cursor-pointer"
            >
              <div className="aspect-[4/5] rounded-[24px] overflow-hidden mb-4 bg-gray-100">
                {product1Image ? <img src={product1Image} alt={product1Name} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-gray-100" />}
              </div>
              <div className="space-y-1 px-2 pb-2">
                <h3 className="font-bold text-lg text-gray-900">{product1Name}</h3>
                <div className="flex justify-between items-center">
                  <p className="text-gray-500 text-sm">Electronics</p>
                  <p className="font-bold text-gray-900">{product1Price}</p>
                </div>
              </div>
            </motion.div>

            <motion.div
              animate={floatAnimationReverse}
              className="absolute top-[10%] right-[5%] w-56 bg-white rounded-[24px] p-3 shadow-xl z-10 border border-gray-200/50 rotate-[8deg] opacity-90 blur-[0.5px] hover:blur-none transition-all duration-300"
            >
              <div className="aspect-square rounded-[16px] overflow-hidden mb-3 bg-gray-100">
                {product2Image ? <img src={product2Image} alt={product2Name} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-gray-100" />}
              </div>
              <div className="px-1 pb-1">
                <h3 className="font-semibold text-sm text-gray-900">{product2Name}</h3>
                <p className="font-bold text-sm mt-1 text-gray-900">{product2Price}</p>
              </div>
            </motion.div>

            <motion.div
              animate={floatAnimation}
              className="absolute bottom-[10%] left-[5%] w-60 bg-white rounded-[24px] p-3 shadow-xl z-30 border border-gray-200/50 rotate-[-6deg] opacity-95 blur-[0.5px] hover:blur-none transition-all duration-300"
            >
              <div className="aspect-square rounded-[16px] overflow-hidden mb-3 bg-gray-100">
                {product3Image ? <img src={product3Image} alt={product3Name} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-gray-100" />}
              </div>
              <div className="px-1 pb-1">
                <h3 className="font-semibold text-sm text-gray-900">{product3Name}</h3>
                <p className="font-bold text-sm mt-1 text-gray-900">{product3Price}</p>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
