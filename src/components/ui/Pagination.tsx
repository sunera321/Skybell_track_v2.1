import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** Reads ?page= and clamps it to a valid page number. */
export function pageFromParams(raw: string | string[] | undefined, totalItems: number, pageSize: number) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const requested = Number(typeof raw === "string" ? raw : 1);
  const page = Number.isInteger(requested) ? Math.min(Math.max(requested, 1), totalPages) : 1;
  return { page, totalPages, skip: (page - 1) * pageSize };
}

/** Prev / next links that keep the current filters in the URL. */
export function Pagination({
  basePath,
  params,
  page,
  totalPages,
  totalItems,
  pageSize,
}: {
  basePath: string;
  params: Record<string, string | string[] | undefined>;
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
}) {
  if (totalPages <= 1) return null;

  const hrefFor = (p: number) => {
    const qs = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (key !== "page" && typeof value === "string" && value) qs.set(key, value);
    }
    if (p > 1) qs.set("page", String(p));
    const s = qs.toString();
    return s ? `${basePath}?${s}` : basePath;
  };

  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, totalItems);
  const linkClass =
    "flex min-h-11 items-center gap-1 rounded-lg border border-border bg-surface px-3 text-sm font-medium text-foreground hover:bg-black/[.03]";
  const disabledClass = "pointer-events-none opacity-40";

  return (
    <nav className="mt-4 flex items-center justify-between gap-3" aria-label="Pagination">
      <Link
        href={hrefFor(page - 1)}
        className={cn(linkClass, page <= 1 && disabledClass)}
        aria-disabled={page <= 1}
        tabIndex={page <= 1 ? -1 : undefined}
      >
        <ChevronLeft size={16} />
        Previous
      </Link>
      <p className="text-center text-xs text-muted">
        Page {page} of {totalPages}
        <span className="block sm:inline">
          <span className="hidden sm:inline"> · </span>
          {from}–{to} of {totalItems}
        </span>
      </p>
      <Link
        href={hrefFor(page + 1)}
        className={cn(linkClass, page >= totalPages && disabledClass)}
        aria-disabled={page >= totalPages}
        tabIndex={page >= totalPages ? -1 : undefined}
      >
        Next
        <ChevronRight size={16} />
      </Link>
    </nav>
  );
}
