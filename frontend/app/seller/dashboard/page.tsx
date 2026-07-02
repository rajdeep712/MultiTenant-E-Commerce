import { DashboardPageComponent } from "@/components/seller/dashboard/pages/dashboard-page";
import { Metadata } from "next";


export const metadata: Metadata = {
  title: "Dashboard | Marketly",
  description:
    "Sign in to your Marketly dashboard to manage products, track orders, and grow your store — with zero platform fees.",
  alternates: {
    canonical: "/seller/dashboard",
  },
  robots: {
    index: false,
    follow: true,
  },
};


export default function Page() {
  return <DashboardPageComponent />;
}
