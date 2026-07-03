"use client";

import { Shield, Lock, Eye, FileCheck } from "lucide-react";
import { useInView } from "@/hooks/use-in-view";

const securityFeatures = [
  {
    icon: Shield,
    title: "PCI DSS Level 1",
    description: "Card payments are processed on certified, audited infrastructure.",
  },
  {
    icon: Lock,
    title: "Encrypted everywhere",
    description: "AES-256 at rest and TLS 1.3 in transit protect every order and customer.",
  },
  {
    icon: Eye,
    title: "Fraud protection",
    description: "Built-in screening flags risky orders so sellers and buyers stay safe.",
  },
  {
    icon: FileCheck,
    title: "GDPR & CCPA",
    description: "Customer data is handled in full compliance with global privacy laws.",
  },
];

const certifications = ["PCI DSS", "ISO 27001", "SOC 2", "GDPR", "CCPA"];

export function SecuritySection() {
  const { ref: sectionRef, isInView: isVisible } = useInView<HTMLElement>({ threshold: 0.1 });

  return (
    <section id="security" ref={sectionRef} className="relative py-24 lg:py-32 bg-foreground/[0.02] overflow-hidden">
      <div className="max-w-[1400px] mx-auto px-6 lg:px-12">
        <div className="grid lg:grid-cols-2 gap-16 lg:gap-24">
          {/* Left: Content */}
          <div
            className={`transition-all duration-700 ${
              isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
            }`}
          >
            <span className="inline-flex items-center gap-3 text-sm font-mono text-muted-foreground mb-6">
              <span className="w-8 h-px bg-foreground/30" />
              Security
            </span>
            <h2 className="text-4xl lg:text-6xl font-display tracking-tight mb-8">
              Shop and sell
              <br />
              with confidence.
            </h2>
            <p className="text-xl text-muted-foreground leading-relaxed mb-12">
              Every store on Marketly is backed by the same bank-grade security.
              Buyers checkout safely and sellers get paid reliably — on every single order.
            </p>

            {/* Certifications */}
            <div className="flex flex-wrap gap-3">
              {certifications.map((cert, index) => (
                <span
                  key={cert}
                  className={`px-4 py-2 border border-foreground/10 text-sm font-mono transition-all duration-500 ${
                    isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
                  }`}
                  style={{ transitionDelay: `${index * 50 + 200}ms` }}
                >
                  {cert}
                </span>
              ))}
            </div>
          </div>

          {/* Right: Features */}
          <div className="grid gap-6">
            {securityFeatures.map((feature, index) => (
              <div
                key={feature.title}
                className={`p-6 border border-foreground/10 hover:border-foreground/20 transition-all duration-500 group ${
                  isVisible ? "opacity-100 translate-x-0" : "opacity-0 translate-x-8"
                }`}
                style={{ transitionDelay: `${index * 100}ms` }}
              >
                <div className="flex items-start gap-4">
                  <div className="shrink-0 w-10 h-10 flex items-center justify-center border border-foreground/10 group-hover:bg-foreground group-hover:text-background transition-colors duration-300">
                    <feature.icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-medium mb-1 group-hover:translate-x-1 transition-transform duration-300">
                      {feature.title}
                    </h3>
                    <p className="text-muted-foreground">{feature.description}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
