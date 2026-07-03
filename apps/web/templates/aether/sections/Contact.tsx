import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MapPin, Mail, Phone, Clock, ArrowRight, Check } from 'lucide-react';
import { EditableText } from '@/components/editor/editable-text';

interface ContactProps {
  badgeText?: string;
  heading?: string;
  description?: string;
  coord1Title?: string;
  coord1Detail?: string;
  coord2Title?: string;
  coord2Detail?: string;
  coord3Title?: string;
  coord3Detail?: string;
  coord4Title?: string;
  coord4Detail?: string;
  footerText?: string;
}

export default function Contact({
  badgeText = 'Boutique',
  heading = 'Get in Touch',
  description = 'Our concierge team is available to assist you with bespoke orders, spatial consultations, and sizing inquiries.',
  coord1Title = 'Principal Atelier',
  coord1Detail = 'Nørrebrogade 124, 2200 København N, Denmark',
  coord2Title = 'Digital Inquiries',
  coord2Detail = 'concierge@marketly-aether.com',
  coord3Title = 'Concierge Desk',
  coord3Detail = '+45 35 44 89 22 (Mon–Fri, 9am–5pm CET)',
  coord4Title = 'Boutique Hours',
  coord4Detail = 'Mon–Fri: 10:00 – 19:00 | Sat: 11:00 – 17:00',
  footerText = 'Marketly Multitenant Systems • Æther Theme V1',
}: ContactProps) {
  const [formData, setFormData] = useState({ name: '', email: '', message: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.message) return;

    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setIsSuccess(true);
      setFormData({ name: '', email: '', message: '' });
      setTimeout(() => setIsSuccess(false), 5000);
    }, 1500);
  };

  return (
    <section id="contact-section" className="py-24 bg-[#FAFAF8] border-t border-[#ECE8E3] select-none">
      <div id="contact-inner" className="max-w-7xl mx-auto px-6 md:px-12 grid grid-cols-1 lg:grid-cols-12 gap-16 lg:gap-24">
        
        {/* Left Column: Store Information */}
        <div id="contact-info-column" className="col-span-1 lg:col-span-5 flex flex-col justify-between space-y-12 text-left">
          <div className="space-y-4">
            <span className="text-[10px] tracking-[0.25em] font-medium uppercase text-[#60564C] block">
              <EditableText propKey="badgeText" tagName="span">{badgeText}</EditableText>
            </span>
            <h2
              id="contact-title"
              className="text-3xl md:text-4xl font-bold tracking-tight text-[#0B0805] font-['Space_Grotesk']"
            >
              <EditableText propKey="heading" tagName="span">{heading}</EditableText>
            </h2>
            <p className="text-sm text-[#60564C] leading-relaxed font-sans max-w-sm">
              <EditableText propKey="description">{description}</EditableText>
            </p>
          </div>

          {/* Contact coordinates list */}
          <div id="contact-coords" className="space-y-6">
            <div id="coord-1" className="flex items-start space-x-4">
              <div className="p-2.5 rounded-full bg-white border border-[#ECE8E3] text-[#0B0805]">
                <MapPin className="w-4 h-4 stroke-[1.2]" />
              </div>
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#0B0805]"><EditableText propKey="coord1Title" tagName="span">{coord1Title}</EditableText></h4>
                <p className="text-xs text-[#60564C] mt-1"><EditableText propKey="coord1Detail">{coord1Detail}</EditableText></p>
              </div>
            </div>

            <div id="coord-2" className="flex items-start space-x-4">
              <div className="p-2.5 rounded-full bg-white border border-[#ECE8E3] text-[#0B0805]">
                <Mail className="w-4 h-4 stroke-[1.2]" />
              </div>
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#0B0805]"><EditableText propKey="coord2Title" tagName="span">{coord2Title}</EditableText></h4>
                <p className="text-xs text-[#60564C] mt-1"><EditableText propKey="coord2Detail">{coord2Detail}</EditableText></p>
              </div>
            </div>

            <div id="coord-3" className="flex items-start space-x-4">
              <div className="p-2.5 rounded-full bg-white border border-[#ECE8E3] text-[#0B0805]">
                <Phone className="w-4 h-4 stroke-[1.2]" />
              </div>
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#0B0805]"><EditableText propKey="coord3Title" tagName="span">{coord3Title}</EditableText></h4>
                <p className="text-xs text-[#60564C] mt-1"><EditableText propKey="coord3Detail">{coord3Detail}</EditableText></p>
              </div>
            </div>

            <div id="coord-4" className="flex items-start space-x-4">
              <div className="p-2.5 rounded-full bg-white border border-[#ECE8E3] text-[#0B0805]">
                <Clock className="w-4 h-4 stroke-[1.2]" />
              </div>
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#0B0805]"><EditableText propKey="coord4Title" tagName="span">{coord4Title}</EditableText></h4>
                <p className="text-xs text-[#60564C] mt-1"><EditableText propKey="coord4Detail">{coord4Detail}</EditableText></p>
              </div>
            </div>
          </div>

          <div id="contact-consign" className="text-[10px] text-[#60564C]/50 uppercase tracking-widest font-sans">
            <EditableText propKey="footerText">{footerText}</EditableText>
          </div>
        </div>

        {/* Right Column: Interactive Form */}
        <div id="contact-form-column" className="col-span-1 lg:col-span-7">
          <motion.div
            id="contact-form-card"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="bg-white rounded-[18px] border border-[#ECE8E3] p-8 md:p-10 shadow-[0_4px_30px_rgba(0,0,0,0.01)] text-left"
          >
            <h3 className="text-lg font-bold text-[#0B0805] tracking-tight mb-8">
              Send us a Message
            </h3>

            <form id="storefront-contact-form" onSubmit={handleSubmit} className="space-y-6">
              
              {/* Name Field */}
              <div id="contact-name-field" className="flex flex-col space-y-2">
                <label htmlFor="form-name" className="text-[10px] tracking-wider uppercase font-semibold text-[#0B0805]">
                  Full Name
                </label>
                <input
                  type="text"
                  id="form-name"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Charlotte Lindqvist"
                  className="w-full px-5 py-4 rounded-[14px] bg-[#FAFAF8] border border-[#ECE8E3] placeholder-[#60564C]/40 text-sm text-[#0B0805] transition-all focus:outline-none focus:border-[#0B0805] focus:ring-1 focus:ring-[#0B0805]"
                />
              </div>

              {/* Email Field */}
              <div id="contact-email-field" className="flex flex-col space-y-2">
                <label htmlFor="form-email" className="text-[10px] tracking-wider uppercase font-semibold text-[#0B0805]">
                  Email Address
                </label>
                <input
                  type="email"
                  id="form-email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="e.g. charlotte@example.com"
                  className="w-full px-5 py-4 rounded-[14px] bg-[#FAFAF8] border border-[#ECE8E3] placeholder-[#60564C]/40 text-sm text-[#0B0805] transition-all focus:outline-none focus:border-[#0B0805] focus:ring-1 focus:ring-[#0B0805]"
                />
              </div>

              {/* Message Field */}
              <div id="contact-msg-field" className="flex flex-col space-y-2">
                <label htmlFor="form-message" className="text-[10px] tracking-wider uppercase font-semibold text-[#0B0805]">
                  Message
                </label>
                <textarea
                  id="form-message"
                  required
                  rows={4}
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  placeholder="Tell us about your spatial needs or product requirements..."
                  className="w-full px-5 py-4 rounded-[14px] bg-[#FAFAF8] border border-[#ECE8E3] placeholder-[#60564C]/40 text-sm text-[#0B0805] transition-all focus:outline-none focus:border-[#0B0805] focus:ring-1 focus:ring-[#0B0805] resize-none"
                />
              </div>

              {/* Submit Button */}
              <div id="contact-submit-row" className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-4 px-6 rounded-[14px] text-xs font-semibold uppercase tracking-widest text-white flex items-center justify-center space-x-3 cursor-pointer transition-all duration-300 hover:shadow-lg disabled:opacity-50 bg-teal-700"
                >
                  {isSubmitting ? (
                    <span className="flex items-center space-x-2">
                      <span className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                      <span>Sending...</span>
                    </span>
                  ) : (
                    <>
                      <span>Transmit Message</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>

              {/* Success Notification */}
              <AnimatePresence>
                {isSuccess && (
                  <motion.div
                    id="contact-success-toast"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="p-4 rounded-[14px] bg-emerald-50 border border-emerald-100 text-emerald-800 flex items-center space-x-3 text-xs font-medium"
                  >
                    <Check className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <span>Message received. Our Copenhagen team will reply shortly.</span>
                  </motion.div>
                )}
              </AnimatePresence>

            </form>
          </motion.div>
        </div>

      </div>
    </section>
  );
}
