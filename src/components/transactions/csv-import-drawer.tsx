"use client";

import * as React from "react";
import { FileSpreadsheet, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import {
  importTransactionsCsvAction,
  type CsvImportRow,
} from "@/actions/import-csv";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { formatDigits } from "@/lib/currency";
import { getTodayDhakaISO } from "@/lib/timezone";

interface CsvImportDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  useBengaliDigits: boolean;
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function normalizeBengaliDigits(input: string): string {
  const map: Record<string, string> = {
    "০": "0",
    "১": "1",
    "২": "2",
    "৩": "3",
    "৪": "4",
    "৫": "5",
    "৬": "6",
    "৭": "7",
    "৮": "8",
    "৯": "9",
  };
  return input.replace(/[০-৯]/g, (d) => map[d] ?? d);
}

function parseCsvText(raw: string): CsvImportRow[] {
  const cleaned = raw.replace(/^\uFEFF/, "").trim();
  if (!cleaned) return [];
  const lines = cleaned
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase().trim());

  const findCol = (candidates: string[]) =>
    headers.findIndex((h) => candidates.some((c) => h.includes(c)));

  const dateIdx = findCol(["তারিখ", "date"]);
  const typeIdx = findCol(["ধরন", "type"]);
  const catIdx = findCol(["ক্যাটাগরি", "category"]);
  const amountIdx = findCol(["পরিমাণ", "টাকা", "amount"]);
  const noteIdx = findCol(["নোট", "বিবরণ", "note", "description"]);

  const today = getTodayDhakaISO();
  const rows: CsvImportRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    if (cols.length < 2) continue;

    const rawDate = dateIdx >= 0 ? cols[dateIdx] ?? "" : cols[0] ?? "";
    const normDate = normalizeBengaliDigits(rawDate).slice(0, 10);
    const rawType = (typeIdx >= 0 ? cols[typeIdx] ?? "" : cols[1] ?? "").toLowerCase();
    const type: "INCOME" | "EXPENSE" =
      rawType.includes("আয়") || rawType.includes("income") ? "INCOME" : "EXPENSE";
    const categoryName = catIdx >= 0 ? cols[catIdx] ?? "" : "";
    const rawAmount = amountIdx >= 0 ? cols[amountIdx] ?? "" : cols[cols.length - 1] ?? "";
    const cleanAmount = normalizeBengaliDigits(rawAmount).replace(/[৳,\s]/g, "");
    const note = noteIdx >= 0 ? cols[noteIdx] ?? "" : "";

    if (!cleanAmount || Number.isNaN(Number(cleanAmount)) || Number(cleanAmount) <= 0) {
      continue;
    }

    rows.push({
      date: /^\d{4}-\d{2}-\d{2}$/.test(normDate) && normDate <= today ? normDate : today,
      type,
      categoryName,
      amount: cleanAmount,
      note,
    });
  }

  return rows;
}

export function CsvImportDrawer({
  open,
  onOpenChange,
  useBengaliDigits,
}: CsvImportDrawerProps) {
  const [rows, setRows] = React.useState<CsvImportRow[]>([]);
  const [fileName, setFileName] = React.useState("");
  const [isPending, startTransition] = React.useTransition();

  React.useEffect(() => {
    if (!open) {
      setRows([]);
      setFileName("");
    }
  }, [open]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const text = await file.text();
    const parsed = parseCsvText(text);
    setRows(parsed);
    if (parsed.length === 0) {
      toast.error("কোনো বৈধ সারি পাওয়া যায়নি। CSV কলামগুলো যাচাই করুন।");
    }
  };

  const handleImport = () => {
    if (rows.length === 0) return;
    startTransition(async () => {
      const res = await importTransactionsCsvAction(rows);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(res.message ?? "ইম্পোর্ট সম্পন্ন হয়েছে");
      onOpenChange(false);
    });
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>CSV / Excel ফাইল ইম্পোর্ট করুন</DrawerTitle>
          <DrawerDescription>
            হিসাবখাতা থেকে এক্সপোর্ট করা CSV বা বাংলা/ইংরেজি হেডারসহ (তারিখ, ধরন,
            ক্যাটাগরি, পরিমাণ, নোট) ফাইল আপলোড করুন
          </DrawerDescription>
        </DrawerHeader>

        <div className="space-y-4 px-4 pb-6 pt-2 sm:px-5">
          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border/80 bg-secondary/40 px-4 py-6 text-center transition-colors hover:border-primary/50">
            <FileSpreadsheet className="h-8 w-8 text-primary" />
            <span className="text-sm font-semibold">
              {fileName || "CSV ফাইল নির্বাচন করুন"}
            </span>
            <span className="text-xs text-muted-foreground">
              সর্বোচ্চ ৫০০টি লেনদেন একবারে ইম্পোর্ট করা যাবে
            </span>
            <input
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={handleFileChange}
            />
          </label>

          {rows.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold">
                  প্রিভিউ ({formatDigits(rows.length, useBengaliDigits)}টি বৈধ সারি)
                </span>
                <span className="text-muted-foreground">প্রথম ৫টি দেখানো হচ্ছে</span>
              </div>
              <div className="divide-y divide-border/60 overflow-hidden rounded-xl border border-border/70">
                {rows.slice(0, 5).map((r, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <Badge
                          className={
                            r.type === "INCOME"
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                          }
                        >
                          {r.type === "INCOME" ? "আয়" : "ব্যয়"}
                        </Badge>
                        <span className="truncate font-medium">
                          {r.categoryName || "ক্যাটাগরিবিহীন"}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-muted-foreground">
                        {r.date} {r.note ? `· ${r.note}` : ""}
                      </p>
                    </div>
                    <span className="shrink-0 font-bold tabular-nums">
                      ৳ {formatDigits(r.amount, useBengaliDigits)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <Button
            type="button"
            size="lg"
            className="w-full"
            disabled={rows.length === 0 || isPending}
            onClick={handleImport}
          >
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>ইম্পোর্ট হচ্ছে...</span>
              </>
            ) : (
              <>
                <Upload className="h-4 w-4" />
                <span>
                  {rows.length > 0
                    ? `${formatDigits(rows.length, useBengaliDigits)}টি লেনদেন ইম্পোর্ট করুন`
                    : "ইম্পোর্ট করুন"}
                </span>
              </>
            )}
          </Button>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
