import StoreSetupPage from "@/components/seller/store-setup/store-setup-page";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Store set up | Marketly",
  description:
    "Set up your store on Marketly to sell products online.",
  alternates: {
    canonical: "/seller/store-setup",
  },
  robots: {
    index: false,
    follow: true,
  },
};


export default function StoreSetupRoute() {
  return <StoreSetupPage />;
}
