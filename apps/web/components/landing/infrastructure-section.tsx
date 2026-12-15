"use client";

import { useEffect, useState } from "react";
import { useInView } from "@/hooks/use-in-view";
import type { MarketplaceSellerStates } from "@/lib/marketplace-types";

export function InfrastructureSection({
  data,
}: {
  data: MarketplaceSellerStates | null;
}) {
  const { ref: sectionRef, isInView: isVisible } = useInView<HTMLElement>({ threshold: 0.1 });
  const [activeState, setActiveState] = useState(0);
  const states = data?.states ?? [];
  const stateCount = states.length;
  const totals = data?.totals ?? { states: 0, stores: 0, sellers: 0 };

  useEffect(() => {
    if (stateCount < 2) return;

    const interval = setInterval(() => {
      setActiveState((prev) => (prev + 1) % stateCount);
    }, 2000);
    return () => clearInterval(interval);
  }, [stateCount]);

  return (
    <section ref={sectionRef} className="relative py-24 lg:py-32 overflow-hidden">
      <div className="max-w-[1400px] mx-auto px-6 lg:px-12">
        <div className="grid lg:grid-cols-2 gap-16 lg:gap-24 items-center">
          {/* Left: Content */}
          <div
            className={`transition-all duration-700 ${
              isVisible ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-8"
            }`}
          >
            <span className="inline-flex items-center gap-3 text-sm font-mono text-muted-foreground mb-6">
              <span className="w-8 h-px bg-foreground/30" />
              Sellers
            </span>
            <h2 className="text-4xl lg:text-6xl font-display tracking-tight mb-8">
              Sellers
              <br />
              everywhere.
            </h2>
            <p className="text-xl text-muted-foreground leading-relaxed mb-12">
              Independent businesses from across the country are building their
              storefronts on Marketly. Discover the states our sellers call home
              and shop directly from local brands.
            </p>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-8">
              <div>
                <div className="text-4xl lg:text-5xl font-display mb-2">
                  {totals.states}
                </div>
                <div className="text-sm text-muted-foreground">States represented</div>
              </div>
              <div>
                <div className="text-4xl lg:text-5xl font-display mb-2">
                  {totals.sellers}
                </div>
                <div className="text-sm text-muted-foreground">Independent sellers</div>
              </div>
              <div>
                <div className="text-4xl lg:text-5xl font-display mb-2">
                  {totals.stores}
                </div>
                <div className="text-sm text-muted-foreground">Active stores</div>
              </div>
            </div>
          </div>

          {/* Right: State list */}
          <div
            className={`transition-all duration-700 delay-200 ${
              isVisible ? "opacity-100 translate-x-0" : "opacity-0 translate-x-8"
            }`}
          >
            <div className="border border-foreground/10">
              {/* Header */}
              <div className="px-6 py-4 border-b border-foreground/10 flex items-center justify-between">
                <span className="text-sm font-mono text-muted-foreground">Seller states</span>
                <span className="flex items-center gap-2 text-xs font-mono text-green-600">
                  <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                  {totals.states > 0 ? `${totals.states} live` : "Updating"}
                </span>
              </div>

              {/* States */}
              <div>
                {states.length > 0 ? (
                  states.map((location, index) => (
                    <div
                      key={location.state}
                      className={`px-6 py-5 border-b border-foreground/5 last:border-b-0 flex items-center justify-between transition-all duration-300 ${
                        activeState === index ? "bg-foreground/[0.02]" : ""
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        <span
                          className={`w-2 h-2 rounded-full transition-colors duration-300 ${
                            activeState === index ? "bg-foreground" : "bg-foreground/20"
                          }`}
                        />
                        <div>
                          <div className="font-medium">{location.state}</div>
                          <div className="text-sm text-muted-foreground">
                            {location.sellerCount}{" "}
                            {location.sellerCount === 1 ? "seller" : "sellers"}
                          </div>
                        </div>
                      </div>
                      <span className="font-mono text-sm text-muted-foreground">
                        {location.storeCount}{" "}
                        {location.storeCount === 1 ? "store" : "stores"}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="px-6 py-10 text-sm text-muted-foreground">
                    Seller locations are being updated.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
