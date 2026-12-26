"use client";

import { SWRConfig } from "swr";

const SWR_OPTIONS = {
  shouldRetryOnError: false,
  dedupingInterval: 5000,
  focusThrottleInterval: 30000,
};

export function SwrProvider({ children }: { children: React.ReactNode }) {
  return <SWRConfig value={SWR_OPTIONS}>{children}</SWRConfig>;
}
