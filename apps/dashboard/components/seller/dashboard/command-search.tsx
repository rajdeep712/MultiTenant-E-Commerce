"use client";

import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ClipboardList,
  FileText,
  Loader2,
  Package,
  Search,
  Sparkles,
  User,
  type LucideIcon,
} from "lucide-react";
import {
  Command,
  CommandDialog,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { useDashboard } from "@/stores/dashboard-store";
import {
  collapsibleNavGroups,
  simpleNavItems,
  staticNavLinks,
} from "./nav-data";

type SearchResultType = "page" | "product" | "order" | "customer";

interface DashboardSearchResult {
  type: SearchResultType;
  id: string;
  title: string;
  subtitle: string;
  path: string;
  score: number;
}

interface NavPage {
  id: string;
  title: string;
  path: string;
  group: string;
}

interface PageSearchPayload {
  shouldSearchEntities: boolean;
  results: DashboardSearchResult[];
}

const MIN_QUERY_LENGTH = 3;
const MAX_RESULTS = 5;
const MIN_PAGE_RESULTS = 2;
const MAX_ENTITY_RESULTS = 3;
const SEARCH_DEBOUNCE_MS = 180;
const PLACEHOLDER_ROTATION_MS = 3200;
const DEFAULT_API_URL = "https://marketly.local/api";

const ROTATING_PLACEHOLDERS = [
  "Search pages, products, orders, customers...",
  "Where can I find sales analysis?",
  "How do I add a size chart?",
  "Find an order by number or customer",
] as const;

const NAV_PAGES: NavPage[] = [
  ...simpleNavItems.map((item) => ({
    id: `nav:${item.path}`,
    title: item.label,
    path: item.path,
    group: "Dashboard",
  })),
  ...collapsibleNavGroups.flatMap((section) =>
    section.items.map((item) => ({
      id: `nav:${item.path}`,
      title: item.label,
      path: item.path,
      group: section.label,
    })),
  ),
  ...staticNavLinks.map((item) => ({
    id: `nav:${item.path}`,
    title: item.label,
    path: item.path,
    group: "Support",
  })),
];

const DEFAULT_QUICK_PATHS = [
  "/",
  "/orders",
  "/products",
  "/customers",
  "/analytics",
];

const DEFAULT_QUICK_PAGES = DEFAULT_QUICK_PATHS.flatMap((path) => {
  const page = NAV_PAGES.find((item) => item.path === path);
  return page ? [page] : [];
});

const toNavResult = (
  page: NavPage,
  score: number,
): DashboardSearchResult => ({
  type: "page",
  id: page.id,
  title: page.title,
  subtitle: page.group,
  path: page.path,
  score,
});

const GROUP_CONFIG: Array<{
  type: SearchResultType;
  heading: string;
  badge: string;
  icon: LucideIcon;
}> = [
  { type: "page", heading: "Pages", badge: "Page", icon: FileText },
  { type: "product", heading: "Products", badge: "Product", icon: Package },
  { type: "order", heading: "Orders", badge: "Order", icon: ClipboardList },
  { type: "customer", heading: "Customers", badge: "Customer", icon: User },
];

const isSearchResultType = (value: unknown): value is SearchResultType =>
  value === "page" ||
  value === "product" ||
  value === "order" ||
  value === "customer";

const toSearchResults = (value: unknown): DashboardSearchResult[] => {
  if (!Array.isArray(value)) return [];
  return value.flatMap((raw) => {
    if (!raw || typeof raw !== "object") return [];
    const item = raw as Record<string, unknown>;
    if (
      !isSearchResultType(item.type) ||
      typeof item.id !== "string" ||
      typeof item.title !== "string" ||
      typeof item.path !== "string"
    ) {
      return [];
    }
    const score = Number(item.score);
    return [
      {
        type: item.type,
        id: item.id,
        title: item.title,
        subtitle: typeof item.subtitle === "string" ? item.subtitle : "",
        path: item.path,
        score: Number.isFinite(score) ? score : 0,
      },
    ];
  });
};

const getPayloadSource = (payload: unknown): Record<string, unknown> | null => {
  if (!payload || typeof payload !== "object") return null;
  const record = payload as Record<string, unknown>;
  return record.data && typeof record.data === "object"
    ? (record.data as Record<string, unknown>)
    : record;
};

const parseSearchResults = (payload: unknown): DashboardSearchResult[] => {
  const source = getPayloadSource(payload);
  if (!source) return [];
  return toSearchResults(
    Array.isArray(source.results)
      ? source.results
      : source.data && typeof source.data === "object"
        ? (source.data as Record<string, unknown>).results
        : [],
  );
};

const parsePageSearchPayload = (payload: unknown): PageSearchPayload => {
  const source = getPayloadSource(payload);
  return {
    shouldSearchEntities: source?.shouldSearchEntities === true,
    results: parseSearchResults(payload),
  };
};

const combineResults = (
  pages: DashboardSearchResult[],
  entities: DashboardSearchResult[],
): DashboardSearchResult[] => {
  const sortedPages = [...pages].sort(
    (left, right) => right.score - left.score,
  );
  const sortedEntities = [...entities].sort(
    (left, right) => right.score - left.score,
  );
  const entityTake = Math.min(MAX_ENTITY_RESULTS, sortedEntities.length);
  const pageTarget = Math.max(
    MIN_PAGE_RESULTS,
    MAX_RESULTS - entityTake,
  );
  const selectedPages = sortedPages.slice(0, pageTarget);
  const remainingSlots = Math.max(0, MAX_RESULTS - selectedPages.length);
  const selectedEntities = sortedEntities.slice(
    0,
    Math.min(entityTake, remainingSlots),
  );

  return [...selectedPages, ...selectedEntities].sort(
    (left, right) => right.score - left.score,
  );
};

const fetchSearchJson = async (
  path: string,
  query: string,
  storeId: string | null,
  signal: AbortSignal,
): Promise<unknown> => {
  const baseUrl = (
    process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_URL
  ).replace(/\/+$/, "");
  const headers: Record<string, string> = {};
  if (storeId) headers["x-store-id"] = storeId;
  const response = await fetch(
    `${baseUrl}${path}?q=${encodeURIComponent(query)}`,
    {
      method: "GET",
      credentials: "include",
      cache: "no-store",
      headers,
      signal,
    },
  );
  if (!response.ok) {
    throw new Error(
      response.status === 401
        ? "Please sign in again to search."
        : "Search is unavailable right now. Please try again.",
    );
  }
  return response.json() as Promise<unknown>;
};

function RotatingSearchPlaceholder() {
  const [index, setIndex] = useState(0);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % ROTATING_PLACEHOLDERS.length);
    }, PLACEHOLDER_ROTATION_MS);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <span className="relative block h-5 w-full overflow-hidden">
      <AnimatePresence initial={false}>
        <motion.span
          key={index}
          initial={
            shouldReduceMotion
              ? { opacity: 0 }
              : { y: "110%", opacity: 0 }
          }
          animate={
            shouldReduceMotion
              ? { opacity: 1 }
              : { y: "0%", opacity: 1 }
          }
          exit={
            shouldReduceMotion
              ? { opacity: 0 }
              : { y: "-110%", opacity: 0 }
          }
          transition={
            shouldReduceMotion
              ? { duration: 0 }
              : { duration: 0.32, ease: "easeOut" }
          }
          className="absolute inset-0 block truncate leading-5"
        >
          {ROTATING_PLACEHOLDERS[index]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export function DashboardCommandSearch() {
  const router = useRouter();
  const activeStore = useDashboard((state) => state.activeStore);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [pageResults, setPageResults] = useState<DashboardSearchResult[]>([]);
  const [entityResults, setEntityResults] = useState<DashboardSearchResult[]>(
    [],
  );
  const [pageLoading, setPageLoading] = useState(false);
  const [entityLoading, setEntityLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [entityError, setEntityError] = useState<string | null>(null);

  const handleOpenChange = useCallback((nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      setQuery("");
      setPageResults([]);
      setEntityResults([]);
      setPageLoading(false);
      setEntityLoading(false);
      setError(null);
      setEntityError(null);
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        handleOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleOpenChange, open]);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (trimmed.length < MIN_QUERY_LENGTH) {
      setPageResults([]);
      setEntityResults([]);
      setPageLoading(false);
      setEntityLoading(false);
      setError(null);
      setEntityError(null);
      return;
    }

    const controller = new AbortController();
    setPageLoading(true);
    setEntityLoading(false);
    setError(null);
    setEntityError(null);

    const timer = window.setTimeout(() => {
      const run = async () => {
        let pagePayload: PageSearchPayload;
        try {
          const payload = await fetchSearchJson(
            "/dashboard/search/pages",
            trimmed,
            activeStore ?? null,
            controller.signal,
          );
          if (controller.signal.aborted) return;
          pagePayload = parsePageSearchPayload(payload);
        } catch (pageError) {
          if (controller.signal.aborted) return;
          setPageResults([]);
          setEntityResults([]);
          setPageLoading(false);
          setEntityLoading(false);
          setError(
            pageError instanceof Error
              ? pageError.message
              : "Search is unavailable right now. Please try again.",
          );
          return;
        }

        setPageResults(pagePayload.results);
        setEntityResults([]);
        setPageLoading(false);

        if (!pagePayload.shouldSearchEntities) return;

        setEntityLoading(true);
        try {
          const payload = await fetchSearchJson(
            "/dashboard/search/entities",
            trimmed,
            activeStore ?? null,
            controller.signal,
          );
          if (controller.signal.aborted) return;
          setEntityResults(parseSearchResults(payload));
          setEntityLoading(false);
        } catch (entityFetchError) {
          if (controller.signal.aborted) return;
          setEntityResults([]);
          setEntityError(
            entityFetchError instanceof Error &&
              entityFetchError.message ===
                "Please sign in again to search."
              ? entityFetchError.message
              : "Products, orders, and customers couldn't be loaded right now.",
          );
          setEntityLoading(false);
        }
      };
      void run();
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [activeStore, open, query]);

  const trimmedQuery = query.trim();

  const displayedResults = useMemo(() => {
    if (trimmedQuery.length === 0) {
      return DEFAULT_QUICK_PAGES.map((page, index) =>
        toNavResult(page, 1 - index * 0.01),
      );
    }
    if (trimmedQuery.length < MIN_QUERY_LENGTH) return [];
    return combineResults(pageResults, entityResults);
  }, [entityResults, pageResults, trimmedQuery]);

  const visibleGroups = GROUP_CONFIG.map((group) => ({
    ...group,
    items: displayedResults.filter((item) => item.type === group.type),
  })).filter((group) => group.items.length > 0);

  const hasResults = displayedResults.length > 0;
  const isSearching = pageLoading || entityLoading;
  const showMinLengthHint =
    trimmedQuery.length > 0 && trimmedQuery.length < MIN_QUERY_LENGTH;
  const loadingMessage = pageLoading
    ? "Searching pages..."
    : "Searching products, orders, and customers...";
  const emptyError = error ?? entityError;

  const handleSelect = (item: DashboardSearchResult) => {
    handleOpenChange(false);
    router.push(item.path);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => handleOpenChange(true)}
        aria-label="Search dashboard pages, orders, products and customers"
        className="hidden h-8 items-center gap-2 rounded-full border border-border bg-muted px-3 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground md:flex"
      >
        <Search className="h-3.5 w-3.5 shrink-0" />
        <span>Search...</span>
        <kbd className="ml-1 rounded border border-border bg-background px-1.5 py-0.5 font-sans text-[10px] font-medium text-muted-foreground">
          ⌘K
        </kbd>
      </button>

      <CommandDialog
        open={open}
        onOpenChange={handleOpenChange}
        title="Dashboard Search"
        description="Search dashboard pages, orders, products and customers"
        className="top-[12%] translate-y-0 sm:max-w-2xl"
      >
        <Command shouldFilter={false}>
          <CommandInput
            value={query}
            onValueChange={setQuery}
            placeholder=" "
            autoFocus
            aria-label="Search dashboard pages, products, orders, and customers"
            wrapperClassName="p-2.5 pb-2"
            inputGroupClassName="h-12! rounded-xl! border-border bg-background shadow-sm! focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 dark:bg-background *:data-[slot=input-group-addon]:px-3!"
            className="h-full bg-transparent px-0 text-base outline-hidden placeholder:text-transparent md:text-[15px]"
            overlay={
              query.length === 0 ? <RotatingSearchPlaceholder /> : undefined
            }
            endAddon={
              <span
                title="AI-powered semantic search"
                className="inline-flex shrink-0 select-none items-center gap-1 rounded-full border border-border bg-muted px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground"
              >
                <Sparkles className="h-3 w-3" />
                AI search
              </span>
            }
          />

          <CommandList className="max-h-[min(56vh,420px)]">
            {showMinLengthHint ? (
              <div className="flex flex-col items-center gap-1 px-4 py-10 text-center">
                <p className="text-sm font-medium text-foreground">
                  Keep typing to search
                </p>
                <p className="text-xs text-muted-foreground">
                  Enter at least {MIN_QUERY_LENGTH} characters to search pages,
                  products, orders, and customers.
                </p>
              </div>
            ) : isSearching && !hasResults ? (
              <div
                role="status"
                aria-live="polite"
                className="flex flex-col items-center justify-center gap-2 px-4 py-10 text-center text-sm text-muted-foreground"
              >
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>{loadingMessage}</span>
              </div>
            ) : !hasResults && emptyError ? (
              <div
                role="alert"
                className="flex flex-col items-center gap-2 px-4 py-10 text-center"
              >
                <AlertCircle className="h-5 w-5 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">{emptyError}</p>
              </div>
            ) : !hasResults &&
              !isSearching &&
              trimmedQuery.length >= MIN_QUERY_LENGTH ? (
              <div className="flex flex-col items-center gap-1 px-4 py-10 text-center">
                <p className="text-sm font-medium text-foreground">
                  No results found
                </p>
                <p className="text-xs text-muted-foreground">
                  Try a page name, order number, product, or customer.
                </p>
              </div>
            ) : null}

            {visibleGroups.map((group, groupIndex) => {
              const Icon = group.icon;
              return (
                <Fragment key={group.type}>
                  {groupIndex > 0 ? <CommandSeparator /> : null}
                  <CommandGroup
                    heading={
                      group.type === "page" && trimmedQuery.length === 0
                        ? "Quick links"
                        : group.heading
                    }
                  >
                    {group.items.map((item) => (
                      <CommandItem
                        key={`${item.type}:${item.id}:${item.path}`}
                        value={`${item.type}:${item.id}:${item.title}`}
                        onSelect={() => handleSelect(item)}
                        className="cursor-pointer items-start gap-3 rounded-lg px-3 py-2.5"
                      >
                        <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                        <div className="min-w-0 flex-1">
                          <div className="flex min-w-0 items-center gap-2">
                            <span className="truncate text-sm font-medium text-foreground">
                              {item.title}
                            </span>
                            <span className="shrink-0 rounded-md border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                              {group.badge}
                            </span>
                          </div>
                          {item.subtitle ? (
                            <p className="truncate text-xs text-muted-foreground">
                              {item.subtitle}
                            </p>
                          ) : null}
                        </div>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </Fragment>
              );
            })}
          </CommandList>

          {hasResults && isSearching ? (
            <div
              role="status"
              aria-live="polite"
              className="mx-1 mt-1 flex items-center gap-2 border-t border-border px-3 py-2 text-xs text-muted-foreground"
            >
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>{loadingMessage}</span>
            </div>
          ) : hasResults && entityError ? (
            <div
              role="status"
              className="mx-1 mt-1 flex items-center gap-2 border-t border-border px-3 py-2 text-xs text-muted-foreground"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{entityError}</span>
            </div>
          ) : null}
        </Command>
      </CommandDialog>
    </>
  );
}
