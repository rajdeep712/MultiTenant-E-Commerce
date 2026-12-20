"use client";

import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  ClipboardList,
  Package,
  Palette,
  Users,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useInView } from "@/hooks/use-in-view";

const modules = [
  {
    icon: Package,
    title: "Products & inventory",
    description:
      "Create product groups with variants and SKUs, set pricing, and track stock across every listing.",
    tags: ["Variants", "Stock levels", "Categories", "Brands", "CSV import"],
  },
  {
    icon: ClipboardList,
    title: "Orders & fulfillment",
    description:
      "Follow each order from processing to delivery, with cancellations, returns, and status history in one place.",
    tags: ["Order queue", "Statuses", "Cancellations", "Returns"],
  },
  {
    icon: BarChart3,
    title: "Analytics & reports",
    description:
      "See how the store is performing across sales, visitors, customers, products, traffic sources, and storefront activity.",
    tags: ["Revenue", "Visitors", "Traffic", "Storefront", "Reports"],
  },
  {
    icon: Users,
    title: "Customers & reviews",
    description:
      "Know who is buying, review their order history, and read reviews tied to verified purchases.",
    tags: ["Profiles", "Order history", "Verified reviews"],
  },
  {
    icon: Palette,
    title: "Storefront design",
    description:
      "Pick a template, arrange homepage sections, and tune colors and typography without touching code.",
    tags: ["Templates", "Sections", "Colors", "Typography"],
  },
  {
    icon: Wallet,
    title: "Settlements & payouts",
    description:
      "Track order settlements, refunds, and payout records so the numbers always reconcile.",
    tags: ["Settlements", "Payouts", "Refunds"],
  },
];

export function SellerDashboardSection() {
  const { ref: sectionRef, isInView: isVisible } = useInView<HTMLElement>({
    threshold: 0.1,
  });

  return (
    <section
      id="dashboard"
      ref={sectionRef}
      className="relative py-24 lg:py-32 border-y border-foreground/10"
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
              Seller dashboard
            </span>
            <h2 className="text-4xl lg:text-6xl font-display tracking-tight mb-6 text-balance">
              Your whole store,
              <br />
              <span className="text-muted-foreground">one workspace.</span>
            </h2>
            <p className="text-xl text-muted-foreground leading-relaxed">
              Products, orders, customers, analytics, storefront design, and
              money movement are built into every Marketly account.
            </p>
          </div>

          <Button
            size="lg"
            variant="outline"
            className="h-12 px-6 rounded-full border-foreground/20 hover:bg-foreground/5 group shrink-0 self-start"
            asChild
          >
            <Link href="/login?intent=seller">
              Open your store
              <ArrowRight className="w-4 h-4 ml-2 transition-transform group-hover:translate-x-1" />
            </Link>
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-px bg-foreground/10 border border-foreground/10">
          {modules.map((module, index) => {
            const Icon = module.icon;
            return (
              <div
                key={module.title}
                className={`bg-background p-8 lg:p-10 transition-all duration-700 hover:bg-foreground/[0.02] ${
                  isVisible
                    ? "opacity-100 translate-y-0"
                    : "opacity-0 translate-y-8"
                }`}
                style={{ transitionDelay: `${index * 70}ms` }}
              >
                <div className="w-11 h-11 rounded-full border border-foreground/15 flex items-center justify-center mb-8">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-display mb-3">{module.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed mb-6">
                  {module.description}
                </p>
                <div className="flex flex-wrap gap-2">
                  {module.tags.map((tag) => (
                    <span
                      key={tag}
                      className="text-[11px] font-mono uppercase tracking-wide text-muted-foreground border border-foreground/10 rounded-full px-3 py-1"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
