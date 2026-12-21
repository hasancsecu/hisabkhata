import Link from "next/link";
import { Wallet } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { APP_NAME, APP_TAGLINE } from "@/lib/constants";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh flex flex-col bg-gradient-to-b from-emerald-50/70 via-background to-background dark:from-emerald-950/20 dark:via-background dark:to-background">
      <header className="flex items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/login" className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <Wallet className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <div className="text-lg font-bold tracking-tight text-foreground">{APP_NAME}</div>
            <div className="text-[11px] text-muted-foreground">{APP_TAGLINE}</div>
          </div>
        </Link>
        <ThemeToggle />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-6 sm:px-6">
        <div className="w-full max-w-md">{children}</div>
      </main>

      <footer className="px-4 py-4 text-center text-xs text-muted-foreground pb-safe">
        © ২০২৬ {APP_NAME} — নিরাপদ ব্যক্তিগত অর্থ ব্যবস্থাপনা
      </footer>
    </div>
  );
}
