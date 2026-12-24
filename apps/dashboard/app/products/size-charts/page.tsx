import { SizeChartsPage } from "@/components/seller/dashboard/pages/size-charts-page";
import { DashboardGate } from "@/components/seller/dashboard/pages/dashboard-gate";

export default function Page() {
  return (
    <DashboardGate>
      <SizeChartsPage />
    </DashboardGate>
  );
}
