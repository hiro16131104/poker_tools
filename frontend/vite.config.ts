import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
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
