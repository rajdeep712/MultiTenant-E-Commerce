"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  AnimatePresence,
} from "framer-motion";
import { AnimatedBeam } from "@/components/ui/animated-beam";

// ─── Data ────────────────────────────────────────────────────────────────────

const stores = [
  {
    name: "Urban Threads",
    category: "Fashion",
    products: 124,
    logo: "/stores/urban-threads.svg",
    revenue: "$5.2k/mo",
    orders: 892,
    rating: 4.8,
  },
  {
    name: "TechNest",
    category: "Electronics",
    products: 89,
    logo: "/stores/technest.svg",
    revenue: "$10.8k/mo",
    orders: 1243,
    rating: 4.9,
  },
  {
    name: "Watch Co.",
    category: "Accessories",
    products: 56,
    logo: "/stores/watch-co.svg",
    revenue: "$7.5k/mo",
    orders: 634,
    rating: 4.7,
  },
  {
    name: "Beauty Hub",
    category: "Beauty",
    products: 203,
    logo: "/stores/beauty-hub.svg",
    revenue: "$4.7k/mo",
    orders: 1567,
    rating: 4.9,
  },
  {
    name: "HomeSphere",
    category: "Home & Living",
    products: 94,
    logo: "/stores/homesphere.svg",
    revenue: "$3.6k/mo",
    orders: 421,
    rating: 4.6,
  },
  {
    name: "Sneaker Nation",
    category: "Footwear",
    products: 167,
    logo: "/stores/sneaker-nation.svg",
    revenue: "$15.4k/mo",
    orders: 2103,
    rating: 4.8,
  },
];

const products = [
  {
    name: "Sneakers",
    price: "$89",
    image: "/products/sneakers.png",
    storeIdx: 5,
    rating: 4.8,
    sold: 342,
    stock: 89,
  },
  {
    name: "Headphones",
    price: "$199",
    image: "/products/headphones.png",
    storeIdx: 1,
    rating: 4.9,
    sold: 567,
    stock: 124,
  },
  {
    name: "Sunglasses",
    price: "$76",
    image: "/products/sunglasses.png",
    storeIdx: 2,
    rating: 4.6,
    sold: 213,
    stock: 45,
  },
  {
    name: "Scented Candle",
    price: "$32",
    image: "/products/candle.png",
    storeIdx: 3,
    rating: 5.0,
    sold: 891,
    stock: 230,
  },
  {
    name: "Ceramic Mug",
    price: "$24",
    image: "/products/ceramic-mug.png",
    storeIdx: 4,
    rating: 4.9,
    sold: 156,
    stock: 67,
  },
  {
    name: "Leather Bag",
    price: "$128",
    image: "/products/leather-bag.png",
    storeIdx: 0,
    rating: 4.8,
    sold: 445,
    stock: 112,
  },
];

const customers = [
  { initials: "AK", name: "Aditi K." },
  { initials: "PR", name: "Priya R." },
  { initials: "SM", name: "Suresh M." },
  { initials: "VJ", name: "Vijay J." },
];

// Positions within the ecosystem (% values inside the container)
// Stores arranged in a tighter ellipse around center
const storePositions = [
  { x: 16, y: 12 }, // Urban Threads — top left
  { x: 70, y: 18 }, // TechNest — top right
  { x: 80, y: 48 }, // Watch Co. — right
  { x: 66, y: 76 }, // Beauty Hub — bottom right
  { x: 26, y: 78 }, // HomeSphere — bottom left
  { x: 14, y: 48 }, // Sneaker Nation — left
];

// Products positioned near their parent stores but slightly outward
const productPositions = [
  { x: 6, y: 36 }, // Sneakers (Sneaker Nation)
  { x: 82, y: 28 }, // Headphones (TechNest)
  { x: 90, y: 60 }, // Sunglasses (Watch Co.)
  { x: 78, y: 88 }, // Scented Candle (Beauty Hub)
  { x: 16, y: 90 }, // Ceramic Mug (HomeSphere)
  { x: 10, y: 0 }, // Leather Bag (Urban Threads)
];

// Customers positioned on the outer ring
const customerPositions = [
  { x: 50, y: 4 },
  { x: 94, y: 42 },
  { x: 50, y: 96 },
  { x: 4, y: 65 },
];

// ─── SVG Path Helpers ────────────────────────────────────────────────────────
// (Replaced by AnimatedBeam component — see below)

// ─── Subcomponents ───────────────────────────────────────────────────────────

function MarketlyHub() {
  return (
    <motion.div
      className="absolute z-20"
      style={{ left: "50%", top: "50%", transform: "translate(-50%, -50%)" }}
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{
        opacity: 1,
        scale: 1,
        y: [0, -4, 0, 3, 0],
      }}
      transition={{
        opacity: { duration: 0.6 },
        scale: { duration: 0.6 },
        y: { duration: 7, repeat: Infinity, ease: "easeInOut" },
      }}
    >
      {/* Outer glow */}
      <div className="absolute -inset-3 rounded-3xl bg-foreground/5 blur-xl" />
      <div className="absolute -inset-1 rounded-2xl bg-foreground/10 blur-sm" />

      <div className="relative bg-foreground text-background rounded-2xl px-7 py-5 shadow-2xl min-w-[180px]">
        <div className="text-lg font-medium tracking-tight leading-none">
          MARKETLY
        </div>
        <div className="text-[10px] text-background/50 mt-1 font-mono">
          Build. Sell. Scale.
        </div>
        <div className="mt-3 pt-3 border-t border-background/15 grid grid-cols-2 gap-3">
          <div>
            <div className="text-xs font-medium">48K+</div>
            <div className="text-[9px] text-background/50">Stores</div>
          </div>
          <div>
            <div className="text-xs font-medium">190+</div>
            <div className="text-[9px] text-background/50">Countries</div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function StoreCard({
  store,
  index,
  isHovered,
  onHover,
  onLeave,
}: {
  store: (typeof stores)[0];
  index: number;
  isHovered: boolean;
  onHover: () => void;
  onLeave: () => void;
}) {
  const pos = storePositions[index];
  const floatDuration = 5.5 + index * 0.6;

  return (
    <motion.div
      className="absolute z-10"
      style={{
        left: `${pos.x}%`,
        top: `${pos.y}%`,
        transform: "translate(-50%, -50%)",
      }}
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{
        opacity: 1,
        scale: 1,
        y: [0, -4, 0, 3, 0],
      }}
      transition={{
        opacity: { duration: 0.6, delay: 0.4 + index * 0.1 },
        scale: { duration: 0.6, delay: 0.4 + index * 0.1 },
        y: {
          duration: floatDuration,
          repeat: Infinity,
          ease: "easeInOut",
          delay: index * 0.5,
        },
      }}
      onMouseEnter={onHover}
      onMouseLeave={onLeave}
    >
      <motion.div
        className="bg-background border border-foreground/12 rounded-xl px-3 py-2.5 cursor-pointer"
        animate={{
          scale: isHovered ? 1.06 : 1,
          boxShadow: isHovered
            ? "0 10px 30px rgba(0,0,0,0.12)"
            : "0 2px 8px rgba(0,0,0,0.04)",
        }}
        transition={{ duration: 0.25 }}
      >
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md overflow-hidden border border-foreground/10 shrink-0">
            <img
              src={store.logo}
              alt={`${store.name} logo`}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-medium text-foreground leading-tight whitespace-nowrap">
              {store.name}
            </div>
            <div className="text-[8px] text-foreground/40 whitespace-nowrap">
              {store.category}
            </div>
          </div>
        </div>
        <div className="text-[8px] text-foreground/40 mt-1.5">
          {store.products} Products
        </div>

        {/* Hover reveal */}
        <AnimatePresence>
          {isHovered && (
            <motion.div
              initial={{ opacity: 0, height: 0, marginTop: 0 }}
              animate={{ opacity: 1, height: "auto", marginTop: 6 }}
              exit={{ opacity: 0, height: 0, marginTop: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden border-t border-foreground/8 pt-2"
            >
              <div className="flex gap-3 text-[8px]">
                <div>
                  <div className="font-medium text-foreground">
                    {store.revenue}
                  </div>
                  <div className="text-foreground/40">Revenue</div>
                </div>
                <div>
                  <div className="font-medium text-foreground">
                    {store.orders}
                  </div>
                  <div className="text-foreground/40">Orders</div>
                </div>
                <div>
                  <div className="font-medium text-foreground">
                    ★ {store.rating}
                  </div>
                  <div className="text-foreground/40">Rating</div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}

function ProductCard({
  product,
  index,
  isHovered,
  onHover,
  onLeave,
}: {
  product: (typeof products)[0];
  index: number;
  isHovered: boolean;
  onHover: () => void;
  onLeave: () => void;
}) {
  const pos = productPositions[index];
  const floatDuration = 6.5 + index * 0.4;

  return (
    <motion.div
      className="absolute z-10"
      style={{
        left: `${pos.x}%`,
        top: `${pos.y}%`,
        transform: "translate(-50%, -50%)",
      }}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{
        opacity: 1,
        scale: 1,
        y: [0, -3, 0, 2, 0],
      }}
      transition={{
        opacity: { duration: 0.7, delay: 0.7 + index * 0.1 },
        scale: { duration: 0.7, delay: 0.7 + index * 0.1 },
        y: {
          duration: floatDuration,
          repeat: Infinity,
          ease: "easeInOut",
          delay: index * 0.4,
        },
      }}
      onMouseEnter={onHover}
      onMouseLeave={onLeave}
    >
      <motion.div
        className="bg-background border border-foreground/10 rounded-lg overflow-hidden cursor-pointer"
        animate={{
          scale: isHovered ? 1.08 : 1,
          boxShadow: isHovered
            ? "0 8px 24px rgba(0,0,0,0.1)"
            : "0 1px 4px rgba(0,0,0,0.03)",
        }}
        transition={{ duration: 0.25 }}
      >
        {/* Mini product image */}
        <div className="w-[60px] h-[36px] bg-foreground/[0.03] border-b border-foreground/5 overflow-hidden">
          <img
            src={product.image}
            alt={product.name}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        </div>
        <div className="px-2 py-1.5">
          <div className="text-[8px] text-foreground/60 leading-tight whitespace-nowrap">
            {product.name}
          </div>
          <div className="text-[9px] font-medium text-foreground whitespace-nowrap">
            {product.price}
          </div>
        </div>

        {/* Hover reveal */}
        <AnimatePresence>
          {isHovered && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="px-2 pb-1.5 overflow-hidden"
            >
              <div className="flex gap-2 text-[7px] text-foreground/50 pt-1 border-t border-foreground/5">
                <span>★ {product.rating}</span>
                <span>{product.sold} sold</span>
                <span>{product.stock} left</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}

function CustomerNode({ index }: { index: number }) {
  const pos = customerPositions[index];
  const customer = customers[index];

  return (
    <motion.div
      className="absolute z-10"
      style={{
        left: `${pos.x}%`,
        top: `${pos.y}%`,
        transform: "translate(-50%, -50%)",
      }}
      initial={{ opacity: 0, scale: 0 }}
      animate={{
        opacity: 1,
        scale: 1,
        y: [0, -2, 0, 2, 0],
      }}
      transition={{
        opacity: { duration: 0.5, delay: 1.2 + index * 0.15 },
        scale: { duration: 0.5, delay: 1.2 + index * 0.15 },
        y: {
          duration: 5 + index * 0.7,
          repeat: Infinity,
          ease: "easeInOut",
          delay: index * 0.5,
        },
      }}
    >
      <div className="relative">
        <div className="w-7 h-7 rounded-full bg-background border border-foreground/15 flex items-center justify-center shadow-sm">
          <span className="text-[8px] font-medium text-foreground/60">
            {customer.initials}
          </span>
        </div>
        {/* Pulse ring */}
        <motion.div
          className="absolute inset-0 rounded-full border border-foreground/15"
          animate={{ scale: [1, 1.8], opacity: [0.4, 0] }}
          transition={{ duration: 2.5, repeat: Infinity, delay: index * 0.6 }}
        />
      </div>
    </motion.div>
  );
}

function connectNodes(
  x1: number,
  y1: number,
  r1: number,
  x2: number,
  y2: number,
  r2: number,
) {
  const dx = x2 - x1;
  const dy = y2 - y1;

  const len = Math.sqrt(dx * dx + dy * dy);

  if (len === 0) {
    return {
      startX: x1,
      startY: y1,
      endX: x2,
      endY: y2,
    };
  }

  return {
    startX: x1 + (dx / len) * r1,
    startY: y1 + (dy / len) * r1,

    endX: x2 - (dx / len) * r2,
    endY: y2 - (dy / len) * r2,
  };
}

const HUB_RADIUS = 2;
const STORE_RADIUS = 2;
const PRODUCT_RADIUS = 2;
const CUSTOMER_RADIUS = 2;

function ConnectionPaths() {
  const center = { x: 50, y: 50 };

  return (
    <svg
      className="absolute inset-0 w-full h-full pointer-events-none z-0"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
    >
      {/* Hub → Store connections (curved) */}
      {storePositions.map((pos, i) => {
        const edge = connectNodes(
          center.x,
          center.y,
          HUB_RADIUS,
          pos.x,
          pos.y,
          STORE_RADIUS,
        );

        return (
          <g key={`hub-store-${i}`}>
            <motion.path
              d={quadPath(
                edge.startX,
                edge.startY,
                edge.endX,
                edge.endY,
                i % 2 === 0 ? 0.12 : -0.12,
              )}
              fill="none"
              stroke="currentColor"
              strokeWidth="0.18"
              className="text-foreground/8"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{
                duration: 1.5,
                delay: 0.3 + i * 0.1,
                ease: "easeOut",
              }}
            />

            <circle
              cx={edge.endX}
              cy={edge.endY}
              r="0.25"
              className="fill-foreground/20"
            />
          </g>
        );
      })}

      {/* Store → Product connections (curved, thinner) */}
      {products.map((product, i) => {
        const storePos = storePositions[product.storeIdx];
        const prodPos = productPositions[i];

        const edge = connectNodes(
          storePos.x,
          storePos.y,
          STORE_RADIUS,
          prodPos.x,
          prodPos.y,
          PRODUCT_RADIUS,
        );

        return (
          <g key={`store-prod-${i}`}>
            <motion.path
              d={quadPath(
                edge.startX,
                edge.startY,
                edge.endX,
                edge.endY,
                i % 2 === 0 ? 0.1 : -0.1,
              )}
              fill="none"
              stroke="currentColor"
              strokeWidth="0.12"
              className="text-foreground/8"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{
                duration: 1.2,
                delay: 0.8 + i * 0.08,
                ease: "easeOut",
              }}
            />

            <circle
              cx={edge.endX}
              cy={edge.endY}
              r="0.25"
              className="fill-foreground/20"
            />
          </g>
        );
      })}

      {/* Store → Customer connections (dashed, subtle) */}
      {customerPositions.map((custPos, i) => {
        const nearestStore = storePositions[i % storePositions.length];

        const edge = connectNodes(
          nearestStore.x,
          nearestStore.y,
          STORE_RADIUS,
          custPos.x,
          custPos.y,
          CUSTOMER_RADIUS,
        );

        return (
          <g key={`store-cust-${i}`}>
            <motion.path
              d={quadPath(edge.startX, edge.startY, edge.endX, edge.endY, 0.15)}
              fill="none"
              stroke="currentColor"
              strokeWidth="0.1"
              strokeDasharray="0.6 0.6"
              className="text-foreground/8"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1, delay: 1 + i * 0.12, ease: "easeOut" }}
            />

            <circle
              cx={edge.endX}
              cy={edge.endY}
              r="0.25"
              className="fill-foreground/20"
            />
          </g>
        );
      })}
    </svg>
  );
}

// Commerce flow: particles travel from hub → store → product → customer
// showing the commerce journey as labeled chips
function FlowParticle({
  id,
  onComplete,
}: {
  id: number;
  onComplete: () => void;
}) {
  const storeIdx = id % storePositions.length;
  const storePos = storePositions[storeIdx];
  const productPos = productPositions[storeIdx % productPositions.length];
  const customerPos = customerPositions[storeIdx % customerPositions.length];

  const journey = [
    { pos: { x: 50, y: 50 }, label: "Order", dur: 1.4 },
    { pos: storePos, label: "Processing", dur: 1.4 },
    { pos: productPos, label: "Shipped", dur: 1.4 },
    { pos: customerPos, label: "Delivered", dur: 1.4 },
    {
      pos: customerPos,
      label: `+$${(Math.floor(Math.random() * 9) + 1) * 49}`,
      dur: 1.2,
    },
  ];

  const [step, setStep] = useState(0);

  useEffect(() => {
    if (step >= journey.length) {
      onComplete();
      return;
    }
    const timer = setTimeout(() => {
      setStep((s) => s + 1);
    }, journey[step].dur * 1000);
    return () => clearTimeout(timer);
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps

  if (step >= journey.length) return null;

  const current = journey[step];

  return (
    <motion.div
      className="absolute z-30 pointer-events-none"
      animate={{
        left: `${current.pos.x}%`,
        top: `${current.pos.y}%`,
      }}
      transition={{ duration: 1, ease: "easeInOut" }}
      style={{ left: `${journey[0].pos.x}%`, top: `${journey[0].pos.y}%` }}
    >
      <motion.div
        key={step}
        initial={{ opacity: 0, scale: 0.7 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.7 }}
        transition={{ duration: 0.3 }}
        className="bg-foreground text-background text-[7px] font-medium px-2 py-0.5 rounded-full whitespace-nowrap shadow-lg -translate-x-1/2 -translate-y-1/2"
      >
        {current.label}
      </motion.div>
    </motion.div>
  );
}

function CommerceFlow() {
  const [particles, setParticles] = useState<number[]>([]);
  const idRef = useRef(0);

  const spawnParticle = useCallback(() => {
    const id = ++idRef.current;
    setParticles((prev) => [...prev, id]);
  }, []);

  const removeParticle = useCallback((id: number) => {
    setParticles((prev) => prev.filter((p) => p !== id));
  }, []);

  useEffect(() => {
    // Stagger initial particles
    const timers = [
      setTimeout(() => spawnParticle(), 1500),
      setTimeout(() => spawnParticle(), 4000),
      setTimeout(() => spawnParticle(), 6500),
    ];

    // Then continuous spawning
    const interval = setInterval(() => {
      spawnParticle();
    }, 3500);

    return () => {
      timers.forEach(clearTimeout);
      clearInterval(interval);
    };
  }, [spawnParticle]);

  return (
    <>
      {particles.map((id) => (
        <FlowParticle key={id} id={id} onComplete={() => removeParticle(id)} />
      ))}
    </>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export function AnimatedSphere() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoveredStore, setHoveredStore] = useState<number | null>(null);
  const [hoveredProduct, setHoveredProduct] = useState<number | null>(null);

  // Refs for AnimatedBeam connections
  const hubRef = useRef<HTMLDivElement>(null);
  const storeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const productRefs = useRef<(HTMLDivElement | null)[]>([]);
  const customerRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Mouse parallax
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const springX = useSpring(mouseX, { stiffness: 40, damping: 30 });
  const springY = useSpring(mouseY, { stiffness: 40, damping: 30 });
  const translateX = useTransform(springX, [-1, 1], [-10, 10]);
  const translateY = useTransform(springY, [-1, 1], [-10, 10]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const container = containerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      mouseX.set((e.clientX - centerX) / (rect.width / 2));
      mouseY.set((e.clientY - centerY) / (rect.height / 2));
    };

    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [mouseX, mouseY]);

  return (
    <div ref={containerRef} className="relative w-full h-full">
      <motion.div
        className="relative w-full h-full"
        style={{ x: translateX, y: translateY }}
      >
        {/* Subtle ecosystem boundary */}
        <div className="absolute inset-[6%] rounded-full border border-foreground/[0.03]" />

        {/* AnimatedBeam connections: Hub → Stores */}
        {stores.map((_, i) => (
          <AnimatedBeam
            key={`hub-store-${i}`}
            containerRef={containerRef}
            fromRef={hubRef}
            toRef={{ current: storeRefs.current[i] }}
            curvature={i % 2 === 0 ? 50 : -50}
            duration={3 + i * 0.3}
            delay={i * 0.2}
            pathColor="hsl(0 0% 50%)"
            pathWidth={1.5}
            pathOpacity={0.08}
            gradientStartColor="hsl(0 0% 60%)"
            gradientStopColor="hsl(0 0% 30%)"
          />
        ))}

        {/* AnimatedBeam connections: Stores → Products */}
        {products.map((product, i) => (
          <AnimatedBeam
            key={`store-prod-${i}`}
            containerRef={containerRef}
            fromRef={{ current: storeRefs.current[product.storeIdx] }}
            toRef={{ current: productRefs.current[i] }}
            curvature={i % 2 === 0 ? 30 : -30}
            duration={2.5 + i * 0.2}
            delay={0.8 + i * 0.15}
            pathColor="hsl(0 0% 50%)"
            pathWidth={1}
            pathOpacity={0.06}
            gradientStartColor="hsl(0 0% 55%)"
            gradientStopColor="hsl(0 0% 25%)"
          />
        ))}

        {/* AnimatedBeam connections: Stores → Customers */}
        {customers.map((_, i) => (
          <AnimatedBeam
            key={`store-cust-${i}`}
            containerRef={containerRef}
            fromRef={{
              current: storeRefs.current[i % storeRefs.current.length],
            }}
            toRef={{ current: customerRefs.current[i] }}
            curvature={40}
            reverse
            duration={4 + i * 0.5}
            delay={1.2 + i * 0.2}
            pathColor="hsl(0 0% 50%)"
            pathWidth={1}
            pathOpacity={0.05}
            gradientStartColor="hsl(0 0% 50%)"
            gradientStopColor="hsl(0 0% 20%)"
          />
        ))}

        {/* Customer nodes */}
        {customers.map((_, i) => (
          <div
            key={`cust-${i}`}
            ref={(el) => {
              customerRefs.current[i] = el;
            }}
            className="absolute"
            style={{
              left: `${customerPositions[i].x}%`,
              top: `${customerPositions[i].y}%`,
              transform: "translate(-50%, -50%)",
            }}
          >
            <CustomerNode index={i} />
          </div>
        ))}

        {/* Product cards */}
        {products.map((product, i) => (
          <div
            key={`prod-ref-${i}`}
            ref={(el) => {
              productRefs.current[i] = el;
            }}
            className="absolute"
            style={{
              left: `${productPositions[i].x}%`,
              top: `${productPositions[i].y}%`,
              transform: "translate(-50%, -50%)",
            }}
          >
            <ProductCard
              product={product}
              index={i}
              isHovered={hoveredProduct === i}
              onHover={() => setHoveredProduct(i)}
              onLeave={() => setHoveredProduct(null)}
            />
          </div>
        ))}

        {/* Store cards */}
        {stores.map((store, i) => (
          <div
            key={`store-ref-${i}`}
            ref={(el) => {
              storeRefs.current[i] = el;
            }}
            className="absolute"
            style={{
              left: `${storePositions[i].x}%`,
              top: `${storePositions[i].y}%`,
              transform: "translate(-50%, -50%)",
            }}
          >
            <StoreCard
              store={store}
              index={i}
              isHovered={hoveredStore === i}
              onHover={() => setHoveredStore(i)}
              onLeave={() => setHoveredStore(null)}
            />
          </div>
        ))}

        {/* Central Marketly hub */}
        <div
          ref={hubRef}
          className="absolute"
          style={{
            left: "50%",
            top: "50%",
            transform: "translate(-50%, -50%)",
          }}
        >
          <MarketlyHub />
        </div>

        {/* Commerce flow particles */}
        <CommerceFlow />
      </motion.div>
    </div>
  );
}
