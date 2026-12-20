"use client";

import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useInView } from "@/hooks/use-in-view";

const steps = [
  {
    title: "Create your account",
    description:
      "Sign in to Marketly and choose to open a store. Your shopper account and seller account live together.",
  },
  {
    title: "Complete verification",
    description:
      "Add your business details and upload the required documents. The team reviews your submission before approval.",
  },
  {
    title: "Set up your store",
    description:
      "Name the store, choose its category, and start from a template that fits the products you sell.",
  },
  {
    title: "Add your products",
    description:
      "Create product groups with variants, pricing, stock, and images, or bring an existing catalog in with CSV import.",
  },
  {
    title: "Start selling",
    description:
      "Go live on the marketplace and run orders, customers, analytics, storefront design, and payouts from the dashboard.",
  },
];

const included = [
  "Marketplace product listings",
  "Custom storefront and editor",
  "Order and returns management",
  "Sales, visitor, and product analytics",
  "Cashfree checkout and settlements",
  "Free to start, no platform fee",
];

export function SellingJourneySection() {
  const { ref: sectionRef, isInView: isVisible } = useInView<HTMLElement>({
    threshold: 0.1,
  });

  return (
    <section
      id="how-it-works"
      ref={sectionRef}
      className="relative py-24 lg:py-32 overflow-hidden"
    >
      <div className="max-w-[1400px] mx-auto px-6 lg:px-12">
        <div className="grid lg:grid-cols-[1.15fr_0.85fr] gap-16 lg:gap-24 items-start">
          <div>
            <div
              className={`mb-12 transition-all duration-700 ${
                isVisible
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-8"
              }`}
            >
              <span className="inline-flex items-center gap-3 text-sm font-mono text-muted-foreground mb-6">
                <span className="w-8 h-px bg-foreground/30" />
                How it works
              </span>
              <h2 className="text-4xl lg:text-6xl font-display tracking-tight mb-6 text-balance">
                From sign-up
                <br />
                <span className="text-muted-foreground">to first sale.</span>
              </h2>
              <p className="text-xl text-muted-foreground leading-relaxed">
                A guided path from application to a live store, with the
                dashboard ready as soon as approval comes through.
              </p>
            </div>

            <div className="border-t border-foreground/10">
              {steps.map((step, index) => (
                <div
                  key={step.title}
                  className={`grid grid-cols-[auto_1fr] gap-6 py-7 border-b border-foreground/10 transition-all duration-700 ${
                    isVisible
                      ? "opacity-100 translate-y-0"
                      : "opacity-0 translate-y-8"
                  }`}
                  style={{ transitionDelay: `${index * 70}ms` }}
                >
                  <span className="text-sm font-mono text-muted-foreground pt-1">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <h3 className="text-xl font-display mb-2">{step.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div
            className={`lg:sticky lg:top-28 border border-foreground/10 rounded-2xl p-8 lg:p-10 bg-card transition-all duration-700 delay-200 ${
              isVisible
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-8"
            }`}
          >
            <p className="text-xs font-mono text-muted-foreground uppercase tracking-wide mb-6">
              Included with every store
            </p>
            <ul className="space-y-4 mb-10">
              {included.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm">
                  <Check className="w-4 h-4 mt-0.5 shrink-0" />
                  <span className="text-muted-foreground">{item}</span>
                </li>
              ))}
            </ul>
            <div className="flex flex-col gap-3">
              <Button
                size="lg"
                className="w-full bg-foreground hover:bg-foreground/90 text-background rounded-full group"
                asChild
              >
                <Link href="/login?intent=seller">
                  Start your store
                  <ArrowRight className="w-4 h-4 ml-2 transition-transform group-hover:translate-x-1" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="w-full rounded-full border-foreground/20 hover:bg-foreground/5"
                asChild
              >
                <Link href="#storefront">Preview storefronts</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
