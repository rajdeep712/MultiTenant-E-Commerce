import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function ProductsTableSkeleton() {
  return (
    <Card className="border-border shadow-sm">
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                {Array.from({ length: 9 }).map((_, i) => (
                  <th key={i} className="p-3">
                    <Skeleton className="h-3 w-full max-w-16" />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 6 }).map((_, row) => (
                <tr
                  key={row}
                  className="border-b border-border/50 last:border-0"
                >
                  <td className="p-3">
                    <Skeleton className="h-3.5 w-3.5 rounded" />
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-2.5">
                      <Skeleton className="h-10 w-10 rounded-xl" />
                      <div className="space-y-1.5">
                        <Skeleton className="h-3 w-36" />
                        <Skeleton className="h-2.5 w-20" />
                      </div>
                    </div>
                  </td>
                  <td className="p-3 hidden md:table-cell">
                    <Skeleton className="h-3 w-20" />
                  </td>
                  <td className="p-3 hidden lg:table-cell">
                    <Skeleton className="h-3 w-24" />
                  </td>
                  <td className="p-3">
                    <div className="space-y-1">
                      <Skeleton className="h-3 w-16" />
                      <Skeleton className="h-2.5 w-12" />
                    </div>
                  </td>
                  <td className="p-3 hidden sm:table-cell">
                    <Skeleton className="h-3 w-16" />
                  </td>
                  <td className="p-3 hidden lg:table-cell">
                    <Skeleton className="h-3 w-10" />
                  </td>
                  <td className="p-3">
                    <Skeleton className="h-5 w-20 rounded-full" />
                  </td>
                  <td className="p-3 text-right">
                    <Skeleton className="ml-auto h-7 w-7 rounded-lg" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-border px-4 py-3">
          <Skeleton className="h-3 w-40" />
        </div>
      </CardContent>
    </Card>
  );
}
