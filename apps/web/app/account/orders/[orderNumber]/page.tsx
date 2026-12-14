import { Suspense } from "react";
import type { Metadata } from "next";

import { AccountOrderDetailPage } from "@/components/account/account-order-detail-page";

export const metadata: Metadata = {
  title: "Order details",
  description:
    "See every item, the order timeline, the payment records and the refund status for this store order.",
};

export default function Page() {
  return (
    <Suspense fallback={null}>
      <AccountOrderDetailPage />
    </Suspense>
  );
}
