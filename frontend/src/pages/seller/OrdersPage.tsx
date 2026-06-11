import { useState } from "react";
import { Link } from "react-router-dom";
import { Filter, Download, Eye, Printer } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import StatsCard from "@/components/seller/dashboard/StatsCard";
import { ShoppingCart, Clock, CheckCircle2, XCircle } from "lucide-react";

const ORDERS = [
  { id: "ORD-2431", customer: "Rahul Sharma", email: "rahul@mail.com", amount: "₹4,250", items: 3, status: "Delivered", payment: "Paid", shipping: "Standard", date: "Dec 8, 2026" },
  { id: "ORD-2430", customer: "Priya Mehra", email: "priya@mail.com", amount: "₹1,890", items: 2, status: "Shipped", payment: "Paid", shipping: "Express", date: "Dec 8, 2026" },
  { id: "ORD-2429", customer: "Amit Kumar", email: "amit@mail.com", amount: "₹6,100", items: 4, status: "Processing", payment: "Paid", shipping: "Standard", date: "Dec 7, 2026" },
  { id: "ORD-2428", customer: "Sneha Roy", email: "sneha@mail.com", amount: "₹950", items: 1, status: "Pending", payment: "COD", shipping: "Standard", date: "Dec 7, 2026" },
  { id: "ORD-2427", customer: "Vivek Patel", email: "vivek@mail.com", amount: "₹3,780", items: 2, status: "Delivered", payment: "Paid", shipping: "Express", date: "Dec 6, 2026" },
  { id: "ORD-2426", customer: "Anita Singh", email: "anita@mail.com", amount: "₹2,100", items: 3, status: "Cancelled", payment: "Refunded", shipping: "—", date: "Dec 6, 2026" },
  { id: "ORD-2425", customer: "Dev Chauhan", email: "dev@mail.com", amount: "₹5,400", items: 2, status: "Returned", payment: "Refunded", shipping: "Standard", date: "Dec 5, 2026" },
];

export default function OrdersPage() {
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

      {/* Quick stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard label="Total Orders" value="156" change="+12%" icon={ShoppingCart} />
        <StatsCard label="Pending" value="8" icon={Clock} iconBg="bg-amber-50" />
        <StatsCard label="Delivered" value="132" icon={CheckCircle2} iconBg="bg-[#ccfbc3]" />
        <StatsCard label="Cancelled" value="4" icon={XCircle} iconBg="bg-red-50" />
      </div>

      {/* Tabs */}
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

      {/* Table */}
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
                    <td className="p-3"><OrderBadge status={o.status} /></td>
                    <td className="p-3 text-xs text-[#6d9d87] hidden sm:table-cell">{o.date}</td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Link to={`/seller/orders/${o.id}`} className="flex h-7 w-7 items-center justify-center rounded-lg text-[#6d9d87] hover:bg-[#f0f7f0]">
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

function OrderBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Delivered: "bg-[#ccfbc3] text-[#043b3b]",
    Shipped: "bg-blue-50 text-blue-700",
    Processing: "bg-amber-50 text-amber-700",
    Pending: "bg-gray-100 text-gray-600",
    Cancelled: "bg-red-50 text-red-600",
    Returned: "bg-orange-50 text-orange-600",
  };
  return <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${styles[status] || "bg-gray-100 text-gray-500"}`}>{status}</span>;
}
