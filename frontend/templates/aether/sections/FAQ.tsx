import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown } from 'lucide-react';
import { EditableText } from '@/components/editor/editable-text';

interface FAQProps {
  badgeText?: string;
  heading?: string;
  description?: string;
  faq1Q?: string;
  faq1A?: string;
  faq2Q?: string;
  faq2A?: string;
  faq3Q?: string;
  faq3A?: string;
  faq4Q?: string;
  faq4A?: string;
}

export default function FAQ({
  badgeText = 'Information',
  heading = 'Frequently Asked Queries',
  description = 'Understanding the values, processes, and shipping logic behind the storefront.',
  faq1Q = 'How do you guarantee the sustainability of your materials?',
  faq1A = 'We collaborate strictly with certified organic mills, certified forestry partners in Scandinavia, and cold-pressed botanical farms.',
  faq2Q = 'What is your shipping and dispatch policy?',
  faq2A = 'All items are prepared and dispatched from our local fulfillment centers in Copenhagen and New Jersey within 24–48 business hours.',
  faq3Q = 'How do returns work?',
  faq3A = 'We offer a quiet 30-day return window. If any item does not fit your space or aesthetic, simply return it in its original premium packaging.',
  faq4Q = 'What does "slow crafted" mean for furniture and apparel?',
  faq4A = 'It means we do not rush production. For apparel, we weave textiles using slow shuttle looms. For furniture, we dry solid oak over twelve months.',
}: FAQProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const toggleIndex = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  const faqs = [
    { id: 1, question: faq1Q, answer: faq1A, qKey: 'faq1Q', aKey: 'faq1A' },
    { id: 2, question: faq2Q, answer: faq2A, qKey: 'faq2Q', aKey: 'faq2A' },
    { id: 3, question: faq3Q, answer: faq3A, qKey: 'faq3Q', aKey: 'faq3A' },
    { id: 4, question: faq4Q, answer: faq4A, qKey: 'faq4Q', aKey: 'faq4A' },
  ];

  return (
    <section id="faq-section" className="py-24 bg-white border-t border-[#ECE8E3] select-none">
      <div id="faq-inner" className="max-w-4xl mx-auto px-6 md:px-12">
        
        {/* Header */}
        <div id="faq-header" className="text-center mb-16 space-y-3">
          <span className="text-[10px] tracking-[0.25em] font-medium uppercase text-[#60564C] block">
            <EditableText propKey="badgeText" tagName="span">{badgeText}</EditableText>
          </span>
          <h2
            id="faq-title"
            className="text-3xl md:text-4xl font-bold tracking-tight text-[#0B0805] font-['Space_Grotesk']"
          >
            <EditableText propKey="heading" tagName="span">{heading}</EditableText>
          </h2>
          <p className="text-xs text-[#60564C] max-w-sm mx-auto leading-relaxed font-sans pt-1">
            <EditableText propKey="description">{description}</EditableText>
          </p>
        </div>

        {/* Accordion List */}
        <div id="faq-accordion-list" className="space-y-4">
          {faqs.map((faq, index) => {
            const isOpen = openIndex === index;
            return (
              <div
                key={faq.id}
                id={`faq-item-${index}`}
                className="rounded-[14px] border border-[#ECE8E3] bg-[#FAFAF8]/40 hover:bg-[#FAFAF8] overflow-hidden transition-all duration-300"
              >
                <button
                  id={`faq-trigger-${index}`}
                  onClick={() => toggleIndex(index)}
                  className="w-full flex items-center justify-between p-6 text-left cursor-pointer transition-colors"
                >
                  <span
                    id={`faq-question-${index}`}
                    className="text-sm font-semibold text-[#0B0805] tracking-tight pr-6 font-sans"
                  >
                    <EditableText propKey={faq.qKey} tagName="span">{faq.question}</EditableText>
                  </span>
                  <motion.div
                    id={`faq-arrow-${index}`}
                    animate={{ rotate: isOpen ? 180 : 0 }}
                    transition={{ duration: 0.3, ease: 'easeOut' }}
                    className="flex-shrink-0 text-[#60564C]"
                  >
                    <ChevronDown className="w-4 h-4 stroke-[1.5]" />
                  </motion.div>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      id={`faq-panel-${index}`}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3, ease: 'easeOut' }}
                    >
                      <div
                        id={`faq-answer-${index}`}
                        className="px-6 pb-6 pt-1 text-xs sm:text-sm text-[#60564C] leading-relaxed font-sans border-t border-[#ECE8E3]/30"
                      >
                        <EditableText propKey={faq.aKey}>{faq.answer}</EditableText>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
}
