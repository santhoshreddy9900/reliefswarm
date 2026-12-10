import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Inbox, Search } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export default function DataTable({
  columns,
  rows = [],
  getRowKey = (row) => row.id,
  searchKeys = [],
  searchPlaceholder = "Search…",
  pageSize = 8,
  onRowClick,
  loading = false,
  emptyTitle = "Nothing here yet",
  emptyMessage = "Records will appear here as operations progress.",
  toolbar,
  footerNote,
}) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [sort, setSort] = useState(null);

  const filtered = useMemo(() => {
    let result = rows;
    if (query.trim()) {
      const needle = query.trim().toLowerCase();
      result = result.filter((row) =>
        searchKeys.some((key) =>
          String(row[key] ?? "")
            .toLowerCase()
            .includes(needle)
        )
      );
    }
    if (sort) {
      const { key, dir } = sort;
      result = [...result].sort((a, b) => {
        const av = a[key];
        const bv = b[key];
        if (typeof av === "number" && typeof bv === "number") return dir === "asc" ? av - bv : bv - av;
        const cmp = String(av ?? "").localeCompare(String(bv ?? ""));
        return dir === "asc" ? cmp : -cmp;
      });
    }
    return result;
  }, [rows, query, searchKeys, sort]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount - 1);
  const visible = filtered.slice(currentPage * pageSize, currentPage * pageSize + pageSize);

  const toggleSort = (key) => {
    setSort((prev) => {
      if (!prev || prev.key !== key) return { key, dir: "asc" };
      if (prev.dir === "asc") return { key, dir: "desc" };
      return null;
    });
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-white/[0.06] bg-card">
      <div className="flex flex-col gap-3 border-b border-white/[0.06] p-4 sm:flex-row sm:items-center">
        {searchKeys.length ? (
          <div className="relative w-full sm:max-w-[300px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(0);
              }}
              placeholder={searchPlaceholder}
              className="h-9 w-full rounded-lg border border-white/[0.07] bg-white/[0.03] pl-9 pr-3 text-[12.5px] text-slate-200 placeholder:text-slate-500 focus:border-primary/50 focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
        ) : null}
        {toolbar ? <div className="flex flex-wrap items-center gap-2 sm:ml-auto">{toolbar}</div> : null}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] border-collapse text-left">
          <thead>
            <tr className="border-b border-white/[0.06]">
              {columns.map((column) => {
                const sortable = column.sortable !== false && !column.render;
                return (
                  <th
                    key={column.key}
                    className={cn(
                      "px-4 py-2.5 text-[10.5px] font-medium uppercase tracking-[0.1em] text-slate-500",
                      column.align === "right" && "text-right",
                      column.align === "center" && "text-center",
                      sortable && "cursor-pointer select-none hover:text-slate-300"
                    )}
                    onClick={sortable ? () => toggleSort(column.key) : undefined}
                  >
                    <span className={cn("inline-flex items-center gap-1", column.align === "right" && "flex-row-reverse")}>
                      {column.header}
                      {sortable && sort?.key === column.key ? (
                        sort.dir === "asc" ? (
                          <ArrowUp className="h-3 w-3" />
                        ) : (
                          <ArrowDown className="h-3 w-3" />
                        )
                      ) : null}
                    </span>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {loading
              ? Array.from({ length: 5 }).map((_, index) => (
                  <tr key={`skeleton-${index}`} className="border-b border-white/[0.04]">
                    {columns.map((column) => (
                      <td key={column.key} className="px-4 py-3.5">
                        <Skeleton className="h-4 w-full max-w-[140px] bg-white/[0.05]" />
                      </td>
                    ))}
                  </tr>
                ))
              : visible.map((row) => (
                  <tr
                    key={getRowKey(row)}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={cn(
                      "border-b border-white/[0.04] transition-colors last:border-0",
                      onRowClick && "cursor-pointer hover:bg-white/[0.03]"
                    )}
                  >
                    {columns.map((column) => (
                      <td
                        key={column.key}
                        className={cn(
                          "px-4 py-3 text-[12.5px] text-slate-300",
                          column.align === "right" && "text-right",
                          column.align === "center" && "text-center",
                          column.className
                        )}
                      >
                        {column.render ? column.render(row) : row[column.key] ?? "—"}
                      </td>
                    ))}
                  </tr>
                ))}
          </tbody>
        </table>
      </div>

      {!loading && !visible.length ? (
        <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
          <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-white/[0.07] bg-white/[0.03]">
            <Inbox className="h-5 w-5 text-slate-500" />
          </span>
          <p className="text-[13px] font-medium text-slate-200">{emptyTitle}</p>
          <p className="mt-1 max-w-xs text-[12px] leading-relaxed text-slate-500">{emptyMessage}</p>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] px-4 py-3">
        <p className="text-[11.5px] text-slate-500">
          {filtered.length
            ? `Showing ${currentPage * pageSize + 1}–${Math.min(
                (currentPage + 1) * pageSize,
                filtered.length
              )} of ${filtered.length}`
            : footerNote || "No records"}
        </p>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setPage((value) => Math.max(0, value - 1))}
            disabled={currentPage === 0}
            className="rounded-lg border border-white/[0.07] p-1.5 text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-slate-100 disabled:opacity-30"
            aria-label="Previous page"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="px-2 text-[11.5px] text-slate-400">
            {currentPage + 1} / {pageCount}
          </span>
          <button
            onClick={() => setPage((value) => Math.min(pageCount - 1, value + 1))}
            disabled={currentPage >= pageCount - 1}
            className="rounded-lg border border-white/[0.07] p-1.5 text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-slate-100 disabled:opacity-30"
            aria-label="Next page"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}