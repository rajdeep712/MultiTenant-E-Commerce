import { useState } from "react";
import { ChevronLeft, ChevronRight, Search, Filter } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface Column<T> {
  key: string;
  label: string;
  render: (item: T) => React.ReactNode;
  className?: string;
}

interface DataTableProps<T> {
  title: string;
  columns: Column<T>[];
  data: T[];
  searchable?: boolean;
  pageSize?: number;
  actions?: React.ReactNode;
}

export default function DataTable<T extends { id: string }>({ title, columns, data, searchable = true, pageSize = 8, actions }: DataTableProps<T>) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);

  const totalPages = Math.ceil(data.length / pageSize);
  const paged = data.slice(page * pageSize, (page + 1) * pageSize);

  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-sm font-semibold text-[#043b3b]">{title}</CardTitle>
          <div className="flex items-center gap-2">
            {searchable && (
              <div className="flex items-center gap-2 rounded-lg border border-border px-2.5 py-1.5">
                <Search className="h-3.5 w-3.5 text-[#6d9d87]" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search..."
                  className="bg-transparent text-xs outline-none w-32 placeholder:text-[#6d9d87]"
                />
              </div>
            )}
            {actions}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                {columns.map((col) => (
                  <th key={col.key} className={`pb-2.5 text-left text-[11px] font-medium text-[#6d9d87] uppercase tracking-wider ${col.className || ""}`}>
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {paged.map((item) => (
                <tr key={item.id} className="border-b border-border/50 last:border-0 hover:bg-[#f0f7f0]/50 transition">
                  {columns.map((col) => (
                    <td key={col.key} className={`py-3 ${col.className || ""}`}>
                      {col.render(item)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4 pt-3 border-t border-border">
            <span className="text-xs text-[#6d9d87]">
              Showing {page * pageSize + 1}–{Math.min((page + 1) * pageSize, data.length)} of {data.length}
            </span>
            <div className="flex items-center gap-1">
              <button
                disabled={page === 0}
                onClick={() => setPage(page - 1)}
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-border text-[#6d9d87] disabled:opacity-40 hover:bg-[#f0f7f0]"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              {Array.from({ length: Math.min(totalPages, 5) }).map((_, i) => (
                <button
                  key={i}
                  onClick={() => setPage(i)}
                  className={`flex h-7 w-7 items-center justify-center rounded-lg text-xs font-medium ${
                    page === i ? "bg-[#043b3b] text-white" : "text-[#6d9d87] hover:bg-[#f0f7f0]"
                  }`}
                >
                  {i + 1}
                </button>
              ))}
              <button
                disabled={page >= totalPages - 1}
                onClick={() => setPage(page + 1)}
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-border text-[#6d9d87] disabled:opacity-40 hover:bg-[#f0f7f0]"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
