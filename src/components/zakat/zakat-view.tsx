"use client";

import * as React from "react";
import { CheckCircle2, ExternalLink, Info, RefreshCw, Scale } from "lucide-react";
import { toast } from "sonner";
import { refreshMetalPricesAction } from "@/actions/zakat";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  formatBDT,
  formatDigits,
  minorToInputString,
  parseAmountToMinor,
} from "@/lib/currency";
import type { MetalPriceSnapshot } from "@/lib/metal-prices";
import { formatDhakaDate } from "@/lib/timezone";

interface ZakatViewProps {
  initialSnapshot: {
    cashMinor: number;
    investmentMinor: number;
    receivableMinor: number;
    payableMinor: number;
  };
  initialMetalPrices: MetalPriceSnapshot;
  useBengaliDigits: boolean;
}

const GOLD_NISAB_BHORI = 7.5;
const SILVER_NISAB_BHORI = 52.5;

export function ZakatView({
  initialSnapshot,
  initialMetalPrices,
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
  const [metalMeta, setMetalMeta] =
    React.useState<MetalPriceSnapshot>(initialMetalPrices);
  const [goldBhoriPrice, setGoldBhoriPrice] = React.useState(
    String(initialMetalPrices.gold21kOldSellBdt)
  );
  const [silverBhoriPrice, setSilverBhoriPrice] = React.useState(
    String(initialMetalPrices.silver21kBdt)
  );
  const [isRefreshing, startRefresh] = React.useTransition();

  React.useEffect(() => {
    setMetalMeta(initialMetalPrices);
    setGoldBhoriPrice(String(initialMetalPrices.gold21kOldSellBdt));
    setSilverBhoriPrice(String(initialMetalPrices.silver21kBdt));
  }, [initialMetalPrices]);

  const handleRefreshPrices = () => {
    startRefresh(async () => {
      const res = await refreshMetalPricesAction();
      if (!res.ok || !res.data) {
        toast.error(res.ok ? "দাম আপডেট করা যায়নি" : res.error);
        return;
      }
      setMetalMeta(res.data);
      setGoldBhoriPrice(String(res.data.gold21kOldSellBdt));
      setSilverBhoriPrice(String(res.data.silver21kBdt));
      toast.success(res.message ?? "সোনা ও রূপার দাম আপডেট হয়েছে");
    });
  };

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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
            যাকাত ক্যালকুলেটর
          </h2>
          <p className="text-sm text-muted-foreground">
            আপনার বর্তমান নগদ, বিনিয়োগ, পাওনা ও দেনার লাইভ হিসাব থেকে স্বয়ংক্রিয়ভাবে
            ২.৫% যাকাত গণনা করুন
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleRefreshPrices}
          disabled={isRefreshing}
          className="shrink-0"
        >
          <RefreshCw
            className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
          />
          <span>{isRefreshing ? "আপডেট হচ্ছে..." : "আজকের দাম আনুন"}</span>
        </Button>
      </div>

      {/* Live GoldR.org Rate Banner */}
      <div className="flex flex-col gap-2 rounded-2xl border border-border/80 bg-secondary/40 px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <a
            href={metalMeta.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
          >
            <span>সূত্র: GoldR.org</span>
            <ExternalLink className="h-3 w-3" />
          </a>
          <span className="text-muted-foreground">
            ২১ ক্যারেট সোনা (পুরাতন বিক্রয়):{" "}
            <strong className="tabular-nums text-foreground">
              {formatBDT(metalMeta.gold21kOldSellBdt * 100, useBengaliDigits)}
            </strong>
          </span>
          <span className="text-muted-foreground">
            ২১ ক্যারেট রূপা:{" "}
            <strong className="tabular-nums text-foreground">
              {formatBDT(metalMeta.silver21kBdt * 100, useBengaliDigits)}
            </strong>
          </span>
        </div>
        <span className="shrink-0 text-[11px] text-muted-foreground">
          {metalMeta.sourceUpdatedAt
            ? `বাজুস আপডেট: ${formatDigits(metalMeta.sourceUpdatedAt, useBengaliDigits)}`
            : `সংগৃহীত: ${formatDhakaDate(metalMeta.fetchedAt, useBengaliDigits)}`}
        </span>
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
            <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-border/70 bg-secondary/80 p-1 dark:bg-[#0d1016]">
              <button
                type="button"
                onClick={() => setNisabType("SILVER")}
                className={`h-10 rounded-lg text-xs font-semibold transition-all ${
                  nisabType === "SILVER"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                রূপা (৫২.৫ ভরি)
              </button>
              <button
                type="button"
                onClick={() => setNisabType("GOLD")}
                className={`h-10 rounded-lg text-xs font-semibold transition-all ${
                  nisabType === "GOLD"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                সোনা (৭.৫ ভরি)
              </button>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="z-silver-price">
                চান্দি / রুপার দাম (প্রতি ভরি — 21 Karat Silver) (৳)
              </Label>
              <Input
                id="z-silver-price"
                type="text"
                inputMode="decimal"
                value={silverBhoriPrice}
                onChange={(e) => setSilverBhoriPrice(e.target.value)}
                className="tabular-nums font-semibold"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="z-gold-price">
                পুরাতন বিক্রয় মূল্য (প্রতি ভরি — 21 Karat Gold) (৳)
              </Label>
              <Input
                id="z-gold-price"
                type="text"
                inputMode="decimal"
                value={goldBhoriPrice}
                onChange={(e) => setGoldBhoriPrice(e.target.value)}
                className="tabular-nums font-semibold"
              />
            </div>

            <div className="flex items-start gap-2 rounded-xl border border-border/70 bg-secondary/40 p-3 text-xs leading-relaxed text-muted-foreground">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <p>
                প্রতিদিন সকাল ১০:৩০টায় (বাংলাদেশ সময়) GoldR.org থেকে ২১ ক্যারেট সোনার
                পুরাতন বিক্রয় মূল্য ও ২১ ক্যারেট রূপার দাম স্বয়ংক্রিয়ভাবে আপডেট হয়।
                চাইলে যেকোনো সময় উপরের বাটনে ক্লিক করে অথবা সরাসরি সংখ্যা বদলে হিসাব
                করতে পারবেন।
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
