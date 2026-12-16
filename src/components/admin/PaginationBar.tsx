import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationBarProps {
  currentPage: number;
  totalItems: number;
  pageSize?: number;
  position?: "top" | "bottom";
  onPageChange: (page: number) => void;
}

function getVisiblePages(
  current: number,
  total: number
): (number | "ellipsis")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }

  const pages: (number | "ellipsis")[] = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);

  if (left > 2) pages.push("ellipsis");
  for (let p = left; p <= right; p += 1) {
    pages.push(p);
  }
  if (right < total - 1) pages.push("ellipsis");
  pages.push(total);

  return pages;
}

export function PaginationBar({
  currentPage,
  totalItems,
  pageSize = 10,
  position = "bottom",
  onPageChange,
}: PaginationBarProps) {
  if (totalItems === 0) return null;

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const start = (safePage - 1) * pageSize + 1;
  const end = Math.min(safePage * pageSize, totalItems);

  const visiblePages = getVisiblePages(safePage, totalPages);

  return (
    <div
      className={`flex flex-col items-center justify-between gap-3 sm:flex-row ${
        position === "top"
          ? "border-b border-stone-hairline pb-3"
          : "border-t border-stone-hairline pt-4"
      }`}
    >
      <p className="font-mono text-xs text-ink-subtle">
        Showing {start}–{end} of {totalItems} ({pageSize} per page)
      </p>

      {totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-1">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
            aria-label="Previous page"
            className="inline-flex h-8 items-center gap-1 rounded-md border border-stone-border bg-card px-2.5 text-xs font-medium text-ink-muted transition-colors hover:bg-sand/60 hover:text-ink disabled:pointer-events-none disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Prev
          </button>

          {visiblePages.map((item, idx) =>
            item === "ellipsis" ? (
              <span
                key={`ellipsis-${idx}`}
                className="px-1.5 font-mono text-xs text-ink-subtle"
              >
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                onClick={() => onPageChange(item)}
                aria-current={item === safePage ? "page" : undefined}
                className={`inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 font-mono text-xs font-medium transition-colors cursor-pointer ${
                  item === safePage
                    ? "bg-forest text-cream"
                    : "border border-stone-border bg-card text-ink-muted hover:bg-sand/60 hover:text-ink"
                }`}
              >
                {item}
              </button>
            )
          )}

          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(safePage + 1)}
            aria-label="Next page"
            className="inline-flex h-8 items-center gap-1 rounded-md border border-stone-border bg-card px-2.5 text-xs font-medium text-ink-muted transition-colors hover:bg-sand/60 hover:text-ink disabled:pointer-events-none disabled:opacity-40 cursor-pointer"
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
