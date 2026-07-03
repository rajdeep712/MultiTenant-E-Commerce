'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Star, CheckCircle } from 'lucide-react';
import { EditableText } from '@/components/editor/editable-text';

interface TestimonialsProps {
  heading?: string;
  subheading?: string;
  rev1Text?: string;
  rev1Name?: string;
  rev2Text?: string;
  rev2Name?: string;
  rev3Text?: string;
  rev3Name?: string;
}

function getInitials(name: string) {
  return name.split(' ').map(n => n[0]).filter(Boolean).join('').toUpperCase();
}

function TestimonialCard({ quote, author }: { quote: string; author: string }) {
  return (
    <div className="bg-white border border-gray-200 p-6 rounded-[24px] shadow-sm w-[350px] mx-4 shrink-0 flex flex-col">
      <div className="flex text-yellow-400 mb-4">
        {[...Array(5)].map((_, i) => (
          <Star key={i} className="w-4 h-4 fill-current" />
        ))}
      </div>
      <p className="text-gray-700 leading-relaxed flex-grow mb-6">&ldquo;{quote}&rdquo;</p>
      <div className="flex items-center mt-auto">
        <div className="w-12 h-12 rounded-full mr-4 bg-gradient-to-br from-blue-400 to-purple-400 flex items-center justify-center text-white font-bold text-sm">
          {getInitials(author)}
        </div>
        <div>
          <h4 className="font-bold text-sm">{author}</h4>
          <p className="text-xs text-gray-500 flex items-center">
            <CheckCircle className="w-3 h-3 mr-1 text-blue-600" /> Verified Buyer
          </p>
        </div>
      </div>
    </div>
  );
}

export default function Testimonials({ heading = 'Loved by Thousands', subheading = "Don't just take our word for it. Read what our customers have to say.", rev1Text = 'The quality exceeded my expectations.', rev1Name = 'Sarah M.', rev2Text = 'Beautiful design and amazing quality.', rev2Name = 'Priya L.', rev3Text = 'Fast delivery and excellent customer support.', rev3Name = 'Arjun K.' }: TestimonialsProps) {
  const reviews = [
    { quote: rev1Text, author: rev1Name },
    { quote: rev2Text, author: rev2Name },
    { quote: rev3Text, author: rev3Name },
  ];
  return (
    <section className="py-24 bg-white overflow-hidden">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="text-center mb-16 px-4"
      >
        <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-gray-900 mb-4"><EditableText propKey="heading" tagName="span">{heading}</EditableText></h2>
        <p className="text-gray-500 text-lg max-w-2xl mx-auto"><EditableText propKey="subheading">{subheading}</EditableText></p>
      </motion.div>

      <div className="relative w-full flex flex-col gap-6">
        <div className="absolute inset-y-0 left-0 w-32 bg-gradient-to-r from-white to-transparent z-10 pointer-events-none" />
        <div className="absolute inset-y-0 right-0 w-32 bg-gradient-to-l from-white to-transparent z-10 pointer-events-none" />

        <div className="flex w-fit animate-marquee hover:[animation-play-state:paused]">
          {[...reviews, ...reviews].map((item, i) => (
            <TestimonialCard key={`row1-${i}`} quote={item.quote} author={item.author} />
          ))}
        </div>

        <div className="flex w-fit animate-marquee-reverse hover:[animation-play-state:paused] ml-[-100px]">
          {[...reviews].reverse().concat(reviews).map((item, i) => (
            <TestimonialCard key={`row2-${i}`} quote={item.quote} author={item.author} />
          ))}
        </div>
      </div>

      <style>{`
        @keyframes marquee {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        @keyframes marquee-reverse {
          0% { transform: translateX(-50%); }
          100% { transform: translateX(0); }
        }
        .animate-marquee {
          animation: marquee 40s linear infinite;
        }
        .animate-marquee-reverse {
          animation: marquee-reverse 40s linear infinite;
        }
      `}</style>
    </section>
  );
}
