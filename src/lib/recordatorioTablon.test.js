// «Recordatorio del tablón» (él, v105): el anfitrión manda una última vez su
// enlace personal a quien aún no ha entrado al tablón.
import { describe, it, expect } from "vitest";
import { mensajeRecordatorio, diaRecordatorio, marcarRecordatorio, recordatorioGuardable, CAMPO_RECORDATORIO_TABLON } from "./recordatorioTablon";

const evento = { nombre: "Las Bodas de todos.", urlPublica: "https://ejemplo.test" };
const omar = { id: "g1", nombre: "Omar", apellido: "Pacheco", grupoFamiliar: "Pacheco01", confirmado: true, claveTablon: "abc123", telefono: "612345678" };

describe("el mensaje", () => {
  it("firmado por el anfitrión, con su saludo y su enlace PERSONAL en medio", () => {
    const texto = mensajeRecordatorio(omar, evento, "tok");
    expect(texto.startsWith("PACHECO, Omar:\nTe escribe el ANFITRIÓN de «Las Bodas de todos».")).toBe(true);
    expect(texto).toContain("no lo reenvíes.\nhttps://ejemplo.test?tablon=tok&yo=abc123\n\n");
    expect(texto).toContain("yo=abc123");
    expect(texto).not.toContain("colaborador");
  });

  it("el suyo; si borra el hueco del enlace, el enlace va al final", () => {
    const propio = { ...evento, [CAMPO_RECORDATORIO_TABLON]: "Entra al tablón de «{evento}»." };
    const texto = mensajeRecordatorio(omar, propio, "tok");
    expect(texto).toMatch(/^PACHECO, Omar:\nEntra al tablón de «Las Bodas de todos»\.\nhttps:\/\/ejemplo\.test\?tablon=tok&yo=abc123$/);
  });

  it("sin enlace personal, nada", () => {
    expect(mensajeRecordatorio({ ...omar, claveTablon: "" }, evento, "tok")).toBe("");
    expect(mensajeRecordatorio({ ...omar, noAsiste: true }, evento, "tok")).toBe("");
    expect(mensajeRecordatorio(omar, { nombre: "X" }, "tok")).toBe("");
  });
});

describe("a quién se le mandó", () => {
  it("se apunta el día; sin el SQL, se dice", () => {
    expect(marcarRecordatorio([omar], "g1").aviso).toContain("105");
    const conColumna = [{ ...omar, enlaceTablonEn: null }];
    expect(recordatorioGuardable(conColumna)).toBe(true);
    const { invitados, aviso } = marcarRecordatorio(conColumna, "g1", new Date(2026, 10, 30, 12));
    expect(aviso).toBe("");
    expect(diaRecordatorio(invitados[0])).toBe("30 nov");
    expect(diaRecordatorio(omar)).toBe("");
    expect(marcarRecordatorio(conColumna, "otro").aviso).not.toBe("");
  });
});
