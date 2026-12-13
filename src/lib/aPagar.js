// «A pagar», en Contabilidad (él, v88): lo recogido tiene que cubrir a tres
// acreedores —el local, el DJ y sus propios gastos— y se ve qué toca a cada
// uno. Lo que ENTRA (recaudado + propinas) y lo que SALE no se mezclan: la
// entrada del invitado (precioAdulto/precioNino) es una cosa y lo que cobra
// el local, otra; solo comparten las edades (tramoDeEdad).
//
// Los datos los escribe él, nunca van en el código (él: «datos que pueden
// ser variables»). Viven en evento."aPagar", privado (fuera de evento_publico):
//   { partidas: [{ id, concepto, adulto, nino }],  // por persona: menú, cóctel, tarta…
//     otros:    [{ id, concepto, importe }],        // del local, a mano; en
//                                                   // negativo, lo que descuenta
//                                                   // o invita (v115.5)
//     dj: "600",                                    // lo que dice el DJ
//     propinas: [{ id, fecha, deQuien, importe }] } // las que llegan aparte
//                                                   // (v116), sin acuse; en
//                                                   // negativo, la corrección
//                                                   // de un asiento (v116.3)
// Los importes, como texto, igual que los gastos (parsePrecio al sumar).
// Las personas las cuenta la app: los confirmados de la Lista, el DJ también
// (el local le sirve como a uno más), y las bajas de última hora que pagaron
// (v123: el local cobró su cubierto); sin año, como adulto.
import { parsePrecio } from "./formato";
import { calcularEdad, tramoDeEdad, importeEsperadoInvitado, esDj, loInvitaElEvento, esBajaUltimaHora, claveFamilia, TRAMO } from "./invitados";
import { totalGastos } from "./gastos";

const texto = (v) => String(v ?? "").trim();
const redondear = (n) => Math.round(n * 100) / 100;
const suma = (lista, campo) => redondear(lista.reduce((s, x) => s + parsePrecio(x[campo]), 0));

// Lo guardado, siempre con su forma (sin el SQL de la v88, o sin nada
// apuntado aún, vacío).
export function aPagarDe(evento) {
  const a = evento?.aPagar || {};
  return {
    partidas: Array.isArray(a.partidas) ? a.partidas : [],
    otros: Array.isArray(a.otros) ? a.otros : [],
    dj: texto(a.dj),
    propinas: Array.isArray(a.propinas) ? a.propinas : [],
  };
}

// Sin el SQL de la v88 la base no tiene dónde guardarlo.
export const faltaSqlAPagar = (evento) => !evento || !("aPagar" in evento);

// Los confirmados, por tramo de edad. `sinAnio`: cuántos de los adultos lo
// son por no tener año (se enseña, para que se sepa que la cifra puede bajar).
// `invitaAdulto` e `invitaNino`: los que invita el evento (el regalo de la
// Lista, v103; el DJ también, v103.2): el local les cobra igual, pero su
// parte va en su propio apunte (invitacionesDelEvento). `bajaAdulto` y
// `bajaNino`: las bajas de última hora que se quedaron con su entrada pagada
// (v123): no fueron, pero el local cobró su cubierto; también en su apunte.
export function personasDelLocal(invitados = [], evento) {
  const cuenta = { adulto: 0, nino: 0, bebe: 0, sinAnio: 0, invitaAdulto: 0, invitaNino: 0, bajaAdulto: 0, bajaNino: 0 };
  for (const g of invitados) {
    const baja = esBajaUltimaHora(g) && g.pagado;
    if (!g.confirmado && !baja) continue;
    const tramo = tramoDeEdad(g.anioNacimiento, evento);
    cuenta[tramo]++;
    if (calcularEdad(g.anioNacimiento, evento) === null) cuenta.sinAnio++;
    if (baja) {
      if (tramo === TRAMO.ADULTO) cuenta.bajaAdulto++;
      if (tramo === TRAMO.NINO) cuenta.bajaNino++;
    } else if (loInvitaElEvento(g)) {
      if (tramo === TRAMO.ADULTO) cuenta.invitaAdulto++;
      if (tramo === TRAMO.NINO) cuenta.invitaNino++;
    }
  }
  return cuenta;
}

// Lo que cobra el local por cada persona: la suma de sus partidas.
export const precioPorPersona = (partidas = []) => ({ adulto: suma(partidas, "adulto"), nino: suma(partidas, "nino") });

// `invitacionEvento`: lo que cuesta en el local quien invita el evento (v103;
// el DJ también, v103.2), ya dentro de `adultos` y `ninos`. Igual `bajas`, el
// cubierto de las bajas de última hora pagadas (v123). `adultosResto` y
// `ninosResto` son los demás, para enseñarlos por separado sin que la suma
// cambie ni un céntimo.
export function costeLocal(aPagar, personas) {
  const porPersona = precioPorPersona(aPagar.partidas);
  const adultos = redondear(personas.adulto * porPersona.adulto);
  const invitaAdultos = redondear((personas.invitaAdulto || 0) * porPersona.adulto);
  const invitaNinos = redondear((personas.invitaNino || 0) * porPersona.nino);
  const bajaAdultos = redondear((personas.bajaAdulto || 0) * porPersona.adulto);
  const bajaNinos = redondear((personas.bajaNino || 0) * porPersona.nino);
  const ninos = redondear(personas.nino * porPersona.nino);
  const otros = suma(aPagar.otros, "importe");
  // Lo que el local descuenta o invita (v115.5, él: «el local invita a una
  // familia… ese asiento contable en negativo»): cada uno, su propio apunte;
  // los cargos, juntos en «Otros del local».
  const descuentos = aPagar.otros
    .map((o) => ({ id: o.id, concepto: o.concepto, importe: parsePrecio(o.importe) }))
    .filter((o) => o.importe < 0);
  return {
    porPersona,
    adultos,
    adultosResto: redondear(adultos - invitaAdultos - bajaAdultos),
    invitacionEvento: redondear(invitaAdultos + invitaNinos),
    bajas: redondear(bajaAdultos + bajaNinos),
    ninos,
    ninosResto: redondear(ninos - invitaNinos - bajaNinos),
    otros,
    cargos: redondear(otros - descuentos.reduce((s, d) => s + d.importe, 0)),
    descuentos,
    total: redondear(adultos + ninos + otros),
  };
}

// El apunte de cada familia que invita el evento (v103), en «Sale → Local»:
// su apellido (como la invitación: el grupo familiar puede ser un código),
// sus nombres, cuántos adultos y niños, y lo que cobra el local por ellos.
// El DJ, el primero y aparte (`dj`), como «Invitación del DJ» (v95.6, él:
// «un asiento independiente»): la misma marca, su propio nombre (v103.2).
// Los bebés no cuestan: no salen. Sin nombres (quien solo repasa las cifras,
// v95), una sola línea con todos (`familia` vacía), y la del DJ.
export function invitacionesDelEvento(invitados = [], evento, porPersona = { adulto: 0, nino: 0 }) {
  const familias = new Map();
  for (const g of invitados) {
    if (!g.confirmado || !loInvitaElEvento(g)) continue;
    const tramo = tramoDeEdad(g.anioNacimiento, evento);
    if (tramo === TRAMO.BEBE) continue;
    const dj = esDj(g);
    const clave = dj ? "\u0000dj" : claveFamilia(g);
    if (!familias.has(clave)) familias.set(clave, { clave, dj, familia: dj ? "" : texto(g.apellido) || texto(g.grupoFamiliar), nombres: [], adulto: 0, nino: 0 });
    const f = familias.get(clave);
    if (texto(g.nombre)) f.nombres.push(texto(g.nombre));
    f[tramo]++;
  }
  return [...familias.values()]
    .sort((a, b) => Number(b.dj) - Number(a.dj) || a.familia.localeCompare(b.familia))
    .map((f) => ({ ...f, importe: redondear(f.adulto * porPersona.adulto + f.nino * porPersona.nino) }));
}

// La cuenta del local, para pagarle (él, v93.1): cada partida (cóctel,
// cena, tarta…) con sus adultos y sus niños, y lo demás del local. Sin lo
// recaudado: es lo que se le enseña al local. El total es el mismo de «A
// pagar» (costeLocal).
export function cuentaDelLocal(aPagar, personas) {
  const partidas = aPagar.partidas.map((p) => {
    const adulto = parsePrecio(p.adulto);
    const nino = parsePrecio(p.nino);
    const adultos = redondear(personas.adulto * adulto);
    const ninos = redondear(personas.nino * nino);
    return { id: p.id, concepto: p.concepto, adulto, nino, adultos, ninos, total: redondear(adultos + ninos) };
  });
  const otros = aPagar.otros.map((o) => ({ id: o.id, concepto: o.concepto, importe: parsePrecio(o.importe) }));
  return { partidas, otros, total: costeLocal(aPagar, personas).total };
}

// Lo recaudado, por edades (él, v94.5: «cuántos de más de 8 años pagaron los
// 47 €, cuántos como niños»): los confirmados ya pagados, sin los que invita
// el evento (`invitaEvento`, v103; el DJ también, v103.2), cada uno
// por el precio de su entrada (importeEsperadoInvitado: la suma es la misma
// de «Recaudado»). Los bebés no pagan: salen todos los confirmados.
// `bajas` (v123): todas las bajas de última hora, cuántas se quedaron con su
// entrada pagada y ese dinero, que sigue en «Recaudado» (cuentaSuPago).
export function desgloseRecaudado(invitados = [], evento) {
  const tramos = { adulto: { personas: 0, importe: 0 }, nino: { personas: 0, importe: 0 }, bebe: { personas: 0 }, invitaEvento: { personas: 0 }, bajas: { personas: 0, pagadas: 0, importe: 0 } };
  for (const g of invitados) {
    if (esBajaUltimaHora(g)) {
      tramos.bajas.personas++;
      if (g.pagado) {
        tramos.bajas.pagadas++;
        tramos.bajas.importe += importeEsperadoInvitado(g, evento);
      }
      continue;
    }
    if (!g.confirmado) continue;
    const tramo = tramoDeEdad(g.anioNacimiento, evento);
    if (tramo === TRAMO.BEBE) {
      tramos.bebe.personas++;
      continue;
    }
    // A quien invita el evento (v103), el DJ también: no trae dinero.
    if (loInvitaElEvento(g)) {
      tramos.invitaEvento.personas++;
      continue;
    }
    if (!g.pagado) continue;
    tramos[tramo].personas++;
    tramos[tramo].importe += importeEsperadoInvitado(g, evento);
  }
  tramos.adulto.importe = redondear(tramos.adulto.importe);
  tramos.nino.importe = redondear(tramos.nino.importe);
  tramos.bajas.importe = redondear(tramos.bajas.importe);
  return { ...tramos, precioAdulto: parsePrecio(evento?.precioAdulto), precioNino: parsePrecio(evento?.precioNino) };
}

// Todo junto: lo que entra, lo que sale a cada uno y lo que sobra (o falta,
// si `diferencia` es negativa).
// `propinas`: las de los acuses. Las que llegan aparte (propinasSueltas) se
// suman aquí: `propinas` del resultado es el total de las dos, el que se
// enseña; el cuadre con los acuses (lib/entregas.js) usa solo las suyas.
export function resumenAPagar({ evento, invitados, gastos = [], recaudado = 0, propinas = 0 }) {
  const aPagar = aPagarDe(evento);
  const personas = personasDelLocal(invitados, evento);
  const local = costeLocal(aPagar, personas);
  const dj = parsePrecio(aPagar.dj);
  const tusGastos = redondear(totalGastos(gastos));
  const sueltas = propinasSueltas(aPagar);
  const todasLasPropinas = redondear(propinas + sueltas.total);
  const entra = redondear(recaudado + todasLasPropinas);
  const sale = redondear(local.total + dj + tusGastos);
  return { personas, local, dj, tusGastos, propinas: todasLasPropinas, sueltas, entra, sale, diferencia: redondear(entra - sale) };
}

// Las propinas que llegan aparte (v116, él: «ya me han dado propina y no
// tengo cómo registrar esa entrada»): sin colaborador ni acuse, así que no
// tocan el cuadre de «Ya entregado». Por fecha, la más antigua arriba.
export function propinasSueltas(aPagar) {
  const lista = [...aPagarDe({ aPagar }).propinas].sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)));
  return { lista, total: suma(lista, "importe") };
}

// Un importe escrito a mano: vacío vale (aún no se sabe); si hay algo, tiene
// que ser un número de 0 en adelante o, con `negativo`, también con el signo
// menos delante (el de cualquier teclado). Devuelve el texto limpio, o null.
function importeValido(valor, { negativo = false } = {}) {
  const t = texto(valor)
    .replace(/\s*€$/, "")
    .replace(/^[−–]/, "-")
    .replace(/^-\s+/, "-");
  if (!t) return "";
  if (!(negativo ? /^-?\d+([.,]\d{1,2})?$/ : /^\d+([.,]\d{1,2})?$/).test(t)) return null;
  return t;
}

// Lo de la ventanita «Lo que cobra el local», listo para guardar. Las filas
// vacías se quitan. Devuelve { valor, aviso }: con aviso, no se guarda.
export function limpiarLocal(borrador, actual) {
  const partidas = [];
  for (const p of borrador.partidas || []) {
    const concepto = texto(p.concepto);
    const adulto = importeValido(p.adulto);
    const nino = importeValido(p.nino);
    if (!concepto && !texto(p.adulto) && !texto(p.nino)) continue;
    if (!concepto) return { valor: actual, aviso: "A una partida le falta el nombre (Menú, Cóctel…)." };
    if (adulto === null || nino === null) return { valor: actual, aviso: `El precio de «${concepto}»: escribe solo el número, por ejemplo 65 o 6,50.` };
    partidas.push({ id: p.id, concepto, adulto, nino });
  }
  const otros = [];
  for (const o of borrador.otros || []) {
    const concepto = texto(o.concepto);
    const importe = importeValido(o.importe, { negativo: true });
    if (!concepto && !texto(o.importe)) continue;
    if (!concepto) return { valor: actual, aviso: "A un gasto del local le falta el nombre." };
    if (importe === null) return { valor: actual, aviso: `El importe de «${concepto}»: escribe solo el número, por ejemplo 200, o −84 si el local lo descuenta o lo invita.` };
    otros.push({ id: o.id, concepto, importe });
  }
  return { valor: { ...aPagarDe({ aPagar: actual }), partidas, otros }, aviso: "" };
}

// Una propina que llega aparte, desde su ventanita. Devuelve { valor, aviso }.
// En negativo (v116.3, él: «que me permitieras poner en el importe un menos
// delante… lo veo todo más simple»), corrige un asiento anterior sin
// tocarlo: lo contado de más. Entonces el concepto dice el motivo.
export function conPropina(actual, { id, fecha, deQuien, importe }) {
  const limpio = importeValido(importe, { negativo: true });
  if (!limpio || parsePrecio(limpio) === 0) {
    return { valor: actual, aviso: "El importe: escribe solo el número, por ejemplo 20 o 7,50; con un menos delante (−10) si corrige algo contado de más." };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto(fecha))) return { valor: actual, aviso: "Falta el día." };
  if (parsePrecio(limpio) < 0 && !texto(deQuien)) {
    return { valor: actual, aviso: "En negativo corrige un asiento anterior: escribe en «Concepto» el motivo, por ejemplo «propina contada de más»." };
  }
  const a = aPagarDe({ aPagar: actual });
  return { valor: { ...a, propinas: [...a.propinas, { id, fecha: texto(fecha), deQuien: texto(deQuien), importe: limpio }] }, aviso: "" };
}

// Lo que dice la línea de un asiento de propinas aparte, sin el día. Las
// correcciones de la v116.2 (con su `nota`) se siguen leyendo.
export const conceptoPropinaSuelta = (p) => (p.correccion ? `Corrección: ${p.nota || "sin motivo"}` : p.deQuien || "Sin nombre");

// Borrar una propina apuntada aparte. Devuelve { valor, aviso }.
export function sinPropina(actual, id) {
  const a = aPagarDe({ aPagar: actual });
  return { valor: { ...a, propinas: a.propinas.filter((p) => p.id !== id) }, aviso: "" };
}

// Lo que cobra el DJ, escrito en su línea. Devuelve { valor, aviso }.
export function conDj(actual, valor) {
  const dj = importeValido(valor);
  if (dj === null) return { valor: actual, aviso: "Lo del DJ: escribe solo el número, por ejemplo 600." };
  return { valor: { ...aPagarDe({ aPagar: actual }), dj }, aviso: "" };
}
