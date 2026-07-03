"use client";

import { usePathname } from "next/navigation";
import { Construction } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export function PlaceholderPage() {
  const pathname = usePathname();
  const pageName = pathname.split("/").pop()?.replace(/-/g, " ") || "Page";

  return (
    <div className="flex items-center justify-center py-20">
      <Card className="border-border shadow-sm max-w-sm w-full">
        <CardContent className="p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-muted mb-4">
            <Construction className="h-6 w-6 text-muted-foreground" />
          </div>
          <h2 className="text-base font-semibold text-foreground capitalize">{pageName}</h2>
          <p className="mt-1.5 text-xs text-muted-foreground">
            This page is coming soon. We're building something great here.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
