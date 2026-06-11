import { useState } from "react";
import { Link } from "react-router-dom";
import { Store, Shield, Users, CreditCard, Palette, Check } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { useDashboard } from "@/stores/dashboard";

const ACCENT_COLORS = [
  { name: "Green", value: "#2dc088" },
  { name: "Blue", value: "#2563eb" },
  { name: "Violet", value: "#7c3aed" },
  { name: "Rose", value: "#e11d48" },
  { name: "Amber", value: "#d97706" },
  { name: "Teal", value: "#0d9488" },
  { name: "Indigo", value: "#4f46e5" },
  { name: "Pink", value: "#ec4899" },
];

export default function SettingsPage() {
  const { accentColor, setAccentColor } = useDashboard();

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-xl font-bold text-[#043b3b]">Settings</h1>
        <p className="text-sm text-[#6d9d87]">Manage your store and account settings</p>
      </div>

      <Tabs defaultValue="store">
        <TabsList className="bg-[#f0f7f0] p-0.5">
          <TabsTrigger value="store" className="text-xs gap-1.5"><Store className="h-3 w-3" /> Store</TabsTrigger>
          <TabsTrigger value="appearance" className="text-xs gap-1.5"><Palette className="h-3 w-3" /> Appearance</TabsTrigger>
          <TabsTrigger value="security" className="text-xs gap-1.5"><Shield className="h-3 w-3" /> Security</TabsTrigger>
          <TabsTrigger value="team" className="text-xs gap-1.5"><Users className="h-3 w-3" /> Team</TabsTrigger>
          <TabsTrigger value="billing" className="text-xs gap-1.5"><CreditCard className="h-3 w-3" /> Billing</TabsTrigger>
        </TabsList>

        {/* Store */}
        <TabsContent value="store" className="mt-5 space-y-4">
          <Card className="border-border shadow-sm">
            <CardHeader>
              <CardTitle className="text-sm">Store Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Field label="Store Name"><input type="text" defaultValue="Jane's Fashion Store" className="input-field" /></Field>
              <Field label="Store URL">
                <div className="flex items-center rounded-xl border border-[#e0ebe4] overflow-hidden">
                  <span className="px-3 text-xs text-[#6d9d87] bg-[#f0f7f0] py-2.5">marketly.com/</span>
                  <input type="text" defaultValue="janes-fashion" className="flex-1 px-3 py-2.5 text-sm outline-none" />
                </div>
              </Field>
              <Field label="Store Description">
                <textarea defaultValue="Premium fashion and accessories for the modern individual." rows={3} className="input-field resize-none" />
              </Field>
              <button className="rounded-lg bg-[#2dc088] px-4 py-2 text-xs font-semibold text-[#043b3b] hover:bg-[#24a375]">Save Changes</button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Appearance — THEME SELECTOR */}
        <TabsContent value="appearance" className="mt-5 space-y-4">
          <Card className="border-border shadow-sm">
            <CardHeader>
              <CardTitle className="text-sm">Dashboard Accent Color</CardTitle>
              <p className="text-xs text-[#6d9d87]">Choose a color to personalize your dashboard experience</p>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-3">
                {ACCENT_COLORS.map((c) => (
                  <button
                    key={c.value}
                    onClick={() => setAccentColor(c.value)}
                    className={`relative flex flex-col items-center gap-1.5 rounded-xl p-3 transition hover:scale-105 ${
                      accentColor === c.value ? "ring-2 ring-offset-2 shadow-sm" : "hover:bg-[#f0f7f0]"
                    }`}
                    style={{ ringColor: accentColor === c.value ? c.value : undefined }}
                  >
                    <div className="h-8 w-8 rounded-full shadow-inner relative" style={{ backgroundColor: c.value }}>
                      {accentColor === c.value && (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <Check className="h-4 w-4 text-white" />
                        </div>
                      )}
                    </div>
                    <span className="text-[9px] font-medium text-[#6d9d87]">{c.name}</span>
                  </button>
                ))}
              </div>

              <Separator className="my-4" />

              {/* Preview */}
              <div>
                <p className="text-xs text-[#6d9d87] mb-3">Preview with selected color</p>
                <div className="flex flex-wrap items-center gap-3">
                  <button className="rounded-full px-4 py-2 text-xs font-semibold text-white" style={{ backgroundColor: accentColor }}>Primary Button</button>
                  <button className="rounded-full border-2 px-4 py-2 text-xs font-semibold" style={{ borderColor: accentColor, color: accentColor }}>Outline Button</button>
                  <Badge style={{ backgroundColor: accentColor + "20", color: accentColor }} className="text-[10px]">Badge</Badge>
                  <div className="h-2 w-32 rounded-full bg-gray-100">
                    <div className="h-2 w-20 rounded-full" style={{ backgroundColor: accentColor }} />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Security */}
        <TabsContent value="security" className="mt-5 space-y-4">
          <Card className="border-border shadow-sm">
            <CardHeader><CardTitle className="text-sm">Password</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <Field label="Current Password"><input type="password" className="input-field" placeholder="••••••••" /></Field>
              <Field label="New Password"><input type="password" className="input-field" placeholder="••••••••" /></Field>
              <button className="rounded-lg bg-[#2dc088] px-4 py-2 text-xs font-semibold text-[#043b3b]">Update Password</button>
            </CardContent>
          </Card>
          <Card className="border-border shadow-sm">
            <CardHeader><CardTitle className="text-sm">Two-Factor Authentication</CardTitle></CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-[#224c44]">Protect your account with 2FA</p>
                  <p className="text-[10px] text-[#6d9d87]">Add an extra layer of security</p>
                </div>
                <Badge className="bg-[#ccfbc3] text-[#043b3b] text-[10px]">Enabled</Badge>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Team */}
        <TabsContent value="team" className="mt-5 space-y-4">
          <Card className="border-border shadow-sm">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm">Team Members</CardTitle>
                <button className="text-xs font-medium text-[#2dc088]">+ Add Member</button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                { name: "Jane Doe", role: "Owner", email: "jane@store.com" },
                { name: "Rahul S.", role: "Manager", email: "rahul@store.com" },
              ].map((m) => (
                <div key={m.email} className="flex items-center justify-between py-2">
                  <div className="flex items-center gap-2.5">
                    <div className="h-8 w-8 rounded-full bg-[#ccfbc3] flex items-center justify-center text-[10px] font-bold text-[#043b3b]">
                      {m.name.split(" ").map(n => n[0]).join("")}
                    </div>
                    <div>
                      <p className="text-xs font-medium text-[#043b3b]">{m.name}</p>
                      <p className="text-[10px] text-[#6d9d87]">{m.email}</p>
                    </div>
                  </div>
                  <Badge variant="secondary" className="text-[10px]">{m.role}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Billing */}
        <TabsContent value="billing" className="mt-5 space-y-4">
          <Card className="border-border shadow-sm">
            <CardHeader><CardTitle className="text-sm">Subscription</CardTitle></CardHeader>
            <CardContent>
              <div className="flex items-center justify-between rounded-xl border border-[#2dc088]/30 bg-[#ccfbc3]/10 p-4">
                <div>
                  <p className="text-sm font-semibold text-[#043b3b]">Pro Plan</p>
                  <p className="text-xs text-[#6d9d87]">₹999/month · Renews Dec 15, 2026</p>
                </div>
                <Badge className="bg-[#ccfbc3] text-[#043b3b] text-[10px]">Active</Badge>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs font-medium text-[#6d9d87]">{label}</label>
      <div className="mt-1">{children}</div>
    </div>
  );
}
