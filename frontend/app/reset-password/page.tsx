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
    <>
      <ResetPasswordForm />
    </>
  );
}
