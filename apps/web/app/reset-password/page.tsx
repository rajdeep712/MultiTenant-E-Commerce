import { Suspense } from "react";
import ResetPasswordForm from "@/components/auth/reset-pass-form";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Reset password | Marketly",
  description:
    "Reset password | Marketly",
  alternates: {
    canonical: "/reset-password",
  },
  robots: {
    index: false,
    follow: true,
  },
};


export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-gray-500">Loading...</div>}>
      <ResetPasswordForm />
    </Suspense>
  );
}
