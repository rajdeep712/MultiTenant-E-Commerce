import { AnnouncementsPage } from "@/components/seller/dashboard/pages/announcements-page";
import { DashboardGate } from "@/components/seller/dashboard/pages/dashboard-gate";

export default function Page() {
  return (
    <DashboardGate>
      <AnnouncementsPage />
    </DashboardGate>
  );
}
