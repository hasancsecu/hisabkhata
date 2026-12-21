import { NextRequest, NextResponse } from "next/server";
import { applySingleRecurringRule } from "@/actions/recurring";
import { prisma } from "@/lib/prisma";
import { getCurrentMonthDhakaISO, getDhakaDateParts } from "@/lib/timezone";

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET?.trim();
  if (secret) {
    const authHeader = request.headers.get("authorization");
    if (authHeader !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  try {
    const nowParts = getDhakaDateParts(new Date());
    const currentMonth = getCurrentMonthDhakaISO();

    const dueRules = await prisma.recurringRule.findMany({
      where: {
        active: true,
        dayOfMonth: { lte: nowParts.day },
        OR: [{ lastAppliedMonth: null }, { lastAppliedMonth: { not: currentMonth } }],
      },
      select: { id: true, userId: true },
    });

    let applied = 0;
    for (const rule of dueRules) {
      const ok = await applySingleRecurringRule(
        rule.id,
        rule.userId,
        currentMonth,
        nowParts.day
      );
      if (ok) applied++;
    }

    return NextResponse.json({
      ok: true,
      month: currentMonth,
      checked: dueRules.length,
      applied,
    });
  } catch (err) {
    console.error("GET /api/cron/recurring error:", err);
    return NextResponse.json({ ok: false, error: "Cron error" }, { status: 500 });
  }
}
