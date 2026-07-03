'use client';

import { createContext, useContext, useState, ReactNode } from 'react';

interface ActiveEdit {
  nodeId: string;
  propKey: string;
}

interface ActiveEditContextValue {
  active: ActiveEdit | null;
  setActive: (v: ActiveEdit | null) => void;
}

const ActiveEditContext = createContext<ActiveEditContextValue>({
  active: null,
  setActive: () => {},
});

export function ActiveEditProvider({ children }: { children: ReactNode }) {
  const [active, setActive] = useState<ActiveEdit | null>(null);
  return (
    <ActiveEditContext.Provider value={{ active, setActive }}>
      {children}
    </ActiveEditContext.Provider>
  );
}

export function useActiveEdit() {
  return useContext(ActiveEditContext);
}
