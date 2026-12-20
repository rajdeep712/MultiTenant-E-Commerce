"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  ClipboardList,
  CreditCardIcon,
  Heart,
  LogOutIcon,
  SettingsIcon,
  UserIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  LogoutOverlay,
  NavAuthSkeleton,
  useLogout,
} from "@/components/landing/nav-auth-buttons";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";

interface AuthButtonsProps {
  isScrolled?: boolean;
  onNavigate?: () => void;
}

export function MarketplaceAuthButtons({
  isScrolled = false,
  onNavigate,
}: AuthButtonsProps) {
  const { user, isLoading, isAuthenticated } = useAuthStore();
  const { isLoggingOut, logout } = useLogout();

  if (isLoading) {
    return <NavAuthSkeleton />;
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="flex items-center gap-2">
        <Link
          href="/login"
          onClick={onNavigate}
          className={cn(
            "text-foreground/70 hover:text-foreground transition-all duration-500",
            isScrolled ? "text-xs" : "text-sm",
          )}
        >
          Sign in
        </Link>
        <Button
          size="sm"
          className={cn(
            "bg-foreground hover:bg-foreground/90 text-background rounded-full transition-all duration-500",
            isScrolled ? "px-4 h-8 text-xs" : "px-6",
          )}
          asChild
        >
          <Link href="/login?intent=seller" onClick={onNavigate}>
            Open your store
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <>
      {isLoggingOut && <LogoutOverlay />}

      <div
        className="flex items-center gap-2"
        style={isLoggingOut ? { pointerEvents: "none" } : undefined}
      >
        {user.own_dashboard && (
          <Button
            variant="outline"
            size="sm"
            className={cn(
              "rounded-full gap-1.5 border-foreground/15 transition-all duration-500",
              isScrolled ? "h-8 px-3 text-xs" : "text-sm",
            )}
            asChild
          >
            <Link href="/dashboard" onClick={onNavigate}>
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
              <Link href="/account/wishlist" onClick={onNavigate}>
                <Heart />
                Wishlist
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/account/orders" onClick={onNavigate}>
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

export function MarketplaceAuthButtonsMobile({ onNavigate }: AuthButtonsProps) {
  const { user, isLoading, isAuthenticated } = useAuthStore();
  const { isLoggingOut, logout } = useLogout();

  if (isLoading) {
    return (
      <div className="flex gap-4">
        <div className="flex-1 h-14 rounded-full bg-foreground/[0.06] animate-pulse" />
        <div className="flex-1 h-14 rounded-full bg-foreground/[0.08] animate-pulse" />
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="flex gap-4">
        <Button
          variant="outline"
          className="flex-1 rounded-full h-14 text-base"
          asChild
        >
          <Link href="/login" onClick={onNavigate}>
            Sign in
          </Link>
        </Button>
        <Button
          className="flex-1 bg-foreground text-background rounded-full h-14 text-base"
          asChild
        >
          <Link href="/login?intent=seller" onClick={onNavigate}>
            Open your store
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <>
      {isLoggingOut && <LogoutOverlay />}

      <div
        className="flex items-center justify-between gap-4"
        style={isLoggingOut ? { pointerEvents: "none" } : undefined}
      >
        <div className="flex items-center gap-3 min-w-0">
          <Avatar className="shrink-0">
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
          <div className="min-w-0">
            <p className="text-sm font-medium truncate">{user.name}</p>
            <p className="text-xs text-muted-foreground truncate">
              {user.email}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            className="rounded-full"
            asChild
          >
            <Link href="/account/wishlist" onClick={onNavigate}>
              Wishlist
            </Link>
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="rounded-full"
            asChild
          >
            <Link href="/account/orders" onClick={onNavigate}>
              Orders
            </Link>
          </Button>
          {user.own_dashboard && (
            <Button
              variant="outline"
              size="sm"
              className="rounded-full"
              asChild
            >
              <Link href="/dashboard" onClick={onNavigate}>
                Dashboard
              </Link>
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="rounded-full"
            onClick={logout}
          >
            Log out
          </Button>
        </div>
      </div>
    </>
  );
}
