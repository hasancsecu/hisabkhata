"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Printer, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { APP_NAME, TRANSACTION_TYPE_LABELS } from "@/lib/constants";
import { formatBDT, formatDigits } from "@/lib/currency";
import type { ReportData } from "@/lib/data";
import { formatDhakaDate, formatDhakaTime } from "@/lib/timezone";

export interface PrintInvestmentRow {
  id: string;
  name: string;
  institution: string | null;
  categoryName: string | null;
  amountMinor: number;
  investedAt: string;
  note: string;
}

interface PrintReportViewProps {
  data: ReportData;
  investments: PrintInvestmentRow[];
  userName: string;
  userEmail: string;
  useBengaliDigits: boolean;
  generatedAtIso: string;
}

export function PrintReportView({
  data,
  investments,
  userName,
  userEmail,
  useBengaliDigits,
  generatedAtIso,
}: PrintReportViewProps) {
  const autoPrintedRef = React.useRef(false);

  React.useEffect(() => {
    // Wait for Hind Siliguri webfont so Bengali conjuncts shape perfectly before printing
    if (autoPrintedRef.current) return;
    autoPrintedRef.current = true;
    const triggerPrint = () => {
      window.setTimeout(() => {
        window.print();
      }, 250);
    };
    if (typeof document !== "undefined" && document.fonts?.ready) {
      document.fonts.ready.then(triggerPrint).catch(triggerPrint);
    } else {
      triggerPrint();
    }
  }, []);

  const backHref = `/reports?mode=${data.mode}&value=${encodeURIComponent(data.value)}`;

  return (
    <div className="min-h-dvh bg-slate-100 text-slate-900 print:bg-white">
      {/* Screen-only toolbar */}
      <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3 shadow-xs print:hidden">
        <Button asChild variant="outline" size="sm" className="border-slate-300 bg-white text-slate-900 hover:bg-slate-100">
          <Link href={backHref}>
            <ArrowLeft className="h-4 w-4" />
            <span>রিপোর্টে ফিরুন</span>
          </Link>
        </Button>

        <div className="flex items-center gap-2">
          <span className="hidden text-xs text-slate-500 sm:inline">
            ডায়ালগে &ldquo;Save as PDF&rdquo; নির্বাচন করুন
          </span>
          <Button
            type="button"
            size="sm"
            onClick={() => window.print()}
            className="bg-emerald-600 text-white hover:bg-emerald-700"
          >
            <Printer className="h-4 w-4" />
            <span>PDF সেভ / প্রিন্ট করুন</span>
          </Button>
        </div>
      </div>

      {/* A4 Paper Sheet */}
      <article className="mx-auto my-4 max-w-[820px] rounded-2xl bg-white p-5 shadow-md print:my-0 print:max-w-none print:rounded-none print:p-0 print:shadow-none sm:my-6 sm:p-8">
        <style>{`
          @page {
            size: A4 portrait;
            margin: 14mm 12mm;
          }
          @media print {
            html, body {
              background: #ffffff !important;
              color: #0f172a !important;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            thead { display: table-header-group; }
            tr { break-inside: avoid; page-break-inside: avoid; }
          }
        `}</style>

        {/* Report Header */}
        <header className="flex flex-col justify-between gap-4 border-b-2 border-emerald-600 pb-4 sm:flex-row sm:items-start">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <Wallet className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold leading-tight text-slate-900">
                {APP_NAME} — আর্থিক রিপোর্ট
              </h1>
              <p className="text-sm font-medium text-emerald-700">
                সময়কাল: {data.labelBn} (ঢাকা সময়)
              </p>
            </div>
          </div>

          <div className="text-xs text-slate-600 sm:text-right">
            <div className="font-semibold text-slate-900">{userName}</div>
            <div>{userEmail}</div>
            <div className="mt-1">
              তৈরির সময়: {formatDhakaDate(generatedAtIso, useBengaliDigits)},{" "}
              {formatDhakaTime(generatedAtIso, useBengaliDigits)}
            </div>
          </div>
        </header>

        {/* Summary KPI Strip */}
        <section className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
            <div className="text-[11px] font-medium text-emerald-800">মোট আয়</div>
            <div className="mt-1 text-lg font-bold tabular-nums text-emerald-800">
              {formatBDT(data.totals.incomeMinor, useBengaliDigits)}
            </div>
          </div>
          <div className="rounded-xl border border-red-200 bg-red-50/70 p-3">
            <div className="text-[11px] font-medium text-red-800">মোট ব্যয়</div>
            <div className="mt-1 text-lg font-bold tabular-nums text-red-800">
              {formatBDT(data.totals.expenseMinor, useBengaliDigits)}
            </div>
          </div>
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3">
            <div className="text-[11px] font-medium text-indigo-800">বিনিয়োগ ও সঞ্চয়</div>
            <div className="mt-1 text-lg font-bold tabular-nums text-indigo-800">
              {formatBDT(data.totals.investmentMinor, useBengaliDigits)}
            </div>
          </div>
          <div className="rounded-xl border border-slate-300 bg-slate-50 p-3">
            <div className="text-[11px] font-medium text-slate-700">হাতে থাকা নগদ</div>
            <div className="mt-1 text-lg font-bold tabular-nums text-slate-900">
              {formatBDT(data.totals.netMinor, useBengaliDigits, { showSign: true })}
            </div>
          </div>
        </section>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700">
          <span>
            মোট সম্পদ (নগদ + বিনিয়োগ):{" "}
            <strong className="tabular-nums text-slate-900">
              {formatBDT(data.totals.totalWealthMinor, useBengaliDigits, { showSign: true })}
            </strong>
          </span>
          <span>
            সঞ্চয় হার:{" "}
            <strong className="tabular-nums text-slate-900">
              {formatDigits(data.totals.savingsRate, useBengaliDigits)}%
            </strong>
          </span>
          <span>
            মোট লেনদেন:{" "}
            <strong className="tabular-nums text-slate-900">
              {formatDigits(data.totals.txCount, useBengaliDigits)}টি
            </strong>
          </span>
        </div>

        {/* Category Breakdowns */}
        {(data.incomeCategories.length > 0 || data.expenseCategories.length > 0) && (
          <section className="mt-6 grid gap-4 sm:grid-cols-2">
            {data.incomeCategories.length > 0 && (
              <div className="rounded-xl border border-slate-200 p-3">
                <h2 className="mb-2 text-sm font-bold text-emerald-800">
                  আয়ের ক্যাটাগরি বিভাজন
                </h2>
                <table className="w-full text-xs">
                  <tbody className="divide-y divide-slate-100">
                    {data.incomeCategories.map((c) => (
                      <tr key={c.name}>
                        <td className="py-1.5 text-slate-700">{c.name}</td>
                        <td className="py-1.5 text-right font-semibold tabular-nums text-emerald-700">
                          {formatBDT(c.amountMinor, useBengaliDigits)} ({formatDigits(c.percent, useBengaliDigits)}%)
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {data.expenseCategories.length > 0 && (
              <div className="rounded-xl border border-slate-200 p-3">
                <h2 className="mb-2 text-sm font-bold text-red-800">
                  ব্যয়ের ক্যাটাগরি বিভাজন
                </h2>
                <table className="w-full text-xs">
                  <tbody className="divide-y divide-slate-100">
                    {data.expenseCategories.map((c) => (
                      <tr key={c.name}>
                        <td className="py-1.5 text-slate-700">{c.name}</td>
                        <td className="py-1.5 text-right font-semibold tabular-nums text-red-700">
                          {formatBDT(c.amountMinor, useBengaliDigits)} ({formatDigits(c.percent, useBengaliDigits)}%)
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* Transactions Ledger Table */}
        <section className="mt-6">
          <h2 className="mb-2 text-sm font-bold text-slate-900">
            লেনদেনের বিস্তারিত তালিকা ({formatDigits(data.transactions.length, useBengaliDigits)}টি)
          </h2>
          {data.transactions.length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-300 py-6 text-center text-xs text-slate-500">
              এই সময়কালে কোনো লেনদেন পাওয়া যায়নি।
            </p>
          ) : (
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="border-y border-slate-300 bg-slate-100 text-left text-slate-700">
                  <th className="px-2 py-2 font-semibold">তারিখ</th>
                  <th className="px-2 py-2 font-semibold">ধরন</th>
                  <th className="px-2 py-2 font-semibold">ক্যাটাগরি</th>
                  <th className="px-2 py-2 font-semibold">নোট</th>
                  <th className="px-2 py-2 text-right font-semibold">পরিমাণ (৳)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {data.transactions.map((tx) => {
                  const isIncome = tx.type === "INCOME";
                  return (
                    <tr key={tx.id}>
                      <td className="whitespace-nowrap px-2 py-2 text-slate-600">
                        {formatDhakaDate(tx.occurredAt, useBengaliDigits)}
                      </td>
                      <td className="whitespace-nowrap px-2 py-2 font-medium">
                        <span className={isIncome ? "text-emerald-700" : "text-red-700"}>
                          {TRANSACTION_TYPE_LABELS[tx.type]}
                        </span>
                      </td>
                      <td className="px-2 py-2 font-medium text-slate-800">
                        {tx.categoryName ?? "ক্যাটাগরিবিহীন"}
                      </td>
                      <td className="px-2 py-2 text-slate-600">{tx.note || "—"}</td>
                      <td
                        className={`whitespace-nowrap px-2 py-2 text-right font-bold tabular-nums ${
                          isIncome ? "text-emerald-700" : "text-red-700"
                        }`}
                      >
                        {isIncome ? "+" : "-"}
                        {formatBDT(tx.amountMinor, useBengaliDigits)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>

        {/* Investments Section */}
        {investments.length > 0 && (
          <section className="mt-6">
            <h2 className="mb-2 text-sm font-bold text-indigo-900">
              সঞ্চয় ও বিনিয়োগ তালিকা ({formatDigits(investments.length, useBengaliDigits)}টি — ব্যয় বহির্ভূত)
            </h2>
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="border-y border-indigo-200 bg-indigo-50 text-left text-indigo-900">
                  <th className="px-2 py-2 font-semibold">তারিখ</th>
                  <th className="px-2 py-2 font-semibold">ক্যাটাগরি</th>
                  <th className="px-2 py-2 font-semibold">শিরোনাম</th>
                  <th className="px-2 py-2 font-semibold">প্রতিষ্ঠান</th>
                  <th className="px-2 py-2 text-right font-semibold">পরিমাণ (৳)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {investments.map((inv) => (
                  <tr key={inv.id}>
                    <td className="whitespace-nowrap px-2 py-2 text-slate-600">
                      {formatDhakaDate(inv.investedAt, useBengaliDigits)}
                    </td>
                    <td className="px-2 py-2 text-slate-700">
                      {inv.categoryName ?? "ক্যাটাগরিবিহীন"}
                    </td>
                    <td className="px-2 py-2 font-medium text-slate-800">{inv.name}</td>
                    <td className="px-2 py-2 text-slate-600">{inv.institution || "—"}</td>
                    <td className="whitespace-nowrap px-2 py-2 text-right font-bold tabular-nums text-indigo-700">
                      {formatBDT(inv.amountMinor, useBengaliDigits)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        <footer className="mt-8 border-t border-slate-200 pt-3 text-center text-[11px] text-slate-500">
          {APP_NAME} — স্বয়ংক্রিয়ভাবে তৈরি বাংলা আর্থিক বিবরণী · সময় অঞ্চল: Asia/Dhaka (+06:00)
        </footer>
      </article>
    </div>
  );
}
