import type { ReactNode } from "react";

import { AccountOrdersCacheProvider } from "@/components/account/account-orders-cache";

export default function AccountOrdersLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <AccountOrdersCacheProvider>{children}</AccountOrdersCacheProvider>
  );
}
