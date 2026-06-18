"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { AnimatedSphere } from "./animated-sphere";

const words = ["sell", "launch", "scale", "grow"];

export function HeroSection() {
  const [isVisible, setIsVisible] = useState(false);
  const [wordIndex, setWordIndex] = useState(0);

  useEffect(() => {
    setIsVisible(true);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setWordIndex((prev) => (prev + 1) % words.length);
    }, 2500);
    return () => clearInterval(interval);
  }, []);

  return (
    <section className="relative min-h-screen flex flex-col overflow-hidden">
      {/* Subtle grid lines */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-30">
        {[...Array(8)].map((_, i) => (
          <div
            key={`h-${i}`}
            className="absolute h-px bg-foreground/10"
            style={{
              top: `${12.5 * (i + 1)}%`,
              left: 0,
              right: 0,
            }}
          />
        ))}
        {[...Array(12)].map((_, i) => (
          <div
            key={`v-${i}`}
            className="absolute w-px bg-foreground/10"
            style={{
              left: `${8.33 * (i + 1)}%`,
              top: 0,
              bottom: 0,
            }}
          />
        ))}
      </div>

      {/* Main content area */}
      <div className="relative z-10 flex-1 flex items-center">
        <div className="w-full max-w-[1400px] mx-auto px-6 lg:px-12">
          <div className="grid lg:grid-cols-[40%_60%] items-center gap-6 lg:gap-0">
            {/* Left: Content block — compact and shifted up */}
            <div className="pt-28 lg:pt-0 lg:-mt-16">
              {/* Eyebrow */}
              <div
                className={`mb-4 transition-all duration-700 ${
                  isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
                }`}
              >
                <span className="inline-flex items-center gap-3 text-sm font-mono text-muted-foreground">
                  <span className="w-8 h-px bg-foreground/30" />
                  Free forever, multitenant by design
                </span>
              </div>

              {/* Main headline with text animation */}
              <div className="mb-5">
                <h1
                  className={`text-[clamp(2.5rem,6vw,5.5rem)] font-display leading-[0.9] tracking-tight transition-all duration-1000 ${
                    isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
                  }`}
                >
                  <span className="block">The free place</span>
                  <span className="block">
                    to{" "}
                    <span className="relative inline-block">
                      <span key={wordIndex} className="inline-flex">
                        {words[wordIndex].split("").map((char, i) => (
                          <span
                            key={`${wordIndex}-${i}`}
                            className="inline-block animate-char-in"
                            style={{
                              animationDelay: `${i * 50}ms`,
                            }}
                          >
                            {char}
                          </span>
                        ))}
                      </span>
                      <span className="absolute -bottom-2 left-0 right-0 h-3 bg-foreground/10" />
                    </span>
                  </span>
                </h1>
              </div>

              {/* Subheading */}
              <p
                className={`text-lg lg:text-xl text-muted-foreground leading-relaxed max-w-md mb-7 transition-all duration-700 delay-200 ${
                  isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
                }`}
              >
                Spin up your own branded storefront on a shared, secure platform.
                List products, take payments, and reach customers — completely free.
              </p>

              {/* CTAs */}
              <div
                className={`flex flex-col sm:flex-row items-start gap-3 transition-all duration-700 delay-300 ${
                  isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
                }`}
              >
                <Button
                  size="lg"
                  className="bg-foreground hover:bg-foreground/90 text-background px-7 h-12 text-sm rounded-full group"
                >
                  Open your store
                  <ArrowRight className="w-4 h-4 ml-2 transition-transform group-hover:translate-x-1" />
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="h-12 px-7 text-sm rounded-full border-foreground/20 hover:bg-foreground/5"
                >
                  Browse marketplace
                </Button>
              </div>
            </div>

            {/* Right: Ecosystem visual — larger and dominant */}
            <div className="relative w-full h-[500px] sm:h-[550px] lg:h-[650px] xl:h-[700px]">
              <AnimatedSphere />
            </div>
          </div>
        </div>
      </div>

      {/* Stats marquee — pinned to bottom of screen */}
      <div
        className={`relative z-10 pb-6 transition-all duration-700 delay-500 ${
          isVisible ? "opacity-100" : "opacity-0"
        }`}
      >
        <div className="flex marquee whitespace-nowrap">
          {[...Array(2)].map((_, i) => (
            <div key={i} className="flex gap-16 pr-16 shrink-0">
              {[
                { value: "$0", label: "platform fees", company: "ALWAYS FREE" },
                { value: "48k+", label: "active stores", company: "MARKETLY" },
                { value: "5 min", label: "to launch a shop", company: "SETUP" },
                { value: "190+", label: "countries selling", company: "GLOBAL" },
              ].map((stat) => (
                <div key={`${stat.company}-${i}`} className="flex items-baseline gap-4">
                  <span className="text-4xl lg:text-5xl font-display">{stat.value}</span>
                  <span className="text-sm text-muted-foreground">
                    {stat.label}
                    <span className="block font-mono text-xs mt-1">{stat.company}</span>
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
