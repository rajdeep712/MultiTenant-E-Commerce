import { DiscountsPage } from "@/components/seller/dashboard/pages/discounts-page";
import { DashboardGate } from "@/components/seller/dashboard/pages/dashboard-gate";

export default function Page() {
  return (
    <DashboardGate>
      <DiscountsPage />
    </DashboardGate>
  );
}
