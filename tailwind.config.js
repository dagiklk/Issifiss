/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Onest Variable", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "system-ui", "sans-serif"],
        display: ["Onest Variable", "-apple-system", "system-ui", "sans-serif"],
      },
      colors: {
        // Tinta: el azul petróleo casi negro de las letras del logo.
        ink: { DEFAULT: "#0C2A2E", soft: "#2C484C", muted: "#4A6266", faint: "#586D71" },
        canvas: { DEFAULT: "#EFF5F5", raised: "#FFFFFF", sunken: "#E2ECEC" },
        line: { DEFAULT: "rgba(12,60,64,0.10)", strong: "rgba(12,60,64,0.20)" },
        // "sage" es la escala de acento de toda la app, calibrada sobre el
        // verde azulado del logo (300-400 = logo; 600-700 = texto y botones,
        // con contraste AA sobre blanco).
        sage: {
          50: "#EBF6F6", 100: "#D5ECEC", 200: "#B2DBDB", 300: "#8AC6C5", 400: "#69AEAD",
          500: "#2F9695", 600: "#137A7B", 700: "#0D6265", 800: "#0B4D51", 900: "#0A3A3E",
        },
        amber: { 50: "#FDF5E4", 100: "#FAE7BF", 500: "#D9952B", 600: "#7D4E08" },
        rose: { 50: "#FDEDEE", 100: "#FAD9DB", 200: "#F3B9BD", 500: "#D9545E", 600: "#B5343F", 700: "#94262F" },
      },
      borderRadius: { "3xl": "1.75rem", "4xl": "2.25rem" },
      boxShadow: {
        softer: "0 1px 2px rgba(12,60,64,0.06), 0 4px 12px -4px rgba(12,60,64,0.10)",
        soft: "0 1px 2px rgba(12,60,64,0.05), 0 12px 28px -12px rgba(12,60,64,0.20)",
        raised: "0 2px 4px rgba(12,60,64,0.05), 0 28px 60px -24px rgba(12,60,64,0.35)",
        sheet: "0 -12px 48px rgba(12,60,64,0.18)",
      },
      transitionTimingFunction: {
        out: "cubic-bezier(0.23, 1, 0.32, 1)",
        "in-out": "cubic-bezier(0.77, 0, 0.175, 1)",
        drawer: "cubic-bezier(0.32, 0.72, 0, 1)",
      },
    },
  },
  plugins: [],
};
