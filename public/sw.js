/* テニコ Service Worker
   - アプリの画面と部品を端末に保存し、電波がなくても開けるようにする
   - 試合データの送受信（Supabase）とログイン処理には一切手を出さない */
const VER = "tenico-v1";
const PAGES = VER + "-pages";
const ASSETS = VER + "-assets";

self.addEventListener("install", (e) => {
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => !k.startsWith(VER)).map((k) => caches.delete(k)));
      await self.clients.claim();
    })()
  );
});

self.addEventListener("message", (e) => {
  if (e.data === "clear") e.waitUntil(caches.delete(PAGES));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Supabase・Google はそのまま通す
  if (url.pathname.startsWith("/auth/") || url.pathname === "/sw.js") return;

  // 画面：まず通信、つながらなければ保存しておいた画面
  if (req.mode === "navigate") {
    e.respondWith(
      (async () => {
        try {
          const res = await fetch(req);
          if (url.pathname === "/" && res.ok && !res.redirected) {
            const c = await caches.open(PAGES);
            await c.put("/", res.clone());
          }
          return res;
        } catch {
          const hit = await caches.match("/", { cacheName: PAGES });
          return hit || new Response(
            '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body style="font-family:sans-serif;padding:2em;color:#333"><p>電波がつながりません。一度でも電波のある場所でテニコを開くと、次からは電波がなくても開けるようになります。</p><button onclick="location.reload()">もう一度開く</button>',
            { headers: { "Content-Type": "text/html; charset=utf-8" } }
          );
        }
      })()
    );
    return;
  }

  // 部品（JS・CSS・フォント・画像）：保存済みを優先
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/img/") ||
    url.pathname === "/manifest.webmanifest"
  ) {
    e.respondWith(
      (async () => {
        const hit = await caches.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) (await caches.open(ASSETS)).put(req, res.clone());
        return res;
      })()
    );
  }
});
