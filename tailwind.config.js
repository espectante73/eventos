import plugin from "tailwindcss/plugin";

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      // Según la piel de Apariencia (theme.js pone las dos variables; sin
      // ellas, los de Tailwind de siempre: 4 y 8 px).
      borderRadius: {
        DEFAULT: "var(--r-caja, 0.25rem)",
        lg: "var(--r-tarjeta, 0.5rem)",
      },
    },
  },
  plugins: [
    // `zurdo:` -- solo se aplica cuando el móvil se maneja con la mano
    // izquierda (data-mano="izquierda" en <html>, lo pone src/lib/mano.js).
    // Ejemplo: "items-end zurdo:items-start".
    plugin(({ addVariant }) => {
      addVariant("zurdo", 'html[data-mano="izquierda"] &');
    }),
  ],
};
