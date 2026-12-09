"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import {
  Ellipsis, ChevronRight, ChevronsUpDown, Plus, Check,
} from "lucide-react";

import {
  Sidebar, SidebarHeader, SidebarContent, SidebarFooter,
  SidebarGroup, SidebarGroupLabel, SidebarMenu, SidebarMenuButton,
  SidebarMenuItem, SidebarMenuAction, SidebarMenuSub, SidebarMenuSubItem,
  SidebarMenuSubButton,
} from "@/components/ui/sidebar";
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent,
  DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from "@/components/ui/collapsible";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";

import { simpleNavItems, collapsibleNavGroups, staticNavLinks } from "./nav-data";
import { useAuthStore } from "@/stores/auth-store";
import { useDashboard } from "@/stores/dashboard-store";
import { useWidget } from "@/hooks/use-widget";
import { getInitials, titleCase } from "@/lib/format";
import type { OrderCounts, StoreSummary } from "@/lib/dashboard-types";

export function AppSidebar() {
  const pathname = usePathname();

  const user = useAuthStore((s) => s.user);
  const authLoading = useAuthStore((s) => s.isLoading);
  const { data: stores, loading: storesLoading } = useWidget<StoreSummary[]>(
    "/dashboard/stores",
  );
  const { data: orderCounts, retry: retryOrderCounts } = useWidget<OrderCounts>(
    "/dashboard/order-counts",
  );
  const { activeStore: activeStoreId, setActiveStore } = useDashboard();

  useEffect(() => {
    const handleOrdersChanged = () => retryOrderCounts();
    window.addEventListener("orders:changed", handleOrdersChanged);
    return () =>
      window.removeEventListener("orders:changed", handleOrdersChanged);
  }, [retryOrderCounts]);

  useEffect(() => {
    if (!stores || stores.length === 0) return;
    if (!stores.some((store) => store.id === activeStoreId)) {
      setActiveStore(stores[0].id);
    }
  }, [stores, activeStoreId, setActiveStore]);

  const activeStore =
    stores?.find((store) => store.id === activeStoreId) ?? stores?.[0] ?? null;

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    collapsibleNavGroups.forEach((g) => {
      initial[g.label] = g.items.some(
        (it) => pathname === it.path || pathname.startsWith(it.path + "/"),
      );
    });
    return initial;
  });

  useEffect(() => {
    setOpenGroups((prev) => {
      const next = { ...prev };
      collapsibleNavGroups.forEach((g) => {
        const shouldOpen = g.items.some(
          (it) => pathname === it.path || pathname.startsWith(it.path + "/"),
        );
        if (shouldOpen) next[g.label] = true;
      });
      return next;
    });
  }, [pathname]);

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            {storesLoading ? (
              <SidebarMenuButton
                size="lg"
                className="pointer-events-none"
              >
                <Skeleton className="size-8 shrink-0 rounded-lg" />
                <div className="grid flex-1 gap-1.5 text-left">
                  <Skeleton className="h-3.5 w-24" />
                  <Skeleton className="h-3 w-16" />
                </div>
              </SidebarMenuButton>
            ) : (
              <DropdownMenu>
                <DropdownMenuTrigger render={
                  <SidebarMenuButton
                    size="lg"
                    className="data-open:bg-sidebar-accent data-open:text-sidebar-accent-foreground"
                  >
                    <Avatar className="size-8 rounded-lg">
                      {activeStore?.logo ? (
                        <AvatarImage
                          className="rounded-lg"
                          src={activeStore.logo}
                          alt={activeStore.name}
                        />
                      ) : null}
                      <AvatarFallback className="rounded-lg bg-sidebar-primary text-sidebar-primary-foreground text-sm font-bold">
                        {getInitials(activeStore?.name ?? "Shop")}
                      </AvatarFallback>
                    </Avatar>
                    <div className="grid flex-1 text-left text-sm leading-tight">
                      <span className="truncate font-semibold">
                        {activeStore?.name ?? "No shop"}
                      </span>
                      <span className="truncate text-xs">
                        {activeStore ? titleCase(activeStore.role) : "—"}
                      </span>
                    </div>
                    <ChevronsUpDown className="ml-auto" />
                  </SidebarMenuButton>
                } />
                <DropdownMenuContent
                  className="w-[--anchor-width] min-w-56 rounded-xl"
                  align="start"
                  side="right"
                  sideOffset={8}
                >
                  <DropdownMenuGroup>
                    <DropdownMenuLabel>Shops</DropdownMenuLabel>
                    {(stores ?? []).map((store) => (
                      <DropdownMenuItem
                        key={store.id}
                        className="gap-2 p-2 rounded-xl"
                        onClick={() => setActiveStore(store.id)}
                      >
                        <div className="flex size-6 shrink-0 items-center justify-center overflow-hidden rounded-sm border">
                          {store.logo ? (
                            <img
                              src={store.logo}
                              alt={store.name}
                              className="size-full object-cover"
                            />
                          ) : (
                            <span className="text-[10px] font-semibold">
                              {getInitials(store.name)}
                            </span>
                          )}
                        </div>
                        <span className="truncate">{store.name}</span>
                        {store.id === activeStore?.id && (
                          <Check className="ml-auto size-4 shrink-0" />
                        )}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="gap-2 p-2 rounded-xl">
                    <div className="flex size-6 items-center justify-center rounded-sm border bg-transparent">
                      <Plus className="size-4" />
                    </div>
                    <div className="font-medium text-muted-foreground">Add shop</div>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent className="max-h-full" data-lenis-prevent>
        {/* Quick Access */}
        <SidebarGroup>
          <SidebarGroupLabel>Quick Access</SidebarGroupLabel>
          <SidebarMenu>
            {simpleNavItems.map((item) => {
              const isActive = pathname === item.path;
              const badge =
                item.path === "/orders"
                  ? orderCounts?.newOrders
                    ? String(orderCounts.newOrders)
                    : null
                  : item.badge;
              return (
                <SidebarMenuItem key={item.path}>
                  <SidebarMenuButton render={<Link href={item.path}><item.icon /><span>{item.label}</span>{badge && (<span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-sidebar-primary text-[10px] font-medium text-sidebar-primary-foreground">{badge}</span>)}</Link>} isActive={isActive} tooltip={item.label} className={isActive ? "border-l-2 border-sidebar-primary rounded-l-none pl-[6px]" : ""} />
                  <DropdownMenu>
                    <DropdownMenuTrigger render={
                      <SidebarMenuAction showOnHover>
                        <Ellipsis />
                        <span className="sr-only">More</span>
                      </SidebarMenuAction>
                    } />
                    <DropdownMenuContent side="bottom" align="end">
                      <DropdownMenuItem>
                        <span>View</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        <span>Duplicate</span>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem>
                        <span>Share</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>

        {/* Platform — collapsible groups */}
        <SidebarGroup>
          <SidebarGroupLabel>Platform</SidebarGroupLabel>
          <SidebarMenu>
            {collapsibleNavGroups.map((group) => {
              const groupActive = openGroups[group.label] ?? false;
              return (
                <Collapsible
                  key={group.label}
                  open={groupActive}
                  onOpenChange={(open) =>
                    setOpenGroups((prev) => ({ ...prev, [group.label]: open }))
                  }
                  className="group/collapsible"
                >
                  <SidebarMenuItem>
                    <CollapsibleTrigger render={
                      <SidebarMenuButton tooltip={group.label} className={groupActive ? "border-l-2 border-sidebar-primary rounded-l-none pl-[6px]" : ""}>
                        <group.icon />
                        <span>{group.label}</span>
                        <ChevronRight className="ml-auto transition-transform group-data-open/collapsible:rotate-90" />
                      </SidebarMenuButton>
                    } />
                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {group.items.map((sub) => {
                          const isSubActive = pathname === sub.path;
                          return (
                            <SidebarMenuSubItem key={sub.path}>
                              <SidebarMenuSubButton render={<Link href={sub.path}><span>{sub.label}</span></Link>} isActive={isSubActive} className={isSubActive ? "border-l-2 border-sidebar-primary rounded-l-none pl-[6px]" : ""} />
                            </SidebarMenuSubItem>
                          );
                        })}
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  </SidebarMenuItem>
                </Collapsible>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>

        {/* Resources */}
        <SidebarGroup>
          <SidebarGroupLabel>Resources</SidebarGroupLabel>
          <SidebarMenu>
            {staticNavLinks.map((link) => {
              const isActive = pathname === link.path;
              return (
                <SidebarMenuItem key={link.path}>
                  <SidebarMenuButton render={<Link href={link.path}><link.icon /><span>{link.label}</span></Link>} isActive={isActive} tooltip={link.label} className={isActive ? "border-l-2 border-sidebar-primary rounded-l-none pl-[6px]" : ""} />
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            {authLoading || !user ? (
              <SidebarMenuButton
                size="lg"
                className="pointer-events-none"
              >
                <Skeleton className="size-8 shrink-0 rounded-lg" />
                <div className="grid flex-1 gap-1.5 text-left">
                  <Skeleton className="h-3.5 w-24" />
                  <Skeleton className="h-3 w-28" />
                </div>
              </SidebarMenuButton>
            ) : (
              <DropdownMenu>
                <DropdownMenuTrigger render={
                  <SidebarMenuButton
                    size="lg"
                    className="data-open:bg-sidebar-accent data-open:text-sidebar-accent-foreground"
                  >
                    <Avatar className="h-8 w-8 rounded-lg">
                      {user.avatar ? (
                        <AvatarImage className="rounded-lg" src={user.avatar} alt={user.name} />
                      ) : null}
                      <AvatarFallback className="rounded-lg bg-sidebar-primary text-sidebar-primary-foreground text-xs font-semibold">
                        {getInitials(user.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="grid flex-1 text-left text-sm leading-tight">
                      <span className="truncate font-semibold">{user.name}</span>
                      <span className="truncate text-xs">{user.email}</span>
                    </div>
                    <ChevronsUpDown className="ml-auto size-4" />
                  </SidebarMenuButton>
                } />
                <DropdownMenuContent
                  className="w-[--anchor-width] min-w-56 rounded-lg"
                  side="right"
                  align="end"
                  sideOffset={4}
                >
                  <DropdownMenuGroup>
                    <DropdownMenuItem>
                      <span>Profile</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem>
                      <span>Settings</span>
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem>
                    <span>Sign out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
