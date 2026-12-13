// Lógica pura sobre invitados: qué cuenta como "datos completos", edad,
// importe esperado según precios/edad, y el parseo del pegado masivo de
// invitados. Sin JSX, sin estado — movida fuera de App.jsx en el reparto
// del 2026-08-08 (ver CLAUDE.md).
import { parsePrecio } from "./formato";
import { ROL_FAMILIAR } from "./rolFamiliar";
import { requisitosActivos } from "./modoPruebas";
import { emailValido } from "./validacion";

export function datosCompletos(g) {
  // Únicos datos obligatorios: año de nacimiento y alergias (aunque la
  // respuesta sea "No", tiene que estar contestada explícitamente). Todo lo
  // demás (boda, foto, email, canción) es opcional — puede ser soltero/a,
  // menor de edad, o simplemente no querer compartir más datos.
  return Boolean(g.anioNacimiento) && Boolean(g.alergias);
}

// Lo que le falta a alguien, para el filtro «Datos» de la Lista (él, v85:
// «¿a cuántos confirmados de 16 en adelante les falta el email?»; desde
// la v98, de 15, y por
// los demás datos, «por ejemplo, las alergias»). Una línea por dato: su
// rótulo (corto: la columna «Datos» es estrecha) y cuándo falta. El email y el teléfono, desde EDAD_EMAIL, la misma
// regla que el formulario (pideEmail). No mira si está confirmado: eso se
// combina con el filtro «Confirmado».
export const FALTAS_DATOS = [
  { valor: "sinEmail", rotulo: "Sin email", falta: (g, evento) => pideEmail(g, evento) && !String(g.email || "").trim() },
  { valor: "sinTelefono", rotulo: "Sin tel.", falta: (g, evento) => pideEmail(g, evento) && !String(g.telefono || "").trim() },
  { valor: "sinAlergias", rotulo: "Sin alerg.", falta: (g) => !g.alergias },
  { valor: "sinAnio", rotulo: "Sin año", falta: (g) => !String(g.anioNacimiento || "").trim() },
];

// Con el pago, la ficha se cierra al colaborador (él, v54): sobre esos
// datos ya se han sacado las listas de canciones, edades y alergias, y el
// día de la acreditación nadie debe abrirlos con prisas. Solo el anfitrión
// los cambia; al colaborador le quedan las canciones (v82.8,
// VentanaCancionesInvitado: la lista del DJ se actualiza sola). Quitar el pago la vuelve a abrir A PROPÓSITO: el colaborador
// puede devolver el dinero (alguien que enferma), y no es una puerta que
// cerrar. Lo mismo comprueba la base en colaborador_guardar_invitado.
export function fichaCerradaAlColaborador(g) {
  return Boolean(g?.pagado);
}

// Los 6 campos de texto que rellena el colaborador, más la foto familiar
// (que vive aparte, en fotosFamiliares). El pago no cuenta aquí — tiene
// su propia insignia ("Pagado"/"Pendiente de pago") aparte.
const CAMPOS_DATOS_INVITADO = [
  "anioNacimiento",
  "anioBoda",
  "email",
  "cancion",
  "alergias",
  "observaciones",
];

// ---------- Qué se le pide a cada persona (2026-09-14) ----------
// Hasta ahora se le pedía lo mismo a todo el mundo, y había dos casos en
// los que eso no tiene ningún sentido: el año de boda y la foto de boda
// de un hijo de 8 años, y el email de un menor. A petición del usuario,
// el formulario del colaborador se adapta al rol familiar y a la edad.
//
// Vive aquí, en funciones puras, y no dentro del componente: el
// formulario las usa para atenuar campos, y el contador de "datos N de
// M" las usa para no exigir lo que no se está pidiendo. Si estuvieran
// escritas en el componente, el contador y los campos se desincronizarían
// al primer retoque (misma regla de "una sola pieza" de CLAUDE.md).

// Año de boda y foto de boda: solo a quien viene con su cónyuge (O y A).
// Todos los demás roles quedan fuera a propósito, decidido con el usuario
// el 2026-09-14: "todos los que no tengan ni A ni O, no le pediremos la
// foto ni su año de boda". Eso incluye el rol VACÍO (sin revisar): hasta
// que el anfitrión no marca el rol, no se piden esos dos datos.
export function pideDatosDeBoda(g) {
  return g?.rolFamiliar === ROL_FAMILIAR.ESPOSO || g?.rolFamiliar === ROL_FAMILIAR.ESPOSA;
}

// Email desde los 15 años, cumplidos el día del evento (él, v98; antes, 16,
// y antes, 18): la misma edad que el teléfono, las fotos de la fiesta
// (también en la base: tablon_fotos y tablon_reservar_foto) y la entrada al
// tablón. Al hijo de 15 a 17 no se le exige: el de la familia lo da un
// adulto (ROLES_CON_EMAIL_FAMILIAR).
// Sin año de nacimiento la edad es desconocida y se pide: si no, el email
// quedaría bloqueado justo antes de que el colaborador rellene la edad.
export const EDAD_EMAIL = 15;
export function pideEmail(g, evento) {
  const edad = calcularEdad(g?.anioNacimiento, evento);
  return edad === null || edad >= EDAD_EMAIL;
}

// ---------- Email: al menos uno por familia (usuario, 2026-09-19) ----------
// Quien viene solo (S) tiene que darlo. Y cada familia necesita al menos
// UN email de un adulto (esposo, esposa, padre o madre sin pareja, o el
// propio suelto); si no hay ninguno, el formulario no guarda sin él
// (emailObligatorio).
// ⚠️ Esta regla está DOS veces, a propósito: aquí (el anfitrión ve a toda
// la familia) y en SQL, `colaborador_familias_sin_email` (el colaborador
// solo ve a SUS invitados, y un matrimonio puede tener dos colaboradores).
// Si cambia una, cambiar la otra.
export const ROLES_CON_EMAIL_FAMILIAR = [
  ROL_FAMILIAR.ESPOSO,
  ROL_FAMILIAR.ESPOSA,
  ROL_FAMILIAR.PADRE,
  ROL_FAMILIAR.SUELTO,
];

// Confirmados, sin confirmar y «No asiste» (los que dijeron que no van: ni
// lo uno ni lo otro). Una sola cuenta para la cabecera de la Lista y la de
// «Mesas y acomodación» (v74.3): las dos dicen siempre lo mismo.
export function cuentaConfirmacion(invitados = []) {
  const confirmados = invitados.filter((g) => g.confirmado).length;
  const noAsisten = invitados.filter((g) => !g.confirmado && g.noAsiste).length;
  return { previstos: invitados.length, confirmados, noAsisten, sinConfirmar: invitados.length - confirmados - noAsisten };
}

// Quién se espera el día del evento y cuántos han entrado (él, v69.2): los
// confirmados que han pagado y no han dicho «No asiste» (en Modo Pruebas,
// sin mirar el pago). UNA sola cuenta para el marcador grande y el de la
// cabecera de la Lista: los dos tienen que decir siempre lo mismo.
export function seEsperaEnLaEntrada(g, evento = {}) {
  return Boolean(g?.confirmado && !g.noAsiste && (g.pagado || !requisitosActivos(evento)));
}

export function cuentaLlegadas(invitados = [], evento = {}) {
  const esperados = invitados.filter((g) => seEsperaEnLaEntrada(g, evento));
  const yaEstan = esperados.filter((g) => g.presente).length;
  return { esperados: esperados.length, yaEstan, faltan: esperados.length - yaEstan };
}

// El filtro del marcador de la Lista (él, v90.1: «al acreditar, ver quién me
// queda»): tocar «Faltan» o «Ya están» deja en la lista exactamente a quien
// cuenta esa cifra.
export const LLEGADA = { FALTAN: "faltan", YA_ESTAN: "yaEstan" };
export function enLaLlegada(g, evento, llegada) {
  if (!llegada) return true;
  if (!seEsperaEnLaEntrada(g, evento)) return false;
  return llegada === LLEGADA.YA_ESTAN ? Boolean(g.presente) : !g.presente;
}

export function claveFamilia(g) {
  return String(g?.grupoFamiliar || g?.apellido || "").trim().toLowerCase();
}

// Las familias (clave) con algún confirmado y sin ningún adulto con email.
// El email de un invitado que es colaborador vive en Colaboradores.
export function familiasSinEmail(invitados, colaboradores) {
  const conEmail = new Set();
  const conConfirmados = new Set();
  for (const g of invitados || []) {
    const clave = claveFamilia(g);
    if (!clave) continue;
    if (g.confirmado) conConfirmados.add(clave);
    if (!ROLES_CON_EMAIL_FAMILIAR.includes(g.rolFamiliar)) continue;
    if (emailDeInvitado(g, colaboradores)) conEmail.add(clave);
  }
  return new Set([...conConfirmados].filter((clave) => !conEmail.has(clave)));
}

// ¿Tiene que dar email ESTA persona? Al menos uno por familia: quien viene
// solo (S), siempre; si nadie de la familia lo tiene todavía, quien puede
// darlo por ella (ROLES_CON_EMAIL_FAMILIAR: los dos cónyuges, hasta que uno
// lo ponga). A los demás no: su email no cuenta para la familia. Al menor
// de 16 no se le pide, y el de quien también es colaborador se edita en
// Colaboradores.
export function emailObligatorio(g, evento, { familiaSinEmail = false, colaboradorVinculado = null } = {}) {
  if (colaboradorVinculado || !pideEmail(g, evento)) return false;
  if (g?.rolFamiliar === ROL_FAMILIAR.SUELTO) return true;
  return familiaSinEmail && ROLES_CON_EMAIL_FAMILIAR.includes(g?.rolFamiliar);
}

// Los obligatorios que faltan en el formulario del colaborador (v50): sin
// ellos, "Guardar" no guarda y los marca en rojo. Devuelve sus nombres de
// campo, en el orden del formulario.
// `opciones.fotoBoda` ({ hay, sinFoto }): la foto de boda de un matrimonio,
// subida o marcado «No» (no tienen); y con foto, su año de boda. Solo la exige el Guardar del
// formulario (él, v58.2): lo ya guardado no se toca, y no cuenta en
// "datos X de Y", donde la foto suma solo si está.
export function faltanObligatorios(g, evento, opciones = {}) {
  const faltan = [];
  if (!String(g?.anioNacimiento || "").trim()) faltan.push("anioNacimiento");
  if (emailObligatorio(g, evento, opciones) && !emailValido(String(g?.email || "").trim())) faltan.push("email");
  const foto = opciones.fotoBoda;
  // Foto y año van en bloque (él, v58.3): con foto, su año.
  if (foto && pideDatosDeBoda(g) && foto.hay && !String(g?.anioBoda || "").trim()) faltan.push("anioBoda");
  if (foto && pideDatosDeBoda(g) && !foto.hay && !foto.sinFoto) faltan.push("fotoBoda");
  if (!String(g?.alergias || "").trim()) faltan.push("alergias");
  return faltan;
}

// Las fichas incompletas de un colaborador: sus confirmados que no están
// en "N de N" (estadoDatos). Una sola cuenta para su sello, el suyo cuando
// lo mira el anfitrión y el del anfitrión cuando también es colaborador
// (v50.6).
export function fichasIncompletasDe(colaboradorId, { invitados, colaboradores, evento, fotosFamiliares, fotosSinBoda }) {
  return (invitados || []).filter(
    (g) =>
      g.confirmado &&
      resolverColaborador(g, colaboradores || [])?.id === colaboradorId &&
      estadoDatos(g, {
        evento,
        foto: fotosFamiliares?.[g.grupoFamiliar || ""],
        sinFotoBoda: Boolean(fotosSinBoda?.[g.grupoFamiliar || ""]),
        colaboradorVinculado: comoColaborador(g, colaboradores),
      }).incompleta
  );
}

// El colaborador que tiene este email (el del anfitrión, que también es
// colaborador). Si hay más de uno, ninguno: mejor sin sello que con los
// avisos de otro.
export function colaboradorConEmail(colaboradores, email) {
  const buscado = String(email || "").trim().toLowerCase();
  if (!buscado) return null;
  const iguales = (colaboradores || []).filter((c) => String(c.email || "").trim().toLowerCase() === buscado);
  return iguales.length === 1 ? iguales[0] : null;
}

const relleno = (g, campo) => String(g?.[campo] || "").trim() !== "";

// Lo que cuenta en "datos X de Y" (él, v52): lo obligatorio SIEMPRE -- año
// de nacimiento, alergias y el email de quien viene solo --; lo demás, solo
// si se ha rellenado. Vacío y no obligatorio no cuenta. Así una ficha está
// completa en cuanto tiene lo obligatorio, sea quien sea.
export function camposQueAplican(g, evento) {
  return CAMPOS_DATOS_INVITADO.filter((campo) => {
    if (campo === "anioNacimiento" || campo === "alergias") return true;
    if (campo === "email") return pideEmail(g, evento) && (g?.rolFamiliar === ROL_FAMILIAR.SUELTO || relleno(g, "email"));
    if (campo === "anioBoda") return pideDatosDeBoda(g) && relleno(g, campo);
    return relleno(g, campo);
  });
}

// Un invitado que además es colaborador guarda su email en Colaboradores,
// no en su ficha (que se deja vacía a propósito: ver CLAUDE.md, "El email
// de un invitado que también es colaborador vive en dos sitios"). Para
// contar sus datos vale ese: si no, salía "3 de 4" aunque el anfitrión ya
// hubiera puesto el email (Raúl Sierra, 2026-09-19).
// Si su cuenta aún no tiene email, vale el de su ficha (v91.2): el mismo
// orden de respaldo que emailDeInvitado, para que «datos completos» y el
// email al que se le escribe no se contradigan.
export function conEmailDeColaborador(g, colaboradorVinculado) {
  if (!colaboradorVinculado) return g;
  return { ...g, email: colaboradorVinculado.email || g.email || "" };
}

// La foto de boda, como lo demás que no es obligatorio: cuenta si está.
export function totalDatosInvitado(g, evento, foto) {
  return camposQueAplican(g, evento).length + (pideDatosDeBoda(g) && foto ? 1 : 0);
}

export function contarDatosRellenados(g, foto, evento) {
  const rellenos = camposQueAplican(g, evento).filter((c) => relleno(g, c)).length;
  return rellenos + (pideDatosDeBoda(g) && foto ? 1 : 0);
}

// "Datos X de Y" de una ficha y si está INCOMPLETA (no está en N de N). Una
// sola definición para toda la vista del colaborador (usuario, 2026-09-19):
// la fila en rojo, la sección INCOMPLETOS, el contador de "Abrir
// formulario" y el aviso "Datos completos" al anfitrión.
export function estadoDatos(g, { evento, foto, colaboradorVinculado } = {}) {
  const conEmail = conEmailDeColaborador(g, colaboradorVinculado);
  const rellenos = contarDatosRellenados(conEmail, foto, evento);
  const total = totalDatosInvitado(conEmail, evento, foto);
  return { rellenos, total, incompleta: rellenos < total };
}

export function tieneAlergiaReal(g) {
  // "No" es una respuesta explícita de que no hay alergia — no cuenta como alergia.
  return Boolean(g.alergias && g.alergias.trim() && g.alergias.trim() !== "No");
}

export function calcularEdad(anioNacimiento, evento) {
  const anio = parseInt(anioNacimiento, 10);
  if (!anio || isNaN(anio)) return null;
  const anioReferencia =
    evento && evento.fecha ? new Date(evento.fecha).getFullYear() : new Date().getFullYear();
  const edad = anioReferencia - anio;
  // 0 es una edad: un bebé nacido el año del evento (antes, null, y contaba
  // como adulto: pagaba entrada y no se le dejaba guardar el año).
  return edad >= 0 && edad < 130 ? edad : null;
}

// El tramo de edad que filtra la Lista (él, v90: «de tal edad a tal edad»).
// Un lado vacío = sin límite por ese lado; puesto al revés (90 a 60), vale
// igual. Sin año no hay edad: con un tramo puesto, esa persona queda fuera.
function limitesTramo(desde, hasta) {
  const d = parseInt(desde, 10);
  const h = parseInt(hasta, 10);
  return !isNaN(d) && !isNaN(h) && d > h ? [h, d] : [d, h];
}

export const hayTramo = (desde, hasta) => limitesTramo(desde, hasta).some((n) => !isNaN(n));

export function dentroDelTramo(anioNacimiento, evento, desde, hasta) {
  if (!hayTramo(desde, hasta)) return true;
  const [min, max] = limitesTramo(desde, hasta);
  const edad = calcularEdad(anioNacimiento, evento);
  if (edad === null) return false;
  return (isNaN(min) || edad >= min) && (isNaN(max) || edad <= max);
}

// Cómo se nombra el tramo en la cabecera: «De 60 a 90 años».
export function textoTramo(desde, hasta) {
  const [min, max] = limitesTramo(desde, hasta);
  if (!isNaN(min) && !isNaN(max)) return min === max ? `${min} años` : `De ${min} a ${max} años`;
  if (!isNaN(min)) return `De ${min} años o más`;
  if (!isNaN(max)) return `Hasta ${max} años`;
  return "";
}

export function edadPromedio(invitados, evento) {
  const edades = invitados
    .map((g) => calcularEdad(g.anioNacimiento, evento))
    .filter((e) => e !== null);
  if (edades.length === 0) return null;
  return Math.round(edades.reduce((a, b) => a + b, 0) / edades.length);
}

// El DJ contratado (él, v84.2): la zona «DJ» de la Lista es él y nadie más; él
// la llamó así para identificarlo en toda la app. Un invitado más, con su QR
// y su mesa. La zona decide lo de su papel (los cascos, sus canciones, su
// mesa, fuera del equipo), no el dinero: su entrada la invita el evento con
// el regalo, como a cualquiera (loInvitaElEvento, v103.2).
export function esDj(g) {
  return String(g?.zona || "").trim().toUpperCase() === "DJ";
}

// ¿Trabaja de acomodador? El papel lo escribe él a mano en la Lista, columna
// «Función» («Acomodador», «acomodadora», «Acomodadores»): vale todo lo que
// empiece así. Lo usan la lista de acomodadores y el «Equipo» (v106); la
// base lo mira igual en colaborador_acomodadores.
export const esPapelAcomodador = (papel) => /^acomodador/i.test(String(papel || "").trim());
export const esAcomodador = (g) => (g?.rolesTrabajo || []).some(esPapelAcomodador);

// «Lo invita el evento» (él, v103: «su importe lo invita el evento… debe de
// salir el sello pagado porque sí está pagado pero no por ellos»). Lo marca
// el anfitrión en la Lista (lib/invitaEvento.js) y la base lo deja pagado
// (trg_pago_y_asistencia): sello PAGADO, invitación, QR y entrada como
// cualquiera. Pero no entra dinero por él: su entrada vale 0 € (no se le
// cobra, no está en «Entra») y el local lleva su propio apunte.
// ⚠️ Es la ÚNICA marca de «no paga», también para el DJ (v103.2, él: «todos
// los que son invitados por el evento registrados igual»); antes el DJ iba a
// 0 € por su zona. El SQL v103.2 se lo puso al DJ que había.
export const loInvitaElEvento = (g) => g?.invitaEvento === true;

// «Baja de última hora» (él, v123: «5 no fueron en el último minuto… ese
// dinero no se va a devolver… no pueden contar como que asistieron»). Es un
// «No asiste» que estuvo confirmado: no va, no tiene mesa ni tablón y no sale
// en la acreditación. Pero con «Pagado» (su entrada no se le devolvió), su
// dinero sigue en «Entra» y el local cuenta su cubierto, que cobró igual.
// Sin «Pagado» (se le devolvió), cuenta como baja con 0 €. La marca la pone
// el anfitrión en la Lista (lib/bajaUltimaHora.js); confirmarle la quita
// (también la base, trg_pago_y_asistencia).
// ⚠️ «No asiste» a secas es quien dijo que no con tiempo: ni dinero ni
// cubierto. Son dos marcas a propósito (él: «las dos marcas»).
export const esBajaUltimaHora = (g) => g?.bajaUltimaHora === true && !g?.confirmado;

// ¿Cuenta su dinero en lo recaudado? El de los confirmados que han pagado y
// el de las bajas de última hora que no lo recuperaron. UNA sola definición
// (norma 7): la usan Recaudado, el desglose de «Entra» y el cuadre con los
// acuses (lib/entregas.js).
export const cuentaSuPago = (g) => Boolean(g?.pagado) && (Boolean(g?.confirmado) || esBajaUltimaHora(g));

// Cómo se dice si va, en la exportación y en la lista impresa.
export const textoConfirmacion = (g) =>
  g?.confirmado ? "Sí" : esBajaUltimaHora(g) ? "Baja de última hora" : g?.noAsiste ? "No asiste" : "Sin confirmar";

// Importe que le corresponde a un invitado según su edad (calculada a partir del
// año de nacimiento y la fecha del evento) y el rango/precios fijados en Configuración.
// Por debajo de "desde" no paga (bebés); entre "desde" y "hasta" paga precio niño;
// de "hasta" en adelante paga precio adulto.
// ⚠️ A quien invita el evento (el regalo), 0 €. El DJ también, con su regalo
// (v95.6, decidido con él tras razonarlo: «él no me los ha dado; el evento lo
// invita a su entrada»; sus 47 € salían del sobrante, y cobrarlos y
// apuntarlos de gasto los contaba dos veces). El local SÍ le cobra como a un
// adulto más, y eso va en su propio apunte, «Invitación del DJ»
// (invitacionesDelEvento): él, «la invitación al DJ tiene que quedar como un
// asiento independiente». Las v95.2-95.5 le cobraron 47 €: no volver a
// hacerlo (si el DJ sale a 47 €, le falta el regalo en la Lista).
export function importeEsperadoInvitado(g, evento) {
  if (loInvitaElEvento(g)) return 0;
  const tramo = tramoDeEdad(g?.anioNacimiento, evento);
  if (tramo === TRAMO.BEBE) return 0;
  return parsePrecio(tramo === TRAMO.NINO ? evento?.precioNino : evento?.precioAdulto);
}

// Bebé, niño o adulto, con las edades de Configuración (edadNinoDesde y
// edadNinoHasta). UNA sola definición (norma 7): la usan la entrada del
// invitado (arriba) y lo que cobra el local (lib/aPagar.js). Sin año, adulto.
export const TRAMO = { BEBE: "bebe", NINO: "nino", ADULTO: "adulto" };
export function tramoDeEdad(anioNacimiento, evento) {
  const edad = calcularEdad(anioNacimiento, evento);
  if (edad === null) return TRAMO.ADULTO;
  const desde = parseInt(evento?.edadNinoDesde, 10);
  const hasta = parseInt(evento?.edadNinoHasta, 10);
  if (!isNaN(desde) && edad < desde) return TRAMO.BEBE;
  if (!isNaN(hasta) && edad < hasta) return TRAMO.NINO;
  return TRAMO.ADULTO;
}

// Lo que se debería recoger en total (él, v84.8, en Contabilidad): los
// confirmados con su edad (importeEsperadoInvitado) y los sin confirmar
// TODOS como adultos —él: «suponiendo que sean adultos»; es la cifra más
// alta—. Los de «No asiste», fuera (cuentaConfirmacion); a quien invita el
// evento (el DJ también), a 0. Las bajas de última hora que pagaron (v123),
// dentro: ese dinero se queda.
export function previstoARecoger(invitados = [], evento) {
  const precioAdulto = parsePrecio(evento?.precioAdulto);
  const sinConfirmar = invitados.filter((g) => !g.confirmado && !g.noAsiste);
  const deConfirmados = invitados.filter((g) => g.confirmado).reduce((s, g) => s + importeEsperadoInvitado(g, evento), 0);
  const deBajas = invitados.filter((g) => esBajaUltimaHora(g) && g.pagado).reduce((s, g) => s + importeEsperadoInvitado(g, evento), 0);
  const deSinConfirmar = sinConfirmar.reduce((s, g) => s + (loInvitaElEvento(g) ? 0 : precioAdulto), 0);
  return { total: deConfirmados + deBajas + deSinConfirmar, deConfirmados, deBajas, deSinConfirmar, sinConfirmar: sinConfirmar.length };
}

// Una familia recibe la invitación cuando todos sus confirmados han pagado
// y tienen mesa. En Modo Pruebas basta con un confirmado.
export function familiaListaParaInvitacion(confirmados, evento) {
  if (confirmados.length === 0) return false;
  if (!requisitosActivos(evento)) return true;
  return confirmados.every((m) => m.pagado && m.mesa);
}

// El envío de invitaciones, cerrado hasta que él marca «Acomodación
// terminada» en Acomodación (él, v90.7: «así me aseguro de tener a todos
// asignados con la combinación correcta y no envío invitación por error»).
// Cierra el del anfitrión y el del colaborador con permiso. En Modo
// Pruebas no: los correos le llegan a él.
export function envioInvitacionesBloqueado(evento) {
  return requisitosActivos(evento) && !evento?.acomodacionTerminada;
}
export const ENVIO_BLOQUEADO = "Bloqueado: falta marcar «Acomodación terminada» en Acomodación.";

// Los confirmados que aún no tienen mesa en la Lista (los «No asiste» no
// cuentan): lo que avisa al dar la acomodación por terminada.
export const confirmadosSinMesa = (invitados = []) => invitados.filter((g) => g.confirmado && !g.noAsiste && g.mesa == null).length;

// La asignación de colaborador es siempre manual y exclusiva del Anfitrión.
// La cuenta de colaborador de ESTE invitado, si lo es: la que tiene su
// ficha enlazada (`invitadoId`). No confundir con resolverColaborador, que
// es quien le lleva a él.
export function comoColaborador(g, colaboradores) {
  return (colaboradores || []).find((c) => c.invitadoId && c.invitadoId === g?.id) || null;
}

// El email de verdad de un invitado: el de su ficha o, si es colaborador,
// el de su cuenta (se edita solo ahí; su ficha se deja vacía a propósito).
// Igual que en las funciones SQL.
export function emailDeInvitado(g, colaboradores) {
  return String(g?.email || "").trim() || String(comoColaborador(g, colaboradores)?.email || "").trim();
}

export function resolverColaborador(g, colaboradores) {
  if (!g.colaboradorId) return null;
  return colaboradores.find((c) => c.id === g.colaboradorId) || null;
}

export function parseImport(texto, colaboradores) {
  return texto
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const parts = (line.includes("\t") ? line.split("\t") : line.split(","))
        .map((p) => p.trim());
      const grupoFamiliarRaw = parts[0] || "";
      const apellido = parts[1] || "";
      const nombre = parts[2] || "";
      const colaboradorNombre = parts[3] || "";
      const zona = parts[4] || "";
      const grupoFamiliar = grupoFamiliarRaw || apellido;
      const colaboradorMatch = colaboradorNombre
        ? colaboradores.find(
            (c) => c.nombre.trim().toLowerCase() === colaboradorNombre.trim().toLowerCase()
          )
        : null;
      return {
        apellido,
        nombre,
        zona,
        grupoFamiliar,
        colaboradorId: colaboradorMatch ? colaboradorMatch.id : null,
      };
    })
    .filter((r) => r.nombre && r.apellido && r.apellido.toLowerCase() !== "apellido");
}
