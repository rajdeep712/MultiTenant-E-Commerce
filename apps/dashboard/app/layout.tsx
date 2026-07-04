import type { Metadata } from "next";
import { Toaster } from "sonner";
import { AuthProvider } from "@/components/providers/auth-provider";
import { DashboardLayout } from "@/components/seller/dashboard/dashboard-layout";
import "./globals.css";

export const metadata: Metadata = {
  title: "Seller Dashboard",
  description: "Manage your store",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased">
        <AuthProvider>
          <DashboardLayout>{children}</DashboardLayout>
        </AuthProvider>
        <Toaster richColors position="top-right" />
      </body>
    </html>
  );
}
