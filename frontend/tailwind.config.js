/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        forest: {
          50: "#f0faf3",
          100: "#dcf3e3",
          200: "#b9e6ca",
          300: "#86d3aa",
          400: "#4fbb87",
          500: "#2a9d68",
          600: "#1d7e53",
          700: "#186545",
          800: "#155139",
          900: "#124330",
          950: "#08261c",
        },
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 3px 0 rgb(18 67 48 / 0.08), 0 4px 16px -4px rgb(18 67 48 / 0.12)",
        "card-hover": "0 2px 6px 0 rgb(18 67 48 / 0.10), 0 10px 28px -6px rgb(18 67 48 / 0.18)",
      },
    },
  },
  plugins: [],
};
