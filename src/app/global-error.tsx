"use client";

import { useEffect } from "react";
import { Hind_Siliguri } from "next/font/google";
import { AlertOctagon, Home, RotateCcw } from "lucide-react";

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

/**
 * Root-level fallback rendered when an error occurs inside the root layout itself.
 * Must define its own <html> and <body> tags and stay self-contained.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Global error:", error);
  }, [error]);

  return (
    <html lang="bn" className={hindSiliguri.className}>
      <head>
        <title>গুরুতর ত্রুটি | হিসাবখাতা</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <style>{`
          body {
            margin: 0;
            min-height: 100dvh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 1.5rem 1rem;
            background: #f8fafc;
            color: #0f172a;
            -webkit-font-smoothing: antialiased;
          }
          .ge-card {
            width: 100%;
            max-width: 28rem;
            background: #ffffff;
            border: 1px solid #fecdd3;
            border-radius: 1.25rem;
            padding: 2rem 1.5rem;
            text-align: center;
            box-shadow: 0 20px 45px -20px rgba(15, 23, 42, 0.16);
          }
          .ge-icon {
            width: 4rem;
            height: 4rem;
            margin: 0 auto 1rem;
            border-radius: 1rem;
            display: flex;
            align-items: center;
            justify-content: center;
            background: #fff1f2;
            color: #be123c;
            border: 1px solid #fecdd3;
          }
          .ge-title {
            margin: 0 0 0.5rem;
            font-size: 1.375rem;
            font-weight: 700;
            line-height: 1.35;
          }
          .ge-desc {
            margin: 0;
            font-size: 0.9rem;
            line-height: 1.6;
            color: #475569;
          }
          .ge-digest {
            margin-top: 0.75rem;
            font-size: 0.75rem;
            color: #64748b;
          }
          .ge-code {
            display: inline-block;
            padding: 0.125rem 0.45rem;
            border-radius: 0.375rem;
            background: #f1f5f9;
            font-family: ui-monospace, monospace;
          }
          .ge-actions {
            margin-top: 1.5rem;
            display: flex;
            flex-direction: column;
            gap: 0.625rem;
          }
          .ge-btn {
            min-height: 46px;
            border-radius: 0.75rem;
            padding: 0.625rem 1rem;
            font-size: 0.95rem;
            font-weight: 600;
            font-family: inherit;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 0.5rem;
            cursor: pointer;
            text-decoration: none;
            border: 1px solid transparent;
          }
          .ge-btn-primary {
            background: #059669;
            color: #ffffff;
          }
          .ge-btn-primary:hover {
            background: #047857;
          }
          .ge-btn-outline {
            background: #ffffff;
            color: #0f172a;
            border-color: #cbd5e1;
          }
          .ge-btn-outline:hover {
            background: #f1f5f9;
          }
          @media (min-width: 640px) {
            .ge-actions { flex-direction: row; }
            .ge-btn { flex: 1; }
          }
          @media (prefers-color-scheme: dark) {
            body { background: #090b0f; color: #f4f6fa; }
            .ge-card { background: #12161d; border-color: rgba(244, 63, 94, 0.3); box-shadow: 0 24px 50px -20px rgba(0, 0, 0, 0.8); }
            .ge-icon { background: rgba(244, 63, 94, 0.14); border-color: rgba(244, 63, 94, 0.3); color: #fda4af; }
            .ge-desc { color: #9aa5b5; }
            .ge-digest { color: #8592a6; }
            .ge-code { background: #1b212c; color: #e2e8f0; }
            .ge-btn-primary { background: #10b981; color: #032216; }
            .ge-btn-primary:hover { background: #34d399; }
            .ge-btn-outline { background: #1b212c; color: #f4f6fa; border-color: #2d3545; }
            .ge-btn-outline:hover { background: #232a37; }
          }
        `}</style>
      </head>
      <body>
        <main className="ge-card" role="alert">
          <div className="ge-icon">
            <AlertOctagon size={32} />
          </div>
          <h1 className="ge-title">অ্যাপে গুরুতর সমস্যা হয়েছে</h1>
          <p className="ge-desc">
            হিসাবখাতা লোড করার সময় একটি অপ্রত্যাশিত ত্রুটি ঘটেছে। অনুগ্রহ করে আবার চেষ্টা করুন অথবা মূল পৃষ্ঠায় ফিরে যান।
          </p>
          {error.digest && (
            <p className="ge-digest">
              ত্রুটি কোড: <span className="ge-code">{error.digest}</span>
            </p>
          )}
          <div className="ge-actions">
            <button type="button" onClick={() => reset()} className="ge-btn ge-btn-primary">
              <RotateCcw size={16} />
              <span>আবার চেষ্টা করুন</span>
            </button>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" className="ge-btn ge-btn-outline">
              <Home size={16} />
              <span>হোমে যান</span>
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
