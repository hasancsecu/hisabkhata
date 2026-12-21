# হিসাবখাতা (HisabKhata)

**১০০% বাংলা (বাংলাদেশি টাকা ৳ ও `Asia/Dhaka` টাইমজোন)** মোবাইল-ফার্স্ট ব্যক্তিগত আয়-ব্যয় ও বাকি/দেনা ট্র্যাকিং ওয়েব অ্যাপ্লিকেশন। তৈরি করা হয়েছে **Next.js (App Router, TypeScript)**, **Tailwind CSS v4**, **shadcn/ui (Vaul Drawer সহ)**, **Prisma ORM**, এবং **PostgreSQL** দিয়ে।

---

## মূল বৈশিষ্ট্যসমূহ

- **সম্পূর্ণ বাংলা ইন্টারফেস**: সকল মেনু, ফর্ম, ত্রুটির বার্তা, টোস্ট, চার্ট টুলটিপ, CSV হেডার ও মেটাডেটা বাংলায়।
- **মোবাইল-ফার্স্ট ডিজাইন**:
  - ৩৬০px–৪৩০px স্ক্রিনের জন্য অপ্টিমাইজড।
  - মোবাইলে ফিক্সড **বটম নেভিগেশন বার** ও সেফ-এরিয়া প্যাডিং (`pb-safe`) এবং ডেস্কটপে কলাপসিবল সাইডবার।
  - থাম্ব-জোন **ফ্লোটিং অ্যাকশন বাটন (+ নতুন এন্ট্রি)** এবং **Vaul Bottom Drawer**।
  - মোবাইলে কার্ড লিস্ট এবং ডেস্কটপে পূর্ণাঙ্গ ডেটা টেবিল।
- **চারটি মূল অর্থের খাত**:
  - **আয় (Income)** ও **ব্যয় (Expense)**
  - **আমি পাব / পাওনা (Receivable)** ও **আমি দেব / দেনা (Payable)** — কিস্তি/আংশিক পরিশোধসহ অ্যাটমিক Prisma `$transaction` ট্র্যাকিং।
- **নির্ভুল টাকার হিসাব**: সকল পরিমাণ পূর্ণসংখ্যা মাইনর ইউনিটে (`amountMinor` — পয়সা) সংরক্ষিত, কোনো ফ্লোটিং-পয়েন্ট ত্রুটি নেই।
- **দিন, মাস ও বছরভিত্তিক রিপোর্ট**: `Asia/Dhaka (+06:00)` টাইমজোন সীমা অনুযায়ী হিসাব, Recharts চার্ট এবং **UTF-8 BOM** সহ Excel-বান্ধব **CSV এক্সপোর্ট**।
- **লাইট / ডার্ক থিম**: `next-themes` সহ জিরো-ফ্ল্যাশ ওয়ান-ক্লিক থিম টগল।
- **নিরাপদ অথেনটিকেশন**: `bcryptjs` পাসওয়ার্ড হ্যাশিং, `jose` (HS256) HTTP-only সেশন কুকি, Zod বাংলা ভ্যালিডেশন ও প্রতিটি কুয়েরিতে `userId` টেন্যান্ট আইসোলেশন।

---

## লোকাল সেটআপ

### ১. ডিপেন্ডেন্সি ইনস্টল করুন
```bash
npm install
```

### ২. এনভায়রনমেন্ট ভেরিয়েবল সেট করুন
`.env.example` কপি করে `.env` তৈরি করুন:
```bash
cp .env.example .env
```
তারপর `.env` ফাইলে আপনার PostgreSQL কানেকশন স্ট্রিং এবং একটি শক্তিশালী `SESSION_SECRET` বসান:
```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/hisabkhata?schema=public"
DIRECT_URL="postgresql://postgres:postgres@localhost:5432/hisabkhata?schema=public"
SESSION_SECRET="আপনার-ন্যূনতম-৩২-অক্ষরের-র‍্যান্ডম-সিক্রেট"
```
> সিক্রেট তৈরি করতে চালাতে পারেন: `openssl rand -base64 32`

### ৩. ডেটাবেস স্কিমা পুশ ও সিড করুন
```bash
npm run db:push
npm run db:seed
```

### ৪. ডেভ সার্ভার চালু করুন
```bash
npm run dev
```
ব্রাউজারে খুলুন: [http://localhost:3000](http://localhost:3000)

### ডেমো অ্যাকাউন্ট (সিড করার পর)
- **ইমেইল:** `demo@hisabkhata.app`
- **পাসওয়ার্ড:** `DemoUser123!`

---

## Vercel + PostgreSQL (Neon / Supabase) ডিপ্লয়মেন্ট

1. [Prisma Postgres](https://www.prisma.io/postgres), [Neon](https://neon.tech) অথবা [Supabase](https://supabase.com)-এ একটি PostgreSQL ডেটাবেস তৈরি করুন (Vercel Marketplace থেকে সরাসরি কানেক্ট করলেই `DATABASE_URL` ও `DATABASE_URL_POOLED` অটো-সেট হয়)।
2. রানটাইমে Vercel Functions স্বয়ংক্রিয়ভাবে `DATABASE_URL_POOLED` (PgBouncer পুলিংসহ) ব্যবহার করে, এবং না থাকলে `DATABASE_URL`-এ ফলব্যাক করে। Prisma CLI ও `db:push` সরাসরি `DATABASE_URL` ব্যবহার করে।
3. রিপোজিটরিটি GitHub-এ পুশ করে Vercel-এ ইম্পোর্ট করুন।
4. Vercel প্রজেক্টের **Environment Variables**-এ নিশ্চিত করুন:
   - `DATABASE_URL` (ডিরেক্ট কানেকশন স্ট্রিং)
   - `DATABASE_URL_POOLED` (ঐচ্ছিক কিন্তু Vercel-এ সুপারিশকৃত পুলড কানেকশন স্ট্রিং)
   - `SESSION_SECRET` (ন্যূনতম ৩২ অক্ষরের র‍্যান্ডম সিক্রেট)
5. Vercel ডিপ্লয়মেন্টের সময় `vercel-build` স্ক্রিপ্টটি স্বয়ংক্রিয়ভাবে `prisma generate && prisma db push --skip-generate && next build` চালায়।
6. ডিপ্লয়মেন্ট যাচাই করতে ভিজিট করুন: `https://your-app.vercel.app/api/health`

---

## প্রয়োজনীয় স্ক্রিপ্টসমূহ

| কমান্ড | কাজ |
| --- | --- |
| `npm run dev` | লোকাল ডেভেলপমেন্ট সার্ভার চালু |
| `npm run typecheck` | TypeScript টাইপ চেক (`tsc --noEmit`) |
| `npm run lint` | ESLint যাচাই |
| `npm run build` | Prisma Generate + Next.js প্রোডাকশন বিল্ড |
| `npm run db:push` | Prisma স্কিমা PostgreSQL-এ প্রয়োগ |
| `npm run db:seed` | ডেমো বাংলা ডেটা সিড (idempotent) |
# hisabkhata
