import { DashboardGate } from "./dashboard-gate";
import { ProductsContent } from "./products-content";

export function ProductsPage() {
  return (
    <DashboardGate>
      <ProductsContent />
    </DashboardGate>
  );
}
