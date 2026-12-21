import type { Metadata } from "next";
import { ZakatView } from "@/components/zakat/zakat-view";
import { requireUser } from "@/lib/auth";
import { getZakatSnapshot } from "@/lib/data";

export const metadata: Metadata = {
  title: "যাকাত ক্যালকুলেটর",
};

export default async function ZakatPage() {
  const user = await requireUser();
  const snapshot = await getZakatSnapshot(user.id);

  return (
    <ZakatView
      initialSnapshot={snapshot}
      useBengaliDigits={user.useBengaliDigits}
    />
  );
}
