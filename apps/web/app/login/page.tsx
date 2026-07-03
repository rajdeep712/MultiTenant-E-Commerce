import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = {
  title: "Sign in | Marketly",
  description:
    "Sign in to your Marketly dashboard to manage products, track orders, and grow your store — with zero platform fees.",
  alternates: {
    canonical: "/login",
  },
  robots: {
    index: false,
    follow: true,
  },
};

export default function LoginPage() {
  return (
    <Suspense>
      <AuthForm initialMode="login" />
    </Suspense>
  );
}
