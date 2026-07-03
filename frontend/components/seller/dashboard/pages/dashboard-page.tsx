"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  DollarSign, ShoppingCart, Package, Users, Eye, TrendingUp,
  Clock, AlertTriangle, Plus, Palette, ExternalLink, CheckCircle2,
} from "lucide-react";
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { StatsCard } from "@/components/seller/dashboard/stats-card";
import { LoadingSplash } from "@/components/seller/dashboard/loading-splash";
import { useAuthStore } from "@/stores/auth-store";
import { REVENUE_DATA, ORDERS_DATA, RECENT_ORDERS, ACTIVITIES } from "@/temp/seller-dashboard-data";

export function DashboardPageComponent() {
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const handleLoadingComplete = () => {
    const { user, isLoading } = useAuthStore.getState();

    if (isLoading) {
      setTimeout(handleLoadingComplete, 200);
      return;
    }

    if (user?.own_dashboard) {
      setLoading(false);
    } else {
      router.replace(user ? "/" : "/login");
    }
  };

  if (loading) {
    return <LoadingSplash onComplete={handleLoadingComplete} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground md:text-2xl">Welcome back, Jane 👋</h1>
          <p className="text-sm text-muted-foreground">Here's what's happening with your store today.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/seller/dashboard/products/new" className="flex items-center gap-1.5 rounded-full bg-foreground px-4 py-2 text-xs font-semibold text-background transition hover:opacity-90">
            <Plus className="h-3.5 w-3.5" /> Add Product
          </Link>
          <Link href="/seller/dashboard/storefront" className="flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-xs font-medium text-foreground transition hover:bg-muted">
            <ExternalLink className="h-3.5 w-3.5" /> View Store
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard label="Total Revenue" value="₹89,400" change="+12.5%" icon={DollarSign} />
        <StatsCard label="Orders" value="156" change="+8.2%" icon={ShoppingCart} />
        <StatsCard label="Visitors" value="2,340" change="+23%" icon={Eye} />
        <StatsCard label="Conversion" value="4.2%" change="-0.3%" changeType="down" icon={TrendingUp} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <Card className="border-border shadow-sm">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold text-foreground">Revenue Trend</CardTitle>
              <Badge variant="secondary" className="text-[10px]">This Year</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={REVENUE_DATA}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 12, border: "1px solid var(--border)", boxShadow: "0 4px 12px rgba(0,0,0,0.05)", background: "var(--card)" }} />
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <Area type="monotone" dataKey="revenue" stroke="var(--chart-1)" strokeWidth={2} fill="url(#revGrad)" dot={{ r: 3, fill: "var(--chart-1)", strokeWidth: 0 }} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold text-foreground">Orders This Week</CardTitle>
              <Badge variant="secondary" className="text-[10px]">+18%</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={ORDERS_DATA} barSize={28}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 12, border: "1px solid var(--border)", background: "var(--card)" }} />
                <Bar dataKey="orders" fill="var(--chart-1)" radius={[6, 6, 0, 0]} opacity={0.8} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1fr_1fr]">
        <Card className="border-border shadow-sm lg:col-span-2">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold text-foreground">Recent Orders</CardTitle>
              <Link href="/seller/dashboard/orders" className="text-[11px] font-medium text-foreground hover:underline">View all</Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {RECENT_ORDERS.map((o) => (
                <div key={o.id} className="flex items-center justify-between py-1">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted text-[10px] font-bold text-foreground">
                      {o.customer.charAt(0)}
                    </div>
                    <div>
                      <p className="text-xs font-medium text-foreground">{o.customer}</p>
                      <p className="text-[10px] text-muted-foreground">{o.id} · {o.time}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-semibold text-foreground">{o.amount}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                      o.status === "Delivered" ? "bg-accent text-accent-foreground" :
                      o.status === "Shipped" ? "bg-muted text-foreground" :
                      o.status === "Processing" ? "bg-muted text-foreground" :
                      "bg-muted text-muted-foreground"
                    }`}>{o.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card className="border-border shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold text-foreground">Store Health</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-2xl font-bold text-foreground">78%</span>
                <Badge variant="secondary" className="text-[10px]">Good</Badge>
              </div>
              <Progress value={78} className="h-2" />
              <div className="space-y-2">
                <HealthItem done label="Products added" />
                <HealthItem done label="Store verified" />
                <HealthItem done label="Store customized" />
                <HealthItem label="Complete 10 orders" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-border shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold text-foreground">Activity</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {ACTIVITIES.map((a, i) => (
                <div key={i} className="flex gap-2.5">
                  <div className={`mt-0.5 h-2 w-2 flex-shrink-0 rounded-full ${
                    a.type === "alert" ? "bg-destructive" :
                    a.type === "payout" ? "bg-foreground" :
                    "bg-foreground"
                  }`} />
                  <div>
                    <p className="text-xs text-foreground">{a.text}</p>
                    <p className="text-[10px] text-muted-foreground">{a.time}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function HealthItem({ label, done }: { label: string; done?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <CheckCircle2 className={`h-3.5 w-3.5 ${done ? "text-foreground" : "text-border"}`} />
      <span className={`text-xs ${done ? "text-foreground" : "text-muted-foreground"}`}>{label}</span>
    </div>
  );
}
