import { DashboardGate } from "@/components/seller/dashboard/pages/dashboard-gate";
import { InventoryPage } from "@/components/seller/dashboard/pages/inventory-page";

export default function Page() {
  return (
    <DashboardGate>
      <InventoryPage />
    </DashboardGate>
  );
}
