'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Search, ChevronDown } from 'lucide-react';
import { EditableText } from '@/components/editor/editable-text';

interface FAQProps {
  heading?: string;
  subheading?: string;
  faq1Q?: string;
  faq1A?: string;
  faq2Q?: string;
  faq2A?: string;
  faq3Q?: string;
  faq3A?: string;
  faq4Q?: string;
  faq4A?: string;
}

export default function FAQ({ heading = 'Frequently Asked Questions', subheading = "Can't find the answer you're looking for? Reach out to our customer support team.", faq1Q = 'How long does shipping take?', faq1A = 'Standard shipping typically takes 3-5 business days. Express shipping is available at checkout.', faq2Q = 'What is your return policy?', faq2A = 'We offer a 30-day hassle-free return policy on all unused items in original packaging.', faq3Q = 'Do you ship internationally?', faq3A = 'Yes, we ship to over 50 countries worldwide. International delivery takes 7-14 business days.', faq4Q = 'How can I track my order?', faq4A = 'Once your order ships, you will receive a tracking number via email to monitor your delivery.' }: FAQProps) {
  const faqs = [
    { question: faq1Q, answer: faq1A },
    { question: faq2Q, answer: faq2A },
    { question: faq3Q, answer: faq3A },
    { question: faq4Q, answer: faq4A },
  ];
  const [searchQuery, setSearchQuery] = useState('');
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const filteredFaqs = faqs.filter(
    (faq) =>
      faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      faq.answer.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <section className="py-24 bg-gray-50">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <h2 className="text-4xl font-bold tracking-tight text-gray-900 mb-4"><EditableText propKey="heading" tagName="span">{heading}</EditableText></h2>
          <p className="text-gray-500 text-lg mb-8"><EditableText propKey="subheading">{subheading}</EditableText></p>

          <div className="relative max-w-md mx-auto">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
            <input
              type="text"
              placeholder="Search questions..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-14 pl-12 pr-4 rounded-full border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-shadow text-gray-900"
            />
          </div>
        </motion.div>

        {filteredFaqs.length > 0 ? (
          <div className="w-full space-y-4">
            {filteredFaqs.map((faq, index) => {
              const isOpen = openIndex === index;
              return (
                <div
                  key={index}
                  className={`border rounded-2xl px-6 bg-white transition-colors ${
                    isOpen ? 'border-blue-500/50' : 'border-gray-200'
                  }`}
                >
                  <button
                    onClick={() => setOpenIndex(isOpen ? null : index)}
                    className="flex items-center justify-between w-full py-6 text-left"
                  >
                    <span className="font-medium text-lg text-gray-900">{faq.question}</span>
                    <ChevronDown
                      className={`w-5 h-5 text-gray-500 transition-transform flex-shrink-0 ml-4 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  <motion.div
                    initial={false}
                    animate={{
                      height: isOpen ? 'auto' : 0,
                      opacity: isOpen ? 1 : 0,
                    }}
                    transition={{ duration: 0.3, ease: 'easeInOut' }}
                    className="overflow-hidden"
                  >
                    <div className="text-gray-500 leading-relaxed pb-6 text-base border-t border-gray-100 pt-4">
                      {faq.answer}
                    </div>
                  </motion.div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-12 text-gray-500">
            <p>No results found for &ldquo;{searchQuery}&rdquo;.</p>
            <button onClick={() => setSearchQuery('')} className="text-blue-600 hover:underline mt-2 font-medium">
              Clear search
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
