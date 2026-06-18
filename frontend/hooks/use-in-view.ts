"use client";

import { useEffect, useRef, useState } from "react";

interface UseInViewOptions {
  /** Visibility ratio that triggers the callback. Defaults to 0.1. */
  threshold?: number | number[];
  /** Margin around the root, e.g. "0px 0px -100px 0px". */
  rootMargin?: string;
  /** When true (default), stays in view after the first intersection. */
  once?: boolean;
}

/**
 * Observes when an element enters the viewport.
 *
 * Replaces the scroll-reveal IntersectionObserver boilerplate that was
 * duplicated across landing sections.
 *
 * @example
 * const { ref, isInView } = useInView<HTMLElement>({ threshold: 0.1 });
 * return <section ref={ref} className={isInView ? "opacity-100" : "opacity-0"} />;
 */
export function useInView<T extends Element = HTMLElement>(
  options: UseInViewOptions = {}
) {
  const { threshold = 0.1, rootMargin, once = true } = options;
  const ref = useRef<T>(null);
  const [isInView, setIsInView] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true);
          if (once) observer.disconnect();
        } else if (!once) {
          setIsInView(false);
        }
      },
      { threshold, rootMargin }
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [threshold, rootMargin, once]);

  return { ref, isInView };
}
