// Los emails en tandas, cada tipo con su cuenta (v124): el del álbum y el de
// opinión y fotos comparten la pieza, pero uno no cuenta como el otro.
import { it, expect } from "vitest";
import { pendientesDe, deHoy } from "./emailsEnTandas";

const DEST = [{ email: "a@x.es" }, { email: "B@x.es" }];
it("los pendientes de un tipo no miran los avisos del otro", () => {
  const avisos = [
    { tipo: "album", destinatario: "a@x.es", exito: true },
    { tipo: "opinion", destinatario: "b@x.es", exito: true },
  ];
  expect(pendientesDe("album", DEST, avisos).map((d) => d.email)).toEqual(["B@x.es"]);
  expect(pendientesDe("opinion", DEST, avisos).map((d) => d.email)).toEqual(["a@x.es"]);
});
it("los de hoy, solo los de su tipo", () => {
  const ahora = new Date("2026-12-14T12:00:00Z");
  const avisos = [
    { tipo: "album", creadoEn: "2026-12-14T09:00:00Z" },
    { tipo: "opinion", creadoEn: "2026-12-14T10:00:00Z" },
    { tipo: "opinion", creadoEn: "2026-12-14T11:00:00Z" },
    { tipo: "opinion", creadoEn: "2026-12-13T11:00:00Z" },
  ];
  expect(deHoy("opinion", avisos, ahora)).toBe(2);
  expect(deHoy("album", avisos, ahora)).toBe(1);
});
