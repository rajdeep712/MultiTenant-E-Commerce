import { DashboardGate } from "@/components/seller/dashboard/pages/dashboard-gate";
import { DesignHomepagePage } from "@/components/seller/dashboard/pages/design-homepage-page";

export default function Page() {
  return (
    <DashboardGate>
      <DesignHomepagePage
        openEditor
        title="Theme"
        subtitle="Change the template and preset in the editor on the right."
      />
    </DashboardGate>
  );
}
