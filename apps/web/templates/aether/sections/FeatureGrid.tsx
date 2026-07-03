import { motion } from 'motion/react';
import { Truck, RotateCcw, ShieldCheck } from 'lucide-react';
import { EditableText } from '@/components/editor/editable-text';

interface FeatureGridProps {
  feat1Title?: string;
  feat1Desc?: string;
  feat2Title?: string;
  feat2Desc?: string;
  feat3Title?: string;
  feat3Desc?: string;
}

const iconComponents = [Truck, RotateCcw, ShieldCheck];

export default function FeatureGrid({
  feat1Title = 'Complimentary Dispatch',
  feat1Desc = 'Your orders are packaged in recycled rigid materials and shipped with neutral emissions. Free on orders over $250.',
  feat2Title = 'Aesthetic Review Period',
  feat2Desc = 'We encourage you to live with each item for up to 30 days. If the balance in your space is not perfect, we offer full returns.',
  feat3Title = 'Generational Promise',
  feat3Desc = 'Built with premium joinery and durable components, every piece carries a lifetime warranty against physical disintegration.',
}: FeatureGridProps) {
  const features = [
    { id: 'feat-1', iconIndex: 0, title: feat1Title, description: feat1Desc, titleKey: 'feat1Title', descKey: 'feat1Desc' },
    { id: 'feat-2', iconIndex: 1, title: feat2Title, description: feat2Desc, titleKey: 'feat2Title', descKey: 'feat2Desc' },
    { id: 'feat-3', iconIndex: 2, title: feat3Title, description: feat3Desc, titleKey: 'feat3Title', descKey: 'feat3Desc' },
  ];

  return (
    <section id="features-section" className="py-20 bg-white border-t border-[#ECE8E3]">
      <div id="features-inner" className="max-w-7xl mx-auto px-6 md:px-12">
        <div id="features-grid" className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12">
          {features.map((feat, index) => {
            const IconComponent = iconComponents[feat.iconIndex];
            return (
              <motion.div
                key={feat.id}
                id={`feature-card-${feat.id}`}
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.1, ease: 'easeOut' }}
                className="group p-8 rounded-[18px] bg-[#FAFAF8] border border-[#ECE8E3]/50 hover:bg-white hover:border-[#ECE8E3] hover:shadow-[0_8px_30px_rgba(0,0,0,0.02)] transition-all duration-300 flex flex-col items-start text-left space-y-4"
              >
                <div
                  id={`feature-icon-frame-${feat.id}`}
                  className="p-3.5 rounded-[12px] bg-white border border-[#ECE8E3] transition-colors duration-300 text-teal-700 group-hover:bg-teal-700 group-hover:text-white"
                >
                  <IconComponent className="w-5 h-5 stroke-[1.2]" />
                </div>

                <h3
                  id={`feature-title-${feat.id}`}
                  className="text-base font-semibold text-[#0B0805] tracking-tight font-sans"
                >
                  <EditableText propKey={feat.titleKey} tagName="span">{feat.title}</EditableText>
                </h3>

                <p
                  id={`feature-desc-${feat.id}`}
                  className="text-xs text-[#60564C] leading-relaxed font-sans"
                >
                  <EditableText propKey={feat.descKey}>{feat.description}</EditableText>
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
