"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence, type Variants } from "framer-motion";
import {
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Check,
} from "lucide-react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { PlainInput } from "@/components/ui/input";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";

type Mode = "login" | "signup";

// ─── Schemas ──────────────────────────────────────────────────────────────────

const loginSchema = z.object({
  email: z.string().min(1, "Email is required").email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

const signupSchema = z.object({
  name: z.string().min(2, "Name is required"),
  email: z.string().min(1, "Email is required").email("Enter a valid email"),
  password: z.string().min(8, "Use at least 8 characters"),
});

type LoginData = z.infer<typeof loginSchema>;
type SignupData = z.infer<typeof signupSchema>;

function RequiredStar() {
  return <span className="text-destructive text-[10px] ml-0.5">*</span>;
}

// ─── Left Panel Components ────────────────────────────────────────────────────

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 11v3.6h5.1c-.2 1.3-1.5 3.9-5.1 3.9-3.1 0-5.6-2.5-5.6-5.7S8.9 7.1 12 7.1c1.8 0 2.9.8 3.6 1.4l2.5-2.4C16.5 4.6 14.5 3.7 12 3.7 6.9 3.7 2.8 7.8 2.8 12.9S6.9 22 12 22c5.9 0 9.8-4.1 9.8-9.9 0-.7-.1-1.2-.2-1.7H12z" />
    </svg>
  );
}

const trustSignals = [
  "48K+ active stores",
  "190+ countries",
  "$0 platform fees",
];

const activities = [
  {
    store: "Urban Threads",
    logo: "/stores/urban-threads.svg",
    action: "+$129 sale",
    time: "2 min ago",
  },
  {
    store: "TechNest",
    logo: "/stores/technest.svg",
    action: "New order received",
    time: "Just now",
  },
  {
    store: "Beauty Hub",
    logo: "/stores/beauty-hub.svg",
    action: "5 products listed",
    time: "4 min ago",
  },
  {
    store: "Watch Co.",
    logo: "/stores/watch-co.svg",
    action: "★★★★★ new review",
    time: "1 min ago",
  },
  {
    store: "Sneaker Nation",
    logo: "/stores/sneaker-nation.svg",
    action: "+$89 sale",
    time: "3 min ago",
  },
  {
    store: "HomeSphere",
    logo: "/stores/homesphere.svg",
    action: "New order received",
    time: "Just now",
  },
];

function ActivityRow({ a }: { a: (typeof activities)[number] }) {
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={`${a.store}-${a.action}`}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="flex items-center gap-3"
      >
        <div className="w-8 h-8 rounded-md overflow-hidden border border-background/15 shrink-0">
          <Image
            src={a.logo}
            alt=""
            width={32}
            height={32}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-background whitespace-nowrap">
              {a.store}
            </span>
            <span className="text-[10px] text-background/40 whitespace-nowrap">
              {a.time}
            </span>
          </div>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="w-1.5 h-1.5 rounded-full bg-background/40 animate-pulse shrink-0" />
            <span className="text-[11px] text-background/60 whitespace-nowrap">
              {a.action}
            </span>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

function useRotatingIndex(intervalMs: number, startDelayMs = 0) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    const timeout = setTimeout(() => {
      setIndex((v) => v + 1);
      interval = setInterval(() => setIndex((v) => v + 1), intervalMs);
    }, startDelayMs);
    return () => {
      clearTimeout(timeout);
      if (interval) clearInterval(interval);
    };
  }, [intervalMs, startDelayMs]);
  return index;
}

const activitySlots = [
  {
    pos: "right-8 top-[12%]",
    offset: 0,
    floatDur: 8,
    delay: 0,
    interval: 3600,
    startDelay: 800,
  },
  {
    pos: "right-12 bottom-[17%]",
    offset: 4,
    floatDur: 7.5,
    delay: 0.5,
    interval: 5000,
    startDelay: 2200,
  },
];

function ActivityCard({ slot }: { slot: (typeof activitySlots)[number] }) {
  const tick = useRotatingIndex(slot.interval, slot.startDelay);
  const a = activities[(tick + slot.offset) % activities.length];
  return (
    <motion.div
      className={`absolute ${slot.pos} z-10 hidden xl:block`}
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1, y: [0, -3, 0] }}
      transition={{
        opacity: { duration: 0.6, delay: 0.5 + slot.delay },
        scale: { duration: 0.6, delay: 0.5 + slot.delay },
        y: {
          duration: slot.floatDur,
          repeat: Infinity,
          ease: "easeInOut",
          delay: slot.delay,
        },
      }}
    >
      <div className="w-[212px] bg-background/[0.06] backdrop-blur-sm border border-background/10 rounded-xl px-4 py-3 shadow-2xl overflow-hidden">
        <ActivityRow a={a} />
      </div>
    </motion.div>
  );
}

function InlineActivityCard() {
  const tick = useRotatingIndex(4200, 0);
  const a = activities[(tick + 1) % activities.length];
  return (
    <div className="mb-7 flex w-fit items-center gap-3 bg-background/[0.06] backdrop-blur-sm border border-background/10 rounded-xl px-4 py-2.5 shadow-2xl overflow-hidden">
      <ActivityRow a={a} />
    </div>
  );
}

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
};
const item: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
  },
};

const copy: Record<
  Mode,
  {
    eyebrow: string;
    title: string;
    subtitle: string;
    cta: string;
    panelHeadline: React.ReactNode;
    panelText: string;
  }
> = {
  login: {
    eyebrow: "Welcome back",
    title: "Sign in",
    subtitle: "Enter your details to access your dashboard.",
    cta: "Sign in",
    panelHeadline: (
      <>
        Welcome back to
        <br />
        your{" "}
        <span className="relative inline-block">
          storefront.
          <span className="absolute -bottom-1 left-0 right-0 h-3 bg-background/15" />
        </span>
      </>
    ),
    panelText:
      "Pick up right where you left off — manage products, track orders, and grow your shop. No fees, ever.",
  },
  signup: {
    eyebrow: "Get started",
    title: "Create account",
    subtitle: "Open your free store in under five minutes.",
    cta: "Create account",
    panelHeadline: (
      <>
        Start selling on
        <br />
        Marketly{" "}
        <span className="relative inline-block">
          today.
          <span className="absolute -bottom-1 left-0 right-0 h-3 bg-background/15" />
        </span>
      </>
    ),
    panelText:
      "Claim your storefront, list products, and reach customers worldwide. Free forever — you keep every cent.",
  },
};

// ─── Login Form ───────────────────────────────────────────────────────────────

function LoginForm({ onSwitch }: { onSwitch: () => void }) {
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const form = useForm<LoginData>({
    resolver: zodResolver(loginSchema),
    mode: "onChange",
    defaultValues: { email: "", password: "" },
  });
  const {
    formState: { isValid },
  } = form;

  const onSubmit = async (data: LoginData) => {
    setLoading(true);
    // TODO: Wire to POST /api/auth/login=================================================================
    setTimeout(() => setLoading(false), 1600);
  };

  const c = copy.login;
  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="w-full max-w-[400px]"
    >
      <motion.div variants={item}>
        <span className="inline-flex items-center gap-3 text-sm font-mono text-muted-foreground mb-5">
          <span className="w-8 h-px bg-foreground/30" />
          {c.eyebrow}
        </span>
      </motion.div>
      <motion.h2
        variants={item}
        className="text-4xl sm:text-5xl font-display tracking-tight"
      >
        {c.title}
      </motion.h2>
      <motion.p variants={item} className="mt-3 text-muted-foreground">
        {c.subtitle}
      </motion.p>

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
          className="mt-8 space-y-4"
        >
          <motion.div variants={item}>
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-normal text-foreground/70">
                    Email
                    <RequiredStar />
                  </FormLabel>
                  <FormControl>
                    <PlainInput
                      {...field}
                      type="email"
                      autoComplete="email"
                      placeholder="you@yourstore.com"
                      className="h-10 placeholder:text-muted-foreground/40 placeholder:font-light"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </motion.div>

          <motion.div variants={item}>
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center justify-between">
                    <FormLabel className="text-xs font-normal text-foreground/70">
                      Password
                      <RequiredStar />
                    </FormLabel>
                    <Link
                      href="/forgot-password"
                      className="text-[11px] text-muted-foreground hover:text-foreground underline-offset-4 hover:underline"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <FormControl>
                    <div className="relative">
                      <PlainInput
                        {...field}
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        placeholder="••••••••"
                        className="h-10 pr-9 placeholder:text-muted-foreground/40 placeholder:font-light"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showPassword ? (
                          <EyeOff className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </motion.div>

          <motion.div variants={item} className="pt-2">
            <div
              className={`w-full ${!isValid || loading ? "cursor-not-allowed" : ""}`}
            >
              <Button
                type="submit"
                disabled={loading || !isValid}
                className={`w-full h-10 rounded-full bg-foreground text-background hover:bg-foreground/90 text-sm group transition-opacity ${!isValid ? "opacity-40 pointer-events-none" : ""}`}
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    {c.cta}
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </>
                )}
              </Button>
            </div>
          </motion.div>
        </form>
      </Form>

      <motion.div variants={item} className="flex items-center gap-4 my-7">
        <span className="flex-1 h-px bg-foreground/10" />
        <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">
          or continue with
        </span>
        <span className="flex-1 h-px bg-foreground/10" />
      </motion.div>
      <motion.div variants={item}>
        <Button
          type="button"
          variant="outline"
          className="w-full h-10 rounded-full border-foreground/15 bg-card hover:bg-foreground/[0.03]"
        >
          <GoogleIcon className="w-4 h-4" />
          Continue with Google
        </Button>
      </motion.div>
      <motion.p
        variants={item}
        className="mt-7 text-center text-sm text-muted-foreground"
      >
        New to Marketly?{" "}
        <button
          type="button"
          onClick={onSwitch}
          className="text-foreground font-medium underline-offset-4 hover:underline"
        >
          Sign up
        </button>
      </motion.p>
    </motion.div>
  );
}

// ─── Signup Form ──────────────────────────────────────────────────────────────

function SignupForm({ onSwitch }: { onSwitch: () => void }) {
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const form = useForm<SignupData>({
    resolver: zodResolver(signupSchema),
    mode: "onChange",
    defaultValues: { name: "", email: "", password: "" },
  });
  const {
    formState: { isValid },
  } = form;

  const onSubmit = async (data: SignupData) => {
    setLoading(true);
    // TODO: Wire to POST /api/auth/signup===========================
    setTimeout(() => setLoading(false), 1600);
  };

  const c = copy.signup;
  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="w-full max-w-[400px]"
    >
      <motion.div variants={item}>
        <span className="inline-flex items-center gap-3 text-sm font-mono text-muted-foreground mb-5">
          <span className="w-8 h-px bg-foreground/30" />
          {c.eyebrow}
        </span>
      </motion.div>
      <motion.h2
        variants={item}
        className="text-4xl sm:text-5xl font-display tracking-tight"
      >
        {c.title}
      </motion.h2>
      <motion.p variants={item} className="mt-3 text-muted-foreground">
        {c.subtitle}
      </motion.p>

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
          className="mt-8 space-y-4"
        >
          <motion.div variants={item}>
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-normal text-foreground/70">
                    Full Name
                    <RequiredStar />
                  </FormLabel>
                  <FormControl>
                    <PlainInput
                      {...field}
                      autoComplete="name"
                      placeholder="Jordan Rivera"
                      className="h-10 placeholder:text-muted-foreground/40 placeholder:font-light"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </motion.div>

          <motion.div variants={item}>
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-normal text-foreground/70">
                    Email
                    <RequiredStar />
                  </FormLabel>
                  <FormControl>
                    <PlainInput
                      {...field}
                      type="email"
                      autoComplete="email"
                      placeholder="you@yourstore.com"
                      className="h-10 placeholder:text-muted-foreground/40 placeholder:font-light"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </motion.div>

          <motion.div variants={item}>
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-normal text-foreground/70">
                    Password
                    <RequiredStar />
                  </FormLabel>
                  <FormControl>
                    <div className="relative">
                      <PlainInput
                        {...field}
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
                        placeholder="At least 8 characters"
                        className="h-10 pr-9 placeholder:text-muted-foreground/40 placeholder:font-light"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showPassword ? (
                          <EyeOff className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </motion.div>

          <motion.div variants={item} className="pt-2">
            <div
              className={`w-full ${!isValid || loading ? "cursor-not-allowed" : ""}`}
            >
              <Button
                type="submit"
                disabled={loading || !isValid}
                className={`w-full h-10 rounded-full bg-foreground text-background hover:bg-foreground/90 text-sm group transition-opacity ${!isValid ? "opacity-40 pointer-events-none" : ""}`}
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Creating account...
                  </>
                ) : (
                  <>
                    {c.cta}
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </>
                )}
              </Button>
            </div>
          </motion.div>
        </form>
      </Form>

      <motion.div variants={item} className="flex items-center gap-4 my-7">
        <span className="flex-1 h-px bg-foreground/10" />
        <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">
          or sign up with
        </span>
        <span className="flex-1 h-px bg-foreground/10" />
      </motion.div>
      <motion.div variants={item}>
        <Button
          type="button"
          variant="outline"
          className="w-full h-10 rounded-full border-foreground/15 bg-card hover:bg-foreground/[0.03]"
        >
          <GoogleIcon className="w-4 h-4" />
          Continue with Google
        </Button>
      </motion.div>
      <motion.p
        variants={item}
        className="mt-7 text-center text-sm text-muted-foreground"
      >
        Already have an account?{" "}
        <button
          type="button"
          onClick={onSwitch}
          className="text-foreground font-medium underline-offset-4 hover:underline cursor-pointer"
        >
          Sign in
        </button>
      </motion.p>
    </motion.div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function AuthForm({ initialMode = "login" }: { initialMode?: Mode }) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const c = copy[mode];

  return (
    <main className="relative min-h-screen lg:grid lg:grid-cols-[45%_55%] noise-overlay">
      {/* Left: brand panel */}
      <aside className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-foreground text-background p-12 xl:p-16">
        <div className="absolute inset-0 opacity-[0.04] pointer-events-none">
          <div
            className="absolute inset-0"
            style={{
              backgroundImage:
                "repeating-linear-gradient(-45deg, transparent, transparent 40px, currentColor 40px, currentColor 41px)",
            }}
          />
        </div>
        <div className="absolute -right-56 top-1/2 -translate-y-1/2 w-[820px] h-[820px] rounded-full border border-background/[0.06]" />
        <div className="absolute -right-40 top-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full border border-background/[0.05]" />
        <div className="absolute -right-28 top-1/2 -translate-y-1/2 w-[400px] h-[400px] rounded-full border border-background/[0.04]" />
        {mounted &&
          activitySlots.map((slot, i) => <ActivityCard key={i} slot={slot} />)}

        <Link
          href="/"
          className="relative z-20 inline-flex items-center gap-2 w-fit"
        >
          <span className="font-display text-2xl tracking-tight">Marketly</span>
          <span className="text-background/50 font-mono text-xs mt-1">TM</span>
        </Link>

        <motion.div
          key={mode}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-20 max-w-md"
        >
          <InlineActivityCard />
          <span className="inline-flex items-center gap-3 text-sm font-mono text-background/50 mb-6">
            <span className="w-8 h-px bg-background/30" />
            48K+ stores already selling on Marketly
          </span>
          <h1 className="text-4xl xl:text-5xl font-display leading-[1.05] tracking-tight">
            {c.panelHeadline}
          </h1>
          <p className="mt-6 text-background/60 leading-relaxed">
            {c.panelText}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2">
            {trustSignals.map((signal) => (
              <span
                key={signal}
                className="inline-flex items-center gap-1.5 text-[11px] text-background/45"
              >
                <Check className="w-3 h-3" />
                {signal}
              </span>
            ))}
          </div>
        </motion.div>

        <div className="relative z-20 flex items-center gap-8 xl:gap-10">
          <div>
            <div className="text-3xl xl:text-4xl font-display leading-none">
              $0
            </div>
            <div className="text-[11px] uppercase tracking-wider text-background/45 mt-2">
              Platform fees
            </div>
          </div>
          <div className="w-px h-12 bg-background/10" />
          <div>
            <div className="text-3xl xl:text-4xl font-display leading-none">
              48K+
            </div>
            <div className="text-[11px] uppercase tracking-wider text-background/45 mt-2">
              Active stores
            </div>
          </div>
          <div className="w-px h-12 bg-background/10" />
          <div>
            <div className="text-3xl xl:text-4xl font-display leading-none">
              190+
            </div>
            <div className="text-[11px] uppercase tracking-wider text-background/45 mt-2">
              Countries
            </div>
          </div>
        </div>
      </aside>

      {/* Right: form */}
      <section className="relative flex flex-col min-h-screen lg:min-h-0">
        <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-[0.4]">
          {[...Array(6)].map((_, i) => (
            <div
              key={`h-${i}`}
              className="absolute h-px bg-foreground/[0.04]"
              style={{ top: `${(100 / 7) * (i + 1)}%`, left: 0, right: 0 }}
            />
          ))}
        </div>

        <div className="relative z-10 flex items-center justify-between px-6 sm:px-10 lg:px-12 pt-8">
          <Link href="/" className="lg:hidden inline-flex items-center gap-2">
            <span className="font-display text-xl tracking-tight">
              Marketly
            </span>
            <span className="text-muted-foreground font-mono text-[10px] mt-0.5">
              TM
            </span>
          </Link>
          <Link
            href="/"
            className="ml-auto inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors group"
          >
            <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" />
            Back to home
          </Link>
        </div>

        <div className="relative z-10 flex-1 flex items-center justify-center px-6 sm:px-10 lg:px-12 py-12">
          <AnimatePresence mode="wait">
            {mode === "login" ? (
              <LoginForm key="login" onSwitch={() => setMode("signup")} />
            ) : (
              <SignupForm key="signup" onSwitch={() => setMode("login")} />
            )}
          </AnimatePresence>
        </div>
      </section>
    </main>
  );
}
