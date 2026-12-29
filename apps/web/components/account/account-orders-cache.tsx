"use client";

import {
  createContext,
  useContext,
  useMemo,
  useRef,
  type ReactNode,
} from "react";

type OrdersCacheStore = {
  get: () => unknown;
  set: (value: unknown) => void;
  clear: () => void;
};

const AccountOrdersCacheContext = createContext<OrdersCacheStore | null>(null);

export function AccountOrdersCacheProvider({
  children,
}: {
  children: ReactNode;
}) {
  const snapshotRef = useRef<unknown>(null);
  const storeRef = useRef<OrdersCacheStore>({
    get: () => snapshotRef.current,
    set: (value) => {
      snapshotRef.current = value;
    },
    clear: () => {
      snapshotRef.current = null;
    },
  });

  return (
    <AccountOrdersCacheContext.Provider value={storeRef.current}>
      {children}
    </AccountOrdersCacheContext.Provider>
  );
}

export function useAccountOrdersCache<T = unknown>() {
  const store = useContext(AccountOrdersCacheContext);
  if (!store) {
    throw new Error(
      "useAccountOrdersCache must be used within AccountOrdersCacheProvider",
    );
  }

  return useMemo(
    () => ({
      get: () => store.get() as T | null,
      set: (value: T) => store.set(value),
      clear: () => store.clear(),
    }),
    [store],
  );
}
