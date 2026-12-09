import type { Metadata } from "next";
import { Suspense } from "react";

import { CheckoutVerifyPage } from "@/components/checkout/checkout-verify-page";

export const metadata: Metadata = {
  title: "Verifying payment",
  description: "Confirming your Cashfree payment.",
};

export default function Page() {
  return (
    <Suspense fallback={null}>
      <CheckoutVerifyPage />
    </Suspense>
  );
}
