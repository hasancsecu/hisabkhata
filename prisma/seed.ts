import { PrismaClient, type TransactionType, type DueDirection, type DueStatus } from "@prisma/client";
import bcrypt from "bcryptjs";
import { ALL_ADMIN_SCOPES } from "../src/lib/admin-scopes";
import {
  DEFAULT_CATEGORIES,
  DEFAULT_INVESTMENT_CATEGORIES,
  DEMO_EMAIL,
  DEMO_PASSWORD,
} from "../src/lib/constants";
import { DHAKA_OFFSET, getDhakaDateParts } from "../src/lib/timezone";

const prisma = new PrismaClient();

function dhakaDate(year: number, month: number, day: number, hour = 10, minute = 0): Date {
  const y = String(year).padStart(4, "0");
  const m = String(month).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  const h = String(hour).padStart(2, "0");
  const min = String(minute).padStart(2, "0");
  return new Date(`${y}-${m}-${d}T${h}:${min}:00.000${DHAKA_OFFSET}`);
}

function shiftMonth(year: number, month: number, delta: number): { year: number; month: number } {
  const total = year * 12 + (month - 1) + delta;
  return {
    year: Math.floor(total / 12),
    month: (total % 12) + 1,
  };
}

async function main() {
  console.log("হিসাবখাতা ডেমো ডেটা সিড করা হচ্ছে...");

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const user = await prisma.user.upsert({
    where: { email: DEMO_EMAIL },
    update: {},
    create: {
      email: DEMO_EMAIL,
      name: "তানভীর আহমেদ",
      passwordHash,
      timezone: "Asia/Dhaka",
      currency: "BDT",
      useBengaliDigits: true,
    },
  });

  // Ensure default categories exist idempotently
  await prisma.category.createMany({
    data: DEFAULT_CATEGORIES.map((cat) => ({
      userId: user.id,
      name: cat.name,
      type: cat.type,
      color: cat.color,
    })),
    skipDuplicates: true,
  });

  // Ensure default investment categories exist idempotently
  await prisma.investmentCategory.createMany({
    data: DEFAULT_INVESTMENT_CATEGORIES.map((cat) => ({
      userId: user.id,
      name: cat.name,
      color: cat.color,
    })),
    skipDuplicates: true,
  });

  const categories = await prisma.category.findMany({ where: { userId: user.id } });
  const catId = (name: string, type: TransactionType) =>
    categories.find((c) => c.name === name && c.type === type)?.id ?? null;

  const existingTxCount = await prisma.transaction.count({ where: { userId: user.id } });
  const existingDueCount = await prisma.dueRecord.count({ where: { userId: user.id } });

  const now = getDhakaDateParts(new Date());
  const curY = now.year;
  const curM = now.month;
  const todayD = now.day;

  if (existingTxCount === 0) {
    const sampleTransactions: Array<{
      type: TransactionType;
      categoryName: string;
      taka: number;
      occurredAt: Date;
      note: string;
    }> = [];

    // Current month & last 5 months realistic data
    for (let offset = 0; offset >= -5; offset--) {
      const { year, month } = shiftMonth(curY, curM, offset);
      const isCurrent = offset === 0;
      const capDay = isCurrent ? Math.max(1, todayD) : 28;
      const day = (target: number) => Math.min(target, capDay);

      sampleTransactions.push(
        {
          type: "INCOME",
          categoryName: "বেতন",
          taka: 55000,
          occurredAt: dhakaDate(year, month, day(1), 11, 15),
          note: "মাসিক অফিস বেতন",
        },
        {
          type: "EXPENSE",
          categoryName: "বাসা ভাড়া",
          taka: 16500,
          occurredAt: dhakaDate(year, month, day(3), 18, 30),
          note: "মাসিক বাসা ভাড়া ও সার্ভিস চার্জ",
        },
        {
          type: "EXPENSE",
          categoryName: "বিল (বিদ্যুৎ/গ্যাস/পানি)",
          taka: 2800 + Math.abs(offset) * 180,
          occurredAt: dhakaDate(year, month, day(5), 14, 0),
          note: "বিদ্যুৎ ও গ্যাস বিল পরিশোধ",
        },
        {
          type: "EXPENSE",
          categoryName: "ইন্টারনেট ও মোবাইল",
          taka: 1500,
          occurredAt: dhakaDate(year, month, day(6), 16, 45),
          note: "ব্রডব্যান্ড ও মোবাইল রিচার্জ",
        },
        {
          type: "EXPENSE",
          categoryName: "বাজার",
          taka: 5200 + Math.abs(offset) * 350,
          occurredAt: dhakaDate(year, month, day(8), 9, 20),
          note: "সাপ্তাহিক কাঁচাবাজার ও মুদি সদাই",
        },
        {
          type: "INCOME",
          categoryName: "ফ্রিল্যান্সিং",
          taka: offset % 2 === 0 ? 18500 : 12000,
          occurredAt: dhakaDate(year, month, day(11), 20, 10),
          note: "ওয়েব ডিজাইন প্রজেক্ট পেমেন্ট",
        },
        {
          type: "EXPENSE",
          categoryName: "যাতায়াত",
          taka: 3100,
          occurredAt: dhakaDate(year, month, day(14), 19, 0),
          note: "মেট্রোরেল ও রিকশা ভাড়া",
        },
        {
          type: "EXPENSE",
          categoryName: "খাবার ও রেস্টুরেন্ট",
          taka: 2250,
          occurredAt: dhakaDate(year, month, day(16), 21, 15),
          note: "পরিবারের সাথে রাতের খাবার",
        },
        {
          type: "EXPENSE",
          categoryName: "চিকিৎসা",
          taka: offset === -2 ? 3400 : 850,
          occurredAt: dhakaDate(year, month, day(18), 17, 40),
          note: "ফার্মেসি থেকে ওষুধ ক্রয়",
        },
        {
          type: "EXPENSE",
          categoryName: "বাজার",
          taka: 4100,
          occurredAt: dhakaDate(year, month, day(20), 10, 5),
          note: "মাছ, মাংস ও চাল কেনা",
        }
      );

      if (!isCurrent || todayD >= 22) {
        sampleTransactions.push({
          type: "EXPENSE",
          categoryName: "কেনাকাটা",
          taka: 2900,
          occurredAt: dhakaDate(year, month, day(22), 19, 30),
          note: "প্রয়োজনীয় পোশাক ও গৃহস্থালি সামগ্রী",
        });
      }
    }

    // Add today's realistic entries so "দিন" report and 7-day chart pop immediately
    sampleTransactions.push(
      {
        type: "EXPENSE",
        categoryName: "বাজার",
        taka: 1450,
        occurredAt: dhakaDate(curY, curM, todayD, 8, 45),
        note: "সকালের সবজি, ডিম ও ফল",
      },
      {
        type: "EXPENSE",
        categoryName: "যাতায়াত",
        taka: 220,
        occurredAt: dhakaDate(curY, curM, todayD, 10, 15),
        note: "অফিস যাতায়াত",
      },
      {
        type: "INCOME",
        categoryName: "বোনাস ও উপহার",
        taka: 3500,
        occurredAt: dhakaDate(curY, curM, todayD, 11, 30),
        note: "ক্লায়েন্ট টিপস / রেফারেল বোনাস",
      }
    );

    // Previous year entries for Year-wise comparison
    const prevY = curY - 1;
    sampleTransactions.push(
      {
        type: "INCOME",
        categoryName: "বেতন",
        taka: 50000,
        occurredAt: dhakaDate(prevY, 10, 2, 11, 0),
        note: "অক্টোবর মাসের বেতন",
      },
      {
        type: "EXPENSE",
        categoryName: "বাসা ভাড়া",
        taka: 15000,
        occurredAt: dhakaDate(prevY, 10, 5, 18, 0),
        note: "বাসা ভাড়া",
      },
      {
        type: "INCOME",
        categoryName: "ব্যবসা",
        taka: 24000,
        occurredAt: dhakaDate(prevY, 11, 12, 15, 30),
        note: "অনলাইন স্টোর লভ্যাংশ",
      },
      {
        type: "EXPENSE",
        categoryName: "কেনাকাটা",
        taka: 11500,
        occurredAt: dhakaDate(prevY, 11, 19, 20, 0),
        note: "শীতের কাপড় ও ইলেকট্রনিক্স",
      },
      {
        type: "INCOME",
        categoryName: "বেতন",
        taka: 52000,
        occurredAt: dhakaDate(prevY, 12, 1, 11, 0),
        note: "ডিসেম্বর মাসের বেতন",
      },
      {
        type: "EXPENSE",
        categoryName: "শিক্ষা",
        taka: 8500,
        occurredAt: dhakaDate(prevY, 12, 10, 12, 30),
        note: "অনলাইন কোর্স ফি",
      }
    );

    await prisma.transaction.createMany({
      data: sampleTransactions.map((tx) => ({
        userId: user.id,
        categoryId: catId(tx.categoryName, tx.type),
        type: tx.type,
        amountMinor: Math.round(tx.taka * 100),
        occurredAt: tx.occurredAt,
        note: tx.note,
      })),
    });

    console.log(`${sampleTransactions.length}টি লেনদেন যোগ করা হয়েছে।`);
  }

  if (existingDueCount === 0) {
    const dueSeed: Array<{
      counterpartyName: string;
      counterpartyPhone: string;
      direction: DueDirection;
      principalTaka: number;
      dueDate: Date | null;
      note: string;
      payments: Array<{ taka: number; paidAt: Date; note: string }>;
    }> = [
      {
        counterpartyName: "রাকিব হাসান",
        counterpartyPhone: "01711-223344",
        direction: "RECEIVABLE",
        principalTaka: 12000,
        dueDate: dhakaDate(curY, curM, Math.min(28, todayD + 5), 12, 0),
        note: "ল্যাপটপ মেরামতের জন্য ধার দিয়েছিলাম",
        payments: [
          {
            taka: 4500,
            paidAt: dhakaDate(curY, curM, Math.max(1, todayD - 4), 17, 30),
            note: "বিকাশে প্রথম কিস্তি",
          },
        ],
      },
      {
        counterpartyName: "সুমন স্টোর (মুদি দোকান)",
        counterpartyPhone: "01819-556677",
        direction: "PAYABLE",
        principalTaka: 3850,
        dueDate: dhakaDate(curY, curM, Math.min(28, todayD + 3), 12, 0),
        note: "চলতি মাসের বাকি সদাই",
        payments: [],
      },
      {
        counterpartyName: "ফারহানা ইয়াসমিন",
        counterpartyPhone: "01912-889900",
        direction: "RECEIVABLE",
        principalTaka: 8000,
        dueDate: dhakaDate(curY, curM, Math.max(1, todayD - 2), 12, 0),
        note: "কক্সবাজার ট্যুরের হোটেল বিল শেয়ার",
        payments: [],
      },
      {
        counterpartyName: "কামাল উদ্দিন (বড় ভাই)",
        counterpartyPhone: "01715-334455",
        direction: "PAYABLE",
        principalTaka: 20000,
        dueDate: dhakaDate(shiftMonth(curY, curM, 1).year, shiftMonth(curY, curM, 1).month, 10, 12, 0),
        note: "জরুরি প্রয়োজনে ধার নেওয়া",
        payments: [
          {
            taka: 7500,
            paidAt: dhakaDate(curY, curM, Math.max(1, todayD - 6), 19, 0),
            note: "ব্যাংক ট্রান্সফারে পরিশোধ",
          },
        ],
      },
      {
        counterpartyName: "মাহমুদ ট্রেডার্স",
        counterpartyPhone: "01670-112233",
        direction: "RECEIVABLE",
        principalTaka: 15000,
        dueDate: null,
        note: "ডিজাইন কাজের চূড়ান্ত পেমেন্ট",
        payments: [
          {
            taka: 15000,
            paidAt: dhakaDate(curY, curM, Math.max(1, todayD - 8), 16, 0),
            note: "সম্পূর্ণ বিল পরিশোধিত",
          },
        ],
      },
    ];

    for (const d of dueSeed) {
      const principalMinor = d.principalTaka * 100;
      const settledMinor = d.payments.reduce((sum, p) => sum + p.taka * 100, 0);
      const status: DueStatus =
        settledMinor >= principalMinor ? "SETTLED" : settledMinor > 0 ? "PARTIAL" : "OPEN";

      const record = await prisma.dueRecord.create({
        data: {
          userId: user.id,
          counterpartyName: d.counterpartyName,
          counterpartyPhone: d.counterpartyPhone,
          direction: d.direction,
          principalMinor,
          settledMinor,
          dueDate: d.dueDate,
          status,
          note: d.note,
        },
      });

      if (d.payments.length > 0) {
        await prisma.duePayment.createMany({
          data: d.payments.map((p) => ({
            dueRecordId: record.id,
            userId: user.id,
            amountMinor: p.taka * 100,
            paidAt: p.paidAt,
            note: p.note,
          })),
        });
      }
    }

    console.log(`${dueSeed.length}টি বাকি/দেনা রেকর্ড যোগ করা হয়েছে।`);
  }

  // Ensure Admin User exists idempotently
  const adminEmail = "admin@hisabkhata.com";
  const adminTempPasswordHash = await bcrypt.hash("123456", 10);
  const adminUser = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      role: "ADMIN",
      isActive: true,
      adminScopes: ALL_ADMIN_SCOPES,
    },
    create: {
      email: adminEmail,
      name: "সিস্টেম অ্যাডমিন",
      passwordHash: adminTempPasswordHash,
      role: "ADMIN",
      isActive: true,
      adminScopes: ALL_ADMIN_SCOPES,
      mustChangePassword: true,
      timezone: "Asia/Dhaka",
      currency: "BDT",
      useBengaliDigits: true,
    },
  });

  await prisma.category.createMany({
    data: DEFAULT_CATEGORIES.map((cat) => ({
      userId: adminUser.id,
      name: cat.name,
      type: cat.type,
      color: cat.color,
    })),
    skipDuplicates: true,
  });

  await prisma.investmentCategory.createMany({
    data: DEFAULT_INVESTMENT_CATEGORIES.map((cat) => ({
      userId: adminUser.id,
      name: cat.name,
      color: cat.color,
    })),
    skipDuplicates: true,
  });

  console.log(`সিড সম্পন্ন! ডেমো লগইন -> ইমেইল: ${DEMO_EMAIL} | পাসওয়ার্ড: ${DEMO_PASSWORD}`);
  console.log(`অ্যাডমিন লগইন -> ইমেইল: ${adminEmail} | অস্থায়ী পাসওয়ার্ড: 123456`);
}

main()
  .catch((err) => {
    console.error("সিড করতে সমস্যা হয়েছে:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
