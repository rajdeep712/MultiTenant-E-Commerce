import { DashboardGate } from "@/components/seller/dashboard/pages/dashboard-gate";
import { DesignHomepagePage } from "@/components/seller/dashboard/pages/design-homepage-page";

export default function Page() {
  return (
    <DashboardGate>
      <DesignHomepagePage
        title="Storefront preview"
        subtitle="This is your live storefront. Click Edit homepage to change it here."
      />
    </DashboardGate>
  );
}
