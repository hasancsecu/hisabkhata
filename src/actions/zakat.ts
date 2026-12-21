"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import {
  syncAndSaveMetalPrices,
  type MetalPriceSnapshot,
} from "@/lib/metal-prices";
import type { ActionResult } from "@/lib/validators";

export async function refreshMetalPricesAction(): Promise<
  ActionResult<MetalPriceSnapshot>
> {
  await requireUser();

  try {
    const snapshot = await syncAndSaveMetalPrices();
    revalidatePath("/zakat");
    return {
      ok: true,
      message: "GoldR.org থেকে আজকের সোনা ও রূপার দাম আপডেট হয়েছে",
      data: snapshot,
    };
  } catch (err) {
    console.error("refreshMetalPricesAction error:", err);
    return {
      ok: false,
      error: "GoldR.org থেকে দাম সংগ্রহ করা যায়নি। পরে আবার চেষ্টা করুন।",
    };
  }
}
