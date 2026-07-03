import ForgotPasswordForm from "@/components/auth/forgot-pass-form";
import { Metadata } from "next";


export const metadata: Metadata = {
  title: "Forgot Password | Marketly",
  description:
    "Forgot Password | Marketly",
  alternates: {
    canonical: "/forgot-password",
  },
  robots: {
    index: false,
    follow: true,
  },
};


export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />
}