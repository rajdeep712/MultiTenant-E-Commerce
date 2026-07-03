import { motion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { EditableText } from '@/components/editor/editable-text';

interface FeaturedCategoriesProps {
  onSelectCategory: (categoryName: string) => void;
  badgeText?: string;
  heading?: string;
  description?: string;
  cat1Name?: string;
  cat1Desc?: string;
  cat1Image?: string;
  cat1Link?: string;
  cat2Name?: string;
  cat2Desc?: string;
  cat2Image?: string;
  cat2Link?: string;
  cat3Name?: string;
  cat3Desc?: string;
  cat3Image?: string;
  cat3Link?: string;
}

const categoryIds = ['cat1', 'cat2', 'cat3'];

export default function FeaturedCategories({
  onSelectCategory,
  badgeText = 'Curated Collections',
  heading = 'Browse by Series',
  description = 'Each series is constructed as a self-contained ecosystem, refined through multiple design iterations before release.',
  cat1Name = 'Apparel',
  cat1Desc = 'Impeccably tailored everyday garments crafted from noble fibers.',
  cat1Image = 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=600&q=80',
  cat1Link = '',
  cat2Name = 'Accessories',
  cat2Desc = 'Subtle additions made to withstand the passage of seasons.',
  cat2Image = 'https://images.unsplash.com/photo-1606760227091-3dd870d97f1d?w=600&q=80',
  cat2Link = '',
  cat3Name = 'Footwear',
  cat3Desc = 'Sculptural forms crafted in soft vachetta leather.',
  cat3Image = 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=600&q=80',
  cat3Link = '',
}: FeaturedCategoriesProps) {
  const categories = [
    { id: 'cat1', name: cat1Name, description: cat1Desc, image: cat1Image, link: cat1Link, nameKey: 'cat1Name', descKey: 'cat1Desc', imageKey: 'cat1Image' },
    { id: 'cat2', name: cat2Name, description: cat2Desc, image: cat2Image, link: cat2Link, nameKey: 'cat2Name', descKey: 'cat2Desc', imageKey: 'cat2Image' },
    { id: 'cat3', name: cat3Name, description: cat3Desc, image: cat3Image, link: cat3Link, nameKey: 'cat3Name', descKey: 'cat3Desc', imageKey: 'cat3Image' },
  ];

  return (
    <section id="featured-categories-section" className="py-24 bg-[#FAFAF8] border-t border-[#ECE8E3]">
      <div id="featured-categories-inner" className="max-w-7xl mx-auto px-6 md:px-12">
        
        {/* Section Header */}
        <div id="featured-categories-header" className="flex flex-col md:flex-row md:items-end justify-between mb-16 space-y-4 md:space-y-0">
          <div>
            <span className="text-[10px] tracking-[0.25em] font-medium uppercase text-[#60564C] block mb-2">
              <EditableText propKey="badgeText" tagName="span">{badgeText}</EditableText>
            </span>
            <h2
              id="featured-categories-title"
              className="text-3xl md:text-4xl font-bold tracking-tight text-[#0B0805] font-['Space_Grotesk']"
            >
              <EditableText propKey="heading" tagName="span">{heading}</EditableText>
            </h2>
          </div>
          <p className="text-sm text-[#60564C] max-w-sm leading-relaxed font-sans">
            <EditableText propKey="description">{description}</EditableText>
          </p>
        </div>

        {/* Categories Grid */}
        <div id="categories-grid" className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {categories.map((category, index) => {
            return (
              <motion.div
                key={category.id}
                id={`category-card-${category.id}`}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-50px' }}
                transition={{ duration: 0.6, delay: index * 0.1, ease: 'easeOut' }}
                onClick={() => onSelectCategory(category.name)}
                className="group cursor-pointer relative aspect-[4/5] rounded-[18px] overflow-hidden bg-white border border-[#ECE8E3]/60 shadow-[0_4px_30px_rgba(0,0,0,0.01)] flex flex-col justify-end p-8"
              >
                {/* Background Photo with Zoom on Hover */}
                <div id={`category-image-container-${category.id}`} className="absolute inset-0 overflow-hidden">
                  <img
                    id={`category-image-${category.id}`}
                    src={category.image}
                    alt={category.name}
                    className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
                    referrerPolicy="no-referrer"
                  />
                  <div
                    id={`category-overlay-${category.id}`}
                    className="absolute inset-0 bg-gradient-to-t from-[#0B0805]/75 via-[#0B0805]/20 to-transparent transition-opacity duration-300 group-hover:from-[#0B0805]/85"
                  />
                </div>

                {/* Content Overlay */}
                <div id={`category-content-${category.id}`} className="relative z-10 space-y-3 text-white">
                  <div className="flex items-center justify-between">
                    <h3
                      id={`category-title-${category.id}`}
                      className="text-xl md:text-2xl font-bold tracking-tight font-sans"
                    >
                      <EditableText propKey={category.nameKey} tagName="span">{category.name}</EditableText>
                    </h3>
                    <motion.div
                      id={`category-arrow-frame-${category.id}`}
                      className="p-2.5 rounded-full bg-white/10 backdrop-blur-sm text-white group-hover:bg-white group-hover:text-[#0B0805] transition-colors duration-300"
                      whileHover={{ scale: 1.05 }}
                    >
                      <ArrowUpRight className="w-4 h-4 stroke-[1.5] transition-transform duration-300 group-hover:rotate-45" />
                    </motion.div>
                  </div>

                  <p
                    id={`category-desc-${category.id}`}
                    className="text-xs text-white/70 font-sans leading-relaxed max-w-[240px] opacity-0 translate-y-3 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300"
                  >
                    <EditableText propKey={category.descKey}>{category.description}</EditableText>
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>

      </div>
    </section>
  );
}
