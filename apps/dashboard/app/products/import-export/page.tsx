import { DashboardGate } from "@/components/seller/dashboard/pages/dashboard-gate";
import { ImportExportPage } from "@/components/seller/dashboard/pages/import-export-page";

export default function Page() {
  return (
    <DashboardGate>
      <ImportExportPage />
    </DashboardGate>
  );
}
