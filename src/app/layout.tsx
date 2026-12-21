import type { Metadata, Viewport } from "next";
import { Hind_Siliguri } from "next/font/google";
import { Toaster } from "sonner";
import { ThemeProvider } from "@/components/theme-provider";
import "./globals.css";

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-hind-siliguri",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "হিসাবখাতা — ব্যক্তিগত আয়-ব্যয় ও বাকি/দেনা ট্র্যাকার",
    template: "%s | হিসাবখাতা",
  },
  description:
    "সহজ ও নিরাপদ বাংলা ব্যক্তিগত হিসাবখাতা। দৈনিক আয়, ব্যয়, পাওনা, দেনা এবং দিন-মাস-বছরভিত্তিক রিপোর্ট এক জায়গায়।",
  applicationName: "হিসাবখাতা",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "হিসাবখাতা",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8fafc" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1120" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="bn" suppressHydrationWarning className={hindSiliguri.variable}>
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem={false}
          themes={["light", "dark"]}
          disableTransitionOnChange
        >
          {children}
          <Toaster
            position="top-center"
            richColors
            closeButton
            toastOptions={{
              className: "font-sans text-sm",
            }}
          />
        </ThemeProvider>
      </body>
    </html>
  );
}
