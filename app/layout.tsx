import type { Metadata, Viewport } from "next";
import "@fontsource/m-plus-rounded-1c/400.css";
import "@fontsource/m-plus-rounded-1c/500.css";
import "@fontsource/m-plus-rounded-1c/700.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "./globals.css";
import RegisterSW from "@/components/RegisterSW";

export const metadata: Metadata = {
  title: "テニコ",
  description: "テニスの試合を、ポイントごと・ショットごとに記録して振り返るアプリ",
  icons: { icon: "/img/icon-64.png", apple: "/img/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "テニコ", statusBarStyle: "black-translucent" },
  applicationName: "テニコ",
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#2c5a8c",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body data-skin="light" suppressHydrationWarning>
        {children}
        {/* スマホは縦向きだけで使う。iPhoneは向きを固定できないので、横向きのときは画面をおおって縦に戻すよう案内する */}
        <div className="rotcover" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="56" height="56" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><rect x="7" y="2.5" width="10" height="19" rx="2" /><path d="M11 18.5h2" /></svg>
          <p>テニコはスマホの縦向きで使います。<br />縦向きに戻してください。</p>
          <p className="sub">入力の途中の内容はそのまま残っています。</p>
        </div>
        <RegisterSW />
      </body>
    </html>
  );
}
