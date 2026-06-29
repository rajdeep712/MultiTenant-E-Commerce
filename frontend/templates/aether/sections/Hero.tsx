import { motion } from 'motion/react';
import { ArrowRight, Sparkles, Shield, Compass } from 'lucide-react';
import { EditableText } from '@/components/editor/editable-text';

interface HeroProps {
  heroTagline: string;
  heroHeading: string;
  heroDescription: string;
  heroImage: string;
  onCtaClick: () => void;
  onSecondaryCtaClick: () => void;
  ctaText?: string;
  secondaryCtaText?: string;
  badge1Title?: string;
  badge1Sub?: string;
  badge2Title?: string;
  badge2Sub?: string;
  badge3Title?: string;
  badge3Sub?: string;
}

export default function Hero({
  heroTagline,
  heroHeading,
  heroDescription,
  heroImage,
  onCtaClick,
  onSecondaryCtaClick,
  ctaText = 'Explore Collection',
  secondaryCtaText = 'View Story',
  badge1Title = 'Organic Sourcing',
  badge1Sub = 'Traceable coordinates',
  badge2Title = 'Heirloom Build',
  badge2Sub = 'Built to span generations',
  badge3Title = 'Carbon Neutral',
  badge3Sub = 'Compensated global dispatch',
}: HeroProps) {
  return (
    <section
      id="hero-section"
      className="relative min-h-[90vh] lg:min-h-[100vh] flex items-center pt-28 lg:pt-36 pb-16 overflow-hidden bg-[#FAFAF8] select-none"
    >
      {/* Soft radial background decorations and blurred shapes */}
      <div id="hero-bg-glow-1" className="absolute top-1/4 -left-1/4 w-[600px] h-[600px] rounded-full bg-teal-500/5 blur-[120px] pointer-events-none" />
      <div id="hero-bg-glow-2" className="absolute bottom-1/4 -right-1/4 w-[700px] h-[700px] rounded-full bg-amber-500/3 blur-[140px] pointer-events-none" />
      
      {/* Subtle architectural lines */}
      <div id="hero-decor-line-1" className="absolute top-0 left-[15%] w-[1px] h-full bg-[#ECE8E3]/40 pointer-events-none" />
      <div id="hero-decor-line-2" className="absolute top-0 right-[25%] w-[1px] h-full bg-[#ECE8E3]/40 pointer-events-none" />
      <div id="hero-decor-line-3" className="absolute top-[40%] left-0 w-full h-[1px] bg-[#ECE8E3]/40 pointer-events-none" />

      <div id="hero-container" className="relative max-w-7xl mx-auto px-6 md:px-12 w-full grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center z-10">
        
        {/* Left Column: Content */}
        <div id="hero-content" className="col-span-1 lg:col-span-6 flex flex-col justify-center space-y-8 lg:space-y-10 text-left">
          
          <div id="hero-badge-container" className="space-y-4">
            <motion.div
              id="hero-tagline-wrapper"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
              className="inline-flex items-center space-x-2 text-[11px] tracking-[0.25em] font-medium uppercase font-sans text-[#60564C]"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-teal-700" />
              <EditableText propKey="tagline" tagName="span">{heroTagline}</EditableText>
            </motion.div>

            <motion.h1
              id="hero-title"
              initial={{ opacity: 0, y: 25 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.1, ease: 'easeOut' }}
              className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[#0B0805] leading-[1.08] lg:leading-[1.05] font-['Space_Grotesk']"
            >
              <EditableText propKey="heading" tagName="span">{heroHeading}</EditableText>
            </motion.h1>
          </div>

          <motion.p
            id="hero-desc"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2, ease: 'easeOut' }}
            className="text-base sm:text-lg text-[#60564C] max-w-lg leading-relaxed font-sans"
          >
            <EditableText propKey="description">{heroDescription}</EditableText>
          </motion.p>

          {/* Action Buttons */}
          <motion.div
            id="hero-actions"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3, ease: 'easeOut' }}
            className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-4 sm:space-y-0 sm:space-x-6"
          >
            <button
              id="hero-primary-cta"
              onClick={onCtaClick}
              className="px-8 py-4 rounded-[14px] text-xs font-semibold uppercase tracking-widest text-white transition-all duration-300 flex items-center justify-center space-x-3 shadow-sm hover:shadow-md cursor-pointer bg-teal-700 hover:bg-teal-800"
            >
              <EditableText propKey="ctaText" tagName="span">{ctaText}</EditableText>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              id="hero-secondary-cta"
              onClick={onSecondaryCtaClick}
              className="px-8 py-4 rounded-[14px] text-xs font-semibold uppercase tracking-widest text-[#0B0805] border border-[#ECE8E3] hover:border-[#0B0805]/40 hover:bg-[#0B0805]/5 transition-all duration-300 bg-white cursor-pointer flex items-center justify-center"
            >
              <EditableText propKey="secondaryCtaText" tagName="span">{secondaryCtaText}</EditableText>
            </button>
          </motion.div>

          {/* Premium Trust Badges */}
          <motion.div
            id="hero-trust-badges"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.5 }}
            className="pt-8 lg:pt-12 border-t border-[#ECE8E3] grid grid-cols-3 gap-4"
          >
            <div id="trust-badge-1" className="flex flex-col space-y-1">
              <Compass className="w-4 h-4 stroke-[1.2] text-[#60564C]/70 mb-1" />
              <span className="text-[10px] tracking-wider uppercase font-semibold text-[#0B0805]"><EditableText propKey="badge1Title" tagName="span">{badge1Title}</EditableText></span>
              <span className="text-[9px] text-[#60564C] leading-snug"><EditableText propKey="badge1Sub" tagName="span">{badge1Sub}</EditableText></span>
            </div>
            <div id="trust-badge-2" className="flex flex-col space-y-1">
              <Shield className="w-4 h-4 stroke-[1.2] text-[#60564C]/70 mb-1" />
              <span className="text-[10px] tracking-wider uppercase font-semibold text-[#0B0805]"><EditableText propKey="badge2Title" tagName="span">{badge2Title}</EditableText></span>
              <span className="text-[9px] text-[#60564C] leading-snug"><EditableText propKey="badge2Sub" tagName="span">{badge2Sub}</EditableText></span>
            </div>
            <div id="trust-badge-3" className="flex flex-col space-y-1">
              <Sparkles className="w-4 h-4 stroke-[1.2] text-[#60564C]/70 mb-1" />
              <span className="text-[10px] tracking-wider uppercase font-semibold text-[#0B0805]"><EditableText propKey="badge3Title" tagName="span">{badge3Title}</EditableText></span>
              <span className="text-[9px] text-[#60564C] leading-snug"><EditableText propKey="badge3Sub" tagName="span">{badge3Sub}</EditableText></span>
            </div>
          </motion.div>

        </div>

        {/* Right Column: Image with slight container overflow & animation */}
        <div id="hero-image-wrapper" className="col-span-1 lg:col-span-6 relative flex justify-center items-center">
          
          {/* Circular Frame decoration behind the image */}
          <div
            id="hero-image-backdrop-circle"
            className="absolute w-[85%] aspect-square rounded-full border border-[#ECE8E3]/50 pointer-events-none"
            style={{
              background: `radial-gradient(circle, rgba(255,255,255,0.7) 0%, rgba(250,250,248,0.2) 70%)`,
            }}
          />

          <motion.div
            id="hero-image-floating-container"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.2, ease: 'easeOut' }}
            className="relative w-full aspect-[4/5] rounded-[22px] overflow-visible shadow-sm border border-[#ECE8E3]/30 bg-white max-w-md sm:max-w-lg lg:max-w-none"
          >
            {/* The Floating Image itself with slight overflow and smooth float animation */}
            <motion.div
              id="hero-lifestyle-image-frame"
              animate={{
                y: [0, -10, 0],
              }}
              transition={{
                duration: 6,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              className="absolute inset-0 -top-8 -bottom-4 -left-4 -right-4 rounded-[22px] overflow-hidden"
            >
              <img
                id="hero-lifestyle-img"
                src={heroImage}
                alt={heroHeading}
                className="w-full h-full object-cover object-center rounded-[22px] transition-transform duration-700 hover:scale-105"
                referrerPolicy="no-referrer"
              />
              <div id="hero-image-overlay" className="absolute inset-0 bg-gradient-to-t from-black/5 via-transparent to-transparent pointer-events-none" />
            </motion.div>
          </motion.div>
        </div>

      </div>
    </section>
  );
}
