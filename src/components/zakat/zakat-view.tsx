"use client";

import * as React from "react";
import { CheckCircle2, Info, Scale } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatBDT, minorToInputString, parseAmountToMinor } from "@/lib/currency";

interface ZakatViewProps {
  initialSnapshot: {
    cashMinor: number;
    investmentMinor: number;
    receivableMinor: number;
    payableMinor: number;
  };
  useBengaliDigits: boolean;
}

const GOLD_NISAB_BHORI = 7.5;
const SILVER_NISAB_BHORI = 52.5;

export function ZakatView({
  initialSnapshot,
  useBengaliDigits,
}: ZakatViewProps) {
  const [cash, setCash] = React.useState(
    minorToInputString(initialSnapshot.cashMinor)
  );
  const [investments, setInvestments] = React.useState(
    minorToInputString(initialSnapshot.investmentMinor)
  );
  const [receivable, setReceivable] = React.useState(
    minorToInputString(initialSnapshot.receivableMinor)
  );
  const [goldValue, setGoldValue] = React.useState("0");
  const [payable, setPayable] = React.useState(
    minorToInputString(initialSnapshot.payableMinor)
  );
  const [nisabType, setNisabType] = React.useState<"SILVER" | "GOLD">("SILVER");
  const [goldBhoriPrice, setGoldBhoriPrice] = React.useState("135000");
  const [silverBhoriPrice, setSilverBhoriPrice] = React.useState("2500");

  const safeMinor = (val: string) => {
    const t = val.trim();
    if (!t || t === "0" || t === "০") return 0;
    return parseAmountToMinor(t) ?? 0;
  };

  const totalAssetsMinor =
    safeMinor(cash) +
    safeMinor(investments) +
    safeMinor(receivable) +
    safeMinor(goldValue);
  const liabilitiesMinor = safeMinor(payable);
  const netZakatableMinor = Math.max(0, totalAssetsMinor - liabilitiesMinor);

  const nisabThresholdMinor =
    nisabType === "SILVER"
      ? Math.round(safeMinor(silverBhoriPrice) * SILVER_NISAB_BHORI)
      : Math.round(safeMinor(goldBhoriPrice) * GOLD_NISAB_BHORI);

  const isEligible =
    nisabThresholdMinor > 0 && netZakatableMinor >= nisabThresholdMinor;
  const zakatMinor = isEligible ? Math.round(netZakatableMinor * 0.025) : 0;

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
          যাকাত ক্যালকুলেটর
        </h2>
        <p className="text-sm text-muted-foreground">
          আপনার বর্তমান নগদ, বিনিয়োগ, পাওনা ও দেনার লাইভ হিসাব থেকে স্বয়ংক্রিয়ভাবে
          ২.৫% যাকাত গণনা করুন
        </p>
      </div>

      {/* Result Banner */}
      <Card
        className={
          isEligible
            ? "border-emerald-200/80 bg-gradient-to-br from-emerald-50/80 to-card dark:border-emerald-500/25 dark:bg-card dark:from-emerald-500/[0.08] dark:via-card dark:to-card"
            : "border-border"
        }
      >
        <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                প্রদেয় যাকাতের পরিমাণ (২.৫%)
              </span>
              {isEligible ? (
                <Badge className="gap-1 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-3 w-3" />
                  যাকাত ফরজ হয়েছে
                </Badge>
              ) : (
                <Badge variant="outline">নিসাবের নিচে</Badge>
              )}
            </div>
            <p className="text-3xl font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
              {formatBDT(zakatMinor, useBengaliDigits)}
            </p>
            <p className="text-xs text-muted-foreground">
              নিট যাকাতযোগ্য সম্পদ:{" "}
              <strong className="tabular-nums text-foreground">
                {formatBDT(netZakatableMinor, useBengaliDigits)}
              </strong>{" "}
              · নিসাব সীমা:{" "}
              <strong className="tabular-nums text-foreground">
                {formatBDT(nisabThresholdMinor, useBengaliDigits)}
              </strong>
            </p>
          </div>
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
            <Scale className="h-6 w-6" />
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Assets & Liabilities */}
        <Card>
          <CardHeader className="pb-2.5">
            <CardTitle className="text-base">সম্পদ ও দায় (লাইভ তথ্য থেকে)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="z-cash">হাতে থাকা নগদ ও ব্যাংক ব্যালেন্স (৳)</Label>
              <Input
                id="z-cash"
                type="text"
                inputMode="decimal"
                value={cash}
                onChange={(e) => setCash(e.target.value)}
                className="font-semibold tabular-nums"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="z-inv">সঞ্চয় ও বিনিয়োগ (৳)</Label>
              <Input
                id="z-inv"
                type="text"
                inputMode="decimal"
                value={investments}
                onChange={(e) => setInvestments(e.target.value)}
                className="font-semibold tabular-nums"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="z-rec">পাওনা টাকা (আমি পাব) (৳)</Label>
              <Input
                id="z-rec"
                type="text"
                inputMode="decimal"
                value={receivable}
                onChange={(e) => setReceivable(e.target.value)}
                className="font-semibold tabular-nums"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="z-gold">সোনা/রূপা ও ব্যবসায়িক পণ্যের মূল্য (৳)</Label>
              <Input
                id="z-gold"
                type="text"
                inputMode="decimal"
                value={goldValue}
                onChange={(e) => setGoldValue(e.target.value)}
                className="font-semibold tabular-nums"
              />
            </div>

            <div className="space-y-1.5 border-t border-border/60 pt-3">
              <Label htmlFor="z-pay" className="text-amber-700 dark:text-amber-300">
                বাদ: দেনা / ঋণ (আমি দেব) (৳)
              </Label>
              <Input
                id="z-pay"
                type="text"
                inputMode="decimal"
                value={payable}
                onChange={(e) => setPayable(e.target.value)}
                className="font-semibold tabular-nums"
              />
            </div>
          </CardContent>
        </Card>

        {/* Nisab Configuration */}
        <Card>
          <CardHeader className="pb-2.5">
            <CardTitle className="text-base">নিসাব মানদণ্ড</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-secondary p-1">
              <button
                type="button"
                onClick={() => setNisabType("SILVER")}
                className={`h-10 rounded-lg text-xs font-semibold transition-colors ${
                  nisabType === "SILVER"
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                রূপা (৫২.৫ ভরি)
              </button>
              <button
                type="button"
                onClick={() => setNisabType("GOLD")}
                className={`h-10 rounded-lg text-xs font-semibold transition-colors ${
                  nisabType === "GOLD"
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                সোনা (৭.৫ ভরি)
              </button>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="z-silver-price">প্রতি ভরি রূপার বর্তমান দাম (৳)</Label>
              <Input
                id="z-silver-price"
                type="text"
                inputMode="decimal"
                value={silverBhoriPrice}
                onChange={(e) => setSilverBhoriPrice(e.target.value)}
                className="tabular-nums"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="z-gold-price">প্রতি ভরি সোনার বর্তমান দাম (৳)</Label>
              <Input
                id="z-gold-price"
                type="text"
                inputMode="decimal"
                value={goldBhoriPrice}
                onChange={(e) => setGoldBhoriPrice(e.target.value)}
                className="tabular-nums"
              />
            </div>

            <div className="flex items-start gap-2 rounded-xl border border-border/70 bg-secondary/40 p-3 text-xs leading-relaxed text-muted-foreground">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <p>
                সাধারণত দরিদ্রদের কল্যাণের জন্য ৫২.৫ ভরি রূপার নিসাব অনুসরণ করা হয়।
                নিসাব পরিমাণ সম্পদ পূর্ণ এক চন্দ্রবছর (হিজরি বছর) মালিকানায় থাকলে ২.৫%
                যাকাত ফরজ হয়। চূড়ান্ত ফতোয়ার জন্য একজন যোগ্য আলেমের পরামর্শ নিন।
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
