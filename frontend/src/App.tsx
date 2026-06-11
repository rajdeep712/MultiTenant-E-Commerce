import { Route, Routes } from "react-router-dom";

import RootLayout from "@/components/layout/RootLayout";
import NotFound from "@/components/NotFound";
import AccountPage from "@/pages/AccountPage";
import HomePage from "@/pages/HomePage";
import ProductDetailPage from "@/pages/ProductDetailPage";
import ProductsPage from "@/pages/ProductsPage";

// Seller onboarding
import RegisterPage from "@/pages/seller/RegisterPage";
import VerifyPage from "@/pages/seller/VerifyPage";
import BusinessInfoPage from "@/pages/seller/BusinessInfoPage";
import VerificationPage from "@/pages/seller/VerificationPage";
import SetupPage from "@/pages/seller/SetupPage";
import CustomizePage from "@/pages/seller/CustomizePage";
import CompletedPage from "@/pages/seller/CompletedPage";

// Seller dashboard
import DashboardLayout from "@/components/seller/dashboard/DashboardLayout";
import DashboardPage from "@/pages/seller/DashboardPage";
import SellerProductsPage from "@/pages/seller/ProductsPage";
import ProductCreatePage from "@/pages/seller/ProductCreatePage";
import OrdersPage from "@/pages/seller/OrdersPage";
import SettingsPage from "@/pages/seller/SettingsPage";
import PlaceholderPage from "@/pages/seller/PlaceholderPage";

export default function App() {
  return (
    <Routes>
      {/* Storefront */}
      <Route element={<RootLayout />}>
        <Route index element={<HomePage />} />
        <Route path="products" element={<ProductsPage />} />
        <Route path="products/:productId" element={<ProductDetailPage />} />
        <Route path="account" element={<AccountPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      {/* Seller onboarding — standalone layout */}
      <Route path="seller/register" element={<RegisterPage />} />
      <Route path="seller/verify" element={<VerifyPage />} />
      <Route path="seller/business-info" element={<BusinessInfoPage />} />
      <Route path="seller/verification" element={<VerificationPage />} />
      <Route path="seller/setup" element={<SetupPage />} />
      <Route path="seller/customize" element={<CustomizePage />} />
      <Route path="seller/completed" element={<CompletedPage />} />

      {/* Seller dashboard — shared layout with sidebar */}
      <Route path="seller" element={<DashboardLayout />}>
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="products" element={<SellerProductsPage />} />
        <Route path="products/new" element={<ProductCreatePage />} />
        <Route path="products/:id/edit" element={<ProductCreatePage />} />
        <Route path="orders" element={<OrdersPage />} />
        <Route path="orders/:id" element={<PlaceholderPage />} />
        <Route path="customers" element={<PlaceholderPage />} />
        <Route path="inventory" element={<PlaceholderPage />} />
        <Route path="storefront" element={<PlaceholderPage />} />
        <Route path="analytics" element={<PlaceholderPage />} />
        <Route path="marketing" element={<PlaceholderPage />} />
        <Route path="reviews" element={<PlaceholderPage />} />
        <Route path="payouts" element={<PlaceholderPage />} />
        <Route path="shipping" element={<PlaceholderPage />} />
        <Route path="messages" element={<PlaceholderPage />} />
        <Route path="reports" element={<PlaceholderPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="support" element={<PlaceholderPage />} />
      </Route>
    </Routes>
  );
}
