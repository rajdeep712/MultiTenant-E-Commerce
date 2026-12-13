import { DashboardGate } from "@/components/seller/dashboard/pages/dashboard-gate";
import { DesignHomepagePage } from "@/components/seller/dashboard/pages/design-homepage-page";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    template?: string;
    preset?: string;
  }>;
}) {
  const query = await searchParams;

  return (
    <DashboardGate>
      <DesignHomepagePage
        openEditor
        template={
          typeof query.template === "string" ? query.template : undefined
        }
        preset={typeof query.preset === "string" ? query.preset : undefined}
        title="Redesign"
        subtitle="Edit your homepage sections, colors and content in the store editor."
      />
    </DashboardGate>
  );
}
