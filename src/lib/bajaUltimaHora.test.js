import { describe, it, expect } from "vitest";
import { marcarBaja, quitarBaja, aQuienBaja, preguntaBaja, preguntaPagoBaja, faltaSqlBaja } from "./bajaUltimaHora";
import { esBajaUltimaHora, cuentaSuPago, previstoARecoger, textoConfirmacion } from "./invitados";
import { desgloseRecaudado, personasDelLocal, costeLocal } from "./aPagar";
import { cuadreEntregas, porEntregar } from "./entregas";

const evento = { fecha: "2026-12-11", precioAdulto: "47", precioNino: "35", edadNinoDesde: "4", edadNinoHasta: "8" };
const adulto = (id, apellido, nombre, extra = {}) => ({
  id,
  apellido,
  nombre,
  grupoFamiliar: apellido,
  confirmado: true,
  pagado: true,
  noAsiste: false,
  bajaUltimaHora: null,
  anioNacimiento: "1980",
  mesa: 3,
  ...extra,
});
const pareja = [adulto("j", "Barrios", "Jacob"), adulto("l", "Barrios", "Lucía")];
const otro = adulto("o", "Gatell", "Juan");

// v123 (él: «5 no fueron en el último minuto… ese dinero no se va a
// devolver… no pueden contar como que asistieron»).
describe("Baja de última hora: marcar y quitar", () => {
  it("marcarla: deja de estar confirmado, «No asiste» con la baja, sin mesa; «Sí» se queda pagado", () => {
    const { invitados, aviso } = marcarBaja([otro], "o", { pagada: true });
    expect(aviso).toBe("");
    expect(invitados[0]).toMatchObject({ confirmado: false, noAsiste: true, bajaUltimaHora: true, mesa: null, pagado: true });
    expect(esBajaUltimaHora(invitados[0])).toBe(true);
    expect(cuentaSuPago(invitados[0])).toBe(true);
  });

  it("«No»: se le devolvió, queda sin pagar y su dinero no cuenta", () => {
    const [g] = marcarBaja([otro], "o", { pagada: false }).invitados;
    expect(g).toMatchObject({ bajaUltimaHora: true, pagado: false });
    expect(cuentaSuPago(g)).toBe(false);
  });

  it("también a quien se volvió a poner en la Lista sin pagar: «Sí» lo deja pagado", () => {
    const [g] = marcarBaja([{ ...otro, pagado: false }], "o", { pagada: true }).invitados;
    expect(g.pagado).toBe(true);
  });

  it("solo a esa persona, o a los confirmados de su familia (norma 11)", () => {
    const lista = [...pareja, otro];
    expect(marcarBaja(lista, "j", { pagada: true }).invitados.map((g) => g.bajaUltimaHora === true)).toEqual([true, false, false]);
    expect(marcarBaja(lista, "j", { familia: true, pagada: true }).invitados.map((g) => g.bajaUltimaHora === true)).toEqual([true, true, false]);
    expect(aQuienBaja(lista, "j", true).map((g) => g.id)).toEqual(["j", "l"]);
  });

  it("quitarla: vuelve a estar confirmado, sin mesa, y se avisa de ponérsela", () => {
    const conBaja = marcarBaja([...pareja], "j", { familia: true, pagada: true }).invitados;
    const sola = quitarBaja(conBaja, "j");
    expect(sola.invitados[0]).toMatchObject({ confirmado: true, noAsiste: false, bajaUltimaHora: false, mesa: null });
    expect(esBajaUltimaHora(sola.invitados[1])).toBe(true);
    expect(sola.aviso).toBe("Vuelve a estar confirmado, sin mesa: ponle una en Acomodación.");
    expect(quitarBaja(conBaja, "j", { familia: true }).invitados.every((g) => g.confirmado)).toBe(true);
  });

  it("confirmado otra vez (desde la Lista), ya no es baja aunque la marca no se haya borrado aún", () => {
    expect(esBajaUltimaHora({ ...otro, confirmado: true, bajaUltimaHora: true })).toBe(false);
  });

  it("las preguntas: la de la familia solo si hay alguien más; la del dinero, en singular o plural", () => {
    expect(preguntaBaja([otro], "o")).toEqual({ marcar: true, familia: false });
    expect(preguntaBaja(pareja, "j")).toMatchObject({ marcar: true, familia: true, titulo: "¿Baja de última hora de toda la familia?" });
    expect(preguntaBaja(pareja, "j").texto).toContain("Barrios, Jacob y Barrios, Lucía no fueron a última hora.\nCon «No», solo Barrios, Jacob.");
    expect(preguntaPagoBaja([otro], "o").titulo).toBe("¿Se queda su entrada pagada?");
    expect(preguntaPagoBaja(pareja, "j", true).titulo).toBe("¿Se quedan sus entradas pagadas?");
    const conBaja = marcarBaja([otro], "o", { pagada: true }).invitados;
    expect(preguntaBaja(conBaja, "o")).toMatchObject({ marcar: false, familia: false, titulo: "¿Quitar la baja de última hora?" });
  });

  it("cómo se dice en la exportación y en la lista impresa", () => {
    expect(textoConfirmacion(marcarBaja([otro], "o").invitados[0])).toBe("Baja de última hora");
    expect(textoConfirmacion({ ...otro, confirmado: false, noAsiste: true })).toBe("No asiste");
    expect(textoConfirmacion(otro)).toBe("Sí");
  });

  it("sin el SQL de la v123, las filas no traen la columna", () => {
    expect(faltaSqlBaja([{ id: "x" }])).toBe(true);
    expect(faltaSqlBaja([otro])).toBe(false);
  });
});

// Su caso: 5 bajas; a 1 se le devolvió la entrada con lo que pagó uno nuevo
// que entró en su lugar; las otras 4 (188 €) se quedan en las cuentas.
describe("Baja de última hora en la Contabilidad", () => {
  const bajas = [1, 2, 3, 4].map((n) => adulto(`b${n}`, "Baja", `Pagada${n}`, { confirmado: false, noAsiste: true, bajaUltimaHora: true, mesa: null, colaboradorId: null }));
  const devuelta = adulto("b5", "Baja", "Devuelta", { confirmado: false, noAsiste: true, bajaUltimaHora: true, pagado: false, mesa: null });
  const nuevo = adulto("n", "Nuevo", "Llegado");
  const noAsiste = adulto("x", "Avisó", "Antes", { confirmado: false, noAsiste: true, pagado: false, mesa: null });
  const lista = [otro, nuevo, ...bajas, devuelta, noAsiste];

  it("«Entra»: los que fueron por edades y, aparte, las 5 bajas con lo de las 4 pagadas", () => {
    const d = desgloseRecaudado(lista, evento);
    expect(d.adulto).toEqual({ personas: 2, importe: 94 });
    expect(d.bajas).toEqual({ personas: 5, pagadas: 4, importe: 188 });
    // La suma es la de «Recaudado».
    const recaudado = lista.filter(cuentaSuPago).length * 47;
    expect(d.adulto.importe + d.bajas.importe).toBe(recaudado);
  });

  it("«Sale → Local»: el cubierto de las 4 pagadas, en su apunte, dentro del total", () => {
    const personas = personasDelLocal(lista, evento);
    expect(personas).toMatchObject({ adulto: 6, bajaAdulto: 4, bajaNino: 0 });
    const local = costeLocal({ partidas: [{ adulto: "40", nino: "20" }], otros: [] }, personas);
    expect(local).toMatchObject({ adultos: 240, bajas: 160, adultosResto: 80, total: 240 });
  });

  it("lo previsto a recoger cuenta su dinero; «No asiste» a secas, no", () => {
    expect(previstoARecoger(lista, evento)).toMatchObject({ deConfirmados: 94, deBajas: 188, deSinConfirmar: 0, total: 282 });
  });

  it("el cuadre con los acuses: la baja pagada que ya entregó su colaborador sigue cuadrando", () => {
    const b1 = { ...bajas[0], colaboradorId: "c1" };
    const conAcuse = [{ id: "c1", nombre: "Colab", entregas: [{ id: "e1", importe: 47, propina: 0, invitados: ["b1"] }] }];
    const cuadre = cuadreEntregas({ invitados: [b1], evento, colaboradores: conAcuse, recaudado: 47, propinas: 0 });
    expect(cuadre).toMatchObject({ diferencia: 0, yaNoPagados: 0 });
    // Sin entregar todavía, la tiene por entregar su colaborador.
    expect(porEntregar({ id: "c1", entregas: [] }, [b1], evento).total).toBe(47);
  });
});
