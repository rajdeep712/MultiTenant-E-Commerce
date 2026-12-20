"use client";

import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  LayoutTemplate,
  MonitorSmartphone,
  Palette,
  PanelsTopLeft,
  Type,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useInView } from "@/hooks/use-in-view";

const templates = [
  {
    name: "Pulse",
    slug: "pulse",
    preset: "electronics",
    description:
      "Vibrant, bold storefront with rich visuals and interactive sections. Best for electronics, fashion, and lifestyle brands.",
    tags: ["Electronics", "Fashion", "Home & Living", "Beauty"],
  },
  {
    name: "Aether",
    slug: "aether",
    preset: "fashion",
    description:
      "Minimal, elegant storefront with premium typography and refined spacing. Best for luxury, furniture, and artisanal brands.",
    tags: ["Fashion", "Electronics", "Furniture", "Beauty"],
  },
];

const capabilities = [
  {
    icon: PanelsTopLeft,
    title: "Arranged sections",
    description:
      "Compose pages from ready-made sections like hero, featured products, brand story, testimonials, FAQ, and more.",
  },
  {
    icon: Palette,
    title: "Colors & theme",
    description:
      "Adjust the palette and theme tokens so every section stays consistent as the store evolves.",
  },
  {
    icon: Type,
    title: "Typography",
    description:
      "Choose display and body type treatments that match the character of the brand.",
  },
  {
    icon: LayoutTemplate,
    title: "Footer controls",
    description:
      "Shape the closing navigation, contact details, and newsletter block from the editor.",
  },
  {
    icon: MonitorSmartphone,
    title: "Responsive storefront",
    description:
      "Every template is built to hold up across desktop, tablet, and mobile storefronts.",
  },
];

export function StorefrontDesignSection() {
  const { ref: sectionRef, isInView: isVisible } = useInView<HTMLElement>({
    threshold: 0.1,
  });

  return (
    <section
      id="storefront"
      ref={sectionRef}
      className="relative py-24 lg:py-32 border-y border-foreground/10 overflow-hidden"
    >
      <div className="max-w-[1400px] mx-auto px-6 lg:px-12">
        <div
          className={`flex flex-col lg:flex-row lg:items-end lg:justify-between gap-8 mb-12 lg:mb-16 transition-all duration-700 ${
            isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
          }`}
        >
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-3 text-sm font-mono text-muted-foreground mb-6">
              <span className="w-8 h-px bg-foreground/30" />
              Storefront design
            </span>
            <h2 className="text-4xl lg:text-6xl font-display tracking-tight mb-6 text-balance">
              A storefront that
              <br />
              <span className="text-muted-foreground">looks like you.</span>
            </h2>
            <p className="text-xl text-muted-foreground leading-relaxed">
              Start with a template, then shape the sections, colors,
              typography, and footer in the store editor. No code required.
            </p>
          </div>

          <Button
            size="lg"
            variant="outline"
            className="h-12 px-6 rounded-full border-foreground/20 hover:bg-foreground/5 group shrink-0 self-start"
            asChild
          >
            <Link href="/login?intent=seller">
              Design your store
              <ArrowRight className="w-4 h-4 ml-2 transition-transform group-hover:translate-x-1" />
            </Link>
          </Button>
        </div>

        <div className="grid md:grid-cols-2 gap-5 mb-14">
          {templates.map((template, index) => (
            <Link
              key={template.slug}
              href={`/template-preview/${template.slug}?preset=${template.preset}`}
              target="_blank"
              rel="noreferrer"
              className={`group border border-foreground/10 rounded-2xl overflow-hidden bg-card hover:border-foreground/25 transition-all duration-700 ${
                isVisible
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-8"
              }`}
              style={{ transitionDelay: `${index * 100}ms` }}
            >
              <div className="relative aspect-[16/10] overflow-hidden bg-foreground/[0.03]">
                <img
                  src={`/templates/${template.slug}/preview.jpg`}
                  alt={`${template.name} storefront template preview`}
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-7">
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div>
                    <h3 className="text-2xl font-display">
                      {template.name}
                    </h3>
                    <p className="text-xs font-mono text-muted-foreground uppercase tracking-wide mt-1">
                      Storefront template
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground group-hover:text-foreground transition-colors">
                    Preview
                    <ArrowUpRight className="w-4 h-4" />
                  </span>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed mb-5">
                  {template.description}
                </p>
                <div className="flex flex-wrap gap-2">
                  {template.tags.map((tag) => (
                    <span
                      key={tag}
                      className="text-[11px] font-mono uppercase tracking-wide text-muted-foreground border border-foreground/10 rounded-full px-3 py-1"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </Link>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-px bg-foreground/10 border border-foreground/10">
          {capabilities.map((capability, index) => {
            const Icon = capability.icon;
            return (
              <div
                key={capability.title}
                className={`bg-background p-6 transition-all duration-700 ${
                  isVisible
                    ? "opacity-100 translate-y-0"
                    : "opacity-0 translate-y-8"
                }`}
                style={{ transitionDelay: `${index * 60}ms` }}
              >
                <Icon className="w-5 h-5 mb-5" />
                <h3 className="text-sm font-medium mb-2">
                  {capability.title}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {capability.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
