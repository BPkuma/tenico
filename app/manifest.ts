import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "テニコ -Tennis+Record-",
    short_name: "テニコ",
    description: "テニスの試合を、ポイントごと・ショットごとに記録して振り返るアプリ",
    start_url: "/",
    display: "standalone",
    background_color: "#eef1f0",
    theme_color: "#2c5a8c",
    lang: "ja",
    icons: [
      { src: "/img/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/img/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
