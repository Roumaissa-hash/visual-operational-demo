/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#07111f",
        panel: "#0d1b2d",
        line: "#1b3047",
        cyan: "#36c5f0",
      },
      boxShadow: {
        panel: "0 18px 45px rgba(0, 0, 0, 0.22)",
      },
    },
  },
  plugins: [],
};
