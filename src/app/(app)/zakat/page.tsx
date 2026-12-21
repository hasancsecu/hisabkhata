import type { Metadata } from "next";
import { ZakatView } from "@/components/zakat/zakat-view";
import { requireUser } from "@/lib/auth";
import { getZakatSnapshot } from "@/lib/data";
import { getLatestMetalPrices } from "@/lib/metal-prices";

export const metadata: Metadata = {
  title: "যাকাত ক্যালকুলেটর",
};

export const dynamic = "force-dynamic";

export default async function ZakatPage() {
  const user = await requireUser();
  const [snapshot, metalPrices] = await Promise.all([
    getZakatSnapshot(user.id),
    getLatestMetalPrices(),
  ]);

  return (
    <ZakatView
      initialSnapshot={snapshot}
      initialMetalPrices={metalPrices}
      useBengaliDigits={user.useBengaliDigits}
    />
  );
}
