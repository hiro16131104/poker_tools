/** @type {import('tailwindcss').Config} */
module.exports = {
  // JS で動的に付与するクラスも検出対象に含める
  content: ["./templates/**/*.html", "./static/js/**/*.js"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Noto Sans JP"', "sans-serif"],
      },
      colors: {
        // 画面全体の基調色（紫）
        brand: {
          50: "#f4f0fb",
          100: "#e6dcf6",
          200: "#cbb8ea",
          600: "#6d3fc0",
          700: "#53299c",
          800: "#3d1d75",
          900: "#261148",
        },
        ground: "#f5f3f8",
        ink: "#1d1729",
        muted: "#5f586e",
        line: "#dcd6e5",
        // M 値の 4 段階（濃い紫の上で使う）
        zone: {
          safe: "#a5dc86",
          caution: "#f5d565",
          push: "#ffa45c",
          danger: "#ff8a7d",
        },
      },
    },
  },
};
