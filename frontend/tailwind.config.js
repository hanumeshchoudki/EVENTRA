/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: { 950: "#0A0F24", 900: "#0E1530", 800: "#151E42", 700: "#212C5C", 600: "#2F3C75" },
        violet: { 300: "#C4B5FD", 400: "#A78BFA", 500: "#8B5CF6", 600: "#7C3AED" },
        ink: "#E8EAF6",
        mute: "#98A2C8",
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', "ui-sans-serif", "system-ui", "sans-serif"],
        body: ["Figtree", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: { glow: "0 10px 40px -10px rgba(139,92,246,0.45)" },
    },
  },
  plugins: [],
};
