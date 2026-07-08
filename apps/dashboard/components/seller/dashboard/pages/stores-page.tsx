import { DashboardGate } from "./dashboard-gate";
import { StoresContent } from "./stores-content";

export function StoresPage() {
  return (
    <DashboardGate>
      <StoresContent />
    </DashboardGate>
  );
}
