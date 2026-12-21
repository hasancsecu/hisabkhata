"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  ChartNoAxesCombined,
  HandCoins,
  Loader2,
  Search,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { formatBDT } from "@/lib/currency";

interface SearchResponse {
  transactions: Array<{
    id: string;
    type: "INCOME" | "EXPENSE";
    amountMinor: number;
    categoryName: string;
    note: string;
  }>;
  dues: Array<{
    id: string;
    direction: "PAYABLE" | "RECEIVABLE";
    counterpartyName: string;
    remainingMinor: number;
    status: string;
  }>;
  investments: Array<{
    id: string;
    name: string;
    categoryName: string;
    amountMinor: number;
  }>;
}

const QUICK_NAV = [
  { href: "/", label: "ড্যাশবোর্ড" },
  { href: "/transactions", label: "লেনদেন" },
  { href: "/dues", label: "বাকি ও দেনা" },
  { href: "/investments", label: "বিনিয়োগ ও সঞ্চয়" },
  { href: "/reports", label: "রিপোর্ট" },
  { href: "/wallets", label: "ওয়ালেট" },
  { href: "/budgets", label: "বাজেট" },
  { href: "/recurring", label: "পুনরাবৃত্ত" },
  { href: "/goals", label: "লক্ষ্যমাত্রা" },
  { href: "/zakat", label: "যাকাত" },
  { href: "/settings", label: "সেটিংস" },
];

export function GlobalSearch({
  open,
  onOpenChange,
  useBengaliDigits,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  useBengaliDigits: boolean;
}) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [results, setResults] = React.useState<SearchResponse>({
    transactions: [],
    dues: [],
    investments: [],
  });

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  React.useEffect(() => {
    if (!open) {
      setQuery("");
      setResults({ transactions: [], dues: [], investments: [] });
      return;
    }
    const q = query.trim();
    if (!q) {
      setResults({ transactions: [], dues: [], investments: [] });
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const data = (await res.json()) as SearchResponse;
          setResults(data);
        }
      } catch {
        // Ignore abort
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, open]);

  const navigate = (href: string) => {
    onOpenChange(false);
    router.push(href);
  };

  const hasResults =
    results.transactions.length > 0 ||
    results.dues.length > 0 ||
    results.investments.length > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg gap-0 overflow-hidden p-0">
        <DialogTitle className="sr-only">গ্লোবাল সার্চ</DialogTitle>
        <div className="flex items-center gap-2 border-b border-border px-3.5 py-2.5">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="লেনদেন, ব্যক্তি, বিনিয়োগ বা পেজ খুঁজুন..."
            className="h-9 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
          />
          {loading && (
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-muted-foreground" />
          )}
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2">
          {!query.trim() ? (
            <div className="space-y-2 p-2">
              <p className="text-[11px] font-semibold text-muted-foreground">
                দ্রুত নেভিগেশন
              </p>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_NAV.map((item) => (
                  <button
                    key={item.href}
                    type="button"
                    onClick={() => navigate(item.href)}
                    className="rounded-lg border border-border/80 bg-secondary/50 px-2.5 py-1.5 text-xs font-medium transition-colors hover:border-primary/40 hover:bg-secondary"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          ) : !hasResults && !loading ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              কোনো ফলাফল পাওয়া যায়নি
            </p>
          ) : (
            <div className="space-y-3 p-1">
              {results.transactions.length > 0 && (
                <div className="space-y-1">
                  <p className="px-2 text-[11px] font-semibold text-muted-foreground">
                    লেনদেন
                  </p>
                  {results.transactions.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => navigate("/transactions")}
                      className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors hover:bg-secondary"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <ArrowLeftRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        <span className="truncate font-medium">
                          {t.categoryName} {t.note ? `· ${t.note}` : ""}
                        </span>
                      </span>
                      <span
                        className={`shrink-0 font-bold tabular-nums ${
                          t.type === "INCOME"
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {formatBDT(t.amountMinor, useBengaliDigits)}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {results.dues.length > 0 && (
                <div className="space-y-1">
                  <p className="px-2 text-[11px] font-semibold text-muted-foreground">
                    বাকি ও দেনা
                  </p>
                  {results.dues.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => navigate("/dues")}
                      className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors hover:bg-secondary"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <HandCoins className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        <span className="truncate font-medium">
                          {d.counterpartyName} (
                          {d.direction === "RECEIVABLE" ? "পাওনা" : "দেনা"})
                        </span>
                      </span>
                      <span className="shrink-0 font-bold tabular-nums">
                        {formatBDT(d.remainingMinor, useBengaliDigits)}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {results.investments.length > 0 && (
                <div className="space-y-1">
                  <p className="px-2 text-[11px] font-semibold text-muted-foreground">
                    বিনিয়োগ ও সঞ্চয়
                  </p>
                  {results.investments.map((i) => (
                    <button
                      key={i.id}
                      type="button"
                      onClick={() => navigate("/investments")}
                      className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors hover:bg-secondary"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <ChartNoAxesCombined className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                        <span className="truncate font-medium">
                          {i.name} · {i.categoryName}
                        </span>
                      </span>
                      <span className="shrink-0 font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                        {formatBDT(i.amountMinor, useBengaliDigits)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
