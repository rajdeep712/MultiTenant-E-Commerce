import type { Metadata, Viewport } from "next";
import "./globals.css";
import { LenisProvider } from "@/components/providers/lenis-provider";
import { AuthProvider } from "@/components/providers/auth-provider";
import { WishlistProvider } from "@/components/providers/wishlist-provider";
import { CartProvider } from "@/components/providers/cart-provider";
import { Toaster } from "sonner";

const siteUrl = "https://marketly.shop";
const title = "Marketly - Free Multitenant eCommerce Platform";
const description =
  "Launch your own online store for free. Marketly powers thousands of independent shops on one platform — build, sell, and grow with zero fees.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: title,
    template: "%s | Marketly",
  },
  description,
  applicationName: "Marketly",
  generator: "Next.js",
  keywords: [
    "ecommerce platform",
    "free online store",
    "multitenant ecommerce",
    "online marketplace",
    "sell online",
    "storefront builder",
    "headless commerce",
    "Marketly",
  ],
  authors: [{ name: "Marketly" }],
  creator: "Marketly",
  publisher: "Marketly",
  category: "ecommerce",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    siteName: "Marketly",
    title,
    description,
    images: [
      {
        url: "/placeholder.jpg",
        width: 1200,
        height: 630,
        alt: "Marketly — the free multitenant eCommerce platform",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/placeholder.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#faf9f6",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link
          rel="preload"
          href="/fonts/Satoshi-Regular.woff"
          as="font"
          type="font/woff"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/fonts/Satoshi-Medium.woff"
          as="font"
          type="font/woff"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/fonts/Satoshi-Bold.woff"
          as="font"
          type="font/woff"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/fonts/JetBrainsMono-Variable.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body className="font-sans antialiased">
        <AuthProvider>
          <WishlistProvider>
            <CartProvider>
              <LenisProvider>{children}</LenisProvider>
            </CartProvider>
          </WishlistProvider>
        </AuthProvider>
        <Toaster
          theme="light"
          position="bottom-right"
          closeButton
          richColors // Ensures status icons (red for error, green for success) are vibrant
        />
      </body>
    </html>
  );
}
