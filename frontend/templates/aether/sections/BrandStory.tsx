import { motion } from 'motion/react';
import { EditableText } from '@/components/editor/editable-text';

interface BrandStoryProps {
  brandStoryText: string;
  storyImage: string;
  badgeText?: string;
  heading?: string;
  stat1Value?: string;
  stat1Label?: string;
  stat2Value?: string;
  stat2Label?: string;
  stat3Value?: string;
  stat3Label?: string;
  founderName?: string;
  founderRole?: string;
}

export default function BrandStory({
  brandStoryText,
  storyImage,
  badgeText = 'Our Legacy',
  heading = 'The Architecture of Restraint',
  stat1Value = '100%',
  stat1Label = 'Verified Sourcing',
  stat2Value = 'Zero',
  stat2Label = 'Waste Offcuts',
  stat3Value = 'LIFETIME',
  stat3Label = 'Aesthetic Warranty',
  founderName = 'K. VANDERBILT',
  founderRole = 'Founder, Principal Architect',
}: BrandStoryProps) {
  return (
    <section id="brand-story-section" className="py-28 bg-[#FAFAF8] border-t border-[#ECE8E3] overflow-hidden select-none">
      <div id="brand-story-container" className="max-w-7xl mx-auto px-6 md:px-12 grid grid-cols-1 lg:grid-cols-12 gap-16 lg:gap-24 items-center">
        
        {/* Left Column: Image with fine aesthetic border and shadow */}
        <div id="story-image-column" className="col-span-1 lg:col-span-5 relative">
          
          {/* Accent square behind image to convey luxury framing */}
          <div
            id="story-image-decor"
            className="absolute -top-4 -left-4 w-2/3 h-2/3 border-t border-l pointer-events-none border-teal-700"
          />

          <motion.div
            id="story-image-motion-frame"
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: '-100px' }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className="rounded-[18px] overflow-hidden aspect-[4/5] bg-white border border-[#ECE8E3] shadow-md relative"
          >
            <img
              id="story-main-image"
              src={storyImage}
              alt="Artisanal Workshop Philosophy"
              className="w-full h-full object-cover object-center transition-transform duration-700 hover:scale-104"
              referrerPolicy="no-referrer"
            />
            {/* Soft inner shadow overlay */}
            <div id="story-image-inner-overlay" className="absolute inset-0 bg-gradient-to-t from-[#0B0805]/10 via-transparent to-transparent pointer-events-none" />
          </motion.div>

          <div
            id="story-image-decor-bottom"
            className="absolute -bottom-4 -right-4 w-2/3 h-2/3 border-b border-r pointer-events-none border-teal-700"
          />
        </div>

        {/* Right Column: Narrative content */}
        <div id="story-content-column" className="col-span-1 lg:col-span-7 flex flex-col space-y-8 text-left">
          
          <div id="story-title-header">
            <span className="text-[10px] tracking-[0.25em] font-medium uppercase text-[#60564C] block mb-2">
              <EditableText propKey="badgeText" tagName="span">{badgeText}</EditableText>
            </span>
            <h2
              id="story-main-heading"
              className="text-3xl md:text-5xl font-bold tracking-tight text-[#0B0805] leading-[1.12] font-['Space_Grotesk']"
            >
              <EditableText propKey="heading" tagName="span">{heading}</EditableText>
            </h2>
          </div>

          <motion.p
            id="story-text"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="text-sm sm:text-base text-[#60564C] leading-relaxed font-sans max-w-xl"
          >
            <EditableText propKey="storyText">{brandStoryText}</EditableText>
          </motion.p>

          {/* Three editorial stats */}
          <div id="story-stats-grid" className="grid grid-cols-3 gap-6 pt-6 border-y border-[#ECE8E3] py-8">
            <div id="story-stat-1" className="flex flex-col space-y-1">
              <span className="text-2xl font-bold text-[#0B0805] font-mono tracking-tight"><EditableText propKey="stat1Value" tagName="span">{stat1Value}</EditableText></span>
              <span className="text-[10px] tracking-widest uppercase font-semibold text-[#60564C]/70"><EditableText propKey="stat1Label" tagName="span">{stat1Label}</EditableText></span>
            </div>
            <div id="story-stat-2" className="flex flex-col space-y-1">
              <span className="text-2xl font-bold text-[#0B0805] font-mono tracking-tight"><EditableText propKey="stat2Value" tagName="span">{stat2Value}</EditableText></span>
              <span className="text-[10px] tracking-widest uppercase font-semibold text-[#60564C]/70"><EditableText propKey="stat2Label" tagName="span">{stat2Label}</EditableText></span>
            </div>
            <div id="story-stat-3" className="flex flex-col space-y-1">
              <span className="text-2xl font-bold text-[#0B0805] font-mono tracking-tight"><EditableText propKey="stat3Value" tagName="span">{stat3Value}</EditableText></span>
              <span className="text-[10px] tracking-widest uppercase font-semibold text-[#60564C]/70"><EditableText propKey="stat3Label" tagName="span">{stat3Label}</EditableText></span>
            </div>
          </div>

          {/* Elegant handwritten-style signature */}
          <div id="story-signature-block" className="flex items-center space-x-6 pt-4">
            <div className="flex flex-col">
              <span className="text-xs tracking-widest font-semibold uppercase text-[#0B0805]">
                <EditableText propKey="founderName" tagName="span">{founderName}</EditableText>
              </span>
              <span className="text-[10px] text-[#60564C] uppercase tracking-wider">
                <EditableText propKey="founderRole" tagName="span">{founderRole}</EditableText>
              </span>
            </div>
            
            {/* Minimalist modern vector signature simulation */}
            <div id="signature-graphic" className="h-8 w-28 opacity-70">
              <svg viewBox="0 0 100 40" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full stroke-[1.5] stroke-teal-700">
                <path d="M5 25C15 22 25 5 35 15C45 25 30 35 50 15C70 -5 75 35 85 20C95 5 90 25 95 25" strokeLinecap="round" />
              </svg>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
}
