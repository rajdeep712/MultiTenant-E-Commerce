import { DashboardGate } from "@/components/seller/dashboard/pages/dashboard-gate";
import { DesignHomepagePage } from "@/components/seller/dashboard/pages/design-homepage-page";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    edit?: string;
    template?: string;
    preset?: string;
  }>;
}) {
  const query = await searchParams;

  return (
    <DashboardGate>
      <DesignHomepagePage
        openEditor={query.edit === "1" || query.edit === "true"}
        template={
          typeof query.template === "string" ? query.template : undefined
        }
        preset={typeof query.preset === "string" ? query.preset : undefined}
      />
    </DashboardGate>
  );
}
