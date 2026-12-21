"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  BarChart3,
  HandCoins,
  LayoutDashboard,
  LogOut,
  ChartNoAxesCombined,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings,
  Wallet,
} from "lucide-react";
import { logoutAction } from "@/actions/auth";
import { InstallAppBanner } from "@/components/pwa/pwa-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { APP_NAME } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { CategoryOption } from "@/components/transactions/transaction-drawer";
import type { InvestmentCategoryOption } from "@/components/investments/investment-drawer";
import { QuickAddProvider, useQuickAdd } from "./quick-add-context";

const NAV_ITEMS = [
  { href: "/", label: "ড্যাশবোর্ড", icon: LayoutDashboard },
  { href: "/transactions", label: "লেনদেন", icon: ArrowLeftRight },
  { href: "/dues", label: "বাকি/দেনা", icon: HandCoins },
  { href: "/investments", label: "বিনিয়োগ", icon: ChartNoAxesCombined },
  { href: "/reports", label: "রিপোর্ট", icon: BarChart3 },
  { href: "/settings", label: "সেটিংস", icon: Settings },
] as const;

const MOBILE_NAV_ITEMS = NAV_ITEMS.slice(0, 5);

interface AppShellUser {
  id: string;
  name: string;
  email: string;
  useBengaliDigits: boolean;
}

function ShellInner({
  user,
  children,
}: {
  user: AppShellUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { openChooser } = useQuickAdd();
  const [collapsed, setCollapsed] = React.useState(false);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  const activeNav = NAV_ITEMS.find((n) => isActive(n.href)) ?? NAV_ITEMS[0];
  const userInitial = (user.name.trim().charAt(0) || "হ").toUpperCase();

  return (
    <div className="flex min-h-dvh w-full max-w-full overflow-x-clip bg-background">
      {/* Desktop Collapsible Left Sidebar */}
      <aside
        className={cn(
          "hidden md:flex md:flex-col md:sticky md:top-0 md:h-dvh border-r border-border bg-card transition-all duration-200 shrink-0",
          collapsed ? "w-[76px]" : "w-[248px]"
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-border px-3.5">
          <Link href="/" className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
              <Wallet className="h-5 w-5" />
            </div>
            {!collapsed && (
              <span className="truncate text-lg font-bold tracking-tight">{APP_NAME}</span>
            )}
          </Link>
          {!collapsed && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setCollapsed(true)}
              aria-label="সাইডবার ছোট করুন"
              className="h-9 w-9 shrink-0 rounded-lg"
            >
              <PanelLeftClose className="h-4 w-4" />
            </Button>
          )}
        </div>

        {collapsed && (
          <div className="flex justify-center pt-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setCollapsed(false)}
              aria-label="সাইডবার বড় করুন"
              className="h-9 w-9 rounded-lg"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </Button>
          </div>
        )}

        <div className="px-3 pt-4">
          <Button
            onClick={openChooser}
            className={cn("w-full shadow-sm", collapsed ? "px-0 justify-center" : "justify-center")}
            aria-label="নতুন এন্ট্রি যোগ করুন"
          >
            <Plus className="h-5 w-5" />
            {!collapsed && <span>নতুন এন্ট্রি</span>}
          </Button>
        </div>

        <nav className="flex-1 space-y-1 px-2.5 py-4" aria-label="প্রধান মেনু">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={cn(
                  "flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors",
                  collapsed && "justify-center px-0",
                  active
                    ? "bg-accent text-accent-foreground font-semibold"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}
              >
                <Icon className="h-5 w-5 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-border p-3 space-y-2">
          {!collapsed && (
            <div className="rounded-xl bg-secondary/70 px-3 py-2">
              <div className="truncate text-sm font-semibold">{user.name}</div>
              <div className="truncate text-xs text-muted-foreground">{user.email}</div>
            </div>
          )}
          <form action={logoutAction}>
            <Button
              type="submit"
              variant="ghost"
              className={cn(
                "w-full text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950/50",
                collapsed ? "justify-center px-0" : "justify-start"
              )}
              title="লগআউট"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              {!collapsed && <span>লগআউট</span>}
            </Button>
          </form>
        </div>
      </aside>

      {/* Main Area */}
      <div className="flex min-w-0 max-w-full flex-1 flex-col overflow-x-clip">
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-30 flex min-h-[64px] items-center justify-between gap-3 border-b border-border/80 bg-card/90 px-4 py-2 backdrop-blur-lg dark:bg-[#0e1218]/92 sm:h-16 sm:px-6 sm:py-0">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href="/"
              aria-label={APP_NAME}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white shadow-sm ring-1 ring-emerald-400/30 md:hidden"
            >
              <Wallet className="h-[18px] w-[18px]" />
            </Link>
            <div className="min-w-0">
              <div className="hidden truncate py-0.5 text-lg font-bold leading-normal tracking-tight md:block">
                {activeNav.label}
              </div>
              <div className="flex flex-col justify-center gap-0.5 md:hidden">
                <h1 className="truncate pt-0.5 text-[16px] font-bold leading-snug tracking-tight text-foreground">
                  {activeNav.label}
                </h1>
                <span className="truncate pb-0.5 text-[10px] font-medium leading-tight tracking-wide text-muted-foreground">
                  {APP_NAME}
                </span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="default"
              size="sm"
              onClick={openChooser}
              className="hidden sm:inline-flex md:hidden"
            >
              <Plus className="h-4 w-4" />
              <span>নতুন এন্ট্রি</span>
            </Button>

            {/* Theme Toggle Pill */}
            <ThemeToggle className="h-10 w-10 border border-border/80 bg-secondary/70 text-foreground shadow-xs hover:bg-secondary dark:bg-[#171c25] dark:border-[#262f3e]" />

            {/* Mobile Profile / Settings Avatar */}
            <Link
              href="/settings"
              aria-label="প্রোফাইল ও সেটিংস"
              title="প্রোফাইল ও সেটিংস"
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-sm font-bold transition-all active:scale-95 md:hidden",
                isActive("/settings")
                  ? "border-primary bg-primary text-primary-foreground shadow-sm"
                  : "border-emerald-500/30 bg-emerald-500/12 text-emerald-700 hover:bg-emerald-500/20 dark:border-emerald-400/25 dark:bg-emerald-500/15 dark:text-emerald-300"
              )}
            >
              {userInitial}
            </Link>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 w-full min-w-0 max-w-6xl mx-auto overflow-x-clip px-3.5 py-4 pb-28 sm:px-6 sm:py-6 md:pb-10">
          <InstallAppBanner />
          {children}
        </main>
      </div>

      {/* Floating Action Button (Compact circular thumb-zone FAB on Mobile) */}
      <button
        type="button"
        onClick={openChooser}
        aria-label="নতুন এন্ট্রি যোগ করুন"
        title="নতুন এন্ট্রি যোগ করুন"
        className="fixed bottom-[74px] right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-emerald-900/25 ring-1 ring-white/15 transition-transform active:scale-95 hover:bg-primary/90 dark:shadow-[0_8px_24px_-4px_rgba(16,185,129,0.5)] mb-safe md:hidden"
      >
        <Plus className="h-5 w-5 stroke-[2.5]" />
      </button>

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav
        aria-label="মোবাইল নেভিগেশন"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 backdrop-blur-md dark:bg-[#0e1218]/95 pb-safe md:hidden"
      >
        <div className="grid grid-cols-5">
          {MOBILE_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex min-h-[58px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-medium transition-colors",
                  active
                    ? "text-primary font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span
                  className={cn(
                    "flex h-7 w-11 items-center justify-center rounded-full transition-colors",
                    active && "bg-accent text-accent-foreground"
                  )}
                >
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <span className="truncate max-w-full leading-tight">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export function AppShell({
  user,
  categories,
  investmentCategories,
  children,
}: {
  user: AppShellUser;
  categories: CategoryOption[];
  investmentCategories: InvestmentCategoryOption[];
  children: React.ReactNode;
}) {
  return (
    <QuickAddProvider
      categories={categories}
      investmentCategories={investmentCategories}
      useBengaliDigits={user.useBengaliDigits}
    >
      <ShellInner user={user}>{children}</ShellInner>
    </QuickAddProvider>
  );
}
