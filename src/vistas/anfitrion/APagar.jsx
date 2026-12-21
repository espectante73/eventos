// «A pagar», en Contabilidad (él, v88): lo que entra (recaudado + propinas)
// frente a lo que sale a cada acreedor —el local, el DJ y sus gastos— y lo
// que sobra o falta. Como una hoja de cálculo: una línea por concepto (norma
// 6). Lo del DJ, en su propia línea. Las cuentas, en lib/aPagar.js.
// La cuenta del local (CuentaLocalHoja, v93.1-93.3) es su propia sección de
// Contabilidad, y los precios del local, su configuración: la ruedita de
// esa sección abre su ventanita (VentanaLocal, aquí abajo).
import { useState } from "react";
import { Plus, Settings } from "lucide-react";
import { C, R, T, OP, DEDO, inputStyle } from "../../theme";
import { euros, parsePrecio, fechaCorta, listaConY } from "../../lib/formato";
import { uid } from "../../lib/id";
import { aPagarDe, faltaSqlAPagar, precioPorPersona, limpiarLocal, conDj, conPropina, sinPropina, conceptoPropinaSuelta, personasDelLocal, cuentaDelLocal, desgloseRecaudado, invitacionesDelEvento } from "../../lib/aPagar";
import { hoyISO } from "../../lib/impagos";
import { cuadreEntregas, desglosePropinas } from "../../lib/entregas";
import { PREGUNTA_DESCARTAR } from "../../lib/cambiosSinGuardar";
import { TextInput } from "../../components/Formulario";
import { VentanaFlotante } from "../../components/VentanaFlotante";
import { Boton } from "../../components/Boton";
import { LineaAviso } from "../../components/LineaAviso";
import { BotonQuitar, usePreguntaSeguridad } from "../../components/PreguntaSeguridad";
import { CeldaImporte } from "./GastosHoja";

// Los anchos, una sola vez (norma 6).
const COLUMNAS = "minmax(0, 1fr) 110px";
const ALTO_FILA = 34;
const SERIF = { fontFamily: "'Fraunces', serif", fontWeight: 700 };
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

const fila = (fondo, extra = {}) => ({ display: "grid", gridTemplateColumns: COLUMNAS, alignItems: "center", height: ALTO_FILA, background: fondo, ...extra });

// Una línea: el concepto a la izquierda y el importe a la derecha. `detalle`,
// una línea de desglose (más pequeña, metida y en gris).
function Linea({ concepto, importe, detalle = false, fondo = C.tarjeta, estilo, titulo }) {
  const gris = detalle ? { opacity: OP.secundario } : undefined;
  return (
    <div style={fila(fondo, { ...(detalle ? { fontSize: T.pequeno, color: C.charcoal } : {}), ...estilo })}>
      {/* Recortado en el móvil: entero, al dejar el dedo o el ratón encima. */}
      <span className={`truncate ${detalle ? "pl-5 pr-2" : "px-2"}`} style={gris} title={titulo || (typeof concepto === "string" ? concepto : undefined)}>
        {concepto}
      </span>
      <span className="px-2 text-right truncate" style={gris}>
        {importe}
      </span>
    </div>
  );
}

// La cabecera de cada bloque, como la de la hoja de Gastos.
const Cabecera = ({ children }) => (
  <div style={fila(C.relleno, { color: C.goldClaro, ...SERIF })}>
    <span className="px-2 truncate">{children}</span>
    <span />
  </div>
);

// La línea del total de cada bloque, como el Total de la hoja de Gastos.
const Total = ({ concepto, importe }) => <Linea concepto={concepto} importe={importe} fondo={C.paper} estilo={{ borderTop: `2px solid ${C.ink}`, color: C.ink, ...SERIF }} />;

export function APagarHoja({ data, resumen, recaudado, propinas, soloLectura = false }) {
  const { evento, persistEvento, invitados = [], colaboradores = [] } = data;
  // Lo recaudado por edades y el cuadre con los acuses (v94.5, él: «cuántos
  // de más de 8 años pagaron los 47 €, cuántos como niños, cuánta propina:
  // ese es el total bruto que he de tener»).
  const desglose = desgloseRecaudado(invitados, evento);
  const cuadre = cuadreEntregas({ invitados, evento, colaboradores, recaudado, propinas });
  const noCuadra = Math.abs(cuadre.diferencia) >= 0.005;
  const edades = edadesDeTramos(evento);
  const faltaSql = faltaSqlAPagar(evento);
  const [aviso, setAviso] = useState("");
  const [anadiendoPropina, setAnadiendoPropina] = useState(false);
  const { personas, local, tusGastos, entra, sale, diferencia, sueltas } = resumen;
  const guardado = aPagarDe(evento);
  // Cada familia que invita el evento, su apunte (v103).
  const invitaciones = invitacionesDelEvento(invitados, evento, local.porPersona);

  const borrarPropina = (id) => {
    const { valor } = sinPropina(evento?.aPagar, id);
    persistEvento({ ...evento, aPagar: valor });
  };

  const guardarDj = (texto) => {
    const { valor, aviso: motivo } = conDj(evento?.aPagar, texto);
    setAviso(motivo);
    if (!motivo) persistEvento({ ...evento, aPagar: valor });
  };

  return (
    <div className="mt-2">
      {faltaSql && !soloLectura && <LineaAviso className="text-xs mb-2">Falta subir el SQL de la versión 88: hasta entonces no se guardan los precios del local ni lo del DJ.</LineaAviso>}
      {aviso && <LineaAviso className="text-sm mb-2">{aviso}</LineaAviso>}

      <div className="text-sm" style={{ border: `1px solid ${C.line}`, borderRadius: R.caja, overflow: "hidden" }}>
        <Cabecera>Entra</Cabecera>
        <Linea concepto="Recaudado" importe={euros(recaudado)} />
        <Linea detalle concepto={`${plural(desglose.adulto.personas, "adulto", "adultos")}${edades.adulto} × ${euros(desglose.precioAdulto)}`} importe={euros(desglose.adulto.importe)} />
        {/* Quien invita el evento (el regalo; el DJ también) no paga
            entrada. En «Entra» no sale (él, v101.7: aquí va el dinero que
            llega de verdad, y de ellos no llega nada); lo que cuestan en el
            local, en Sale, en su apunte. */}
        {(desglose.nino.personas > 0 || desglose.precioNino > 0) && (
          <Linea detalle concepto={`${plural(desglose.nino.personas, "niño", "niños")}${edades.nino} × ${euros(desglose.precioNino)}`} importe={euros(desglose.nino.importe)} />
        )}
        {desglose.bebe.personas > 0 && <Linea detalle concepto={`${plural(desglose.bebe.personas, "bebé", "bebés")}${edades.bebe}`} importe="gratis" />}
        {/* Las bajas de última hora (v123, él: «ese dinero tiene que estar en
            la contabilidad»): todas, y lo de las que no lo recuperaron. */}
        {desglose.bajas.personas > 0 && <Linea detalle concepto={conceptoBajas(desglose.bajas)} importe={euros(desglose.bajas.importe)} />}
        {/* «+ Propina», pegado a su rótulo (v116): las que llegan aparte,
            sin acuse. Las de los acuses y estas, juntas en la cifra. */}
        <div style={fila(C.paperDark)}>
          <span className="px-2 flex items-center gap-2 min-w-0">
            <span className="truncate">Propinas</span>
            {!soloLectura && !faltaSql && (
              <Boton variante="secundario" tamano="pequeno" icono={Plus} titulo="Apuntar una propina que llega aparte, sin acuse (con un menos delante, una corrección)" onClick={() => setAnadiendoPropina(true)}>
                Propina
              </Boton>
            )}
          </span>
          <span className="px-2 text-right truncate">{euros(resumen.propinas)}</span>
        </div>
        {/* Cada propina, de qué colaborador y de qué día (v94.6), para
            comprobarlas con lo apuntado. */}
        {desglosePropinas(colaboradores).map((p) => (
          <Linea key={p.id} detalle fondo={C.paperDark} concepto={`${p.colaborador} · ${fechaCorta(p.fecha)}`} importe={euros(p.propina)} />
        ))}
        {/* Las que llegan aparte, con su papelera a la izquierda, lejos del
            pulgar (él); no se invierte para el zurdo (1.4.3). Las
            correcciones (v116.2), aquí también: su línea en negativo. */}
        {sueltas.lista.map((p) => {
          const texto = `${conceptoPropinaSuelta(p)} · ${fechaCorta(p.fecha)}`;
          return (
            <div key={p.id} style={fila(C.paperDark, { fontSize: T.pequeno, color: C.charcoal })}>
              <span className="pl-5 pr-2 flex items-center gap-2 min-w-0">
                {!soloLectura && (
                  <BotonQuitar
                    borrar
                    titulo={p.correccion ? "Eliminar esta corrección" : "Eliminar esta propina"}
                    pregunta={
                      p.correccion
                        ? { titulo: `¿Eliminar la corrección «${p.nota}» (${euros(parsePrecio(p.importe))})?`, texto: "Deja de restar en Entra.", rotulo: "Sí, eliminar" }
                        : { titulo: `¿Eliminar la propina de ${p.deQuien ? `«${p.deQuien}»` : "sin nombre"} (${euros(parsePrecio(p.importe))})?`, texto: "Deja de sumar en Entra.", rotulo: "Sí, eliminar" }
                    }
                    onClick={() => borrarPropina(p.id)}
                  />
                )}
                <span className="truncate" style={{ opacity: OP.secundario }} title={texto}>
                  {texto}
                </span>
              </span>
              <span className="px-2 text-right truncate" style={{ opacity: OP.secundario }}>
                {euros(parsePrecio(p.importe))}
              </span>
            </div>
          );
        })}
        <Total concepto="Total bruto que entra" importe={euros(entra)} />
        {/* Lo que dicen los acuses: entregado + lo que aún tienen los
            colaboradores = el total bruto. Si no, la diferencia, rosa como
            el «Faltan», y lo que la app ve que la explica. */}
        <Linea detalle concepto="Ya entregado (acuses, con propinas)" importe={euros(cuadre.entregado)} />
        <Linea detalle concepto="Por entregar (con los colaboradores)" importe={euros(cuadre.porEntregar)} />
        {noCuadra && (
          <>
            <Linea concepto="No cuadra: diferencia" importe={euros(cuadre.diferencia)} fondo={C.cuidadoFondo} estilo={{ color: C.ink, ...SERIF }} />
            {cuadre.sinColaborador > 0 && <Linea detalle fondo={C.cuidadoFondo} concepto="Pagados sin colaborador" importe={plural(cuadre.sinColaborador, "persona", "personas")} />}
            {cuadre.yaNoPagados > 0 && <Linea detalle fondo={C.cuidadoFondo} concepto="De un acuse, hoy sin pagar" importe={plural(cuadre.yaNoPagados, "persona", "personas")} />}
            {cuadre.acusesDistintos > 0 && <Linea detalle fondo={C.cuidadoFondo} concepto="Acuses con otro importe" importe={plural(cuadre.acusesDistintos, "acuse", "acuses")} />}
          </>
        )}

        <Cabecera>Sale</Cabecera>
        <Linea concepto="Local" importe={euros(local.total)} />
        {guardado.partidas.length === 0 ? (
          <Linea detalle concepto="Sin precios del local todavía" importe="" />
        ) : (
          <>
            <Linea detalle concepto={`${plural(personas.adulto - personas.invitaAdulto - personas.bajaAdulto, "adulto", "adultos")} × ${euros(local.porPersona.adulto)}`} importe={euros(local.adultosResto)} />
            {/* Quien invita el evento, su propio apunte (v95.6, él: «un asiento
                independiente»): primero el DJ, luego cada familia (v103,
                v103.2). Lo que el local cobra por ellos, que paga el evento:
                ya suma en «Local», no es un gasto aparte. */}
            {invitaciones.map((f) => (
              <Linea key={f.clave || "invitacion"} detalle concepto={conceptoInvitacion(f)} titulo={detalleInvitacion(f, local.porPersona)} importe={euros(f.importe)} />
            ))}
            {/* El cubierto de las bajas de última hora pagadas (v123): no
                fueron, pero el local lo cobró. */}
            {local.bajas > 0 && <Linea detalle concepto={conceptoBajasLocal(personas)} titulo={detalleBajasLocal(personas, local.porPersona)} importe={euros(local.bajas)} />}
            {(personas.nino > 0 || local.porPersona.nino > 0) && (
              <Linea detalle concepto={`${plural(personas.nino - personas.invitaNino - personas.bajaNino, "niño", "niños")} × ${euros(local.porPersona.nino)}`} importe={euros(local.ninosResto)} />
            )}
            {personas.bebe > 0 && <Linea detalle concepto={plural(personas.bebe, "bebé", "bebés")} importe="gratis" />}
          </>
        )}
        {local.cargos > 0 && <Linea detalle concepto="Otros del local" importe={euros(local.cargos)} />}
        {/* Lo que el local descuenta o invita (v115.5): cada uno, su apunte. */}
        {local.descuentos.map((d) => (
          <Linea key={d.id} detalle concepto={d.concepto} importe={euros(d.importe)} />
        ))}
        {soloLectura ? (
          <Linea concepto="DJ" importe={guardado.dj ? euros(parsePrecio(guardado.dj)) : "—"} fondo={C.paperDark} />
        ) : (
          <div style={fila(C.paperDark)}>
            <span className="px-2 truncate">DJ</span>
            <span className="px-1">
              <CeldaImporte campo etiqueta="Lo que cobra el DJ" placeholder="Escribe" valor={guardado.dj} onGuardar={guardarDj} />
            </span>
          </div>
        )}
        <Linea concepto="Tus gastos" importe={euros(tusGastos)} />
        <Total concepto="Total que sale" importe={euros(sale)} />

        {/* Lo que queda: verde si sobra, rosado si falta (los del Balance). */}
        <Linea
          concepto={diferencia >= 0 ? "Sobran" : "Faltan"}
          importe={euros(Math.abs(diferencia))}
          fondo={diferencia >= 0 ? C.okFondo : C.cuidadoFondo}
          estilo={{ borderTop: `2px solid ${C.ink}`, color: C.ink, ...SERIF, fontSize: T.destacado }}
        />
      </div>
      {anadiendoPropina && <VentanaPropina data={data} onCerrar={() => setAnadiendoPropina(false)} />}
      {personas.sinAnio > 0 && (
        <p className="text-xs mt-2" style={{ color: C.charcoal, opacity: OP.secundario }}>
          {plural(personas.sinAnio, "persona sin año de nacimiento: cuenta", "personas sin año de nacimiento: cuentan")} como adulto en el local.
        </p>
      )}
      {/* La ayuda, al pie y plegada (norma 5). */}
      <details className="text-xs mt-3" style={{ color: C.charcoal }}>
        <summary className="cursor-pointer select-none" style={{ opacity: OP.secundario }}>
          Cómo se calcula
        </summary>
        <p className="mt-2" style={{ opacity: OP.secundario }}>
          Entra lo ya recaudado —cada pagado por el precio de su entrada, según su edad— y las propinas: las de los acuses y las que llegan aparte, que se apuntan con «+ Propina» (con papelera para borrarlas), y las correcciones: el mismo «+ Propina» con un menos delante (−10) y el motivo en «Concepto», para lo contado de más, sin tocar el asiento que corrige. Es el total bruto que tiene que haber. Las de aparte no pasan por ningún acuse, así que no cuentan en «Ya entregado». Debajo, lo que dicen los acuses y lo que aún tienen los colaboradores; si no suman lo mismo, sale la diferencia en rosa y, si la app la ve, la causa: pagados que no lleva ningún colaborador, invitados de un acuse que ya no figuran como pagados, o acuses con otro importe que el de hoy (cambiado a mano, o cambió después un precio o una edad). Las bajas de última hora (las de la Lista, en «Editar») salen en su línea: las que se quedaron su entrada pagada suman en Entra, y el local cuenta su cubierto en Sale, porque lo cobró. Quien tiene en la Lista el regalo de «Lo invita el evento» —el DJ también— cuenta como pagado (invitación con el sello, QR y entrada), pero nadie se lo cobra: en Entra no aparece, porque de él no llega dinero. Sale lo del local (los confirmados de la Lista por lo que cobra el local por persona, más lo demás del local), con lo de quien invita el evento en su propio apunte: «Invitación del DJ» y una por familia; lo que cobra el DJ y la suma de tu hoja de Gastos. El precio de la entrada de los invitados no cambia nada de esto: solo se comparten las edades.
        </p>
      </details>
    </div>
  );
}

// «Invitación de Barrios: 2 adultos», o «Invitación del DJ: 1 adulto». Corto, para
// que quepa en una línea del ancho del móvil (norma 6): el precio ya está en
// la línea de los adultos. Entero, con los nombres, al dejar el dedo o el
// ratón encima. Sin nombres (quien solo repasa las cifras), «Invitación del
// evento».
const cuantosInvita = (f) =>
  [f.adulto && plural(f.adulto, "adulto", "adultos"), f.nino && plural(f.nino, "niño", "niños")].filter(Boolean).join(" y ");
const quienInvita = (f) => (f.dj ? "Invitación del DJ" : f.familia ? `Invitación de ${f.familia}` : "Invitación del evento");
const conceptoInvitacion = (f) => `${quienInvita(f)}: ${cuantosInvita(f)}`;
function detalleInvitacion(f, porPersona) {
  const precios = [f.adulto && `${plural(f.adulto, "adulto", "adultos")} × ${euros(porPersona.adulto)}`, f.nino && `${plural(f.nino, "niño", "niños")} × ${euros(porPersona.nino)}`].filter(Boolean).join(" + ");
  return `${quienInvita(f)}${f.nombres.length && !f.dj ? ` (${listaConY(f.nombres)})` : ""}: ${precios}`;
}

// «5 bajas de última hora (4 pagadas)», en «Entra»; si todas se quedaron su
// entrada pagada, sin el paréntesis. En «Sale → Local», sus cubiertos.
function conceptoBajas(b) {
  const pagadas = b.pagadas === b.personas ? "" : ` (${b.pagadas} ${b.pagadas === 1 ? "pagada" : "pagadas"})`;
  return `${plural(b.personas, "baja", "bajas")} de última hora${pagadas}`;
}
const conceptoBajasLocal = (personas) => `Bajas de última hora: ${plural(personas.bajaAdulto + personas.bajaNino, "cubierto", "cubiertos")}`;
const detalleBajasLocal = (personas, porPersona) =>
  [personas.bajaAdulto && `${plural(personas.bajaAdulto, "adulto", "adultos")} × ${euros(porPersona.adulto)}`, personas.bajaNino && `${plural(personas.bajaNino, "niño", "niños")} × ${euros(porPersona.nino)}`]
    .filter(Boolean)
    .join(" + ");

// ---------- La cuenta del local ----------

// Las edades de cada tramo, de Datos evento: «de 4 a 7 años», «hasta 3 años».
function edadesDeTramos(evento) {
  const desde = parseInt(evento?.edadNinoDesde, 10);
  const hasta = parseInt(evento?.edadNinoHasta, 10);
  if (isNaN(desde) || isNaN(hasta)) return { adulto: "", nino: "", bebe: "" };
  return { adulto: ` (${hasta} años o más)`, nino: ` (de ${desde} a ${hasta - 1} años)`, bebe: ` (hasta ${desde - 1} años)` };
}

// Una propina que llega aparte, sin acuse (v116, él: «ya me han dado
// propina y no tengo cómo registrar esa entrada»): el día (hoy, cambiable),
// el concepto (de quién, si se quiere) y el importe, cada uno en su línea
// (norma 6). Con un menos delante (v116.3), corrige un asiento anterior.
const ANCHO_ROTULO = 70;
export function VentanaPropina({ data, onCerrar }) {
  const { evento, persistEvento } = data;
  const { preguntar, ventanaPregunta } = usePreguntaSeguridad();
  const [fecha, setFecha] = useState(hoyISO);
  const [deQuien, setDeQuien] = useState("");
  const [importe, setImporte] = useState("");
  const [aviso, setAviso] = useState("");
  const hayCambios = Boolean(deQuien.trim() || importe.trim());

  const guardar = () => {
    const { valor, aviso: motivo } = conPropina(evento?.aPagar, { id: uid(), fecha, deQuien, importe });
    setAviso(motivo);
    if (motivo) return;
    persistEvento({ ...evento, aPagar: valor });
    onCerrar();
  };
  const salir = () => (hayCambios ? preguntar({ ...PREGUNTA_DESCARTAR, alConfirmar: onCerrar, otra: { rotulo: "No" } }) : onCerrar());
  const rotulo = (texto) => (
    <span className="flex-shrink-0" style={{ width: ANCHO_ROTULO, color: C.charcoal }}>
      {texto}
    </span>
  );

  return (
    <VentanaFlotante clave="propinaSuelta" titulo="Propina" onCerrar={salir} ancho="min(340px, calc(100vw - 48px))">
      <div className="space-y-2 text-sm">
        <label className="flex items-center gap-2">
          {rotulo("Día")}
          <TextInput type="date" aria-label="Día de la propina" value={fecha} onChange={(e) => setFecha(e.target.value)} style={{ width: 160 }} />
        </label>
        <label className="flex items-center gap-2">
          {rotulo("Concepto")}
          <TextInput aria-label="Concepto de la propina" placeholder="De quién, o el motivo" value={deQuien} onChange={(e) => setDeQuien(e.target.value)} style={{ flex: 1, minWidth: 0 }} />
        </label>
        <label className="flex items-center gap-2">
          {rotulo("Importe")}
          {/* Sin el teclado de números: el del iPhone no trae el signo
              menos, y aquí cabe una corrección (v116.3, como en v115.5). */}
          <TextInput
            aria-label="Importe de la propina"
            placeholder="€"
            value={importe}
            onChange={(e) => setImporte(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && guardar()}
            style={{ width: 110, textAlign: "right" }}
          />
        </label>
        {aviso && <LineaAviso className="text-sm">{aviso}</LineaAviso>}
        {/* Al pie, Cancelar y Guardar, iguales (normas 4 y 5); «Guardar», del lado del pulgar. */}
        <div className="grid grid-cols-2 gap-2 pt-3" style={{ borderTop: `1px solid ${C.line}` }}>
          <Boton variante="secundario" onClick={salir} style={{ minHeight: DEDO }}>
            Cancelar
          </Boton>
          <Boton variante="principal" onClick={guardar} className="zurdo:order-first" style={{ minHeight: DEDO }}>
            Guardar
          </Boton>
        </div>
        <p className="text-xs" style={{ color: C.charcoal, opacity: OP.secundario }}>
          Suma en «Propinas» y en lo que entra, pero no en «Ya entregado»: no pasa por ningún colaborador ni acuse. Con un menos delante (−10) resta: corrige algo contado de más sin tocar el asiento de antes; en «Concepto», el motivo.
        </p>
      </div>
      {ventanaPregunta}
    </VentanaFlotante>
  );
}

// Lo que se le debe al local, para enseñárselo al pagarle (él, v93.1), sin
// lo recaudado. Su propia sección de Contabilidad (él, v93.3), con los
// precios del local como su configuración: la ruedita, del lado del
// pulgar, abre «Lo que cobra el local» (`onPrecios`). Las personas y, por
// cada partida (cóctel, cena, tarta…), sus adultos y sus niños, como en «A
// pagar»; al pie, el total. Sin `onPrecios` (quien solo la repasa, v95), sin
// ruedita.
export function CuentaLocalHoja({ data, onPrecios }) {
  const { evento, invitados } = data;
  const faltaSql = faltaSqlAPagar(evento);
  const personas = personasDelLocal(invitados, evento);
  const cuenta = cuentaDelLocal(aPagarDe(evento), personas);
  const edades = edadesDeTramos(evento);
  return (
    <div className="mt-2">
      {onPrecios && (
        <div className="flex justify-end zurdo:justify-start mb-2">
          <Boton
            variante="secundario"
            icono={Settings}
            disabled={faltaSql}
            titulo={faltaSql ? "Falta subir el SQL de la versión 88" : "Precios del local"}
            onClick={onPrecios}
            style={{ minHeight: DEDO, minWidth: DEDO }}
          />
        </div>
      )}
      <div className="text-sm" style={CAJA}>
        <Cabecera>Personas</Cabecera>
        <Linea concepto="Adultos" importe={personas.adulto} />
        {/* Los que invita el evento, el DJ también (v103.2): cuentan para el
            local como uno más. Entre paréntesis y sin cifra (él, v101.7: es
            aclaratorio, ya están dentro de los adultos y los niños). */}
        {personas.invitaAdulto + personas.invitaNino > 0 && (
          <Linea detalle concepto={`(${plural(personas.invitaAdulto + personas.invitaNino, "persona invitada", "personas invitadas")} por el evento)`} importe="" />
        )}
        <Linea concepto={`Niños${edades.nino}`} importe={personas.nino} fondo={C.paperDark} />
        {personas.bebe > 0 && <Linea concepto={`Bebés${edades.bebe}`} importe={`${personas.bebe} · gratis`} />}

        <Cabecera>Servicios</Cabecera>
        {cuenta.partidas.length === 0 && <Linea detalle concepto={onPrecios ? "Sin precios todavía: ponlos en la ruedita." : "Sin precios todavía."} importe="" />}
        {cuenta.partidas.map((p, i) => (
          <div key={p.id} style={{ background: i % 2 ? C.paperDark : C.tarjeta }}>
            <Linea concepto={p.concepto} importe={euros(p.total)} fondo="transparent" estilo={{ fontWeight: 600 }} />
            <Linea detalle concepto={`${plural(personas.adulto, "adulto", "adultos")} × ${euros(p.adulto)}`} importe={euros(p.adultos)} fondo="transparent" />
            {(personas.nino > 0 || p.nino > 0) && (
              <Linea detalle concepto={`${plural(personas.nino, "niño", "niños")} × ${euros(p.nino)}`} importe={euros(p.ninos)} fondo="transparent" />
            )}
          </div>
        ))}
        {cuenta.otros.map((o, i) => (
          <Linea key={o.id} concepto={o.concepto} importe={euros(o.importe)} fondo={(cuenta.partidas.length + i) % 2 ? C.paperDark : C.tarjeta} />
        ))}
        <Total concepto="Total a pagar al local" importe={euros(cuenta.total)} />
      </div>
      {personas.sinAnio > 0 && (
        <p className="text-xs mt-2" style={{ color: C.charcoal, opacity: OP.secundario }}>
          {plural(personas.sinAnio, "persona sin año de nacimiento: cuenta", "personas sin año de nacimiento: cuentan")} como adulto.
        </p>
      )}
    </div>
  );
}

// ---------- La ventanita «Lo que cobra el local» ----------

const CAMPO = { ...inputStyle, padding: "3px 6px", width: "100%", minWidth: 0, minHeight: 28 };
const COLUMNAS_PARTIDA = "minmax(0, 1fr) 70px 70px 34px";
const COLUMNAS_OTRO = "minmax(0, 1fr) 96px 34px";
const ALTO_FILA_VENTANA = 38;
const filaDe = (columnas, fondo, extra = {}) => ({ display: "grid", gridTemplateColumns: columnas, alignItems: "center", gap: 4, height: ALTO_FILA_VENTANA, background: fondo, padding: "0 4px", ...extra });
const cabeceraDe = (columnas) => filaDe(columnas, C.relleno, { color: C.goldClaro, ...SERIF });
const pieDe = (columnas) => filaDe(columnas, C.paper, { borderTop: `2px solid ${C.ink}`, color: C.ink, ...SERIF });
const CAJA = { border: `1px solid ${C.line}`, borderRadius: R.caja, overflow: "hidden" };

const partidaVacia = () => ({ id: uid(), concepto: "", adulto: "", nino: "" });
const otroVacio = () => ({ id: uid(), concepto: "", importe: "" });

// Las edades, de Datos evento: «Niño, de 4 a 7 años; hasta los 3, gratis».
function textoEdades(evento) {
  const desde = parseInt(evento?.edadNinoDesde, 10);
  const hasta = parseInt(evento?.edadNinoHasta, 10);
  if (isNaN(desde) || isNaN(hasta)) return "";
  return `Niño, de ${desde} a ${hasta - 1} años; hasta los ${desde - 1}, gratis.`;
}

export function VentanaLocal({ data, onCerrar }) {
  const { evento, persistEvento } = data;
  const { preguntar, ventanaPregunta } = usePreguntaSeguridad();
  // Se toma una vez al abrir (PARTE 2, 2.4) y se guarda con «Guardar».
  const [inicial] = useState(() => {
    const a = aPagarDe(evento);
    return { partidas: a.partidas.length ? a.partidas : [partidaVacia()], otros: a.otros };
  });
  const [borrador, setBorrador] = useState(inicial);
  const [aviso, setAviso] = useState("");
  const hayCambios = JSON.stringify(borrador) !== JSON.stringify(inicial);

  const cambiar = (lista, id, cambios) => setBorrador((b) => ({ ...b, [lista]: b[lista].map((x) => (x.id === id ? { ...x, ...cambios } : x)) }));
  const anadir = (lista, nueva) => setBorrador((b) => ({ ...b, [lista]: [...b[lista], nueva] }));
  const quitar = (lista, id) => setBorrador((b) => ({ ...b, [lista]: b[lista].filter((x) => x.id !== id) }));

  const guardar = () => {
    const { valor, aviso: motivo } = limpiarLocal(borrador, evento?.aPagar);
    setAviso(motivo);
    if (motivo) return;
    persistEvento({ ...evento, aPagar: valor });
    onCerrar();
  };
  // Salir con algo escrito pregunta antes (norma 9), también por la X.
  const salir = () => (hayCambios ? preguntar({ ...PREGUNTA_DESCARTAR, alConfirmar: onCerrar, otra: { rotulo: "No" } }) : onCerrar());

  const porPersona = precioPorPersona(borrador.partidas);
  const totalOtros = borrador.otros.reduce((s, o) => s + parsePrecio(o.importe), 0);
  const quitarFila = (lista, x) => (
    <BotonQuitar
      titulo="Quitar esta línea"
      pregunta={{ titulo: x.concepto.trim() ? `¿Quitar «${x.concepto.trim()}»?` : "¿Quitar esta línea?", texto: "Se quita al pulsar «Guardar».", rotulo: "Sí" }}
      onClick={() => quitar(lista, x.id)}
    />
  );

  return (
    <VentanaFlotante clave="precioLocal" titulo="Lo que cobra el local" onCerrar={salir} ancho="min(420px, calc(100vw - 48px))">
      <div className="space-y-3 text-sm">
        {/* Por persona: cada partida con su precio de adulto y de niño. */}
        <div style={CAJA}>
          <div style={cabeceraDe(COLUMNAS_PARTIDA)}>
            <span className="px-1 truncate">Por persona</span>
            <span className="text-right truncate">Adulto</span>
            <span className="text-right truncate">Niño</span>
            <span />
          </div>
          {borrador.partidas.map((p, i) => (
            <div key={p.id} style={filaDe(COLUMNAS_PARTIDA, i % 2 ? C.paperDark : C.tarjeta)}>
              <TextInput aria-label="Partida" placeholder="Menú, cóctel…" value={p.concepto} onChange={(e) => cambiar("partidas", p.id, { concepto: e.target.value })} style={CAMPO} />
              <TextInput aria-label="Precio adulto" placeholder="€" inputMode="decimal" value={p.adulto} onChange={(e) => cambiar("partidas", p.id, { adulto: e.target.value })} style={{ ...CAMPO, textAlign: "right" }} />
              <TextInput aria-label="Precio niño" placeholder="€" inputMode="decimal" value={p.nino} onChange={(e) => cambiar("partidas", p.id, { nino: e.target.value })} style={{ ...CAMPO, textAlign: "right" }} />
              <span className="flex justify-center">{quitarFila("partidas", p)}</span>
            </div>
          ))}
          <div style={pieDe(COLUMNAS_PARTIDA)}>
            <span className="px-1 truncate">Total</span>
            <span className="text-right truncate">{euros(porPersona.adulto)}</span>
            <span className="text-right truncate">{euros(porPersona.nino)}</span>
            <span />
          </div>
        </div>
        <div className="flex items-center justify-between gap-2 zurdo:flex-row-reverse">
          <span className="text-xs" style={{ color: C.charcoal, opacity: OP.secundario }}>
            {textoEdades(evento)}
          </span>
          <Boton variante="secundario" tamano="pequeno" icono={Plus} titulo="Añadir una partida" onClick={() => anadir("partidas", partidaVacia())}>
            Partida
          </Boton>
        </div>

        {/* Lo demás del local, a mano: un importe cada uno. */}
        <div style={CAJA}>
          <div style={cabeceraDe(COLUMNAS_OTRO)}>
            <span className="px-1 truncate">Otros del local</span>
            <span className="text-right truncate">Importe</span>
            <span />
          </div>
          {borrador.otros.map((o, i) => (
            <div key={o.id} style={filaDe(COLUMNAS_OTRO, i % 2 ? C.paperDark : C.tarjeta)}>
              <TextInput aria-label="Otro del local" placeholder="Montaje, horas extra…" value={o.concepto} onChange={(e) => cambiar("otros", o.id, { concepto: e.target.value })} style={CAMPO} />
              {/* Sin el teclado de números: el del iPhone no trae el signo
                  menos, y aquí cabe un descuento (v115.5). */}
              <TextInput aria-label="Importe" placeholder="€" value={o.importe} onChange={(e) => cambiar("otros", o.id, { importe: e.target.value })} style={{ ...CAMPO, textAlign: "right" }} />
              <span className="flex justify-center">{quitarFila("otros", o)}</span>
            </div>
          ))}
          {borrador.otros.length === 0 && (
            <p className="italic px-2 py-2" style={{ color: C.charcoal, opacity: OP.secundario }}>
              Nada más, de momento.
            </p>
          )}
          <div style={pieDe(COLUMNAS_OTRO)}>
            <span className="px-1 truncate">Total</span>
            <span className="text-right truncate">{euros(totalOtros)}</span>
            <span />
          </div>
        </div>
        <div className="flex justify-end zurdo:justify-start">
          <Boton variante="secundario" tamano="pequeno" icono={Plus} titulo="Añadir otro gasto del local" onClick={() => anadir("otros", otroVacio())}>
            Otro
          </Boton>
        </div>

        {aviso && <LineaAviso className="text-sm">{aviso}</LineaAviso>}
        {/* Al pie, Cancelar y Guardar, iguales (normas 4 y 5); «Guardar», del lado del pulgar. */}
        <div className="grid grid-cols-2 gap-2 pt-3" style={{ borderTop: `1px solid ${C.line}` }}>
          <Boton variante="secundario" onClick={salir} style={{ minHeight: DEDO }}>
            Cancelar
          </Boton>
          <Boton variante="principal" onClick={guardar} className="zurdo:order-first" style={{ minHeight: DEDO }}>
            Guardar
          </Boton>
        </div>
        <details className="text-xs" style={{ color: C.charcoal }}>
          <summary className="cursor-pointer select-none" style={{ opacity: OP.secundario }}>
            Cómo se usa
          </summary>
          <p className="mt-2" style={{ opacity: OP.secundario }}>
            Cada partida es lo que cobra el local por cada persona (menú, cóctel, tarta…), con su precio de adulto y de niño; si a los niños les cobra lo mismo, se repite el número. Las personas no se escriben: las cuenta la app con los confirmados de la Lista, con las edades de Datos evento. Lo que no va por persona, en «Otros del local»; lo que el local descuenta o invita, ahí también, en negativo y con su nombre, por ejemplo «Invitación del local» y −84.
          </p>
        </details>
      </div>
      {ventanaPregunta}
    </VentanaFlotante>
  );
}
