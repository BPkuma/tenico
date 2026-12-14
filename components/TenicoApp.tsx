"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { APP_MARKUP, SHEETS_MARKUP } from "@/lib/markup";

type Props = { userId: string; email: string; userName: string };
type Phase = "loading" | "ready" | "error";

export default function TenicoApp({ userId, email, userName }: Props) {
  const started = useRef(false);
  const [phase, setPhase] = useState<Phase>("loading");

  async function start() {
    setPhase("loading");
    const [{ boot }, { createStore }] = await Promise.all([import("@/lib/core.js"), import("@/lib/store.js")]);
    const supabase = createClient();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let app: any = null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let lastStatus: any = null;
    const store = createStore(supabase, userId, (st: unknown) => {
      lastStatus = st;
      app?.setSync(st);
    });
    const cache = store.loadCache();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let data: any;
    try {
      data = await store.loadRemote();
    } catch {
      if (!cache) {
        // 初めて開いた端末で、まだ一度もサーバーから読めていない
        setPhase("error");
        return;
      }
      // 電波がない・未送信がある：端末に残っている内容で続ける
      data = { PE: cache.PE, EV: cache.EV, H: cache.H, S: cache.S };
    }

    setPhase("ready");
    app = boot({
      store,
      data,
      cachedCur: cache?.S,
      email,
      userName,
      onLogout: async () => {
        await supabase.auth.signOut();
        // 端末に保存したログイン後の画面を消す
        try {
          navigator.serviceWorker?.controller?.postMessage("clear");
          const keys = await caches.keys();
          await Promise.all(keys.filter((k) => k.endsWith("-pages")).map((k) => caches.delete(k)));
        } catch {}
        window.location.href = "/login";
      },
    });
    app.setSync(lastStatus || store.status());
  }

  // iPhone：文字入力でキーボードが出ると画面全体がずれたまま戻らないことがあるので、元の位置に戻す
  useEffect(() => {
    const reset = () => setTimeout(() => window.scrollTo(0, 0), 60);
    document.addEventListener("focusout", reset);
    window.visualViewport?.addEventListener("resize", reset);
    window.addEventListener("orientationchange", reset);
    return () => {
      document.removeEventListener("focusout", reset);
      window.visualViewport?.removeEventListener("resize", reset);
      window.removeEventListener("orientationchange", reset);
    };
  }, []);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <div id="app" dangerouslySetInnerHTML={{ __html: APP_MARKUP }} />
      <div dangerouslySetInnerHTML={{ __html: SHEETS_MARKUP }} />
      {phase !== "ready" && (
        <div className="bootcover">
          {phase === "loading" ? (
            <p>読み込んでいます…</p>
          ) : (
            <>
              <p>データを読み込めませんでした。電波の良い場所で、もう一度お試しください。</p>
              <button
                className="b pri"
                type="button"
                onClick={() => {
                  started.current = true;
                  start();
                }}
              >
                もう一度読み込む
              </button>
            </>
          )}
        </div>
      )}
    </>
  );
}
