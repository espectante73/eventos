// El marcador de la entrada (v115, él: «el formato de Acomodación de 67
// pastillas… al lado de los números grandes del marcador… que se vayan
// marcando al acreditarlos»). Lo enseñan la ventana «Acreditación» y la
// pantalla de la tele (MarcadorEntrada.jsx).
//
// - Una pastilla por familia, la misma que su QR (claveFamiliaQr): solo
//   quien se espera en la entrada, los mismos que cuenta el marcador
//   (seEsperaEnLaEntrada), así que las pastillas suman lo mismo que los
//   números. De la A a la Z, siempre en su sitio.
// - La pastilla se marca sola al acreditar: dentro, en verde; a medias,
//   con el borde verde y «1/4».
// - Sin ninguna referencia a los pagos (él: «no debe de verse ninguna
//   referencia de pagados») ni iconos.
// - En la tele, en UNA pantalla elegida desde el mando; las demás, el logo
//   (él: «si tengo 3 pantallas que solo en una se pueda ver el
//   marcador»). Se apaga solo al marcar «Cóctel» en Tiempo real (él: «se
//   apaga con Cóctel»).
import { seEsperaEnLaEntrada } from "./invitados";
import { claveFamiliaQr } from "./acreditar";
import { quienNombra } from "./repartoMesas";
import { nombreCompleto } from "./formato";
import { pasoQueSeLlama } from "./horasCronograma";

// Con relleno (boceto D4) o solo el borde (D5): él quiere poder elegir.
export const ESTILOS_MARCADOR = { RELLENO: "relleno", BORDE: "borde" };
export const estiloValido = (e) => (Object.values(ESTILOS_MARCADOR).includes(e) ? e : ESTILOS_MARCADOR.RELLENO);
export const TEXTO_ESTILO = { [ESTILOS_MARCADOR.RELLENO]: "Con relleno", [ESTILOS_MARCADOR.BORDE]: "Sin relleno" };
export const otroEstilo = (e) => (estiloValido(e) === ESTILOS_MARCADOR.RELLENO ? ESTILOS_MARCADOR.BORDE : ESTILOS_MARCADOR.RELLENO);

// El que se eligió en el mando, guardado también en este aparato: lo sigue
// la ventana «Acreditación» (v115.1). El de la tele se lo dice el mando.
export const CLAVE_ESTILO_MARCADOR = "marcador-estilo";
const CLAVE_ESTILO = CLAVE_ESTILO_MARCADOR;
export function leerEstiloMarcador(almacen = globalThis.localStorage) {
  try {
    return estiloValido(almacen?.getItem(CLAVE_ESTILO));
  } catch {
    return ESTILOS_MARCADOR.RELLENO;
  }
}
export function guardarEstiloMarcador(estilo, almacen = globalThis.localStorage) {
  try {
    almacen?.setItem(CLAVE_ESTILO, estiloValido(estilo));
  } catch {
    // Sin almacén (modo privado), dura lo que la ventana.
  }
}

// Las familias de la entrada: { clave, nombre, cuantos, llegados }.
export function familiasEnLaEntrada(invitados = [], evento = {}) {
  const porClave = new Map();
  for (const g of invitados || []) {
    if (!seEsperaEnLaEntrada(g, evento)) continue;
    const clave = claveFamiliaQr(g);
    if (!porClave.has(clave)) porClave.set(clave, []);
    porClave.get(clave).push(g);
  }
  return [...porClave.entries()]
    .map(([clave, miembros]) => ({
      clave,
      nombre: nombreCompleto(quienNombra(miembros)),
      cuantos: miembros.length,
      llegados: miembros.filter((g) => g.presente).length,
    }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

// «dentro», «aMedias» o «fuera».
export function llegadaFamilia(f) {
  if (f.llegados >= f.cuantos) return "dentro";
  return f.llegados > 0 ? "aMedias" : "fuera";
}

// La cifra de la pastilla: cuántos son o, a medias, «1/4».
export const cifraLlegada = (f) => (llegadaFamilia(f) === "aMedias" ? `${f.llegados}/${f.cuantos}` : String(f.cuantos));

// El paso que apaga el marcador de la pantalla.
export const pasoCoctel = (bloques) => pasoQueSeLlama(bloques, "coctel");

// ¿Ya se marcó «Cóctel» en Tiempo real? Entonces el marcador sobra.
export function marcadorTerminado(evento) {
  const paso = pasoCoctel(evento?.cronogramaBloques);
  return Boolean(paso && evento?.cronogramaReales?.[paso]);
}
