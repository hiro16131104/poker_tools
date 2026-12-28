import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

/** OGP 画像の URL（絶対 URL が必要）。開発環境でもカードを確認できるよう、環境ごとに変える */
const ogImageUrl = (mode: string) =>
  `https://poker-tools${mode === "dev" ? "-dev" : ""}.hirohiro-web-app.net/ogp.png`;

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    VitePWA({
      // 新しい版は、画面の案内から利用者が更新する（UpdateNotice.tsx で登録する）
      registerType: "prompt",
      injectRegister: false,
      includeManifestIcons: false,
      manifest: {
        id: "/",
        name: mode === "dev" ? "ポカツール DEV" : "ポカツール",
        short_name: mode === "dev" ? "ポカツールDEV" : "ポカツール",
        description:
          "BB換算・M値・エクイティを計算できる、ポーカープレイヤーのための無料ツール集",
        lang: "ja",
        start_url: "/",
        scope: "/",
        display: "standalone",
        theme_color: "#261148",
        background_color: "#f5f3f8",
        icons: [
          { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
          {
            src: "/icon-maskable-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        // オフラインで必要なファイルだけを端末に保存する（OGP 画像やアイコンは除く）。
        // Google Fonts は CSP により Service Worker から取得できないため対象にしない
        globPatterns: ["index.html", "favicon.svg", "assets/*.{js,css}"],
        // 拡張子のある URL（画像など）には index.html を返さない
        navigateFallbackDenylist: [/\.[^/]+$/],
        // デプロイ時に順序とキャッシュを気にするファイルを sw.js だけにする
        inlineWorkboxRuntime: true,
        sourcemap: false,
      },
    }),
    {
      name: "og-image",
      transformIndexHtml: () =>
        [
          ["og:image", ogImageUrl(mode)],
          ["og:image:width", "1200"],
          ["og:image:height", "630"],
          ["og:image:alt", "ポカツール ポーカー計算ツール"],
        ].map(([property, content]) => ({
          tag: "meta",
          attrs: { property, content },
          injectTo: "head" as const,
        })),
    },
    {
      // 本番以外は検索エンジンに登録させない
      name: "noindex",
      transformIndexHtml: () =>
        mode === "production"
          ? []
          : [
              {
                tag: "meta",
                attrs: { name: "robots", content: "noindex, nofollow" },
                injectTo: "head" as const,
              },
            ],
    },
  ],
}));
