'use client';

import React, { useEffect, useState, useRef } from 'react';
import { motion, useInView } from 'framer-motion';

function Counter({ end, suffix = '', duration = 2 }: { end: number; suffix?: string; duration?: number }) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-50px' });

  useEffect(() => {
    if (!isInView) return;
    let start = 0;
    const increment = end / (duration * 60);
    const timer = setInterval(() => {
      start += increment;
      if (start > end) {
        setCount(end);
        clearInterval(timer);
      } else {
        setCount(Number(start.toFixed(1)));
      }
    }, 1000 / 60);
    return () => clearInterval(timer);
  }, [end, duration, isInView]);

  const display = Number.isInteger(count) ? count.toString() : count.toFixed(1);
  return <span ref={ref}>{display}{suffix}</span>;
}

interface StatisticsProps {
  stat1Value?: number;
  stat1Suffix?: string;
  stat1Label?: string;
  stat2Value?: number;
  stat2Suffix?: string;
  stat2Label?: string;
  stat3Value?: number;
  stat3Suffix?: string;
  stat3Label?: string;
  stat4Value?: number;
  stat4Suffix?: string;
  stat4Label?: string;
}

export default function Statistics({ stat1Value = 2.4, stat1Suffix = 'M+', stat1Label = 'Products Sold', stat2Value = 500, stat2Suffix = 'K+', stat2Label = 'Happy Customers', stat3Value = 98, stat3Suffix = '%', stat3Label = 'Satisfaction Rate', stat4Value = 4.9, stat4Suffix = '★', stat4Label = 'Average Rating' }: StatisticsProps) {
  const stats = [
    { value: stat1Value, suffix: stat1Suffix, label: stat1Label },
    { value: stat2Value, suffix: stat2Suffix, label: stat2Label },
    { value: stat3Value, suffix: stat3Suffix, label: stat3Label },
    { value: stat4Value, suffix: stat4Suffix, label: stat4Label },
  ];
  return (
    <section className="py-20 bg-gray-50/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {stats.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="bg-white/70 backdrop-blur-sm border border-gray-200 rounded-[32px] p-8 text-center shadow-sm"
            >
              <div className="text-4xl md:text-5xl font-bold text-gray-900 mb-2">
                <Counter end={stat.value} suffix={stat.suffix} />
              </div>
              <p className="text-gray-500 font-medium">{stat.label}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
