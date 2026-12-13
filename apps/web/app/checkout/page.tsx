import type { Metadata } from "next";
import { Suspense } from "react";
import "leaflet/dist/leaflet.css";

import { CheckoutPage } from "@/components/checkout/checkout-page";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Review your cart, choose a delivery address, and continue.",
};

export default function CheckoutRoute() {
  return (
    <Suspense fallback={null}>
      <CheckoutPage />
    </Suspense>
  );
}
