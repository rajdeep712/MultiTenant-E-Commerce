"use client";


import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { useInView } from "@/hooks/use-in-view";

const included = [
  "Your own branded storefront & subdomain",
  "Unlimited products and collections",
  "Secure hosted checkout",
  "Marketplace discovery & search placement",
  "Order, customer & inventory management",
  "Built-in analytics dashboard",
  "Full Storefront API & webhooks",
  "Connect payments, shipping & marketing tools",
];

const reasons = [
  {
    number: "01",
    title: "Free for every seller",
    description:
      "No monthly plans, no listing fees, no commission on your sales. Opening a store on Marketly costs nothing — today and as you grow.",
  },
  {
    number: "02",
    title: "How we keep it free",
    description:
      "Marketly is multitenant by design. Thousands of stores share the same optimized platform, so our costs stay low and we pass the savings on to you.",
  },
  {
    number: "03",
    title: "You only pay processors",
    description:
      "The only fees are the standard payment-processor rates from Stripe or PayPal that go directly to them. Marketly never takes a cut.",
  },
];

export function PricingSection() {
  const { ref: sectionRef, isInView: isVisible } = useInView<HTMLElement>({ threshold: 0.1 });

  return (
    <section
      id="pricing"
      ref={sectionRef}
      className="relative py-32 lg:py-40 border-t border-foreground/10"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-12">
        {/* Header */}
        <div className="max-w-3xl mb-20">
          <span className="font-mono text-xs tracking-widest text-muted-foreground uppercase block mb-6">
            Why it&apos;s free
          </span>
          <h2 className="font-display text-5xl md:text-6xl lg:text-7xl tracking-tight text-foreground mb-6">
            One price for
            <br />
            <span className="text-stroke">everyone. $0.</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-xl">
            Marketly is completely free to use. Launch a store, list your products,
            and start selling without ever paying us a cent.
          </p>
        </div>

        {/* Free banner card */}
        <div
          className={`relative border-2 border-foreground bg-background transition-all duration-700 ${
            isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
          }`}
        >
          <div className="grid lg:grid-cols-2">
            {/* Left: price + CTA */}
            <div className="p-8 lg:p-12 border-b lg:border-b-0 lg:border-r border-foreground/10">
              <span className="absolute -top-3 left-8 px-3 py-1 bg-foreground text-primary-foreground text-xs font-mono uppercase tracking-widest">
                Free forever
              </span>

              <h3 className="font-display text-3xl text-foreground mt-2 mb-6">
                The Marketly plan
              </h3>

              <div className="flex items-baseline gap-2 mb-2">
                <span className="font-display text-6xl lg:text-7xl text-foreground">$0</span>
                <span className="text-muted-foreground">/month</span>
              </div>
              <p className="text-sm text-muted-foreground mb-10">
                No card required. No trial that expires. No surprise bills.
              </p>

              <button className="w-full py-4 flex items-center justify-center gap-2 text-sm font-medium bg-foreground text-primary-foreground hover:bg-foreground/90 transition-all group">
                Open your store
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </button>
              <p className="mt-4 text-center text-xs text-muted-foreground font-mono">
                Live in under 5 minutes
              </p>
            </div>

            {/* Right: what's included */}
            <div className="p-8 lg:p-12">
              <span className="font-mono text-xs tracking-widest text-muted-foreground uppercase block mb-6">
                Everything included
              </span>
              <ul className="grid sm:grid-cols-2 gap-4">
                {included.map((feature) => (
                  <li key={feature} className="flex items-start gap-3">
                    <Check className="w-4 h-4 text-foreground mt-0.5 shrink-0" />
                    <span className="text-sm text-muted-foreground">{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Reasons grid */}
        <div className="grid md:grid-cols-3 gap-px bg-foreground/10 mt-12">
          {reasons.map((reason, index) => (
            <div
              key={reason.number}
              className={`bg-background p-8 lg:p-10 transition-all duration-700 ${
                isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
              }`}
              style={{ transitionDelay: `${index * 100}ms` }}
            >
              <span className="font-mono text-xs text-muted-foreground">{reason.number}</span>
              <h4 className="font-display text-2xl text-foreground mt-3 mb-3">{reason.title}</h4>
              <p className="text-sm text-muted-foreground leading-relaxed">{reason.description}</p>
            </div>
          ))}
        </div>

        {/* Bottom Note */}
        <p className="mt-12 text-center text-sm text-muted-foreground">
          Selling at high volume?{" "}
          <Link href="#" className="underline underline-offset-4 hover:text-foreground transition-colors">
            Talk to us about Marketly for brands
          </Link>
        </p>
      </div>
    </section>
  );
}
