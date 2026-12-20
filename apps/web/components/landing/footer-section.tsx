import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { AnimatedWave } from "./animated-wave";

const footerLinks = {
  Platform: [
    { name: "Features", href: "#features" },
    { name: "How it works", href: "#how-it-works" },
    { name: "Why free", href: "#pricing" },
    { name: "Seller dashboard", href: "#dashboard" },
  ],
  Sellers: [
    { name: "Open a store", href: "/login?intent=seller" },
    { name: "Seller guide", href: "#how-it-works" },
    { name: "Documentation", href: "#dashboard" },
    { name: "Templates", href: "#storefront" },
  ],
  Marketplace: [
    { name: "Browse stores", href: "/marketplace" },
    { name: "Categories", href: "/marketplace" },
    { name: "Buyer protection", href: "#trust" },
  ],
  Legal: [
    { name: "Security", href: "#trust" },
    { name: "Returns & refunds", href: "#trust" },
    { name: "Pricing", href: "#pricing" },
  ],
};

const socialLinks = [
  { name: "Marketplace", href: "/marketplace" },
  { name: "Seller dashboard", href: "#dashboard" },
  { name: "Storefront design", href: "#storefront" },
];

export function FooterSection() {
  return (
    <footer className="relative border-t border-foreground/10">
      {/* Animated wave background */}
      <div className="absolute inset-0 h-64 opacity-20 pointer-events-none overflow-hidden">
        <AnimatedWave />
      </div>

      <div className="relative z-10 max-w-[1400px] mx-auto px-6 lg:px-12">
        {/* Main Footer */}
        <div className="py-16 lg:py-24">
          <div className="grid grid-cols-2 md:grid-cols-6 gap-12 lg:gap-8">
            {/* Brand Column */}
            <div className="col-span-2">
              <Link href="/" className="inline-flex items-center gap-2 mb-6">
                <span className="text-2xl font-display">Marketly</span>
                <span className="text-xs text-muted-foreground font-mono">
                  TM
                </span>
              </Link>

              <p className="text-muted-foreground leading-relaxed mb-8 max-w-xs">
                The free multitenant platform for independent sellers. Launch
                your store, reach customers, and keep what you earn.
              </p>

              {/* Social Links */}
              <div className="flex gap-6">
                {socialLinks.map((link) => (
                  <Link
                    key={link.name}
                    href={link.href}
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1 group"
                  >
                    {link.name}
                    <ArrowUpRight className="w-3 h-3 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                  </Link>
                ))}
              </div>
            </div>

            {/* Link Columns */}
            {Object.entries(footerLinks).map(([title, links]) => (
              <div key={title}>
                <h3 className="text-sm font-medium mb-6">{title}</h3>
                <ul className="space-y-4">
                  {links.map((link) => (
                    <li key={link.name}>
                      <Link
                        href={link.href}
                        className="text-sm text-muted-foreground hover:text-foreground transition-colors inline-flex items-center gap-2"
                      >
                        {link.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="py-8 border-t border-foreground/10 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} Marketly. All rights reserved.
          </p>

          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-green-500" />
              All systems operational
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
