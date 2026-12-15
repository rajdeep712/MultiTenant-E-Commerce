"use client";


import Image from "next/image";
import { useRef, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AnimatedBeam } from "@/components/ui/animated-beam";

// ─── Feature Data ─────────────────────────────────────────────────────────────

const features = [
  {
    number: "01",
    title: "Products & Inventory",
    description:
      "Organize products, variants, categories, pricing, and inventory from one unified dashboard.",
    detail:
      "Bulk import via CSV, real-time stock sync across channels, and automated low-stock alerts keep your catalog accurate without the busywork.",
  },
  {
    number: "02",
    title: "Orders & Fulfillment",
    description:
      "Track every order from purchase to delivery with streamlined fulfillment workflows.",
    detail:
      "Automatic shipping label generation, customer notifications at every stage, and one-click refund processing — all from a single timeline view.",
  },
  {
    number: "03",
    title: "Analytics & Revenue",
    description:
      "Monitor performance, discover trends, and make smarter business decisions using real-time insights.",
    detail:
      "Conversion funnels, cohort analysis, and revenue forecasting give you the full picture. Export reports or schedule them to your inbox weekly.",
  },
  {
    number: "04",
    title: "Team & Permissions",
    description:
      "Invite staff members, assign roles, and manage access across your organization.",
    detail:
      "Granular permission controls let you delegate safely. Audit logs track every action, so you always know who changed what and when.",
  },
];

const NUM_FEATURES = features.length;

// ─── Shared Animation Constants ───────────────────────────────────────────────

const TRANSITION_SPRING = {
  type: "spring" as const,
  stiffness: 80,
  damping: 20,
  mass: 1,
};
const TRANSITION_SMOOTH = { duration: 0.8, ease: [0.22, 1, 0.36, 1] as const };

// ─── Feature 01: Inventory Visualization (with AnimatedBeam) ──────────────────

function InventoryVisualization() {
  const containerRef = useRef<HTMLDivElement>(null);
  const centerRef = useRef<HTMLDivElement>(null);
  const productRef = useRef<HTMLDivElement>(null);
  const inventoryRef = useRef<HTMLDivElement>(null);
  const categoryRef = useRef<HTMLDivElement>(null);
  const variantRef = useRef<HTMLDivElement>(null);
  const pricingRef = useRef<HTMLDivElement>(null);
  const skuRef = useRef<HTMLDivElement>(null);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full flex items-center justify-center"
    >
      {/* Central Store Node */}
      <div
        ref={centerRef}
        className="absolute z-10 left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
      >
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={TRANSITION_SPRING}
        >
          <div className="w-24 h-24 rounded-2xl border border-[rgba(249,249,248,0.2)] bg-[rgba(255,255,255,0.04)] flex items-center justify-center backdrop-blur-sm">
            <div className="text-center">
              <svg
                className="mx-auto mb-1"
                width="20"
                height="20"
                viewBox="0 0 16 16"
                fill="none"
              >
                <rect
                  x="2"
                  y="6"
                  width="12"
                  height="8"
                  rx="1"
                  stroke="#F9F9F8"
                  strokeWidth="1.2"
                />
                <path
                  d="M4 6V4a4 4 0 018 0v2"
                  stroke="#F9F9F8"
                  strokeWidth="1.2"
                />
              </svg>
              <span className="text-[9px] font-mono text-[rgba(249,249,248,0.6)] uppercase tracking-wider">
                Store
              </span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Orbiting Nodes */}
      <div ref={productRef} className="absolute top-[12%] left-[8%]">
        <motion.div
          className="px-4 py-2.5 rounded-xl border border-[rgba(249,249,248,0.12)] bg-[rgba(255,255,255,0.03)]"
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ ...TRANSITION_SPRING, delay: 0.1 }}
        >
          <span className="text-xs font-mono text-[rgba(249,249,248,0.7)]">
            Product
          </span>
        </motion.div>
      </div>

      <div ref={inventoryRef} className="absolute top-[10%] right-[10%]">
        <motion.div
          className="px-4 py-2.5 rounded-xl border border-[rgba(249,249,248,0.12)] bg-[rgba(255,255,255,0.03)]"
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ ...TRANSITION_SPRING, delay: 0.2 }}
        >
          <span className="text-xs font-mono text-[rgba(249,249,248,0.7)]">
            Inventory
          </span>
        </motion.div>
      </div>

      <div ref={categoryRef} className="absolute bottom-[15%] left-[5%]">
        <motion.div
          className="px-4 py-2.5 rounded-xl border border-[rgba(249,249,248,0.12)] bg-[rgba(255,255,255,0.03)]"
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ ...TRANSITION_SPRING, delay: 0.3 }}
        >
          <span className="text-xs font-mono text-[rgba(249,249,248,0.7)]">
            Category
          </span>
        </motion.div>
      </div>

      <div ref={variantRef} className="absolute bottom-[12%] right-[8%]">
        <motion.div
          className="px-4 py-2.5 rounded-xl border border-[rgba(249,249,248,0.12)] bg-[rgba(255,255,255,0.03)]"
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ ...TRANSITION_SPRING, delay: 0.4 }}
        >
          <span className="text-xs font-mono text-[rgba(249,249,248,0.7)]">
            Variant
          </span>
        </motion.div>
      </div>

      <div ref={pricingRef} className="absolute top-[44%] left-[2%]">
        <motion.div
          className="px-4 py-2.5 rounded-xl border border-[rgba(249,249,248,0.12)] bg-[rgba(255,255,255,0.03)]"
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ ...TRANSITION_SPRING, delay: 0.5 }}
        >
          <span className="text-xs font-mono text-[rgba(249,249,248,0.7)]">
            Pricing
          </span>
        </motion.div>
      </div>

      <div ref={skuRef} className="absolute top-[44%] right-[2%]">
        <motion.div
          className="px-4 py-2.5 rounded-xl border border-[rgba(249,249,248,0.12)] bg-[rgba(255,255,255,0.03)]"
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ ...TRANSITION_SPRING, delay: 0.6 }}
        >
          <span className="text-xs font-mono text-[rgba(249,249,248,0.7)]">
            SKU
          </span>
        </motion.div>
      </div>

      {/* Animated Beams */}
      <AnimatedBeam
        containerRef={containerRef}
        fromRef={productRef}
        toRef={centerRef}
        curvature={-30}
        duration={3}
        pathColor="rgb(99, 99, 96)"
        pathWidth={1}
        gradientStartColor="rgba(249,249,248,0.6)"
        gradientStopColor="rgba(249,249,248,0.1)"
      />
      <AnimatedBeam
        containerRef={containerRef}
        fromRef={inventoryRef}
        toRef={centerRef}
        curvature={30}
        duration={3.5}
        delay={0.5}
        pathColor="rgb(99, 99, 96)"
        pathWidth={1}
        gradientStartColor="rgba(249,249,248,0.6)"
        gradientStopColor="rgba(249,249,248,0.1)"
      />
      <AnimatedBeam
        containerRef={containerRef}
        fromRef={categoryRef}
        toRef={centerRef}
        curvature={30}
        duration={3.2}
        delay={1}
        pathColor="rgb(99, 99, 96)"
        pathWidth={1}
        gradientStartColor="rgba(249,249,248,0.6)"
        gradientStopColor="rgba(249,249,248,0.1)"
      />
      <AnimatedBeam
        containerRef={containerRef}
        fromRef={variantRef}
        toRef={centerRef}
        curvature={-30}
        duration={3.8}
        delay={1.5}
        pathColor="rgb(99, 99, 96)"
        pathWidth={1}
        gradientStartColor="rgba(249,249,248,0.6)"
        gradientStopColor="rgba(249,249,248,0.1)"
      />
      <AnimatedBeam
        containerRef={containerRef}
        fromRef={pricingRef}
        toRef={centerRef}
        curvature={-20}
        duration={3.4}
        delay={0.8}
        pathColor="rgb(99, 99, 96)"
        pathWidth={1}
        gradientStartColor="rgba(249,249,248,0.6)"
        gradientStopColor="rgba(249,249,248,0.1)"
      />
      <AnimatedBeam
        containerRef={containerRef}
        fromRef={skuRef}
        toRef={centerRef}
        curvature={20}
        duration={3.6}
        delay={1.2}
        pathColor="rgb(99, 99, 96)"
        pathWidth={1}
        gradientStartColor="rgba(249,249,248,0.6)"
        gradientStopColor="rgba(249,249,248,0.1)"
      />
    </div>
  );
}

// ─── Feature 02: Orders Visualization ─────────────────────────────────────────

function OrdersVisualization() {
  const steps = [
    { label: "Customer", icon: "👤" },
    { label: "Order Placed", icon: "📋" },
    { label: "Processing", icon: "⚙️" },
    { label: "Shipped", icon: "📦" },
    { label: "Delivered", icon: "✓" },
  ];

  return (
    <div className="relative w-full h-full flex items-center justify-center">
      {/* Vertical flow */}
      <div className="flex flex-col items-center gap-0 w-full max-w-[280px]">
        {steps.map((step, i) => (
          <div key={step.label} className="relative flex flex-col items-center">
            {/* Node */}
            <motion.div
              className="relative z-10 w-full flex items-center gap-4 px-5 py-4 rounded-xl border border-[rgba(249,249,248,0.12)] bg-[rgba(255,255,255,0.03)]"
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ ...TRANSITION_SMOOTH, delay: i * 0.12 }}
            >
              <motion.div
                className="w-10 h-10 rounded-lg border border-[rgba(249,249,248,0.15)] bg-[rgba(255,255,255,0.04)] flex items-center justify-center text-sm"
                animate={{
                  borderColor: [
                    "rgba(249,249,248,0.15)",
                    "rgba(249,249,248,0.35)",
                    "rgba(249,249,248,0.15)",
                  ],
                }}
                transition={{
                  duration: 2.5,
                  delay: i * 0.5,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              >
                {step.icon}
              </motion.div>
              <div>
                <span className="text-xs font-mono text-[rgba(249,249,248,0.4)] block">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="text-sm font-mono text-[rgba(249,249,248,0.75)]">
                  {step.label}
                </span>
              </div>
            </motion.div>

            {/* Connector line between nodes */}
            {i < steps.length - 1 && (
              <div className="relative h-6 w-px">
                <div className="absolute inset-0 bg-[rgba(249,249,248,0.1)]" />
                <motion.div
                  className="absolute top-0 left-0 w-full bg-[rgba(249,249,248,0.5)]"
                  animate={{
                    height: ["0%", "100%", "0%"],
                    top: ["0%", "0%", "100%"],
                  }}
                  transition={{
                    duration: 1.5,
                    delay: i * 0.4,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Feature 03: Analytics Visualization (with AnimatedBeam) ──────────────────

function AnalyticsVisualization() {
  const containerRef = useRef<HTMLDivElement>(null);
  const insightsRef = useRef<HTMLDivElement>(null);
  const productsRef = useRef<HTMLDivElement>(null);
  const ordersRef = useRef<HTMLDivElement>(null);
  const customersRef = useRef<HTMLDivElement>(null);
  const trafficRef = useRef<HTMLDivElement>(null);
  const revenueRef = useRef<HTMLDivElement>(null);
  const conversionRef = useRef<HTMLDivElement>(null);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full flex items-center justify-center"
    >
      {/* Central Insights Hub */}
      <div
        ref={insightsRef}
        className="absolute z-10 left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
      >
        <motion.div
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ ...TRANSITION_SPRING, delay: 0.2 }}
        >
          <div className="w-28 h-28 rounded-2xl border border-[rgba(249,249,248,0.2)] bg-[rgba(255,255,255,0.04)] flex items-center justify-center">
            <div className="text-center">
              <motion.span
                className="block text-2xl font-display text-[#F9F9F8]"
                animate={{ opacity: [0.6, 1, 0.6] }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                ↗
              </motion.span>
              <span className="text-[9px] font-mono text-[rgba(249,249,248,0.6)] uppercase tracking-wider">
                Insights
              </span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Data source nodes — spread wide */}
      <div ref={productsRef} className="absolute top-[10%] left-[10%]">
        <motion.div
          className="px-4 py-2.5 rounded-xl border border-[rgba(249,249,248,0.12)] bg-[rgba(255,255,255,0.03)]"
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ ...TRANSITION_SPRING, delay: 0.3 }}
        >
          <span className="text-xs font-mono text-[rgba(249,249,248,0.7)]">
            Products
          </span>
        </motion.div>
      </div>

      <div ref={ordersRef} className="absolute top-[10%] right-[10%]">
        <motion.div
          className="px-4 py-2.5 rounded-xl border border-[rgba(249,249,248,0.12)] bg-[rgba(255,255,255,0.03)]"
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ ...TRANSITION_SPRING, delay: 0.4 }}
        >
          <span className="text-xs font-mono text-[rgba(249,249,248,0.7)]">
            Orders
          </span>
        </motion.div>
      </div>

      <div ref={customersRef} className="absolute bottom-[12%] left-[8%]">
        <motion.div
          className="px-4 py-2.5 rounded-xl border border-[rgba(249,249,248,0.12)] bg-[rgba(255,255,255,0.03)]"
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ ...TRANSITION_SPRING, delay: 0.5 }}
        >
          <span className="text-xs font-mono text-[rgba(249,249,248,0.7)]">
            Customers
          </span>
        </motion.div>
      </div>

      <div ref={trafficRef} className="absolute bottom-[12%] right-[8%]">
        <motion.div
          className="px-4 py-2.5 rounded-xl border border-[rgba(249,249,248,0.12)] bg-[rgba(255,255,255,0.03)]"
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ ...TRANSITION_SPRING, delay: 0.6 }}
        >
          <span className="text-xs font-mono text-[rgba(249,249,248,0.7)]">
            Traffic
          </span>
        </motion.div>
      </div>

      <div ref={revenueRef} className="absolute top-[46%] left-[2%]">
        <motion.div
          className="px-3 py-2 rounded-lg border border-[rgba(249,249,248,0.08)] bg-[rgba(255,255,255,0.02)]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
        >
          <motion.span
            className="block text-sm font-mono text-[#F9F9F8]"
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 2.5, repeat: Infinity }}
          >
            $8.2k
          </motion.span>
          <span className="text-[9px] font-mono text-[rgba(249,249,248,0.4)]">
            revenue
          </span>
        </motion.div>
      </div>

      <div ref={conversionRef} className="absolute top-[46%] right-[2%]">
        <motion.div
          className="px-3 py-2 rounded-lg border border-[rgba(249,249,248,0.08)] bg-[rgba(255,255,255,0.02)]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.9 }}
        >
          <motion.span
            className="block text-sm font-mono text-[#F9F9F8]"
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 2.5, repeat: Infinity, delay: 0.5 }}
          >
            3.2%
          </motion.span>
          <span className="text-[9px] font-mono text-[rgba(249,249,248,0.4)]">
            conversion
          </span>
        </motion.div>
      </div>

      {/* Animated Beams converging to center */}
      <AnimatedBeam
        containerRef={containerRef}
        fromRef={productsRef}
        toRef={insightsRef}
        curvature={-40}
        duration={3}
        pathColor="rgba(249,249,248,0.08)"
        pathWidth={1}
        gradientStartColor="rgba(249,249,248,0.6)"
        gradientStopColor="rgba(249,249,248,0.1)"
      />
      <AnimatedBeam
        containerRef={containerRef}
        fromRef={ordersRef}
        toRef={insightsRef}
        curvature={40}
        duration={3.2}
        delay={0.4}
        pathColor="rgba(249,249,248,0.08)"
        pathWidth={1}
        gradientStartColor="rgba(249,249,248,0.6)"
        gradientStopColor="rgba(249,249,248,0.1)"
      />
      <AnimatedBeam
        containerRef={containerRef}
        fromRef={customersRef}
        toRef={insightsRef}
        curvature={40}
        duration={3.5}
        delay={0.8}
        pathColor="rgba(249,249,248,0.08)"
        pathWidth={1}
        gradientStartColor="rgba(249,249,248,0.6)"
        gradientStopColor="rgba(249,249,248,0.1)"
      />
      <AnimatedBeam
        containerRef={containerRef}
        fromRef={trafficRef}
        toRef={insightsRef}
        curvature={-40}
        duration={3.8}
        delay={1.2}
        pathColor="rgba(249,249,248,0.08)"
        pathWidth={1}
        gradientStartColor="rgba(249,249,248,0.6)"
        gradientStopColor="rgba(249,249,248,0.1)"
      />
      <AnimatedBeam
        containerRef={containerRef}
        fromRef={revenueRef}
        toRef={insightsRef}
        curvature={-20}
        duration={3.3}
        delay={0.6}
        pathColor="rgba(249,249,248,0.08)"
        pathWidth={1}
        gradientStartColor="rgba(249,249,248,0.6)"
        gradientStopColor="rgba(249,249,248,0.1)"
      />
      <AnimatedBeam
        containerRef={containerRef}
        fromRef={conversionRef}
        toRef={insightsRef}
        curvature={20}
        duration={3.6}
        delay={1}
        pathColor="rgba(249,249,248,0.08)"
        pathWidth={1}
        gradientStartColor="rgba(249,249,248,0.6)"
        gradientStopColor="rgba(249,249,248,0.1)"
      />
    </div>
  );
}

// ─── Feature 04: Team Visualization ───────────────────────────────────────────

function TeamVisualization() {
  const hierarchy = [
    { label: "Owner", x: "50%", y: "12%", level: 0 },
    { label: "Manager", x: "22%", y: "38%", level: 1 },
    { label: "Content", x: "78%", y: "38%", level: 1 },
    { label: "Support", x: "12%", y: "68%", level: 2 },
    { label: "Operations", x: "38%", y: "68%", level: 2 },
    { label: "Marketing", x: "62%", y: "68%", level: 2 },
    { label: "Analytics", x: "88%", y: "68%", level: 2 },
  ];

  // SVG connection lines (from index → to index)
  const connections = [
    [0, 1],
    [0, 2],
    [1, 3],
    [1, 4],
    [2, 5],
    [2, 6],
  ];

  return (
    <div className="relative w-full h-full">
      {/* SVG Lines */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none">
        {connections.map(([from, to], i) => {
          const f = hierarchy[from];
          const t = hierarchy[to];
          return (
            <motion.line
              key={i}
              x1={f.x}
              y1={f.y}
              x2={t.x}
              y2={t.y}
              stroke="rgba(249,249,248,0.1)"
              strokeWidth="1"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.3 + i * 0.12 }}
            />
          );
        })}
      </svg>

      {/* Nodes */}
      {hierarchy.map((node, i) => (
        <motion.div
          key={node.label}
          className="absolute -translate-x-1/2 -translate-y-1/2"
          style={{ left: node.x, top: node.y }}
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ ...TRANSITION_SPRING, delay: 0.15 + i * 0.1 }}
        >
          <motion.div
            className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl border backdrop-blur-sm ${
              node.level === 0
                ? "border-[rgba(249,249,248,0.25)] bg-[rgba(255,255,255,0.06)]"
                : node.level === 1
                  ? "border-[rgba(249,249,248,0.14)] bg-[rgba(255,255,255,0.03)]"
                  : "border-[rgba(249,249,248,0.09)] bg-[rgba(255,255,255,0.02)]"
            }`}
            animate={
              node.level === 0
                ? {
                    borderColor: [
                      "rgba(249,249,248,0.25)",
                      "rgba(249,249,248,0.4)",
                      "rgba(249,249,248,0.25)",
                    ],
                  }
                : {}
            }
            transition={{ duration: 3, repeat: Infinity }}
          >
            <div
              className={`w-7 h-7 rounded-full flex items-center justify-center ${node.level === 0 ? "bg-[rgba(249,249,248,0.14)]" : "bg-[rgba(249,249,248,0.06)]"}`}
            >
              <svg width="11" height="11" viewBox="0 0 10 10" fill="none">
                <circle
                  cx="5"
                  cy="3.5"
                  r="2"
                  stroke="#F9F9F8"
                  strokeWidth="0.8"
                />
                <path
                  d="M1.5 9.5a3.5 3.5 0 017 0"
                  stroke="#F9F9F8"
                  strokeWidth="0.8"
                />
              </svg>
            </div>
            <span className="text-xs font-mono text-[rgba(249,249,248,0.7)]">
              {node.label}
            </span>
          </motion.div>
        </motion.div>
      ))}

      {/* Pulse from owner */}
      <motion.div
        className="absolute -translate-x-1/2 -translate-y-1/2 w-20 h-20 rounded-full border border-[rgba(249,249,248,0.06)]"
        style={{ left: "50%", top: "12%" }}
        animate={{ scale: [1, 2.5], opacity: [0.3, 0] }}
        transition={{ duration: 3, repeat: Infinity, ease: "easeOut" }}
      />
    </div>
  );
}

// ─── Progress Indicator ───────────────────────────────────────────────────────

function ProgressIndicator({ activeIndex }: { activeIndex: number }) {
  return (
    <div className="hidden lg:flex flex-col items-center gap-3">
      {features.map((_, i) => (
        <motion.div
          key={i}
          className="flex items-center gap-2"
          animate={{ opacity: i === activeIndex ? 1 : 0.3 }}
          transition={{ duration: 0.4 }}
        >
          <motion.div
            className="w-1.5 rounded-full bg-[#F9F9F8]"
            animate={{
              height: i === activeIndex ? 24 : 8,
              opacity: i === activeIndex ? 1 : 0.3,
            }}
            transition={TRANSITION_SMOOTH}
          />
          <motion.span
            className="text-[10px] font-mono text-[rgba(249,249,248,0.5)]"
            animate={{ opacity: i === activeIndex ? 1 : 0 }}
            transition={{ duration: 0.3 }}
          >
            {String(i + 1).padStart(2, "0")}
          </motion.span>
        </motion.div>
      ))}
    </div>
  );
}

// ─── Main Section ─────────────────────────────────────────────────────────────

export function FeaturesSection() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const handleScroll = () => {
      const rect = section.getBoundingClientRect();
      const windowH = window.innerHeight;
      const sectionHeight = section.offsetHeight;
      const totalScroll = sectionHeight - windowH;

      if (totalScroll <= 0) return;

      const scrolled = Math.max(0, -rect.top);
      const progress = Math.min(1, scrolled / totalScroll);
      const idx = Math.min(
        NUM_FEATURES - 1,
        Math.floor(progress * NUM_FEATURES),
      );
      setActiveIndex(idx);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <section
      id="features"
      ref={sectionRef}
      className="relative"
      style={{ height: `${NUM_FEATURES * 100}vh` }}
    >
      {/* Marketplace silhouette strip — positioned at top, bleeds upward into white section */}
      <div className="absolute top-0 left-0 right-0 z-20 pointer-events-none select-none translate-y-[-58%]">
        <div className="flex w-full">
          {/* sm: 3 images, md: 4 images, lg: 5 images, xl: 6 images */}
          <img
            src="/marketplace-silhouette.webp"
            alt=""
            className="w-1/3 md:w-1/4 h-[100px] md:h-[100px] lg:h-[300px] object-fill"
            draggable={false}
          />
          <img
            src="/marketplace-silhouette.webp"
            alt=""
            className="w-1/3 md:w-1/4  h-[100px] md:h-[100px] lg:h-[300px] object-fill"
            draggable={false}
          />
          <img
            src="/marketplace-silhouette.webp"
            alt=""
            className="w-1/3 md:w-1/4  h-[100px] md:h-[100px] lg:h-[300px] object-fill"
            draggable={false}
          />
          <img
            src="/marketplace-silhouette.webp"
            alt=""
            className="hidden md:block md:w-1/4  h-[100px] lg:h-[300px] object-fill"
            draggable={false}
          />
        </div>
      </div>

      <div
        className="sticky top-0 left-0 w-full h-screen overflow-hidden"
        style={{ background: "#0B0805" }}
      >
        {/* Noise */}
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.03]"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
          }}
        />

        {/* Layout */}
        <div className="relative z-10 w-full h-full max-w-[1400px] mx-auto px-6 lg:px-12 flex items-center">
          {/* Progress */}
          <div className="absolute left-6 lg:left-12 top-1/2 -translate-y-1/2 z-20">
            <ProgressIndicator activeIndex={activeIndex} />
          </div>

          {/* Grid */}
          <div className="w-full grid lg:grid-cols-[38%_62%] gap-10 lg:gap-6 items-center lg:pl-16">
            {/* LEFT — Text */}
            <div className="flex flex-col justify-center">
              <div className="mb-8">
                <span className="inline-flex items-center gap-3 text-xs font-mono text-[rgba(249,249,248,0.5)] uppercase tracking-widest mb-5">
                  <span className="w-8 h-px bg-[rgba(249,249,248,0.3)]" />
                  Powerful Tools
                </span>
                <h2 className="text-3xl lg:text-[2.75rem] xl:text-5xl font-display text-[#F9F9F8] tracking-tight leading-[1.1] mb-4">
                  Everything you need to grow your business.
                </h2>
                <p className="text-sm lg:text-base text-[rgba(249,249,248,0.5)] leading-relaxed max-w-md">
                  From managing inventory to collaborating with your team,
                  Marketly gives sellers a complete platform to run and scale
                  their stores.
                </p>
              </div>

              {/* Active feature */}
              <div className="relative min-h-[180px]">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeIndex}
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -30 }}
                    transition={TRANSITION_SMOOTH}
                    className="space-y-3"
                  >
                    <div className="flex items-baseline gap-3">
                      <span className="text-sm font-mono text-[rgba(249,249,248,0.4)]">
                        {features[activeIndex].number}
                      </span>
                      <span className="text-[10px] font-mono text-[rgba(249,249,248,0.25)]">
                        / {String(NUM_FEATURES).padStart(2, "0")}
                      </span>
                    </div>
                    <h3 className="text-2xl lg:text-3xl font-display text-[#F9F9F8] tracking-tight">
                      {features[activeIndex].title}
                    </h3>
                    <p className="text-sm lg:text-[15px] text-[rgba(249,249,248,0.6)] leading-relaxed max-w-sm">
                      {features[activeIndex].description}
                    </p>
                    <p className="text-xs lg:text-sm text-[rgba(249,249,248,0.4)] leading-relaxed max-w-sm pt-1">
                      {features[activeIndex].detail}
                    </p>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Mobile dots */}
              <div className="flex lg:hidden items-center gap-2 mt-6">
                {features.map((_, i) => (
                  <motion.div
                    key={i}
                    className="h-1 rounded-full bg-[#F9F9F8]"
                    animate={{
                      width: i === activeIndex ? 24 : 8,
                      opacity: i === activeIndex ? 1 : 0.2,
                    }}
                    transition={{ duration: 0.3 }}
                  />
                ))}
              </div>
            </div>

            {/* RIGHT — Visualization (larger) */}
            <div className="relative h-[420px] lg:h-[580px] xl:h-[620px] flex items-center justify-center">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeIndex}
                  className="absolute inset-0"
                  initial={{ opacity: 0, scale: 0.93 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.03 }}
                  transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                >
                  {activeIndex === 0 && <InventoryVisualization />}
                  {activeIndex === 1 && <OrdersVisualization />}
                  {activeIndex === 2 && <AnalyticsVisualization />}
                  {activeIndex === 3 && <TeamVisualization />}
                </motion.div>
              </AnimatePresence>

              {/* Ambient glow */}
              <div className="absolute inset-0 pointer-events-none">
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] h-[350px] rounded-full bg-[rgba(249,249,248,0.015)] blur-[100px]" />
              </div>
            </div>
          </div>
        </div>

        {/* Bottom edge */}
        <div className="absolute bottom-0 left-0 right-0 h-px bg-[rgba(249,249,248,0.06)]" />
      </div>
    </section>
  );
}
