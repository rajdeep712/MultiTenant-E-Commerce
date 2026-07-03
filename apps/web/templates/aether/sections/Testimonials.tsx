import { motion } from 'motion/react';
import { Star } from 'lucide-react';
import { EditableText } from '@/components/editor/editable-text';

interface TestimonialsProps {
  badgeText?: string;
  heading?: string;
  rev1Text?: string;
  rev1Name?: string;
  rev1Address?: string;
  rev2Text?: string;
  rev2Name?: string;
  rev2Address?: string;
  rev3Text?: string;
  rev3Name?: string;
  rev3Address?: string;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .toUpperCase();
}

export default function Testimonials({
  badgeText = 'Acclaim',
  heading = 'Trusted by Creators',
  rev1Text = 'Aether has completely redefined how I design my home. The lounge chair is a physical manifestation of calmness.',
  rev1Name = 'Sophie Lindstrom',
  rev1Address = 'Architect, Stockholm',
  rev2Text = 'The transparent earbuds have zero audio coloring. Clean highs, absolute separation of instruments, and stunning aesthetics.',
  rev2Name = 'Kenji Takahashi',
  rev2Address = 'Sound Engineer, Tokyo',
  rev3Text = 'I bought the Trench Coat three seasons ago. It still holds its architectural lines perfectly and looks as elegant as day one.',
  rev3Name = 'Helena Rostova',
  rev3Address = 'Product Curator, Zurich',
}: TestimonialsProps) {
  const reviews = [
    { id: 1, text: rev1Text, name: rev1Name, address: rev1Address, rating: 5, textKey: 'rev1Text', nameKey: 'rev1Name', addressKey: 'rev1Address' },
    { id: 2, text: rev2Text, name: rev2Name, address: rev2Address, rating: 5, textKey: 'rev2Text', nameKey: 'rev2Name', addressKey: 'rev2Address' },
    { id: 3, text: rev3Text, name: rev3Name, address: rev3Address, rating: 5, textKey: 'rev3Text', nameKey: 'rev3Name', addressKey: 'rev3Address' },
  ];

  return (
    <section id="testimonials-section" className="py-24 bg-[#FAFAF8] border-t border-[#ECE8E3] overflow-hidden select-none">
      <div id="testimonials-inner" className="max-w-7xl mx-auto px-6 md:px-12">
        
        {/* Header */}
        <div id="testimonials-header" className="text-center max-w-lg mx-auto mb-16 space-y-3">
          <span className="text-[10px] tracking-[0.25em] font-medium uppercase text-[#60564C] block">
            <EditableText propKey="badgeText" tagName="span">{badgeText}</EditableText>
          </span>
          <h2
            id="testimonials-title"
            className="text-3xl md:text-4xl font-bold tracking-tight text-[#0B0805] font-['Space_Grotesk']"
          >
            <EditableText propKey="heading" tagName="span">{heading}</EditableText>
          </h2>
          <div className="w-12 h-[1px] bg-[#ECE8E3] mx-auto mt-4" />
        </div>

        {/* Testimonials Grid */}
        <div id="testimonials-grid" className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {reviews.map((rev) => {
            return (
              <motion.div
                key={rev.id}
                id={`testimonial-card-${rev.id}`}
                initial={{ opacity: 0, y: 25 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: rev.id * 0.1, ease: 'easeOut' }}
                className="bg-white rounded-[18px] border border-[#ECE8E3]/60 p-8 flex flex-col justify-between shadow-[0_4px_30px_rgba(0,0,0,0.01)] text-left min-h-[250px]"
              >
                <div id={`testimonial-content-${rev.id}`} className="space-y-6">
                  {/* Stars Row */}
                  <div id={`testimonial-stars-${rev.id}`} className="flex items-center space-x-1">
                    {[...Array(rev.rating)].map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-amber-400 stroke-amber-400" />
                    ))}
                  </div>

                  {/* Quote */}
                  <blockquote
                    id={`testimonial-quote-${rev.id}`}
                    className="text-sm text-[#0B0805] leading-relaxed italic font-sans"
                  >
                    &ldquo;<EditableText propKey={rev.textKey}>{rev.text}</EditableText>&rdquo;
                  </blockquote>
                </div>

                {/* Profile Avatar */}
                <div id={`testimonial-profile-${rev.id}`} className="flex items-center space-x-3 pt-6 border-t border-[#ECE8E3]/50 mt-6">
                  {/* Text-based avatar with CAPS initials */}
                  <div
                    id={`testimonial-avatar-${rev.id}`}
                    className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs border border-[#ECE8E3] text-teal-700 bg-[#FAFAF8]"
                  >
                    {getInitials(rev.name)}
                  </div>
                  <div className="flex flex-col">
                    <cite
                      id={`testimonial-author-${rev.id}`}
                      className="text-xs font-semibold uppercase text-[#0B0805] not-italic tracking-wide font-sans"
                    >
                      <EditableText propKey={rev.nameKey} tagName="span">{rev.name}</EditableText>
                    </cite>
                    <span
                      id={`testimonial-role-${rev.id}`}
                      className="text-[10px] text-[#60564C]/70"
                    >
                      <EditableText propKey={rev.addressKey}>{rev.address}</EditableText>
                    </span>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

      </div>
    </section>
  );
}
