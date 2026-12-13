import { DashboardGate } from "@/components/seller/dashboard/pages/dashboard-gate";
import { DesignTemplatesPage } from "@/components/seller/dashboard/pages/design-templates-page";

export default function Page() {
  return (
    <DashboardGate>
      <DesignTemplatesPage />
    </DashboardGate>
  );
}
