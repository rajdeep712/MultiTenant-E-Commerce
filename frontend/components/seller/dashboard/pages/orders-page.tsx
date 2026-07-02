"use client";

import { useState } from "react";
import Link from "next/link";
import { Filter, Download, Eye, Printer, ShoppingCart, Clock, CheckCircle2, XCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatsCard } from "@/components/seller/dashboard/stats-card";
import { ORDERS, OrderStatusBadge } from "@/temp/seller-dashboard-data";

export function OrdersPage() {
  const [tab, setTab] = useState("all");

  const filtered = tab === "all" ? ORDERS : ORDERS.filter((o) => o.status.toLowerCase() === tab);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#043b3b]">Orders</h1>
          <p className="text-sm text-[#6d9d87]">Manage and fulfill customer orders</p>
        </div>
        <button className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium text-[#224c44] hover:bg-[#f0f7f0]">
          <Download className="h-3.5 w-3.5" /> Export
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard label="Total Orders" value="156" change="+12%" icon={ShoppingCart} />
        <StatsCard label="Pending" value="8" icon={Clock} iconBg="bg-amber-50" />
        <StatsCard label="Delivered" value="132" icon={CheckCircle2} iconBg="bg-[#ccfbc3]" />
        <StatsCard label="Cancelled" value="4" icon={XCircle} iconBg="bg-red-50" />
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="bg-[#f0f7f0] p-0.5">
          <TabsTrigger value="all" className="text-xs">All</TabsTrigger>
          <TabsTrigger value="pending" className="text-xs">Pending</TabsTrigger>
          <TabsTrigger value="processing" className="text-xs">Processing</TabsTrigger>
          <TabsTrigger value="shipped" className="text-xs">Shipped</TabsTrigger>
          <TabsTrigger value="delivered" className="text-xs">Delivered</TabsTrigger>
          <TabsTrigger value="cancelled" className="text-xs">Cancelled</TabsTrigger>
        </TabsList>
      </Tabs>

      <Card className="border-border shadow-sm">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-[#f0f7f0]/50">
                  <th className="p-3 text-left text-[11px] font-medium text-[#6d9d87] uppercase tracking-wider">Order</th>
                  <th className="p-3 text-left text-[11px] font-medium text-[#6d9d87] uppercase tracking-wider">Customer</th>
                  <th className="p-3 text-left text-[11px] font-medium text-[#6d9d87] uppercase tracking-wider hidden md:table-cell">Amount</th>
                  <th className="p-3 text-left text-[11px] font-medium text-[#6d9d87] uppercase tracking-wider hidden lg:table-cell">Payment</th>
                  <th className="p-3 text-left text-[11px] font-medium text-[#6d9d87] uppercase tracking-wider">Status</th>
                  <th className="p-3 text-left text-[11px] font-medium text-[#6d9d87] uppercase tracking-wider hidden sm:table-cell">Date</th>
                  <th className="p-3 text-right text-[11px] font-medium text-[#6d9d87] uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((o) => (
                  <tr key={o.id} className="border-b border-border/50 last:border-0 hover:bg-[#f0f7f0]/30 transition">
                    <td className="p-3">
                      <span className="text-xs font-semibold text-[#043b3b]">{o.id}</span>
                    </td>
                    <td className="p-3">
                      <div>
                        <p className="text-xs font-medium text-[#043b3b]">{o.customer}</p>
                        <p className="text-[10px] text-[#6d9d87]">{o.items} items</p>
                      </div>
                    </td>
                    <td className="p-3 text-xs font-semibold text-[#043b3b] hidden md:table-cell">{o.amount}</td>
                    <td className="p-3 hidden lg:table-cell">
                      <span className={`text-[10px] font-medium ${o.payment === "Paid" ? "text-[#2dc088]" : o.payment === "COD" ? "text-amber-600" : "text-red-500"}`}>
                        {o.payment}
                      </span>
                    </td>
                    <td className="p-3"><OrderStatusBadge status={o.status} /></td>
                    <td className="p-3 text-xs text-[#6d9d87] hidden sm:table-cell">{o.date}</td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Link href={`/seller/dashboard/orders/${o.id}`} className="flex h-7 w-7 items-center justify-center rounded-lg text-[#6d9d87] hover:bg-[#f0f7f0]">
                          <Eye className="h-3.5 w-3.5" />
                        </Link>
                        <button className="flex h-7 w-7 items-center justify-center rounded-lg text-[#6d9d87] hover:bg-[#f0f7f0]">
                          <Printer className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
