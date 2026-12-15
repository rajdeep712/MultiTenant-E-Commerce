"use client";

import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CreditCard,
  Lock,
  RotateCcw,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useInView } from "@/hooks/use-in-view";

const safeguards = [
  {
    icon: CreditCard,
    title: "Cashfree checkout",
    description:
      "Payments run through Cashfree, with payment status tracked from checkout through settlement.",
  },
  {
    icon: BadgeCheck,
    title: "Verified sellers",
    description:
      "Seller business details and documents are reviewed before a store is approved to sell.",
  },
  {
    icon: ShieldCheck,
    title: "Verified-purchase reviews",
    description:
      "Reviews are marked when they come from a buyer with a real order, so feedback stays useful.",
  },
  {
    icon: RotateCcw,
    title: "Returns & refunds",
    description:
      "Return windows are set per product, and refunds move through clear, trackable statuses.",
  },
  {
    icon: Truck,
    title: "Order visibility",
    description:
      "Follow every order from processing to shipped and delivered, with cancellations accounted for.",
  },
  {
    icon: Lock,
    title: "Secure sessions",
    description:
      "Authentication uses HTTP-only cookies and short-lived access tokens to keep accounts protected.",
  },
];

export function TrustSection() {
  const { ref: sectionRef, isInView: isVisible } = useInView<HTMLElement>({
    threshold: 0.1,
  });

  return (
    <section
      id="trust"
      ref={sectionRef}
      className="relative py-24 lg:py-32 overflow-hidden"
    >
      <div className="max-w-[1400px] mx-auto px-6 lg:px-12">
        <div className="grid lg:grid-cols-[0.85fr_1.15fr] gap-16 lg:gap-24 items-start">
          <div
            className={`lg:sticky lg:top-28 transition-all duration-700 ${
              isVisible
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-8"
            }`}
          >
            <span className="inline-flex items-center gap-3 text-sm font-mono text-muted-foreground mb-6">
              <span className="w-8 h-px bg-foreground/30" />
              Trust & safety
            </span>
            <h2 className="text-4xl lg:text-6xl font-display tracking-tight mb-8 text-balance">
              Built for real
              <br />
              <span className="text-muted-foreground">transactions.</span>
            </h2>
            <p className="text-xl text-muted-foreground leading-relaxed mb-10">
              Marketly connects independent sellers and shoppers with the
              payment, verification, and order tooling needed to make each
              transaction count.
            </p>
            <Button
              size="lg"
              variant="outline"
              className="h-12 px-6 rounded-full border-foreground/20 hover:bg-foreground/5 group"
              asChild
            >
              <Link href="/marketplace">
                Browse the marketplace
                <ArrowRight className="w-4 h-4 ml-2 transition-transform group-hover:translate-x-1" />
              </Link>
            </Button>
          </div>

          <div className="border-t border-foreground/10">
            {safeguards.map((item, index) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className={`flex gap-6 py-7 border-b border-foreground/10 transition-all duration-700 ${
                    isVisible
                      ? "opacity-100 translate-y-0"
                      : "opacity-0 translate-y-8"
                  }`}
                  style={{ transitionDelay: `${index * 60}ms` }}
                >
                  <div className="w-10 h-10 rounded-full border border-foreground/15 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-medium mb-2">
                      {item.title}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
