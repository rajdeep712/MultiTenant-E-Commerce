import { SellerOnboardingPage } from "@/components/seller/onboarding/onboarding-page";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Seller Onboarding",
  description: "Complete your seller onboarding to start selling on Marketly.",
  robots: { index: false, follow: true },
};

export default function Page() {
  return <SellerOnboardingPage />;
}
