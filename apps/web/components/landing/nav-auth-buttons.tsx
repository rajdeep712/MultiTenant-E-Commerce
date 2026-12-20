"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowUpRight,
  ClipboardList,
  UserIcon,
  CreditCardIcon,
  SettingsIcon,
  LogOutIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { CartButton } from "@/components/cart/cart-button";
import { useAuthStore } from "@/stores/auth-store";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { api } from "../../lib/api";
import { toast } from "sonner";

// ─── Loading Skeleton (pulse effect) ──────────────────────────────────────────

export function NavAuthSkeleton() {
  return (
    <div className="flex items-center gap-3">
      <div className="h-8 w-16 rounded-full bg-foreground/[0.06] animate-pulse" />
      <div className="h-8 w-28 rounded-full bg-foreground/[0.08] animate-pulse" />
    </div>
  );
}

// ─── Logout Overlay ────────────────────────────────────────────────────────────

export function LogoutOverlay() {
  return (
    <div
      aria-label="Signing out…"
      className="fixed inset-0 z-[9999] flex items-center justify-center pointer-events-none"
      style={{ backdropFilter: "blur(4px)", WebkitBackdropFilter: "blur(4px)" }}
    >
      {/* semi-transparent tint */}
      <div className="absolute inset-0 bg-background/40" />

      {/* spinner card */}
      <div className="relative flex flex-col items-center gap-3 rounded-2xl border border-foreground/10 bg-background/80 px-8 py-6 shadow-xl backdrop-blur-sm">
        {/* spinning ring */}
        <span className="relative flex h-10 w-10">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-foreground/20" />
          <span
            className="relative inline-flex h-10 w-10 rounded-full border-[3px] border-foreground/10 border-t-foreground animate-spin"
            style={{ animationDuration: "0.7s" }}
          />
        </span>
        <p className="text-sm font-medium text-foreground/70 tracking-wide">
          Signing out…
        </p>
      </div>
    </div>
  );
}

// ─── Logout hook (shared) ──────────────────────────────────────────────────────

export function useLogout() {
  const clearUser = useAuthStore((s) => s.clearUser);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const logout = async () => {
    setIsLoggingOut(true);
    try {
      const res = await api.post("/auth/logout");

      if (!res.data.success) {
        toast.error(res.data.message || "Failed to log out");
        setIsLoggingOut(false);
        return;
      }

      // Keep the overlay visible until clearUser triggers a re-render/redirect
      clearUser();
      toast.success("Logged out successfully");
    } catch (error: any) {
      setIsLoggingOut(false);
      if (error?.response?.data?.errorCode === "NO_REFRESH_TOKEN") {
        clearUser();
        return;
      }
      toast.error("Failed to log out");
    }
  };

  return { isLoggingOut, logout };
}

// ─── Auth Buttons (reactive to auth state) ────────────────────────────────────

export function NavAuthButtons() {
  const { user, isLoading, isAuthenticated } = useAuthStore();
  const { isLoggingOut, logout } = useLogout();

  // Auth loading state
  if (isLoading) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <CartButton />
        <NavAuthSkeleton />
      </div>
    );
  }

  // Not authenticated — show Marketplace, Cart, Sign in + Open your store
  if (!isAuthenticated || !user) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          className="rounded-full text-sm"
          asChild
        >
          <Link href="/marketplace">Marketplace</Link>
        </Button>
        <CartButton />
        <Button
          variant="ghost"
          size="sm"
          className="rounded-full text-sm"
          asChild
        >
          <Link href="/login">Sign in</Link>
        </Button>
        <Button
          size="sm"
          className="bg-foreground text-background rounded-full text-sm hover:bg-foreground/90"
          asChild
        >
          <Link href="/login?intent=seller">Open your store</Link>
        </Button>
      </div>
    );
  }

  // Authenticated — Marketplace, store CTA, Cart, Dashboard (if applicable), Profile
  return (
    <>
      {/* Full-screen blur overlay while logging out */}
      {isLoggingOut && <LogoutOverlay />}

      <div
        className="flex flex-wrap items-center gap-2"
        style={isLoggingOut ? { pointerEvents: "none" } : undefined}
      >
        <Button
          variant="ghost"
          size="sm"
          className="rounded-full text-sm"
          asChild
        >
          <Link href="/marketplace">Marketplace</Link>
        </Button>

        {!user.own_dashboard && (
          <Button
            size="sm"
            className="bg-foreground text-background rounded-full text-sm hover:bg-foreground/90"
            asChild
          >
            <Link href="/seller/onboarding">Open your store</Link>
          </Button>
        )}

        <CartButton />

        {user.own_dashboard && (
          <Button
            variant="outline"
            size="sm"
            className="rounded-full text-xs gap-1.5 border-foreground/15"
            asChild
          >
            <Link href="/dashboard">
              Dashboard
              <ArrowUpRight className="w-3 h-3" />
            </Link>
          </Button>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Avatar className="cursor-pointer">
              <AvatarImage src={user.avatar!} alt={user.name} />
              <AvatarFallback>
                {user.name
                  .split(" ")
                  .slice(0, 2)
                  .map((w) => w[0])
                  .join("")
                  .toUpperCase()}
              </AvatarFallback>
            </Avatar>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="rounded-xl">
            <DropdownMenuItem asChild>
              <Link href="/account/orders">
                <ClipboardList />
                My orders
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem>
              <UserIcon />
              Profile
            </DropdownMenuItem>
            <DropdownMenuItem>
              <CreditCardIcon />
              Billing
            </DropdownMenuItem>
            <DropdownMenuItem>
              <SettingsIcon />
              Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={logout}>
              <LogOutIcon />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </>
  );
}
