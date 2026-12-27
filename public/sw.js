const CACHE_VERSION = "hisabkhata-v3";
const STATIC_CACHE = `${CACHE_VERSION}-static`;

const PRECACHE_URLS = [
  "/manifest.json",
  "/icons/logo.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/icons/apple-touch-icon.png",
];

// Self-contained Bengali offline fallback HTML — zero dependency on hashed Next.js
// JS chunks, so the retry button and auto-reconnect ALWAYS work even after new deploys.
const OFFLINE_HTML = `<!doctype html>
<html lang="bn">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover" />
  <title>ইন্টারনেট সংযোগ নেই | হিসাবখাতা</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100dvh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1.25rem;
      font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      background: #f8fafc;
      color: #0f172a;
    }
    .card {
      width: 100%;
      max-width: 24rem;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 1.25rem;
      padding: 1.75rem 1.5rem;
      text-align: center;
      box-shadow: 0 12px 32px -16px rgba(15,23,42,.15);
    }
    .icon {
      width: 3.5rem;
      height: 3.5rem;
      margin: 0 auto 1rem;
      border-radius: 1rem;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #fef3c7;
      color: #b45309;
    }
    h1 { margin: 0 0 .5rem; font-size: 1.25rem; font-weight: 700; line-height: 1.4; }
    p { margin: 0 0 1.25rem; font-size: .875rem; line-height: 1.6; color: #475569; }
    .btn {
      width: 100%;
      min-height: 46px;
      border: 0;
      border-radius: .875rem;
      background: #059669;
      color: #fff;
      font-size: .95rem;
      font-weight: 600;
      font-family: inherit;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: .5rem;
      text-decoration: none;
    }
    .btn:active { transform: scale(.98); }
    .btn:disabled { opacity: .7; cursor: wait; }
    .status {
      margin-top: .75rem;
      min-height: 1.25rem;
      font-size: .8rem;
      color: #b45309;
    }
    @media (prefers-color-scheme: dark) {
      body { background: #090b0f; color: #f4f6fa; }
      .card { background: #12161d; border-color: #232a37; }
      .icon { background: rgba(245,158,11,.15); color: #fcd34d; }
      p { color: #9aa5b5; }
      .btn { background: #10b981; color: #032216; }
      .status { color: #fcd34d; }
    }
  </style>
</head>
<body>
  <main class="card">
    <div class="icon" aria-hidden="true">
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 20h.01"/><path d="M8.5 16.429a5 5 0 0 1 7 0"/>
        <path d="M5 12.859a10 10 0 0 1 5.17-2.69"/><path d="M19 12.859a10 10 0 0 0-2.007-1.523"/>
        <path d="M2 8.82a15 15 0 0 1 4.177-2.643"/><path d="M22 8.82a15 15 0 0 0-11.288-3.764"/>
        <path d="m2 2 20 20"/>
      </svg>
    </div>
    <h1>ইন্টারনেট সংযোগ নেই</h1>
    <p>আপনার হিসাবখাতার সর্বশেষ তথ্য দেখতে ও নতুন এন্ট্রি সংরক্ষণ করতে ইন্টারনেট সংযোগ প্রয়োজন।</p>
    <button id="retryBtn" class="btn" type="button">↻ আবার চেষ্টা করুন</button>
    <div id="statusMsg" class="status" role="status" aria-live="polite"></div>
  </main>
  <script>
    (function () {
      var btn = document.getElementById("retryBtn");
      var status = document.getElementById("statusMsg");
      var checking = false;

      function tryReconnect() {
        if (checking) return;
        checking = true;
        btn.disabled = true;
        btn.textContent = "সংযোগ যাচাই হচ্ছে...";
        status.textContent = "";

        fetch("/api/health?ping=1&t=" + Date.now(), { cache: "no-store" })
          .then(function (res) {
            if (res.ok) {
              var target = window.location.pathname === "/offline" ? "/" : window.location.href;
              window.location.replace(target);
              return;
            }
            throw new Error("offline");
          })
          .catch(function () {
            checking = false;
            btn.disabled = false;
            btn.textContent = "↻ আবার চেষ্টা করুন";
            status.textContent = "এখনও ইন্টারনেট সংযোগ পাওয়া যায়নি।";
          });
      }

      btn.addEventListener("click", tryReconnect);
      window.addEventListener("online", tryReconnect);
    })();
  </script>
</body>
</html>`;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("hisabkhata-") && key !== STATIC_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  // Never cache non-GET requests (Server Actions, form submits, mutations)
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Only handle same-origin requests
  if (url.origin !== self.location.origin) return;

  // Never cache private API endpoints or auth data
  if (url.pathname.startsWith("/api/")) return;

  // Navigation requests: network-first, fall back to self-contained offline HTML
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(
        () =>
          new Response(OFFLINE_HTML, {
            status: 200,
            headers: {
              "Content-Type": "text/html; charset=utf-8",
              "Cache-Control": "no-store",
            },
          })
      )
    );
    return;
  }

  // Immutable static assets & icons: cache-first
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/manifest.json"
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request)
          .then((response) => {
            if (response && response.status === 200 && response.type === "basic") {
              const clone = response.clone();
              caches.open(STATIC_CACHE).then((cache) => cache.put(request, clone));
            }
            return response;
          })
          .catch(() => cached);
      })
    );
  }
});
