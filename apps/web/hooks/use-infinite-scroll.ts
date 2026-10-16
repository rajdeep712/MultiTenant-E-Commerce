"use client";

import { useEffect, useRef } from "react";

interface Options {
  /** When false, the sentinel is not observed. Defaults to true. */
  enabled?: boolean;
  /** Margin around the root that triggers loading early. Defaults to "600px". */
  rootMargin?: string;
}

/**
 * Observes a sentinel element and calls `onLoadMore` whenever it scrolls into
 * view. The latest callback is kept in a ref so the observer is not recreated
 * on every render.
 */
export function useInfiniteScroll<T extends Element = HTMLDivElement>(
  onLoadMore: () => void,
  { enabled = true, rootMargin = "600px" }: Options = {},
) {
  const ref = useRef<T>(null);
  const callbackRef = useRef(onLoadMore);
  callbackRef.current = onLoadMore;

  useEffect(() => {
    const element = ref.current;
    if (!element || !enabled) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) callbackRef.current();
      },
      { rootMargin },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [enabled, rootMargin]);

  return ref;
}
