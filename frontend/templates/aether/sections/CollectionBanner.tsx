import { motion } from 'motion/react';
import { EditableText } from '@/components/editor/editable-text';

interface CollectionBannerProps {
  bannerImage: string;
  bannerHeading: string;
  bannerText: string;
  onCtaClick: () => void;
  badgeText?: string;
  buttonText?: string;
}

export default function CollectionBanner({
  bannerImage,
  bannerHeading,
  bannerText,
  onCtaClick,
  badgeText = 'The Philosophy of Less',
  buttonText = 'Discover the Series',
}: CollectionBannerProps) {
  return (
    <section id="collection-banner-section" className="relative h-[65vh] min-h-[480px] w-full flex items-center justify-center overflow-hidden select-none">
      {/* Absolute image background with premium parallax and zoom effect */}
      <div id="banner-image-container" className="absolute inset-0">
        <img
          id="banner-bg-image"
          src={bannerImage}
          alt={bannerHeading}
          className="w-full h-full object-cover object-center scale-102 filter brightness-[0.8]"
          referrerPolicy="no-referrer"
        />
        {/* Soft elegant gradient overlays */}
        <div id="banner-left-overlay" className="absolute inset-0 bg-gradient-to-r from-[#0B0805]/70 via-[#0B0805]/40 to-transparent" />
        <div id="banner-bottom-overlay" className="absolute inset-0 bg-gradient-to-t from-[#FAFAF8] via-transparent to-[#FAFAF8]/10" />
      </div>

      {/* Grid container with aligned elements */}
      <div id="banner-content-container" className="relative max-w-7xl mx-auto px-6 md:px-12 w-full z-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div id="banner-content-inner" className="lg:col-span-7 flex flex-col items-start justify-center space-y-6 md:space-y-8 text-left text-white">
          
          <motion.div
            id="banner-meta"
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-100px' }}
            transition={{ duration: 0.5 }}
          >
            <span className="text-[10px] tracking-[0.25em] font-medium uppercase text-white/70 block mb-2">
              <EditableText propKey="badgeText" tagName="span">{badgeText}</EditableText>
            </span>
            <h2
              id="banner-title"
              className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight leading-[1.1] font-['Space_Grotesk']"
            >
              <EditableText propKey="heading" tagName="span">{bannerHeading}</EditableText>
            </h2>
          </motion.div>

          <motion.p
            id="banner-description"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-100px' }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-sm sm:text-base text-white/80 max-w-lg leading-relaxed font-sans"
          >
            <EditableText propKey="text">{bannerText}</EditableText>
          </motion.p>

          <motion.div
            id="banner-cta-container"
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-100px' }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <button
              id="banner-cta-btn"
              onClick={onCtaClick}
              className="px-8 py-4 rounded-[14px] text-xs font-semibold uppercase tracking-widest bg-white text-[#0B0805] hover:bg-white/90 shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5 cursor-pointer flex items-center justify-center"
            >
              <EditableText propKey="buttonText" tagName="span">{buttonText}</EditableText>
            </button>
          </motion.div>

        </div>
      </div>
    </section>
  );
}
