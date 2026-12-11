import { BrandsPage } from "@/components/seller/dashboard/pages/brands-page";
import { DashboardGate } from "@/components/seller/dashboard/pages/dashboard-gate";

export default function Page() {
  return (
    <DashboardGate>
      <BrandsPage />
    </DashboardGate>
  );
}
