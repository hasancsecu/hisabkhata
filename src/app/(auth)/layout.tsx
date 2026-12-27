import Link from "next/link";
import { Wallet } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { APP_NAME, APP_TAGLINE } from "@/lib/constants";
import { toBengaliDigits } from "@/lib/currency";
import { getCurrentYearDhakaISO } from "@/lib/timezone";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const currentYear = toBengaliDigits(getCurrentYearDhakaISO());

  return (
    <div className="min-h-dvh flex flex-col bg-gradient-to-b from-emerald-50/70 via-background to-background dark:from-[#0c211b] dark:via-[#090b0f] dark:to-[#090b0f]">
      <header className="flex items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/login" className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <Wallet className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <div className="text-lg font-bold tracking-tight text-foreground">
              {APP_NAME}
            </div>
            <div className="text-[11px] text-muted-foreground">
              {APP_TAGLINE}
            </div>
          </div>
        </Link>
        <ThemeToggle />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-6 sm:px-6">
        <div className="w-full max-w-md">{children}</div>
      </main>

      <footer className="px-4 py-4 text-center text-xs text-muted-foreground pb-safe space-y-1">
        <div>
          © {currentYear} {APP_NAME} — নিরাপদ ব্যক্তিগত অর্থ ব্যবস্থাপনা
        </div>
        <div>
          Developed by{" "}
          <a
            href="https://hasancsecu.github.io/portfolio"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-foreground/80 underline underline-offset-4 transition-colors hover:text-primary"
          >
            Muhammad Hasan (Sourav)
          </a>
        </div>
      </footer>
    </div>
  );
}
