'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { EditableText } from '@/components/editor/editable-text';

interface Category {
  name: string;
  image: string;
  link: string;
}

interface CategoriesProps {
  onSelectCategory: (category: string) => void;
  heading?: string;
  subheading?: string;
  viewAllText?: string;
  cat1Name?: string;
  cat1Image?: string;
  cat1Link?: string;
  cat2Name?: string;
  cat2Image?: string;
  cat2Link?: string;
  cat3Name?: string;
  cat3Image?: string;
  cat3Link?: string;
  cat4Name?: string;
  cat4Image?: string;
  cat4Link?: string;
  cat5Name?: string;
  cat5Image?: string;
  cat5Link?: string;
}

const slideUp = {
  hidden: { opacity: 0, y: 40 },
  visible: {
    opacity: 1, y: 0,
    transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] as const }
  }
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1, delayChildren: 0.1 }
  }
};

export default function Categories({ onSelectCategory, heading = 'Shop by Category', subheading = 'Discover our carefully curated collections designed for your lifestyle.', viewAllText = 'View all categories', cat1Name = 'Electronics', cat1Image = 'https://images.unsplash.com/photo-1468495244123-6c6c332eeece?w=400&h=400&fit=crop&auto=format', cat1Link = '', cat2Name = 'Fashion', cat2Image = 'https://images.unsplash.com/photo-1445205170230-053b83016050?w=400&h=400&fit=crop&auto=format', cat2Link = '', cat3Name = 'Home', cat3Image = 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=400&h=400&fit=crop&auto=format', cat3Link = '', cat4Name = 'Beauty', cat4Image = 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=400&h=400&fit=crop&auto=format', cat4Link = '', cat5Name = 'Sports', cat5Image = 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=400&h=400&fit=crop&auto=format', cat5Link = '' }: CategoriesProps) {
  const categories: Category[] = [
    { name: cat1Name, image: cat1Image, link: cat1Link },
    { name: cat2Name, image: cat2Image, link: cat2Link },
    { name: cat3Name, image: cat3Image, link: cat3Link },
    { name: cat4Name, image: cat4Image, link: cat4Link },
    { name: cat5Name, image: cat5Image, link: cat5Link },
  ];

  return (
    <section className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-100px' }}
          variants={staggerContainer}
          className="space-y-12"
        >
          <div className="flex justify-between items-end">
            <motion.div variants={slideUp}>
              <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-gray-900 mb-4"><EditableText propKey="heading" tagName="span">{heading}</EditableText></h2>
              <p className="text-gray-500 text-lg max-w-2xl"><EditableText propKey="subheading">{subheading}</EditableText></p>
            </motion.div>
            <motion.div variants={slideUp} className="hidden md:block">
              <button onClick={() => onSelectCategory('all')} className="inline-flex items-center text-blue-600 font-medium hover:underline">
                <EditableText propKey="viewAllText" tagName="span">{viewAllText}</EditableText> <ArrowRight className="w-4 h-4 ml-1" />
              </button>
            </motion.div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-6">
            {categories.map((cat, i) => (
              <motion.div key={cat.name} variants={slideUp} custom={i}>
                <button
                  onClick={() => onSelectCategory(cat.name)}
                  className="group block relative w-full p-0 bg-gray-50 rounded-[32px] border border-gray-200/50 shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-1 text-center overflow-hidden"
                >
                  <div className="aspect-square w-full overflow-hidden bg-gray-100">
                    {cat.image ? <img src={cat.image} alt={cat.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" /> : <div className="w-full h-full bg-gray-100" />}
                  </div>
                  <div className="p-4">
                    <h3 className="font-medium text-gray-900">{cat.name}</h3>
                  </div>
                </button>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
