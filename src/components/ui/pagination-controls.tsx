"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatDigits } from "@/lib/currency";
import { cn } from "@/lib/utils";

interface PaginationControlsProps {
  totalItems: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  pageSizeOptions?: number[];
  useBengaliDigits?: boolean;
  className?: string;
}

function buildPageList(current: number, total: number): Array<number | "ellipsis"> {
  if (total <= 5) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: Array<number | "ellipsis"> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) pages.push("ellipsis");
  for (let i = start; i <= end; i++) pages.push(i);
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);

  return pages;
}

export function PaginationControls({
  totalItems,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 20, 50],
  useBengaliDigits = true,
  className,
}: PaginationControlsProps) {
  if (totalItems === 0) return null;

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const startItem = (safePage - 1) * pageSize + 1;
  const endItem = Math.min(totalItems, safePage * pageSize);
  const pageList = buildPageList(safePage, totalPages);

  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-2xl border border-border bg-card px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4",
        className
      )}
    >
      {/* Count summary + page size picker */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground sm:justify-start sm:gap-3">
        <span className="tabular-nums">
          মোট <strong className="text-foreground">{formatDigits(totalItems, useBengaliDigits)}</strong>টির মধ্যে{" "}
          <strong className="text-foreground">
            {formatDigits(startItem, useBengaliDigits)}–{formatDigits(endItem, useBengaliDigits)}
          </strong>
        </span>

        <div className="flex items-center gap-1.5">
          <span>প্রতি পৃষ্ঠায়:</span>
          <Select
            value={String(pageSize)}
            onValueChange={(val) => onPageSizeChange(Number(val))}
          >
            <SelectTrigger
              aria-label="প্রতি পৃষ্ঠায় সংখ্যা"
              className="min-h-[34px] h-8 w-[72px] rounded-lg px-2.5 py-1 text-xs"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {pageSizeOptions.map((opt) => (
                <SelectItem key={opt} value={String(opt)} className="text-xs">
                  {formatDigits(opt, useBengaliDigits)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Navigation buttons */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between gap-1.5 sm:justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onPageChange(safePage - 1)}
            disabled={safePage <= 1}
            aria-label="আগের পৃষ্ঠা"
            className="min-h-[38px] gap-1 rounded-xl px-2.5"
          >
            <ChevronLeft className="h-4 w-4" />
            <span className="sm:hidden">আগে</span>
          </Button>

          {/* Compact mobile page badge */}
          <span className="text-xs font-semibold tabular-nums text-muted-foreground sm:hidden">
            পৃষ্ঠা {formatDigits(safePage, useBengaliDigits)} / {formatDigits(totalPages, useBengaliDigits)}
          </span>

          {/* Desktop numbered page buttons */}
          <div className="hidden items-center gap-1 sm:flex">
            {pageList.map((entry, idx) =>
              entry === "ellipsis" ? (
                <span
                  key={`ellipsis-${idx}`}
                  className="px-1.5 text-xs text-muted-foreground"
                >
                  …
                </span>
              ) : (
                <button
                  key={entry}
                  type="button"
                  onClick={() => onPageChange(entry)}
                  aria-current={entry === safePage ? "page" : undefined}
                  className={cn(
                    "inline-flex h-9 min-w-9 items-center justify-center rounded-xl px-2 text-xs font-semibold tabular-nums transition-colors",
                    entry === safePage
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "border border-border bg-background text-muted-foreground hover:bg-secondary hover:text-foreground"
                  )}
                >
                  {formatDigits(entry, useBengaliDigits)}
                </button>
              )
            )}
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onPageChange(safePage + 1)}
            disabled={safePage >= totalPages}
            aria-label="পরের পৃষ্ঠা"
            className="min-h-[38px] gap-1 rounded-xl px-2.5"
          >
            <span className="sm:hidden">পরে</span>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
