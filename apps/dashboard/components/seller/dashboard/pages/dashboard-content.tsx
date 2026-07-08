import { WelcomeHeader } from "./welcome-header";
import { StatsCardsGrid } from "./stats-cards-grid";
import { RevenueTrendChart } from "./revenue-trend-chart";
import { OrdersWeekChart } from "./orders-week-chart";
import { RecentOrdersCard } from "./recent-orders-card";
import { StoreHealthCard } from "./store-health-card";
import { ActivityCard } from "./activity-card";

export function DashboardContent() {
  return (
    <div className="space-y-6">
      <WelcomeHeader />

      <StatsCardsGrid />

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <RevenueTrendChart />
        <OrdersWeekChart />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1fr_1fr]">
        <RecentOrdersCard />
        <div className="space-y-4">
          <StoreHealthCard />
          <ActivityCard />
        </div>
      </div>
    </div>
  );
}
