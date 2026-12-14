import { Suspense } from "react";
import type { Metadata } from "next";

import { AccountOrdersPage } from "@/components/account/account-orders-page";

export const metadata: Metadata = {
  title: "My Orders",
  description: "Track orders from every store in one place.",
};

export default function Page() {
  return (
    <Suspense fallback={null}>
      <AccountOrdersPage />
    </Suspense>
  );
}
