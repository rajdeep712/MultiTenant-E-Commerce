import { Suspense } from "react";
import type { Metadata } from "next";

import { AccountWishlistPage } from "@/components/account/account-wishlist-page";

export const metadata: Metadata = {
  title: "Wishlist",
  description: "Products you saved across Marketly.",
};

export default function Page() {
  return (
    <Suspense fallback={null}>
      <AccountWishlistPage />
    </Suspense>
  );
}
