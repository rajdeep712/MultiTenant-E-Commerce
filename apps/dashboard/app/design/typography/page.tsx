import { DashboardGate } from "@/components/seller/dashboard/pages/dashboard-gate";
import { DesignHomepagePage } from "@/components/seller/dashboard/pages/design-homepage-page";

export default function Page() {
  return (
    <DashboardGate>
      <DesignHomepagePage
        openEditor
        title="Typography"
        subtitle="Edit text and type styles in the store editor on the right."
      />
    </DashboardGate>
  );
}
