"use client";

import { useState } from "react";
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
import { REVENUE_DATA, ORDERS_DATA, RECENT_ORDERS, ACTIVITIES } from "@/temp/seller-dashboard-data";

export function DashboardPageComponent() {
  const [loading, setLoading] = useState(true);

  if (loading) {
    return <LoadingSplash onComplete={() => setLoading(false)} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#043b3b] md:text-2xl">Welcome back, Jane 👋</h1>
          <p className="text-sm text-[#6d9d87]">Here's what's happening with your store today.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/seller/dashboard/products/new" className="flex items-center gap-1.5 rounded-full bg-[#2dc088] px-4 py-2 text-xs font-semibold text-[#043b3b] transition hover:bg-[#24a375]">
            <Plus className="h-3.5 w-3.5" /> Add Product
          </Link>
          <Link href="/seller/dashboard/storefront" className="flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-xs font-medium text-[#224c44] transition hover:bg-[#f0f7f0]">
            <ExternalLink className="h-3.5 w-3.5" /> View Store
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard label="Total Revenue" value="₹89,400" change="+12.5%" icon={DollarSign} />
        <StatsCard label="Orders" value="156" change="+8.2%" icon={ShoppingCart} iconBg="bg-blue-50" />
        <StatsCard label="Visitors" value="2,340" change="+23%" icon={Eye} iconBg="bg-amber-50" />
        <StatsCard label="Conversion" value="4.2%" change="-0.3%" changeType="down" icon={TrendingUp} iconBg="bg-[#d1afa2]/30" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <Card className="border-border shadow-sm">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold text-[#043b3b]">Revenue Trend</CardTitle>
              <Badge variant="secondary" className="text-[10px] bg-[#ccfbc3] text-[#043b3b]">This Year</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={REVENUE_DATA}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e0ebe4" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 10, fill: "#6d9d87" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: "#6d9d87" }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 12, border: "1px solid #e0ebe4", boxShadow: "0 4px 12px rgba(0,0,0,0.05)" }} />
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2dc088" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#2dc088" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <Area type="monotone" dataKey="revenue" stroke="#2dc088" strokeWidth={2} fill="url(#revGrad)" dot={{ r: 3, fill: "#2dc088", strokeWidth: 0 }} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold text-[#043b3b]">Orders This Week</CardTitle>
              <Badge variant="secondary" className="text-[10px] bg-[#ccfbc3] text-[#043b3b]">+18%</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={ORDERS_DATA} barSize={28}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e0ebe4" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 10, fill: "#6d9d87" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: "#6d9d87" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 12, border: "1px solid #e0ebe4" }} />
                <Bar dataKey="orders" fill="#2dc088" radius={[6, 6, 0, 0]} opacity={0.85} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1fr_1fr]">
        <Card className="border-border shadow-sm lg:col-span-2">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold text-[#043b3b]">Recent Orders</CardTitle>
              <Link href="/seller/dashboard/orders" className="text-[11px] font-medium text-[#2dc088] hover:underline">View all</Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {RECENT_ORDERS.map((o) => (
                <div key={o.id} className="flex items-center justify-between py-1">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#f0f7f0] text-[10px] font-bold text-[#043b3b]">
                      {o.customer.charAt(0)}
                    </div>
                    <div>
                      <p className="text-xs font-medium text-[#043b3b]">{o.customer}</p>
                      <p className="text-[10px] text-[#6d9d87]">{o.id} · {o.time}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-semibold text-[#043b3b]">{o.amount}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${o.status === "Delivered" ? "bg-[#ccfbc3] text-[#043b3b]" :
                        o.status === "Shipped" ? "bg-blue-50 text-blue-700" :
                          o.status === "Processing" ? "bg-amber-50 text-amber-700" :
                            "bg-gray-100 text-gray-600"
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
              <CardTitle className="text-sm font-semibold text-[#043b3b]">Store Health</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-2xl font-bold text-[#043b3b]">78%</span>
                <Badge className="bg-[#ccfbc3] text-[#043b3b] text-[10px]">Good</Badge>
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
              <CardTitle className="text-sm font-semibold text-[#043b3b]">Activity</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {ACTIVITIES.map((a, i) => (
                <div key={i} className="flex gap-2.5">
                  <div className={`mt-0.5 h-2 w-2 flex-shrink-0 rounded-full ${a.type === "alert" ? "bg-amber-400" : a.type === "payout" ? "bg-[#2dc088]" : "bg-[#043b3b]"
                    }`} />
                  <div>
                    <p className="text-xs text-[#224c44]">{a.text}</p>
                    <p className="text-[10px] text-[#6d9d87]">{a.time}</p>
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
      <CheckCircle2 className={`h-3.5 w-3.5 ${done ? "text-[#2dc088]" : "text-[#e0ebe4]"}`} />
      <span className={`text-xs ${done ? "text-[#224c44]" : "text-[#6d9d87]"}`}>{label}</span>
    </div>
  );
}
