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
        <RegisterSW />
      </body>
    </html>
  );
}
