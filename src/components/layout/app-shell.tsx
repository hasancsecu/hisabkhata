"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeftRight,
  BarChart3,
  ChartNoAxesCombined,
  Grid2x2,
  HandCoins,
  Inbox,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Mail,
  PanelLeftClose,
  PanelLeftOpen,
  PieChart,
  Plus,
  Repeat,
  Search,
  Settings,
  ShieldCheck,
  Target,
} from "lucide-react";
import type { UserRole } from "@prisma/client";
import { logoutAction } from "@/actions/auth";
import { AppLogo } from "@/components/brand/app-logo";
import { OfflineSyncPill } from "@/components/pwa/offline-sync-pill";
import { InstallAppBanner } from "@/components/pwa/pwa-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { APP_NAME } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { CategoryOption } from "@/components/transactions/transaction-drawer";
import type { InvestmentCategoryOption } from "@/components/investments/investment-drawer";
import { GlobalSearch } from "./global-search";
import { QuickAddProvider, useQuickAdd } from "./quick-add-context";

const PRIMARY_NAV_ITEMS = [
  { href: "/", label: "ড্যাশবোর্ড", icon: LayoutDashboard },
  { href: "/transactions", label: "লেনদেন", icon: ArrowLeftRight },
  { href: "/dues", label: "বাকি/দেনা", icon: HandCoins },
  { href: "/investments", label: "বিনিয়োগ", icon: ChartNoAxesCombined },
  { href: "/reports", label: "রিপোর্ট", icon: BarChart3 },
] as const;

const TOOLS_NAV_ITEMS = [
  { href: "/budgets", label: "বাজেট", icon: PieChart },
  { href: "/recurring", label: "পুনরাবৃত্ত", icon: Repeat },
  { href: "/goals", label: "লক্ষ্যমাত্রা", icon: Target },
  { href: "/contact", label: "যোগাযোগ / সহায়তা", icon: LifeBuoy },
  { href: "/settings", label: "সেটিংস", icon: Settings },
] as const;

const MOBILE_PRIMARY_ITEMS = PRIMARY_NAV_ITEMS.slice(0, 4);

interface AppShellUser {
  id: string;
  name: string;
  email: string;
  role?: UserRole;
  mustChangePassword?: boolean;
  useBengaliDigits: boolean;
}

function MobileNavItemContent({
  icon: Icon,
  label,
  active,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  active: boolean;
}) {
  return (
    <>
      <span
        aria-hidden="true"
        className={cn(
          "absolute top-0 h-[3px] rounded-b-full transition-all duration-200",
          active ? "w-8 bg-primary opacity-100" : "w-0 bg-transparent opacity-0"
        )}
      />
      <span
        className={cn(
          "flex h-7 w-12 items-center justify-center rounded-full transition-all duration-200",
          active
            ? "bg-primary text-primary-foreground shadow-sm shadow-emerald-600/30 dark:shadow-emerald-500/25"
            : "bg-transparent"
        )}
      >
        <Icon className={cn("h-[18px] w-[18px]", active && "stroke-[2.3]")} />
      </span>
      <span
        className={cn(
          "max-w-full truncate leading-tight transition-colors",
          active ? "font-bold text-primary" : "font-medium"
        )}
      >
        {label}
      </span>
    </>
  );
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
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [moreOpen, setMoreOpen] = React.useState(false);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href === "/admin") {
      return pathname === "/admin" || pathname.startsWith("/admin/users/");
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const isAdmin = user.role === "ADMIN";
  const adminNavItems = React.useMemo(
    () => [
      { href: "/admin", label: "অ্যাডমিন প্যানেল", icon: ShieldCheck },
      { href: "/admin/messages", label: "ব্যবহারকারীর বার্তা", icon: Inbox },
      { href: "/admin/email", label: "ইমেইল পাঠান", icon: Mail },
      { href: "/settings", label: "সেটিংস", icon: Settings },
    ],
    []
  );
  const toolsNavItems = React.useMemo(
    () => (isAdmin ? adminNavItems : [...TOOLS_NAV_ITEMS]),
    [isAdmin, adminNavItems]
  );
  const allNavItems = React.useMemo(
    () => (isAdmin ? adminNavItems : [...PRIMARY_NAV_ITEMS, ...TOOLS_NAV_ITEMS]),
    [isAdmin, adminNavItems]
  );
  const mobileMoreItems = React.useMemo(
    () => [
      { href: "/reports", label: "রিপোর্ট", icon: BarChart3 },
      ...TOOLS_NAV_ITEMS,
    ],
    []
  );

  const activeNav =
    allNavItems.find((n) => isActive(n.href)) ??
    (isAdmin ? adminNavItems[0] : PRIMARY_NAV_ITEMS[0]);
  const isMoreActive = mobileMoreItems.some((n) => isActive(n.href));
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
          <Link href="/" prefetch={false} className="flex items-center gap-2.5 overflow-hidden">
            <AppLogo size="md" />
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

        {!isAdmin && (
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
        )}

        <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-4" aria-label="প্রধান মেনু">
          {!isAdmin &&
            PRIMARY_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={false}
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

          <div className={cn(!isAdmin && "pt-3")}>
            {!collapsed && (
              <p className="px-3 pb-1 text-[11px] font-semibold text-muted-foreground/80">
                {isAdmin ? "অ্যাডমিন মেনু" : "পরিকল্পনা ও টুলস"}
              </p>
            )}
            <div className="space-y-1">
              {toolsNavItems.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch={false}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      "flex min-h-[42px] items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors",
                      collapsed && "justify-center px-0",
                      active
                        ? "bg-accent text-accent-foreground font-semibold"
                        : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                    )}
                  >
                    <Icon className="h-[18px] w-[18px] shrink-0" />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          </div>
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
              prefetch={false}
              aria-label={APP_NAME}
              className="shrink-0 md:hidden"
            >
              <AppLogo size="sm" />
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
            <OfflineSyncPill useBengaliDigits={user.useBengaliDigits} />

            <Button
              variant="outline"
              size="icon"
              onClick={() => setSearchOpen(true)}
              aria-label="খুঁজুন (Ctrl+K)"
              title="খুঁজুন (Ctrl+K)"
              className="h-10 w-10 rounded-full border-border/80 bg-secondary/70 hover:bg-secondary dark:bg-[#171c25] dark:border-[#262f3e]"
            >
              <Search className="h-4 w-4" />
            </Button>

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
              prefetch={false}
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
          {user.mustChangePassword && (
            <Link
              href="/settings"
              prefetch={false}
              className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-amber-500/40 bg-amber-50/90 px-3.5 py-2.5 text-xs font-medium text-amber-950 transition-colors hover:bg-amber-100/80 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200 sm:text-sm"
            >
              <span className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>
                  নিরাপত্তার জন্য অনুগ্রহ করে সেটিংস থেকে আপনার অস্থায়ী পাসওয়ার্ডটি পরিবর্তন করুন।
                </span>
              </span>
              <span className="shrink-0 font-semibold underline">পরিবর্তন করুন</span>
            </Link>
          )}
          {children}
        </main>
      </div>

      {/* Floating Action Button (Compact circular thumb-zone FAB on Mobile) */}
      {!isAdmin && (
        <button
          type="button"
          onClick={openChooser}
          aria-label="নতুন এন্ট্রি যোগ করুন"
          title="নতুন এন্ট্রি যোগ করুন"
          className="fixed bottom-[78px] right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-emerald-900/25 ring-1 ring-white/15 transition-transform active:scale-95 hover:bg-primary/90 dark:shadow-[0_8px_24px_-4px_rgba(16,185,129,0.5)] mb-safe md:hidden"
        >
          <Plus className="h-5 w-5 stroke-[2.5]" />
        </button>
      )}

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav
        aria-label="মোবাইল নেভিগেশন"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border/90 bg-card/95 shadow-[0_-4px_20px_-6px_rgba(15,23,42,0.08)] backdrop-blur-md dark:bg-[#0e1218]/95 dark:shadow-[0_-4px_24px_-6px_rgba(0,0,0,0.45)] pb-safe md:hidden"
      >
        {isAdmin ? (
          <div className="grid grid-cols-4 px-1">
            {adminNavItems.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={false}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex min-h-[60px] flex-col items-center justify-center gap-1 px-1 pb-1.5 pt-2 text-[11px] transition-transform active:scale-95",
                    active
                      ? "text-primary"
                      : "text-muted-foreground/85 hover:text-foreground"
                  )}
                >
                  <MobileNavItemContent
                    icon={item.icon}
                    label={item.label}
                    active={active}
                  />
                </Link>
              );
            })}
          </div>
        ) : (
        <div className="grid grid-cols-5 px-1">
          {MOBILE_PRIMARY_ITEMS.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={false}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex min-h-[60px] flex-col items-center justify-center gap-1 px-1 pb-1.5 pt-2 text-[11px] transition-transform active:scale-95",
                  active
                    ? "text-primary"
                    : "text-muted-foreground/85 hover:text-foreground"
                )}
              >
                <MobileNavItemContent
                  icon={item.icon}
                  label={item.label}
                  active={active}
                />
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            aria-expanded={moreOpen}
            className={cn(
              "relative flex min-h-[60px] flex-col items-center justify-center gap-1 px-1 pb-1.5 pt-2 text-[11px] transition-transform active:scale-95",
              isMoreActive
                ? "text-primary"
                : "text-muted-foreground/85 hover:text-foreground"
            )}
          >
            <MobileNavItemContent
              icon={Grid2x2}
              label="আরও"
              active={isMoreActive}
            />
          </button>
        </div>
        )}
      </nav>

      {/* Mobile "আরও" Sheet */}
      <Drawer open={moreOpen} onOpenChange={setMoreOpen}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>পরিকল্পনা ও আরও টুলস</DrawerTitle>
            <DrawerDescription>সব পেজ ও ক্যালকুলেটর এখানে পাবেন</DrawerDescription>
          </DrawerHeader>
          <div className="grid grid-cols-3 gap-2.5 px-4 pb-6 pt-2">
            {mobileMoreItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={false}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMoreOpen(false)}
                  className={cn(
                    "flex flex-col items-center justify-center gap-2 rounded-2xl border p-3.5 text-center transition-all active:scale-95",
                    active
                      ? "border-primary bg-primary/10 text-primary ring-1 ring-primary/30 dark:bg-primary/15"
                      : "border-border bg-secondary/40 hover:bg-secondary"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-9 w-9 items-center justify-center rounded-xl transition-colors",
                      active
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "bg-transparent"
                    )}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span
                    className={cn(
                      "text-xs leading-snug",
                      active ? "font-bold" : "font-semibold"
                    )}
                  >
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </DrawerContent>
      </Drawer>

      {/* Global Search Dialog (Cmd/Ctrl + K) */}
      <GlobalSearch
        open={searchOpen}
        onOpenChange={setSearchOpen}
        useBengaliDigits={user.useBengaliDigits}
        isAdmin={isAdmin}
      />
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
