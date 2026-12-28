import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

/** OGP 画像の URL（絶対 URL が必要）。開発環境でもカードを確認できるよう、環境ごとに変える */
const ogImageUrl = (mode: string) =>
  `https://poker-tools${mode === "dev" ? "-dev" : ""}.hirohiro-web-app.net/ogp.png`;

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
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
