/** @type {import('tailwindcss').Config} */
module.exports = {
  // JS で動的に付与するクラスも検出対象に含める
  content: ["./templates/**/*.html", "./static/js/**/*.js"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Noto Sans JP"', "sans-serif"],
      },
    },
  },
};
