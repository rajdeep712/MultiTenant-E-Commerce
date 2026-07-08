"use client";

import { useState } from "react";
import { Store, Shield, Users, CreditCard } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";

export function SettingsPage() {
  const [tab, setTab] = useState("store");

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-xl font-bold text-foreground">Settings</h1>
        <p className="text-sm text-muted-foreground">Manage your store and account settings</p>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="bg-muted p-0.5">
          <TabsTrigger value="store" className="text-xs gap-1.5"><Store className="h-3 w-3" /> Store</TabsTrigger>

          <TabsTrigger value="security" className="text-xs gap-1.5"><Shield className="h-3 w-3" /> Security</TabsTrigger>
          <TabsTrigger value="team" className="text-xs gap-1.5"><Users className="h-3 w-3" /> Team</TabsTrigger>
          <TabsTrigger value="billing" className="text-xs gap-1.5"><CreditCard className="h-3 w-3" /> Billing</TabsTrigger>
        </TabsList>

        <TabsContent value="store" className="mt-5 space-y-4">
          <Card className="border-border shadow-sm">
            <CardHeader>
              <CardTitle className="text-sm">Store Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Field label="Store Name"><input type="text" defaultValue="Jane's Fashion Store" className="input-field" /></Field>
              <Field label="Store URL">
                <div className="flex items-center rounded-xl border border-border overflow-hidden">
                  <span className="px-3 text-xs text-muted-foreground bg-muted py-2.5">marketly.com/</span>
                  <input type="text" defaultValue="janes-fashion" className="flex-1 px-3 py-2.5 text-sm text-foreground outline-none bg-transparent" />
                </div>
              </Field>
              <Field label="Store Description">
                <textarea defaultValue="Premium fashion and accessories for the modern individual." rows={3} className="input-field resize-none" />
              </Field>
              <button className="rounded-lg bg-accent text-accent-foreground px-4 py-2 text-xs font-semibold hover:opacity-90">Save Changes</button>
            </CardContent>
          </Card>
        </TabsContent>



        <TabsContent value="security" className="mt-5 space-y-4">
          <Card className="border-border shadow-sm">
            <CardHeader><CardTitle className="text-sm">Password</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <Field label="Current Password"><input type="password" className="input-field" placeholder="••••••••" /></Field>
              <Field label="New Password"><input type="password" className="input-field" placeholder="••••••••" /></Field>
              <button className="rounded-lg bg-accent text-accent-foreground px-4 py-2 text-xs font-semibold hover:opacity-90">Update Password</button>
            </CardContent>
          </Card>
          <Card className="border-border shadow-sm">
            <CardHeader><CardTitle className="text-sm">Two-Factor Authentication</CardTitle></CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-foreground">Protect your account with 2FA</p>
                  <p className="text-[10px] text-muted-foreground">Add an extra layer of security</p>
                </div>
                <Badge className="bg-accent text-accent-foreground text-[10px]">Enabled</Badge>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="team" className="mt-5 space-y-4">
          <Card className="border-border shadow-sm">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm">Team Members</CardTitle>
                <button className="text-xs font-medium text-foreground">+ Add Member</button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                { name: "Jane Doe", role: "Owner", email: "jane@store.com" },
                { name: "Rahul S.", role: "Manager", email: "rahul@store.com" },
              ].map((m) => (
                <div key={m.email} className="flex items-center justify-between py-2">
                  <div className="flex items-center gap-2.5">
                    <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-[10px] font-bold text-foreground">
                      {m.name.split(" ").map(n => n[0]).join("")}
                    </div>
                    <div>
                      <p className="text-xs font-medium text-foreground">{m.name}</p>
                      <p className="text-[10px] text-muted-foreground">{m.email}</p>
                    </div>
                  </div>
                  <Badge variant="secondary" className="text-[10px]">{m.role}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="billing" className="mt-5 space-y-4">
          <Card className="border-border shadow-sm">
            <CardHeader><CardTitle className="text-sm">Subscription</CardTitle></CardHeader>
            <CardContent>
              <div className="flex items-center justify-between rounded-xl border border-accent/30 bg-accent/10 p-4">
                <div>
                  <p className="text-sm font-semibold text-foreground">Pro Plan</p>
                  <p className="text-xs text-muted-foreground">₹999/month · Renews Dec 15, 2026</p>
                </div>
                <Badge className="bg-accent text-accent-foreground text-[10px]">Active</Badge>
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
      <label className="text-xs font-medium text-muted-foreground">{label}</label>
      <div className="mt-1">{children}</div>
    </div>
  );
}
