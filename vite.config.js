import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VERSION_APP, AVISO_VERSION } from "./src/constants.js";

// /version.json (v81.6): el número y el aviso de lo publicado. Una pestaña
// abierta con la versión anterior lo lee para decir, en el aviso rojo, a
// qué versión lleva «Actualizar» y qué cambia (lib/avisoVersion.js).
const versionPublicada = () => ({
  name: "version-publicada",
  apply: "build",
  generateBundle() {
    this.emitFile({
      type: "asset",
      fileName: "version.json",
      source: JSON.stringify({ version: VERSION_APP, aviso: AVISO_VERSION }),
    });
  },
});

// La web del Mac del local (modo local, local/LEEME.md) se construye con esta
// misma configuración y VITE_MODO_LOCAL=1: las letras, de su carpeta y no de
// Google, que allí no hay Internet. Sin esa variable no cambia nada.
const letrasDelMac = () => ({
  name: "letras-del-mac",
  enforce: "pre",
  transform(codigo, id) {
    if (!id.split("?")[0].endsWith("/src/index.css")) return null;
    return codigo.replace(/@import url\('https:\/\/fonts\.googleapis\.com[^']+'\);/, '@import "../local/letras/letras.css";');
  },
});

export default defineConfig({
  plugins: [react(), versionPublicada(), ...(process.env.VITE_MODO_LOCAL ? [letrasDelMac()] : [])],
  test: {
    // Las del programa del Mac van con las suyas: cd local && npm test.
    exclude: ["**/node_modules/**", "local/pruebas/**"],
    environment: "jsdom",
    environmentOptions: {
      jsdom: {
        url: "https://ejemplo.com/",
      },
    },
  },
});
