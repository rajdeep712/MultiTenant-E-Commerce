import { CouponsPage } from "@/components/seller/dashboard/pages/coupons-page";
import { DashboardGate } from "@/components/seller/dashboard/pages/dashboard-gate";

export default function Page() {
  return (
    <DashboardGate>
      <CouponsPage />
    </DashboardGate>
  );
}
