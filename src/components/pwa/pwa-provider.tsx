"use client";

import * as React from "react";
import { Download, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
  prompt(): Promise<void>;
}

interface PwaContextValue {
  canInstall: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  promptInstall: () => Promise<"accepted" | "dismissed" | "unavailable">;
  bannerDismissed: boolean;
  dismissBanner: () => void;
}

const DISMISS_STORAGE_KEY = "hisabkhata_pwa_banner_dismissed";

const PwaContext = React.createContext<PwaContextValue>({
  canInstall: false,
  isInstalled: false,
  isIOS: false,
  promptInstall: async () => "unavailable",
  bannerDismissed: true,
  dismissBanner: () => {},
});

export function usePwaInstall() {
  return React.useContext(PwaContext);
}

export function PwaProvider({ children }: { children: React.ReactNode }) {
  const [deferredPrompt, setDeferredPrompt] = React.useState<BeforeInstallPromptEvent | null>(
    null
  );
  const [isInstalled, setIsInstalled] = React.useState(false);
  const [isIOS, setIsIOS] = React.useState(false);
  const [bannerDismissed, setBannerDismissed] = React.useState(true);

  React.useEffect(() => {
    if (typeof window === "undefined") return;

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    setIsInstalled(standalone);

    const ua = window.navigator.userAgent;
    const iosDevice = /iPhone|iPad|iPod/i.test(ua);
    setIsIOS(iosDevice);

    try {
      const saved = window.localStorage.getItem(DISMISS_STORAGE_KEY);
      setBannerDismissed(saved === "1");
    } catch {
      setBannerDismissed(false);
    }

    // Register Service Worker for Chrome PWA installability & offline fallback
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .then((reg) => {
          reg.update().catch(() => {});
        })
        .catch((err) => {
          console.error("Service worker registration failed:", err);
        });
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setBannerDismissed(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const promptInstall = React.useCallback(async () => {
    if (!deferredPrompt) return "unavailable";
    try {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === "accepted") {
        setIsInstalled(true);
        setBannerDismissed(true);
      }
      setDeferredPrompt(null);
      return outcome;
    } catch {
      return "unavailable";
    }
  }, [deferredPrompt]);

  const dismissBanner = React.useCallback(() => {
    setBannerDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_STORAGE_KEY, "1");
    } catch {
      // ignore storage errors
    }
  }, []);

  const value = React.useMemo(
    () => ({
      canInstall: Boolean(deferredPrompt) && !isInstalled,
      isInstalled,
      isIOS,
      promptInstall,
      bannerDismissed,
      dismissBanner,
    }),
    [deferredPrompt, isInstalled, isIOS, promptInstall, bannerDismissed, dismissBanner]
  );

  return <PwaContext.Provider value={value}>{children}</PwaContext.Provider>;
}

export function InstallAppBanner() {
  const { canInstall, isInstalled, bannerDismissed, promptInstall, dismissBanner } =
    usePwaInstall();

  if (!canInstall || isInstalled || bannerDismissed) return null;

  return (
    <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/90 px-3.5 py-2.5 text-emerald-950 shadow-xs dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-100">
      <div className="min-w-0">
        <div className="truncate text-sm font-semibold">হিসাবখাতা অ্যাপ ইনস্টল করুন</div>
        <div className="truncate text-xs text-emerald-800/80 dark:text-emerald-300/80">
          দ্রুত অ্যাক্সেসের জন্য হোম স্ক্রিন বা ডেস্কটপে যুক্ত করুন
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <Button
          type="button"
          size="sm"
          onClick={() => {
            void promptInstall();
          }}
          className="bg-emerald-600 text-white hover:bg-emerald-700"
        >
          <Download className="h-4 w-4" />
          <span>ইনস্টল</span>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={dismissBanner}
          aria-label="বন্ধ করুন"
          className="h-9 w-9 text-emerald-800 hover:bg-emerald-100 dark:text-emerald-200 dark:hover:bg-emerald-900/60"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
