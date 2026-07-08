import { DashboardGate } from "./dashboard-gate";
import { DashboardContent } from "./dashboard-content";

export function DashboardPageComponent() {
  return (
    <DashboardGate>
      <DashboardContent />
    </DashboardGate>
  );
}
