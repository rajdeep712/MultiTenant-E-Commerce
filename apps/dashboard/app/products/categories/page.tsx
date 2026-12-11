import { CategoriesPage } from "@/components/seller/dashboard/pages/categories-page";
import { DashboardGate } from "@/components/seller/dashboard/pages/dashboard-gate";

export default function Page() {
  return (
    <DashboardGate>
      <CategoriesPage />
    </DashboardGate>
  );
}
