import { useState } from "react";
import { Link } from "react-router-dom";

import { useDocumentMeta } from "@/hooks/use-document-meta";
import {
  Store as StoreIcon,
  ChevronRight,
  Camera,
  ClipboardList,
  DollarSign,
  Heart,
  MapPin,
  CreditCard,
  Settings as SettingsIcon,
  LogOut,
  LayoutDashboard,
  Pencil,
  Trash2,
  Plus,
  User,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";

const sideNav = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "orders", label: "Orders", icon: ClipboardList },
  { key: "wishlist", label: "Wishlist", icon: Heart },
  { key: "addresses", label: "Addresses", icon: MapPin },
  { key: "payments", label: "Payment methods", icon: CreditCard },
  { key: "settings", label: "Settings", icon: SettingsIcon },
] as const;

type Section = (typeof sideNav)[number]["key"];

const stats = [
  { label: "Total orders", value: "7", icon: ClipboardList },
  { label: "Total spent", value: "$1,243", icon: DollarSign },
  { label: "Wishlist items", value: "12", icon: Heart },
  { label: "Saved addresses", value: "2", icon: MapPin },
];

const orders = [
  { id: "#MK-48213", date: "Jun 8, 2026", items: "Wireless Headphones, Automatic Wristwatch", total: "$488", status: "In transit", tone: "info" },
  { id: "#MK-47190", date: "May 22, 2026", items: "Handcrafted Leather Tote Bag", total: "$220", status: "Delivered", tone: "success" },
  { id: "#MK-46821", date: "May 9, 2026", items: "Organic Skincare Essentials Set", total: "$54", status: "Processing", tone: "warning" },
] as const;

const addresses = [
  { label: "Default", name: "Jane Doe", line1: "123 Market Street", city: "San Francisco, CA 94103", country: "United States" },
  { label: null, name: "Jane Doe", line1: "88 Sunset Boulevard", city: "Oakland, CA 94601", country: "United States" },
];

export default function AccountPage() {
  useDocumentMeta(
    "My Account — Marketly",
    "Manage your Marketly account, orders, wishlist, addresses and payment methods.",
  );

  const [section, setSection] = useState<Section>("overview");

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="mx-auto max-w-7xl px-6 py-6">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1.5 text-xs text-[#6d9d87]">
          <Link to="/" className="hover:text-[#224c44]">Home</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-[#224c44] font-medium">Account</span>
        </nav>

        <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#043b3b] md:text-4xl">My Account</h1>

        <div className="mt-6 grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
          {/* Sidebar */}
          <aside className="self-start rounded-2xl bg-white p-5 shadow-sm">
            <div className="flex flex-col items-center text-center">
              <div className="relative">
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#ccfbc3] text-[#043b3b]">
                  <User className="h-9 w-9" />
                </div>
                <button
                  aria-label="Change photo"
                  className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-[#2dc088] text-[#043b3b] ring-4 ring-white"
                >
                  <Camera className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="mt-3 text-sm font-semibold text-[#043b3b]">Jane Doe</div>
              <div className="text-xs text-[#6d9d87]">jane.doe@email.com</div>
            </div>

            <nav className="mt-6 space-y-1">
              {sideNav.map((s) => {
                const active = section === s.key;
                return (
                  <button
                    key={s.key}
                    onClick={() => setSection(s.key)}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                      active
                        ? "bg-[#043b3b] text-white"
                        : "text-[#224c44] hover:bg-[#f0f7f0]"
                    }`}
                  >
                    <s.icon className="h-4 w-4" />
                    {s.label}
                  </button>
                );
              })}
            </nav>

            <div className="mt-6 border-t border-[#e0ebe4] pt-4">
              <button className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-red-500 transition hover:bg-red-50">
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </div>
          </aside>

          {/* Main */}
          <div className="space-y-6">
            {section === "overview" && (
              <>
                {/* Stats */}
                <div className="grid gap-4 sm:grid-cols-2">
                  {stats.map((s) => (
                    <div
                      key={s.label}
                      className="flex items-center justify-between rounded-2xl bg-white p-5 shadow-sm"
                    >
                      <div>
                        <div className="text-xs text-[#6d9d87]">{s.label}</div>
                        <div className="mt-1 text-2xl font-bold tracking-tight text-[#043b3b]">{s.value}</div>
                      </div>
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#ccfbc3] text-[#043b3b]">
                        <s.icon className="h-5 w-5" />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Recent orders */}
                <section className="rounded-2xl bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-[#043b3b]">Recent orders</h2>
                    <button
                      onClick={() => setSection("orders")}
                      className="text-sm font-medium text-[#6d9d87] hover:text-[#224c44]"
                    >
                      View all
                    </button>
                  </div>
                  <ul className="mt-4 divide-y divide-[#e0ebe4]">
                    {orders.map((o) => (
                      <li
                        key={o.id}
                        className="grid grid-cols-[140px_minmax(0,1fr)_auto_auto_auto] items-center gap-4 py-3 text-sm"
                      >
                        <div>
                          <div className="font-medium text-[#043b3b]">{o.id}</div>
                          <div className="text-xs text-[#6d9d87]">{o.date}</div>
                        </div>
                        <div className="line-clamp-1 text-[#6d9d87]">{o.items}</div>
                        <div className="font-semibold text-[#043b3b]">{o.total}</div>
                        <StatusBadge label={o.status} tone={o.tone} />
                        <ChevronRight className="h-4 w-4 text-[#6d9d87]" />
                      </li>
                    ))}
                  </ul>
                </section>

                {/* Saved addresses */}
                <section>
                  <h2 className="text-base font-bold text-[#043b3b]">Saved addresses</h2>
                  <div className="mt-4 grid gap-4 md:grid-cols-3">
                    {addresses.map((a, i) => (
                      <div
                        key={i}
                        className="relative rounded-2xl bg-white p-5 text-sm shadow-sm"
                      >
                        {a.label && (
                          <span className="inline-block rounded-full bg-[#ccfbc3] px-2.5 py-0.5 text-xs font-medium text-[#043b3b]">
                            {a.label}
                          </span>
                        )}
                        <div className="mt-3 font-medium text-[#043b3b]">{a.name}</div>
                        <div className="text-[#6d9d87]">{a.line1}</div>
                        <div className="text-[#6d9d87]">{a.city}</div>
                        <div className="text-[#6d9d87]">{a.country}</div>
                        <div className="absolute right-4 top-4 flex gap-1.5">
                          <button
                            aria-label="Edit address"
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-[#6d9d87] hover:bg-[#f0f7f0] hover:text-[#224c44]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            aria-label="Delete address"
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-[#6d9d87] hover:bg-[#f0f7f0] hover:text-[#224c44]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                    <button className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#e0ebe4] bg-white p-5 text-sm text-[#6d9d87] transition hover:border-[#2dc088] hover:text-[#224c44]">
                      <Plus className="h-5 w-5" />
                      Add new address
                    </button>
                  </div>
                </section>
              </>
            )}

            {section !== "overview" && (
              <section className="rounded-2xl bg-white p-10 text-center shadow-sm">
                <h2 className="text-base font-bold capitalize text-[#043b3b]">
                  {sideNav.find((s) => s.key === section)?.label}
                </h2>
                <p className="mt-2 text-sm text-[#6d9d87]">This section is coming soon.</p>
              </section>
            )}
          </div>
        </div>

        {/* Footer */}
        <footer className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-[#e0ebe4] pt-6 text-sm md:flex-row">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[#2dc088] text-[#043b3b]">
              <StoreIcon className="h-3 w-3" />
            </div>
            <span className="text-[#6d9d87]">© 2026 Marketly. All rights reserved.</span>
          </div>
          <div className="flex gap-5">
            <a href="#" className="text-[#6d9d87] hover:text-[#224c44]">About</a>
            <a href="#" className="text-[#6d9d87] hover:text-[#224c44]">Sellers</a>
            <a href="#" className="text-[#6d9d87] hover:text-[#224c44]">Support</a>
            <a href="#" className="text-[#6d9d87] hover:text-[#224c44]">Privacy</a>
          </div>
        </footer>
      </div>
    </div>
  );
}

function StatusBadge({ label, tone }: { label: string; tone: string }) {
  const cls =
    tone === "success"
      ? "bg-[#ccfbc3] text-[#043b3b]"
      : tone === "warning"
        ? "bg-amber-100 text-amber-700"
        : "bg-blue-50 text-blue-700";
  return <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${cls}`}>{label}</span>;
}
