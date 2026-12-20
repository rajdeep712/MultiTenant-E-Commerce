"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence, type Variants } from "framer-motion";
import { z } from "zod";
import {
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  LoaderIcon,
  Check,
} from "lucide-react";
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
import { api } from "@/lib/api";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";
import { OTPVerificationForm } from "./otp-form";
import axios, { AxiosError } from "axios";

type Mode = "login" | "signup" | "otp" | "merge";
export type AuthAudience = "buyer" | "seller";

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
      aria-hidden="true"
    >
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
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
    <AnimatePresence mode="wait" initial={false}>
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
      initial={false}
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
  otp: {
    eyebrow: "Verification",
    title: "Verify email",
    subtitle: "Enter the code sent to your email to activate your account.",
    cta: "Verify account",
    panelHeadline: (
      <>
        Verify your
        <br />
        email address
        <span className="relative inline-block">
          .
          <span className="absolute -bottom-1 left-0 right-0 h-3 bg-background/15" />
        </span>
      </>
    ),
    panelText:
      "Just one last step to set up your account and get your free storefront online.",
  },
  merge: {
    eyebrow: "Account Linking",
    title: "Link Google Account",
    subtitle: "Verify your password to connect Google login.",
    cta: "Link Google Account",
    panelHeadline: (
      <>
        Link your
        <br />
        accounts
        <span className="relative inline-block">
          .
          <span className="absolute -bottom-1 left-0 right-0 h-3 bg-background/15" />
        </span>
      </>
    ),
    panelText:
      "Securely link your Google login to your existing Marketly account using your password.",
  },
};

const buyerPanelCopy: Record<
  Mode,
  { panelHeadline: React.ReactNode; panelText: string }
> = {
  login: {
    panelHeadline: (
      <>
        Welcome back to
        <br />
        your{" "}
        <span className="relative inline-block">
          shopping world.
          <span className="absolute -bottom-1 left-0 right-0 h-3 bg-background/15" />
        </span>
      </>
    ),
    panelText:
      "Pick up right where you left off. Discover amazing products, explore your favorites, and enjoy a seamless shopping experience.",
  },
  signup: {
    panelHeadline: (
      <>
        Your shopping
        <br />
        journey starts{" "}
        <span className="relative inline-block">
          here.
          <span className="absolute -bottom-1 left-0 right-0 h-3 bg-background/15" />
        </span>
      </>
    ),
    panelText:
      "Join Marketly to discover amazing products, save your favorites, and enjoy a shopping experience made just for you.",
  },
  otp: {
    panelHeadline: copy.otp.panelHeadline,
    panelText:
      "Just one last step to activate your Marketly account and start shopping.",
  },
  merge: {
    panelHeadline: copy.merge.panelHeadline,
    panelText: copy.merge.panelText,
  },
};

///////=======================================Spinner Loader================================================
function Spinner({ className, ...props }: React.ComponentProps<"svg">) {
  return (
    <LoaderIcon
      role="status"
      aria-label="Loading"
      className={cn("size-4 animate-spin", className)}
      {...props}
    />
  );
}

// ─── Merge Form ───────────────────────────────────────────────────────────────

const mergeSchema = z.object({
  password: z.string().min(1, "Password is required"),
});
type MergeData = z.infer<typeof mergeSchema>;

function MergeForm({
  mergeData,
  onCancel,
  setGlobalLoading,
  redirectTo,
}: {
  mergeData: { email: string; mergeToken: string; name: string; avatar: string } | null;
  onCancel: () => void;
  setGlobalLoading: (loading: boolean) => void;
  redirectTo: string;
}) {
  const { setUser } = useAuthStore();
  const userouter = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setGlobalLoading(loading);
  }, [loading, setGlobalLoading]);

  const form = useForm<MergeData>({
    resolver: zodResolver(mergeSchema),
    mode: "onChange",
    defaultValues: { password: "" },
  });

  const {
    formState: { isValid },
    setError,
    setValue,
    setFocus,
  } = form;

  const onSubmit = async (data: MergeData) => {
    if (!mergeData) return;
    try {
      setLoading(true);
      const response = await api.post("/auth/google/merge", {
        email: mergeData.email,
        password: data.password,
        mergeToken: mergeData.mergeToken,
      });

      if (!response) {
        toast.error("SERVER UNREACHABLE. Please try again later.");
        return;
      }

      setUser({
        id: response.data.data.id,
        name: response.data.data.name,
        email: response.data.data.email,
        phone: response.data.data.phone || null,
        avatar: response.data.data.avatar || null,
        platformRole: response.data.data.platformRole,
        createdAt: response.data.data.createdAt,
        own_dashboard: response.data.data.own_dashboard,
        onboardingStatus: response.data.data.onboardingStatus,
      });

      userouter.replace(redirectTo);
      toast.success("Account merged successfully.");
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const errorCode = error.response?.data?.errorCode;


        if (errorCode === "INVALID_PASSWORD") {
          toast.error("Invalid password.");
          setValue("password", "");
          setError("password", {
            type: "manual",
            message: "Please check your password and try again.",
          });
          setFocus("password");
        }
      } else {
        toast.error("An unexpected error occurred. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  if (!mergeData) return null;

  const c = copy.merge;
  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className={`w-full max-w-[400px] ${loading ? "pointer-events-none" : ""}`}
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
      <motion.div variants={item} className="mt-5 flex items-center gap-3 bg-foreground/[0.03] border border-foreground/10 rounded-xl p-3">
        {mergeData.avatar && (
          <Image
            src={mergeData.avatar}
            alt={mergeData.name}
            width={40}
            height={40}
            className="rounded-full border border-foreground/10"
          />
        )}
        <div className="min-w-0">
          <div className="text-xs text-muted-foreground font-mono">Google Account</div>
          <div className="text-sm font-medium truncate">{mergeData.name} ({mergeData.email})</div>
        </div>
      </motion.div>
      <motion.p variants={item} className="mt-4 text-sm text-muted-foreground">
        An account already exists with this email. Enter your password to merge your Google login with your existing account.
      </motion.p>

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
          className="mt-6 space-y-4"
        >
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
                        autoComplete="current-password"
                        disabled={loading}
                        placeholder="••••••••"
                        className="h-10 pr-9 placeholder:text-muted-foreground/40 placeholder:font-light"
                      />

                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        disabled={loading}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground disabled:opacity-50"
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
                className={`w-full h-10 rounded-full bg-foreground text-background hover:bg-foreground/90 text-sm group transition-opacity ${!isValid || loading ? "opacity-40 pointer-events-none" : ""} cursor-pointer`}
              >
                {loading ? (
                  <Spinner />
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

      <motion.p
        variants={item}
        className="mt-7 text-center text-sm text-muted-foreground"
      >
        Want to sign in differently?{" "}
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="text-foreground font-medium underline-offset-4 hover:underline disabled:opacity-50 cursor-pointer"
        >
          Cancel
        </button>
      </motion.p>
    </motion.div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────────

function LoginForm({
  onSwitch,
  setGlobalLoading,
  redirectTo,
  authLoading,
}: {
  onSwitch: () => void;
  setGlobalLoading: (loading: boolean) => void;
  redirectTo: string;
  authLoading: boolean;
}) {
  const { setUser } = useAuthStore();

  const userouter = useRouter();

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const googleLoading = loading || authLoading;

  useEffect(() => {
    setGlobalLoading(loading);
  }, [loading, setGlobalLoading]);

  const form = useForm<LoginData>({
    resolver: zodResolver(loginSchema),
    mode: "onChange",
    defaultValues: { email: "", password: "" },
  });
  const {
    formState: { isValid },
    setError,
    setValue,
    setFocus,
  } = form;

  const onSubmit = async (data: LoginData) => {
    try {
      setLoading(true);

      const response = await api.post("/auth/login", data);
      // Handle successful login redirect here...

      if (!response) {
        toast.error("SERVER UNREACHBLE. Please try again later.");
      }

      if (
        !response.data.success &&
        response.data.errorCode === "INVALID_CREDENTIALS"
      ) {
        throw new Error("Invalid email or password");
      }

      setUser({
        id: response.data.data.id,
        name: response.data.data.name,
        email: response.data.data.email,
        phone: response.data.data.phone || null,
        avatar: response.data.data.avatar || null,
        platformRole: response.data.data.platformRole,
        createdAt: response.data.data.createdAt,
        own_dashboard: response.data.data.own_dashboard,
        onboardingStatus: response.data.data.onboardingStatus,
      });

      userouter.replace(redirectTo);
      toast.success("Logged in successfully.");

    } catch (error: any) {
      if (error.response?.data.errorCode) {
        toast.error("Invalid email or password");

        setValue("password", "");

        setError("password", {
          type: "manual",
          message: "Please check your password and try again.",
        });

        setError("email", {
          type: "manual",
          message: "",
        });

        setFocus("password");
      } else {
        toast.error("An unexpected error occurred. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    if (googleLoading) return;
    setLoading(true);
    window.location.href = getGoogleAuthUrl(redirectTo);
  };

  const c = copy.login;
  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className={`w-full max-w-[400px] ${loading ? "pointer-events-none" : ""}`}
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
                      disabled={loading}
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
                        disabled={loading}
                        placeholder="••••••••"
                        className="h-10 pr-9 placeholder:text-muted-foreground/40 placeholder:font-light"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        disabled={loading}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground disabled:opacity-50"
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
                className={`w-full h-10 rounded-full bg-foreground text-background hover:bg-foreground/90 text-sm group transition-opacity ${!isValid || loading ? "opacity-40 pointer-events-none" : ""} cursor-pointer`}
              >
                {loading ? (
                  <>
                    <Spinner />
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
          onClick={handleGoogleLogin}
          disabled={googleLoading}
          aria-busy={googleLoading}
          className="w-full h-10 rounded-full border-foreground/15 bg-card hover:bg-foreground/[0.03]"
        >
          {googleLoading ? (
            <>
              <Spinner />
              <span>Continue with Google</span>
            </>
          ) : (
            <>
              <GoogleIcon className="w-4 h-4" />
              Continue with Google
            </>
          )}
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
          disabled={loading}
          className="text-foreground font-medium underline-offset-4 hover:underline disabled:opacity-50 cursor-pointer"
        >
          Sign up
        </button>
      </motion.p>
    </motion.div>
  );
}

// ─── Signup Form ──────────────────────────────────────────────────────────────

function SignupForm({
  onSwitch,
  onSignupSuccess,
  setGlobalLoading,
  redirectTo,
  authLoading,
}: {
  onSwitch: () => void;
  onSignupSuccess: (email: string) => void;
  setGlobalLoading: (loading: boolean) => void;
  redirectTo: string;
  authLoading: boolean;
}) {
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const googleLoading = loading || authLoading;

  useEffect(() => {
    setGlobalLoading(loading);
  }, [loading, setGlobalLoading]);

  const form = useForm<SignupData>({
    resolver: zodResolver(signupSchema),
    mode: "onChange",
    defaultValues: { name: "", email: "", password: "" },
  });
  const {
    formState: { isValid },
    setError,
    setFocus,
    setValue,
  } = form;

  const onSubmit = async (data: SignupData) => {
    try {
      setLoading(true);

      const response = await api.post("/auth/register", data);
      // Handle successful login redirect here...

      if (!response) {
        toast.error("SERVER UNREACHBLE. Please try again later.");
        return;
      }

      if (
        !response.data.success
      ) {
        throw new Error("Email already registered");
      }

      toast.success("OTP sent to email.");
      onSignupSuccess(data.email);
    } catch (error: any) {
      if (error.response?.data.errorCode === "EMAIL_ALREADY_EXISTS") {
        toast.error(error.response.data.message);

        setValue("password", "");

        setError("email", {
          type: "manual",
          message: "Email already exists",
        });

        setFocus("email");
      } else if (error.response?.data.errorCode === "ALL_FIELDS_REQ") {
        toast.error(error.response.data.message);

        setFocus("name");
      } else if (error.response?.data.errorCode === "INVALID_EMAIL_FORMAT") {
        toast.error(error.response.data.message);

        setValue("email", "");
        setValue("password", "")

        setError("email", {
          type: "manual",
          message: "Invalid email format.",
        });

        setFocus("email");
      } else if (error.response?.data.errorCode === "PASSWORD_TOO_SHORT") {
        toast.error(error.response.data.message);

        setValue("password", "")
        setError("password", {
          type: "manual",
          message: "Password must be at least 8 characters long.",
        })

        setFocus("password");
      } else {
        toast.error("An unexpected error occurred. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    if (googleLoading) return;
    setLoading(true);
    window.location.href = getGoogleAuthUrl(redirectTo);
  };

  const c = copy.signup;
  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className={`w-full max-w-[400px] ${loading ? "pointer-events-none" : ""}`}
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
                      disabled={loading}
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
                      disabled={loading}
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
                        disabled={loading}
                        placeholder="At least 8 characters"
                        className="h-10 pr-9 placeholder:text-muted-foreground/40 placeholder:font-light"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        disabled={loading}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground disabled:opacity-50"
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
                className={`w-full h-10 rounded-full bg-foreground text-background hover:bg-foreground/90 text-sm group transition-opacity ${!isValid || loading ? "opacity-40 pointer-events-none" : ""} cursor-pointer`}
              >
                {loading ? (
                  <>
                    <Spinner />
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
          onClick={handleGoogleLogin}
          disabled={googleLoading}
          aria-busy={googleLoading}
          className="w-full h-10 rounded-full border-foreground/15 bg-card hover:bg-foreground/[0.03]"
        >
          {googleLoading ? (
            <>
              <Spinner />
              <span>Continue with Google</span>
            </>
          ) : (
            <>
              <GoogleIcon className="w-4 h-4" />
              Continue with Google
            </>
          )}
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
          disabled={loading}
          className="text-foreground font-medium underline-offset-4 hover:underline cursor-pointer disabled:opacity-50"
        >
          Sign in
        </button>
      </motion.p>
    </motion.div>
  );
}

function getSafeRedirect(value: string | null): string {
  if (
    !value ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    /[\r\n]/.test(value)
  ) {
    return "/";
  }

  return value;
}

function getGoogleAuthUrl(redirectTo: string): string {
  const baseUrl = `${api.defaults.baseURL}/auth/google`;

  return redirectTo === "/"
    ? baseUrl
    : `${baseUrl}?redirect_url=${encodeURIComponent(redirectTo)}`;
}

export interface AuthFormInitialParams {
  redirectUrl?: string;
  reason?: string;
  error?: string;
  errorCode?: string;
  message?: string;
  email?: string;
  mergeToken?: string;
  name?: string;
  avatar?: string;
}

export function AuthForm({
  initialMode = "login",
  initialParams = {},
  audience = "buyer",
}: {
  initialMode?: Mode;
  initialParams?: AuthFormInitialParams;
  audience?: AuthAudience;
}) {
  const {
    redirectUrl,
    reason,
    error,
    errorCode,
    message,
    email = "",
    mergeToken = "",
    name = "",
    avatar = "",
  } = initialParams;
  const isMergeRequired =
    Boolean(error) && errorCode === "ACCOUNT_MERGE_REQUIRED";
  const [mode, setMode] = useState<Mode>(
    isMergeRequired ? "merge" : initialMode,
  );
  const [signupEmail, setSignupEmail] = useState("");
  const [mounted, setMounted] = useState(false);
  const [globalLoading, setGlobalLoading] = useState(false);
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuthStore();

  const redirectTo = getSafeRedirect(redirectUrl || null);
  const loginNoticeShown = useRef(false);
  const [mergeData, setMergeData] = useState<{
    email: string;
    mergeToken: string;
    name: string;
    avatar: string;
  } | null>(() =>
    isMergeRequired ? { email, mergeToken, name, avatar } : null,
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (
      !mounted ||
      isLoading ||
      isAuthenticated ||
      loginNoticeShown.current
    ) {
      return;
    }

    if (reason === "checkout") {
      toast.info("Please login to continue to checkout.");
      loginNoticeShown.current = true;
    } else if (reason === "cart") {
      toast.info("Please login first to add items to your cart.");
      loginNoticeShown.current = true;
    } else if (reason === "orders") {
      toast.info("Please login to view your orders.");
      loginNoticeShown.current = true;
    }
  }, [mounted, reason, isLoading, isAuthenticated]);

  useEffect(() => {
    if (!mounted || !error) return;

    if (isMergeRequired) {
      setMergeData({ email, mergeToken, name, avatar });
      setMode("merge");
    } else {
      toast.error(message || "Google authentication failed.");
    }

    // Clean up URL query parameters
    const cleanupParams = new URLSearchParams();
    if (redirectTo !== "/") cleanupParams.set("redirect_url", redirectTo);
    if (audience === "seller") cleanupParams.set("intent", "seller");
    const loginPath = cleanupParams.toString()
      ? `/login?${cleanupParams.toString()}`
      : "/login";
    router.replace(loginPath);
  }, [
    mounted,
    error,
    isMergeRequired,
    message,
    email,
    mergeToken,
    name,
    avatar,
    router,
    redirectTo,
    audience,
  ]);

  // Redirect authenticated users to their intended destination
  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace(redirectTo);
    }
  }, [isLoading, isAuthenticated, router, redirectTo]);

  const c = copy[mode];
  const panel = audience === "seller" ? c : buyerPanelCopy[mode];

  return (
    <main className={`relative min-h-screen lg:grid lg:grid-cols-[45%_55%] noise-overlay transition-all duration-200 ${globalLoading ? "pointer-events-none" : ""}`}>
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
        {activitySlots.map((slot, i) => (
          <ActivityCard key={i} slot={slot} />
        ))}

        <Link
          href="/"
          className="relative z-20 inline-flex items-center gap-2 w-fit"
        >
          <span className="font-display text-2xl tracking-tight">Marketly</span>
          <span className="text-background/50 font-mono text-xs mt-1">TM</span>
        </Link>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${mode}-${audience}`}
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
              {panel.panelHeadline}
            </h1>
            <p className="mt-6 text-background/60 leading-relaxed">
              {panel.panelText}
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
        </AnimatePresence>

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
          <AnimatePresence mode="wait" initial={false}>
            {mode === "login" ? (
              <LoginForm
                key="login"
                onSwitch={() => setMode("signup")}
                setGlobalLoading={setGlobalLoading}
                redirectTo={redirectTo}
                authLoading={isLoading}
              />
            ) : mode === "signup" ? (
              <SignupForm
                key="signup"
                onSwitch={() => setMode("login")}
                onSignupSuccess={(email) => {
                  setSignupEmail(email);
                  setMode("otp");
                }}
                setGlobalLoading={setGlobalLoading}
                redirectTo={redirectTo}
                authLoading={isLoading}
              />
            ) : mode === "otp" ? (
              <OTPVerificationForm
                key="otp"
                email={signupEmail}
                onBack={() => setMode("signup")}
                onSuccess={() => setMode("login")}
                setGlobalLoading={setGlobalLoading}
              />
            ) : (
              <MergeForm
                key="merge"
                mergeData={mergeData}
                onCancel={() => {
                  setMergeData(null);
                  setMode("login");
                }}
                setGlobalLoading={setGlobalLoading}
                redirectTo={redirectTo}
              />
            )}
          </AnimatePresence>
        </div>
      </section>
    </main>
  );
}
