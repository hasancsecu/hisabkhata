import { NextRequest, NextResponse } from "next/server";
import { syncAndSaveMetalPrices } from "@/lib/metal-prices";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET?.trim();
  if (secret) {
    const authHeader = request.headers.get("authorization");
    if (authHeader !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  try {
    const snapshot = await syncAndSaveMetalPrices();
    return NextResponse.json({ ok: true, ...snapshot });
  } catch (err) {
    console.error("GET /api/cron/metal-prices error:", err);
    return NextResponse.json(
      { ok: false, error: "সোনা ও রূপার দাম আপডেট করা যায়নি" },
      { status: 500 }
    );
  }
}
