/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./features/**/*.{js,ts,jsx,tsx,mdx}",
    "./shared/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        gfd: {
          50: "#f2fbf5",
          100: "#dff7e6",
          200: "#b7ecc9",
          300: "#86dda8",
          400: "#4ec681",
          500: "#22a95f",
          600: "#17884b",
          700: "#136c3d",
          800: "#125734",
          900: "#0f472b",
        },
        ink: {
          50: "#f6f7f9",
          100: "#eceef2",
          200: "#d5dae3",
          300: "#b3bccb",
          400: "#8a97ad",
          500: "#6b7890",
          600: "#556179",
          700: "#454f63",
          800: "#3b4352",
          900: "#2b313d",
        },
      },
      boxShadow: {
        card: "0 10px 30px rgba(15, 71, 43, 0.10)",
      },
      borderRadius: {
        xl2: "1.25rem",
      },
    },
  },
  plugins: [],
};
