// Ventana "Aniversarios": el sitio donde el anfitrión carga las fotos de
// cada matrimonio (2026-09-17).
//
// ⚠️ Por qué existe, si la regla de la app es que la Lista de invitados es
// la raíz y una vista que solo reordena es un duplicado (ver CLAUDE.md): la
// ventana "Matrimonios" se quitó justo por eso -- filtrando la lista por rol
// O ya salía una fila por pareja. Esta NO es una vista de lo mismo: es una
// zona de TRABAJO para una tarea que la lista no sabe hacer, cargar ~50
// fotos a lo largo de varias semanas, mirando una por una de quién es cada
// cual. El usuario lo pidió así explícitamente después de descartar dos
// alternativas: un panel dentro de la celda de la lista ("mucho lío") y
// soltar la carpeta entera de golpe ("tengo que estar renombrando, es un
// jaleo... tengo que escogerla, ubicarla").
//
// Las fotos NO se guardan en la base, sino en el cajón cerrado
// "fotos-matrimonios" (ver lib/fotosAlmacen.js). Aquí solo se manejan rutas
// y enlaces temporales.
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { C, R, T, OP, S, DORADO, conAlfa, filtroColumnaStyle } from "../../theme";
import { VentanaFlotante, ModalFlotante } from "../../components/VentanaFlotante";
import { Boton, estilosBoton } from "../../components/Boton";
import { HuecoFoto, ANCHO_COL, ALTO_MINIATURA } from "../../components/HuecoFoto";
import { RecuadroCifras } from "../../components/Widgets";
import { matrimoniosConLosQueVienenSolos, nombresMatrimonio } from "../../lib/matrimonios";
import {
  subirFotoMatrimonio,
  borrarFotoMatrimonio,
  enlacesTemporales,
  rutaMiniatura,
  esRutaAlmacen,
  bytesDeFoto,
  nombreDescargaBoda,
  faltaParaEncargo,
  hojaDeEncargo,
  matrimoniosParaEncargo,
  CARPETA,
} from "../../lib/fotosAlmacen";
import { crearZip } from "../../lib/zip";
import { descargarBlob } from "../../lib/descargas";
import { LineaAviso } from "../../components/LineaAviso";
import { esAparatoTactil } from "../../lib/mano";
import { vecina, posicion, versionDeBoda } from "../../lib/recorrerFotos";
import { usePreguntaSeguridad } from "../../components/PreguntaSeguridad";

// Aire entre las dos columnas, con un adorno en medio (ver Separador).
const SEPARACION_COLUMNAS = 44;

// Una columna de la cabecera: misma banda clara con esquinas redondeadas
// arriba que la Lista de invitados (tintaColumnaCabecera en
// SeccionInvitados.jsx), para que se vea que la columna baja hasta las filas.
// Debajo del título, su filtro con la cifra en cada opción, como en la Lista
// (él, v71.5). Las cuentas van arriba, en el recuadro de cifras (v71.4).
// `accion`: un botón junto al título (Aniv.: bajar todas, v82.1). La fila
// del título mide lo mismo con o sin él, para que los filtros se alineen.
function BandaCabecera({ titulo, filtro, onFiltro, opciones, accion = null }) {
  return (
    <div
      className="flex flex-col pt-2 pb-1"
      style={{
        width: ANCHO_COL,
        flexShrink: 0,
        background: conAlfa(C.blanco, 0.07),
        borderRadius: `${R.caja}px ${R.caja}px 0 0`,
      }}
    >
      <div className="flex items-center justify-center gap-1 text-sm font-bold uppercase" style={{ color: C.goldClaro, minHeight: 28 }}>
        {titulo}
        {accion}
      </div>
      <select value={filtro} onChange={(e) => onFiltro(e.target.value)} style={filtroColumnaStyle} title={`Filtrar por la columna ${titulo}`}>
        <option value="">Todas</option>
        {opciones.map(({ valor, texto, cuantas }) => (
          <option key={valor} value={valor}>
            {texto} ({cuantas})
          </option>
        ))}
      </select>
    </div>
  );
}

// El adorno entre las dos columnas: un rombo pequeño en dorado. Pedido por
// el usuario ("alguna figura, algo sencillo que adorne... una pequeña
// separación"). Ocupa una columna propia de ancho fijo, así que la
// cabecera y las filas se alinean solas sin cuentas.
function Separador({ adorno = true }) {
  return (
    <div
      className="flex items-center justify-center"
      style={{ width: SEPARACION_COLUMNAS, flexShrink: 0, alignSelf: "stretch" }}
    >
      {adorno && (
        <div
          style={{
            // Más grande y en champán (2026-09-17): sobre el fondo dorado
            // de las filas, el rombo dorado de antes desaparecía.
            width: 11,
            height: 11,
            background: C.paper,
            boxShadow: S.sutil,
            transform: "rotate(45deg)",
            borderRadius: 1, // escala-libre: es un rombo de 11px, no una caja
          }}
        />
      )}
    </div>
  );
}

export function VentanaAniversarios({ data, onCerrar }) {
  const {
    invitados,
    evento,
    fotosFamiliares,
    fotosAniversario,
    fotosBodaFinal,
    fotosSinBoda,
    persistFotosAniversario,
    persistFotosBodaFinal,
    persistFotosFamiliares,
  } = data;
  const [enlaces, setEnlaces] = useState({});
  // Avisar al terminar una descarga, y dónde está (norma 9).
  const { preguntar, ventanaPregunta } = usePreguntaSeguridad();
  // Al CAMBIAR una foto la ruta no cambia (el nombre de archivo es estable a
  // propósito), así que el efecto de abajo no se enteraría y el navegador
  // seguiría enseñando la vieja desde su caché. Este contador fuerza a pedir
  // enlaces nuevos, que llevan otra firma y por tanto otra dirección.
  const [recargaEnlaces, setRecargaEnlaces] = useState(0);
  const [subiendo, setSubiendo] = useState("");
  const [error, setError] = useState("");
  // Foto pendiente de quitar: { matrimonio, tipo }. Borra el archivo del
  // almacén de verdad, así que pide confirmación (usuario, 2026-09-17).
  const [porQuitar, setPorQuitar] = useState(null);
  // Foto abierta en grande: { matrimonio, tipo: "boda" | "aniversario", cual }.
  // En boda, `cual` es "final" (con plantilla) u "original" (colaborador).
  const [enGrande, setEnGrande] = useState(null);
  // Descarga de originales: null, o { sinAnio: [...] } esperando confirmar.
  const [avisoDescarga, setAvisoDescarga] = useState(null);
  const [descargando, setDescargando] = useState("");

  const matrimonios = useMemo(
    // Con los casados que vienen sin su pareja, si él lo marcó así (v71).
    // Solo los confirmados (él, v71.3): la foto es para quien viene. En
    // pareja, los dos confirmados; también lo cuentan las descargas.
    () => matrimoniosConLosQueVienenSolos(invitados, evento?.fecha).filter((m) => m.confirmados),
    [invitados, evento?.fecha]
  );

  // Las fotos que se cambian desde aquí. La original de boda la sube el
  // colaborador, pero con la ficha pagada ya no puede tocarla: desde la
  // v103.4 (él) el anfitrión la cambia aquí, en grande, y en el Formulario.
  const TIPOS = {
    original: { mapa: fotosFamiliares, guardar: persistFotosFamiliares, carpeta: CARPETA.BODA, nombre: "de boda" },
    aniversario: { mapa: fotosAniversario, guardar: persistFotosAniversario, carpeta: CARPETA.ANIVERSARIO, nombre: "de aniversario" },
    bodaFinal: { mapa: fotosBodaFinal, guardar: persistFotosBodaFinal, carpeta: CARPETA.BODA_FINAL, nombre: "de boda con plantilla" },
  };

  // Los enlaces del cajón cerrado caducan, así que se piden al abrir la
  // ventana y cada vez que cambia alguna ruta -- no se guardan en la base.
  const rutas = useMemo(
    () =>
      matrimonios
        .flatMap((m) => [fotosAniversario?.[m.familia], fotosBodaFinal?.[m.familia], fotosFamiliares?.[m.familia]])
        .filter(esRutaAlmacen)
        // Con su miniatura (v64.7): la 4K solo se baja al ampliarla.
        .flatMap((r) => [r, rutaMiniatura(r)].filter(Boolean)),
    [matrimonios, fotosAniversario, fotosBodaFinal, fotosFamiliares]
  );
  useEffect(() => {
    let cancelado = false;
    enlacesTemporales(rutas).then((mapa) => {
      if (!cancelado) setEnlaces(mapa);
    });
    return () => {
      cancelado = true;
    };
  }, [rutas.join("|"), recargaEnlaces]); // eslint-disable-line react-hooks/exhaustive-deps

  // Lo que va en el <img> para un valor guardado: enlace temporal si es una
  // ruta del cajón; tal cual si es una foto antigua en base64 o un enlace.
  const verFoto = (valor) => (esRutaAlmacen(valor) ? enlaces[valor] || "" : valor || "");
  // En las filas, la miniatura; si no la tiene (subida antes), la grande.
  const verMiniatura = (valor) => enlaces[rutaMiniatura(valor)] || verFoto(valor);
  // Subida antes de la v64.7: está en Full HD y hay que volver a subirla en
  // 4K (él: «ninguna debe quedar sin ser 4K»). Se sabe porque no tiene
  // miniatura; solo cuando ya han llegado los enlaces, para no marcarlas
  // todas mientras cargan.
  const falta4K = (valor) => esRutaAlmacen(valor) && Boolean(enlaces[valor]) && Boolean(rutaMiniatura(valor)) && !enlaces[rutaMiniatura(valor)];

  // Cuentan también las que están pero en Full HD: hay que volver a subirlas.
  // Una sola definición para el recuadro y el filtro: nunca dicen cosas distintas.
  const faltaAniversario = (m) => !fotosAniversario?.[m.familia] || falta4K(fotosAniversario[m.familia]);
  const faltanAniversario = matrimonios.filter(faltaAniversario).length;
  // «Con» en Boda: la original que sube el colaborador, la misma que bajan «Todas» y «Nuevas».
  const conFotoBoda = (m) => Boolean(fotosFamiliares?.[m.familia]);
  const conBoda = matrimonios.filter(conFotoBoda).length;

  // Los filtros de las columnas (él, v71.5). Con Boda «Con» y Aniv.
  // «Faltan» quedan las que se pueden montar ya; con Boda «Sin», las
  // que hay que pedir al colaborador.
  const [filtroBoda, setFiltroBoda] = useState("");
  const [filtroAniv, setFiltroAniv] = useState("");
  const visibles = matrimonios.filter(
    (m) =>
      (!filtroBoda || (filtroBoda === "con") === conFotoBoda(m)) &&
      (!filtroAniv || (filtroAniv === "faltan") === faltaAniversario(m))
  );

  // Pasar por todas sin cerrar (él, v82.2): ← → o ‹ ›, por la columna
  // abierta, en el orden de la lista y con sus filtros, saltando los
  // matrimonios sin foto en esa columna. Lógica en lib/recorrerFotos.js.
  const conFotoEn = (tipo) => (m) =>
    tipo === "boda" ? Boolean(fotosFamiliares?.[m.familia] || fotosBodaFinal?.[m.familia]) : Boolean(fotosAniversario?.[m.familia]);
  const recorrido = enGrande ? visibles.filter(conFotoEn(enGrande.tipo)) : [];
  // Por familia y nombres, no por objeto: la lista se rehace con cada refresco.
  const esLaAbierta = (m) => m.familia === enGrande?.matrimonio.familia && nombresMatrimonio(m) === nombresMatrimonio(enGrande.matrimonio);
  const pasar = (paso) => {
    const m = enGrande && vecina(recorrido, esLaAbierta, paso);
    if (!m) return;
    const cual = enGrande.tipo === "boda" ? versionDeBoda(enGrande.cual, { original: fotosFamiliares?.[m.familia], final: fotosBodaFinal?.[m.familia] }) : undefined;
    setEnGrande({ matrimonio: m, tipo: enGrande.tipo, cual });
  };
  const pasarConTeclas = useRef(pasar);
  pasarConTeclas.current = pasar;
  const hayEnGrande = Boolean(enGrande);
  useEffect(() => {
    if (!hayEnGrande) return undefined;
    const alPulsar = (e) => {
      if (e.target?.closest?.("input, select, textarea")) return;
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      pasarConTeclas.current(e.key === "ArrowRight" ? 1 : -1);
    };
    window.addEventListener("keydown", alPulsar);
    return () => window.removeEventListener("keydown", alPulsar);
  }, [hayEnGrande]);

  const subir = async (tipo, familia, file) => {
    const t = TIPOS[tipo];
    setError("");
    setSubiendo(`${tipo}:${familia}`);
    try {
      // Encima de la que ya tiene, en su misma ruta (rutaParaCambiar).
      const ruta = await subirFotoMatrimonio(file, familia, t.carpeta, t.mapa?.[familia]);
      await t.guardar({ ...(t.mapa || {}), [familia]: ruta });
      setRecargaEnlaces((n) => n + 1);
    } catch (e) {
      setError(`No se pudo subir la foto ${t.nombre} de ${familia}. ${e?.message || ""}`.trim());
    }
    setSubiendo("");
  };

  const quitar = async (tipo, familia) => {
    const t = TIPOS[tipo];
    setError("");
    setSubiendo(`${tipo}:${familia}`);
    try {
      await borrarFotoMatrimonio(t.mapa?.[familia]);
      await t.guardar({ ...(t.mapa || {}), [familia]: "" });
    } catch (e) {
      setError(`No se pudo quitar la foto ${t.nombre} de ${familia}. ${e?.message || ""}`.trim());
    }
    setSubiendo("");
  };

  // Descarga en UN solo ZIP las ORIGINALES de boda que han subido los
  // colaboradores, cada una con "Familia - Esposo y Esposa - año.jpg", para
  // pasarlas por la plantilla con otra IA (usuario, 2026-09-17: un ZIP
  // porque Safari bloquea decenas de descargas seguidas).
  //
  // Dos botones (él, v71.1): «Todas», como siempre, y «Nuevas», solo las de
  // los matrimonios que aún no tienen foto en Aniversario: las que quedan por
  // montar, sin buscarlas entre las ya hechas. Cada descarga lleva la hoja de
  // encargo de SUS fotos.
  // La hoja de encargo solo se entrega con TODOS los datos recogidos: con un
  // año a medias la instrucción saldría mal y el error se repetiría en las
  // 48 (regla del usuario, 2026-09-17).
  const sinAniversario = matrimonios.filter((m) => !fotosAniversario?.[m.familia]);
  // «Nuevas» son las que se pueden montar YA: con la original del colaborador.
  // La hoja de encargo comprueba solo esas (v71.2: comprobaba también las que
  // aún esperan su foto de boda, y nunca salía).
  const alcance = (cuales) => {
    const lista = cuales === "nuevas" ? sinAniversario.filter((m) => fotosFamiliares?.[m.familia]) : matrimonios;
    const paraEncargo = matrimoniosParaEncargo(lista, fotosSinBoda);
    return {
      cuales,
      conOriginal: lista.filter((m) => fotosFamiliares?.[m.familia]),
      paraEncargo,
      falta: faltaParaEncargo(paraEncargo, fotosFamiliares),
      archivo: cuales === "nuevas" ? "Fotos de boda nuevas.zip" : "Fotos de boda originales.zip",
    };
  };
  const nuevas = alcance("nuevas").conOriginal.length;
  const pedirDescarga = (cuales) => {
    setError("");
    const a = alcance(cuales);
    if (a.conOriginal.length === 0) {
      setError(
        cuales === "nuevas"
          ? "No queda ninguna nueva: todas las que tienen foto de boda ya tienen su foto en Aniversario."
          : "Todavía no hay fotos de boda subidas por los colaboradores."
      );
      return;
    }
    if (!a.falta.completo) setAvisoDescarga({ ...a.falta, cuales });
    else descargarOriginales(cuales);
  };
  // Las fotos de esos matrimonios (de `mapa`), cada una con su nombre
  // «Familia - Esposo y Esposa - año.jpg»: lo mismo para las originales y
  // para las de aniversario (v82.1).
  const fotosConNombre = async (lista, mapa) => {
    const archivos = [];
    const fallidas = [];
    const usados = new Set();
    await Promise.all(
      lista.map(async (m) => {
        const valor = mapa[m.familia];
        try {
          const datos = await bytesDeFoto(valor, enlaces[valor]);
          let nombre = nombreDescargaBoda(m);
          // Dos matrimonios con la misma familia, nombres y año: no pisar.
          for (let i = 2; usados.has(nombre); i++) nombre = nombreDescargaBoda(m).replace(/\.jpg$/, ` (${i}).jpg`);
          usados.add(nombre);
          archivos.push({ nombre, datos });
        } catch (_) {
          fallidas.push(m.familia);
        }
      })
    );
    archivos.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
    return { archivos, fallidas };
  };

  const descargarOriginales = async (cuales) => {
    const { conOriginal, paraEncargo, falta, archivo } = alcance(cuales);
    setAvisoDescarga(null);
    setDescargando(cuales);
    const { archivos, fallidas } = await fotosConNombre(conOriginal, fotosFamiliares);
    if (archivos.length > 0) {
      if (falta.completo) {
        archivos.unshift({
          nombre: "Hoja de encargo.txt",
          datos: new TextEncoder().encode(hojaDeEncargo(paraEncargo)),
        });
      }
      descargarBlob(archivo, new Blob([crearZip(archivos)], { type: "application/zip" }));
    }
    if (fallidas.length > 0) setError(`No se pudieron descargar ${fallidas.length}: ${fallidas.join(", ")}.`);
    setDescargando("");
  };

  // Las de Aniversario (él, v82.1): todas en un ZIP desde la cabecera de su
  // columna, y una desde su vista en grande. Solo en el ordenador (él: «en
  // el Mac»): todas juntas pesan cientos de MB y en el móvil se quedaría
  // sin memoria a medias.
  const enOrdenador = !esAparatoTactil();
  const conAniversario = matrimonios.filter((m) => fotosAniversario?.[m.familia]);
  const avisarDescarga = (archivo, fallidas, de) =>
    preguntar({
      titulo: archivo ? "Descargada" : "No se pudo",
      texto: [
        archivo && `${archivo}\nLo tienes en tu carpeta de Descargas.`,
        fallidas.length > 0 && `No se pudieron bajar ${fallidas.length} de ${de}: ${fallidas.join(", ")}. Vuelve a intentarlo.`,
      ]
        .filter(Boolean)
        .join("\n"),
      soloAviso: true,
    });
  const ARCHIVO_ANIVERSARIOS = "Fotos de aniversario.zip";
  const descargarAniversarios = async () => {
    setError("");
    setDescargando("aniversario");
    const { archivos, fallidas } = await fotosConNombre(conAniversario, fotosAniversario);
    if (archivos.length > 0) descargarBlob(ARCHIVO_ANIVERSARIOS, new Blob([crearZip(archivos)], { type: "application/zip" }));
    setDescargando("");
    avisarDescarga(archivos.length > 0 && `${ARCHIVO_ANIVERSARIOS} (${archivos.length} fotos)`, fallidas, conAniversario.length);
  };
  // Una sola, la que se ve en grande (v82.1 aniversario; v82.3 también la
  // de boda, original o con plantilla). La de plantilla lo lleva en el
  // nombre: si no, al bajar las dos se pisarían en Descargas.
  const MAPA_DE = { aniversario: fotosAniversario, original: fotosFamiliares, bodaFinal: fotosBodaFinal };
  const descargarUna = async (m, cual) => {
    setError("");
    setDescargando(`una:${cual}:${m.familia}`);
    const { archivos, fallidas } = await fotosConNombre([m], MAPA_DE[cual] || {});
    const nombre = archivos[0] && (cual === "bodaFinal" ? archivos[0].nombre.replace(/\.jpg$/, " - con plantilla.jpg") : archivos[0].nombre);
    if (nombre) descargarBlob(nombre, new Blob([archivos[0].datos], { type: "image/jpeg" }));
    setDescargando("");
    avisarDescarga(nombre, fallidas, 1);
  };

  // Las cuentas (él, v71.4): cuántos matrimonios hay, cuántos tienen ya su
  // foto en Aniversario y cuántas faltan, en el recuadro de cifras de la
  // Lista de invitados. «Faltan» cuenta también las que están en Full HD:
  // hay que volver a subirlas en 4K.
  const cifras = [
    { label: "Matrimonios", value: matrimonios.length },
    { label: "Aniversario", value: matrimonios.length - faltanAniversario },
    { label: "Faltan", value: faltanAniversario, alerta: faltanAniversario > 0 },
  ];
  // Los dos botones, del mismo ancho (norma 4): «Todas» y «Nuevas», como él los nombró.
  const accionesCabecera = (
    <div className="flex items-center gap-2">
      <RecuadroCifras cifras={cifras} />
      <div className="grid grid-cols-2 gap-2">
        <Boton
          variante="secundario"
          oscuro
          icono={Download}
          titulo="Descargar en un solo archivo todas las fotos de boda originales, con su nombre y año"
          onClick={() => pedirDescarga("todas")}
          disabled={Boolean(descargando)}
        >
          {descargando === "todas" ? "Preparando…" : "Todas"}
        </Boton>
        <Boton
          variante="secundario"
          oscuro
          icono={Download}
          titulo="Descargar solo las originales que aún no tienen su foto en Aniversario"
          onClick={() => pedirDescarga("nuevas")}
          disabled={Boolean(descargando) || nuevas === 0}
        >
          {descargando === "nuevas" ? "Preparando…" : `Nuevas (${nuevas})`}
        </Boton>
      </div>
    </div>
  );

  const nombreMatrimonio = (m) => `${m.familia} — ${nombresMatrimonio(m)}`;
  const anioYAniversario = (m) => `${m.anioBoda || "sin año"}${m.aniversario != null ? ` · ${m.aniversario} años` : ""}`;

  return (
    <VentanaFlotante
      clave="aniversarios"
      titulo="Aniversarios"
      onCerrar={onCerrar}
      ancho="min(760px, calc(100vw - 48px))"
      extra={accionesCabecera}
      // Verde de la app debajo de las filas doradas, a petición del usuario
      // (2026-09-17): sobre marfil, el dorado quedaba apagado.
      fondoCuerpo={C.relleno}
    >
      {/* Cabecera de columnas con el MISMO aspecto que la de la Lista de
          invitados (C.ink, filete dorado, una banda por columna), pegada al
          borde de arriba del cuerpo. Inmovilizada al desplazar: el cuerpo
          lleva p-4, así que márgenes negativos y `top: -16` (confirmado en
          pantalla real). 24px a los lados = 16 del cuerpo + 8 de cada fila. */}
      {matrimonios.length > 0 && (
        <div
          className="flex gap-3"
          style={{
            position: "sticky",
            top: -16,
            zIndex: 2,
            background: C.relleno,
            borderBottom: `1px solid ${C.gold}`,
            margin: "-16px -16px 8px",
            padding: "8px 24px 0",
            alignItems: "stretch",
          }}
        >
          {/* A la altura de los títulos de las columnas, no de sus filtros. */}
          <div className="flex-1 text-sm font-bold uppercase pt-2" style={{ color: C.goldClaro }}>
            Matrimonio
          </div>
          <BandaCabecera
            titulo="Boda"
            filtro={filtroBoda}
            onFiltro={setFiltroBoda}
            opciones={[
              // «Con foto (13)» no cabe en la columna: se abrevia (norma 4); el título ya dice «Boda».
              { valor: "con", texto: "Con", cuantas: conBoda },
              { valor: "sin", texto: "Sin", cuantas: matrimonios.length - conBoda },
            ]}
          />
          <Separador adorno={false} />
          <BandaCabecera
            titulo="Aniv."
            accion={
              enOrdenador && (
                <Boton
                  variante="secundario"
                  oscuro
                  tamano="pequeno"
                  icono={Download}
                  titulo={`Descargar en un solo archivo las ${conAniversario.length} fotos de aniversario, con su nombre y año`}
                  onClick={descargarAniversarios}
                  disabled={Boolean(descargando) || conAniversario.length === 0}
                />
              )
            }
            filtro={filtroAniv}
            onFiltro={setFiltroAniv}
            opciones={[
              { valor: "hechas", texto: "Hechas", cuantas: matrimonios.length - faltanAniversario },
              { valor: "faltan", texto: "Faltan", cuantas: faltanAniversario },
            ]}
          />
        </div>
      )}

      {descargando === "aniversario" && (
        <p className="text-xs mb-2" style={{ color: C.goldClaro }}>
          Preparando «{ARCHIVO_ANIVERSARIOS}» con {conAniversario.length} fotos…
        </p>
      )}
      {error && (
        // Rosa claro: el cuerpo de esta ventana es verde oscuro.
        <LineaAviso className="text-xs mb-2" style={{ color: C.avisoFondo }}>
          {error}
        </LineaAviso>
      )}

      {matrimonios.length === 0 && (
        <p className="text-sm italic" style={{ color: C.goldClaro, opacity: OP.secundario }}>
          Todavía no hay matrimonios: se forman marcando a alguien como esposo (O)
          y a su pareja como esposa (A) dentro de la misma familia.
        </p>
      )}

      {/* 10px entre filas: sobre el verde, las filas doradas se leían como
          un solo bloque. */}
      {matrimonios.length > 0 && visibles.length === 0 && (
        <p className="text-sm italic" style={{ color: C.goldClaro, opacity: OP.secundario }}>
          Ningún matrimonio con estos filtros.
        </p>
      )}

      <div className="flex flex-col" style={{ gap: 10 }}>
        {visibles.map((m) => {
          const original = fotosFamiliares?.[m.familia] || "";
          const final = fotosBodaFinal?.[m.familia] || "";
          const aniversario = fotosAniversario?.[m.familia] || "";
          return (
            <div
              key={m.clave}
              className="flex items-center gap-3 px-2 py-1 rounded"
              style={{
                // Dorado metálico con brillo en diagonal y canto (2026-09-17).
                background: DORADO.fondo,
                boxShadow: DORADO.relieveFlotante,
                minHeight: ALTO_MINIATURA + 10,
              }}
            >
              <div className="flex-1 min-w-0">
                {/* Una sola línea por fila: si no cabe se recorta. Fraunces,
                    la letra de los títulos de la app. */}
                <div
                  className="whitespace-nowrap overflow-hidden text-ellipsis"
                  style={{ color: C.sobreDorado, fontFamily: "'Fraunces', serif", fontSize: T.destacado }}
                >
                  <b>{m.familia}</b> — {nombresMatrimonio(m)}
                </div>
                <div className="text-xs whitespace-nowrap" style={{ color: C.sobreDorado, opacity: OP.secundario }}>
                  {anioYAniversario(m)}
                </div>
              </div>
              {/* Columna Boda: la original del colaborador. La terminada, con
                  la plantilla, la sube él en Aniversario (v70.9: la marca
                  «Sin plantilla» salía siempre, aunque ya estuviera hecha).
                  Si alguna se subió aquí con plantilla antes, se sigue
                  viendo, y su papelera solo quita esa: la original se
                  conserva. */}
              <HuecoFoto
                titulo="Boda"
                enlace={verMiniatura(final || original)}
                ocupada={Boolean(final)}
                soloLectura={!final}
                // "No tienen": el colaborador marcó que ese matrimonio no
                // tiene foto de boda. Así se sabe que no falta, que no hay.
                marca={falta4K(final) ? "Falta 4K" : !original && fotosSinBoda?.[m.familia] ? "No tienen" : ""}
                subiendo={subiendo === `bodaFinal:${m.familia}` || subiendo === `original:${m.familia}`}
                onQuitar={() => setPorQuitar({ matrimonio: m, tipo: "bodaFinal" })}
                onVer={() => setEnGrande({ matrimonio: m, tipo: "boda", cual: final ? "final" : "original" })}
              />
              <Separador />
              <HuecoFoto
                titulo="Aniversario"
                enlace={verMiniatura(aniversario)}
                ocupada={Boolean(aniversario)}
                marca={falta4K(aniversario) ? "Falta 4K" : ""}
                subiendo={subiendo === `aniversario:${m.familia}`}
                onElegir={(file) => subir("aniversario", m.familia, file)}
                onQuitar={() => setPorQuitar({ matrimonio: m, tipo: "aniversario" })}
                onVer={() => setEnGrande({ matrimonio: m, tipo: "aniversario" })}
              />
            </div>
          );
        })}
      </div>

      {/* Vista en grande, en 16:9 como en la pantalla del local. */}
      {enGrande &&
        (() => {
          const m = enGrande.matrimonio;
          const esBoda = enGrande.tipo === "boda";
          const original = fotosFamiliares?.[m.familia] || "";
          const final = fotosBodaFinal?.[m.familia] || "";
          const valor = esBoda ? (enGrande.cual === "final" ? final : original) : fotosAniversario?.[m.familia];
          // La que se ve: aniversario, o en boda la original o la de plantilla.
          const cualSeVe = !esBoda ? "aniversario" : enGrande.cual === "final" ? "bodaFinal" : "original";
          const idInput = `aniversarios-subir-${cualSeVe}`;
          const titulo = esBoda
            ? `Boda (${enGrande.cual === "final" ? "con plantilla" : "original"}) — ${nombreMatrimonio(m)}`
            : `Aniversario — ${nombreMatrimonio(m)}`;

          const donde = posicion(recorrido, esLaAbierta);
          const conFlechas = recorrido.length > 1;
          return (
            <ModalFlotante
              titulo={titulo}
              onCerrar={() => setEnGrande(null)}
              ancho={960}
              // Los datos del panel dorado, para comprobar de un vistazo que el
              // sello de la foto coincide con lo guardado (v84.4, él).
              extra={
                <span className="flex items-center gap-4 text-sm whitespace-nowrap" style={{ color: C.goldClaro }}>
                  <b>{anioYAniversario(m)}</b>
                  {donde && (
                    <span>
                      {donde.n} de {donde.de}
                    </span>
                  )}
                </span>
              }
              acciones={
                <>
                  {/* Se cambian la de Aniversario y, desde la v103.4 (él),
                      la original de Boda. La de plantilla no: es de antes
                      de la v70.9, cuando se subía aquí. Es un <label> y no
                      un <Boton>: tiene que disparar el <input type="file">
                      de al lado. Se le clava el mismo aspecto con
                      estilosBoton para que no desafine. */}
                  {valor && enOrdenador && (
                    <Boton icono={Download} onClick={() => descargarUna(m, cualSeVe)} disabled={Boolean(descargando)}>
                      {descargando === `una:${cualSeVe}:${m.familia}` ? "Preparando…" : "Descargar"}
                    </Boton>
                  )}
                  {cualSeVe !== "bodaFinal" && (
                    <>
                      <label
                        htmlFor={idInput}
                        className="boton-3d inline-flex items-center justify-center font-medium cursor-pointer"
                        style={estilosBoton("principal", "normal")}
                      >
                        Cambiar foto
                      </label>
                      <input
                        id={idInput}
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={(e) => {
                          const file = e.target.files && e.target.files[0];
                          e.target.value = "";
                          if (!file) return;
                          setEnGrande(null);
                          subir(cualSeVe, m.familia, file);
                        }}
                      />
                    </>
                  )}
                  {/* Comparar la original con la montada, sin salir. */}
                  {esBoda && final && original && (
                    <Boton onClick={() => setEnGrande({ ...enGrande, cual: enGrande.cual === "final" ? "original" : "final" })}>
                      {enGrande.cual === "final" ? "Ver original" : "Ver con plantilla"}
                    </Boton>
                  )}
                </>
              }
            >
              {/* ‹ › a los lados (v82.2). No se invierten con la mano izquierda:
                  «anterior» quedaría a la derecha de «siguiente» (1.4). */}
              <div className="flex items-center gap-2">
                {conFlechas && <Boton icono={ChevronLeft} titulo="Anterior (←)" onClick={() => pasar(-1)} />}
                {/* Sobre negro, como en la pantalla del local, y sin marco (v84.5,
                    él): con el champán, el fondo parecía parte de la foto. */}
                <div
                  data-visor-foto
                  style={{ flex: 1, minWidth: 0, aspectRatio: "16 / 9", borderRadius: R.caja, overflow: "hidden", background: C.negro }}
                >
                  <img
                    src={verFoto(valor)}
                    alt={titulo}
                    style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }}
                  />
                </div>
                {conFlechas && <Boton icono={ChevronRight} titulo="Siguiente (→)" onClick={() => pasar(1)} />}
              </div>
            </ModalFlotante>
          );
        })()}

      {porQuitar && (
        <ModalFlotante
          titulo="¿Quitar la foto?"
          onCerrar={() => setPorQuitar(null)}
          // La mitad del ancho normal: es una pregunta de una línea.
          ancho={360}
          acciones={
            <>
              <Boton
                variante="peligro"
                onClick={() => {
                  const { matrimonio, tipo } = porQuitar;
                  setPorQuitar(null);
                  quitar(tipo, matrimonio.familia);
                }}
              >
                {/* Con verbo: borra el archivo de verdad (norma 9). */}
                Sí, quitarla
              </Boton>
              <Boton onClick={() => setPorQuitar(null)}>No</Boton>
            </>
          }
        >
          <p className="text-sm" style={{ color: C.charcoal }}>
            Se borrará la foto {TIPOS[porQuitar.tipo].nombre} de <b>{nombreMatrimonio(porQuitar.matrimonio)}</b>.
            {porQuitar.tipo === "bodaFinal" && " La original se conserva."}
          </p>
        </ModalFlotante>
      )}

      {avisoDescarga && (
        <ModalFlotante
          titulo="Faltan datos por recoger"
          onCerrar={() => setAvisoDescarga(null)}
          ancho={460}
          acciones={
            <>
              <Boton variante="principal" onClick={() => descargarOriginales(avisoDescarga.cuales)}>
                Descargar solo las fotos
              </Boton>
              <Boton onClick={() => setAvisoDescarga(null)}>Cancelar</Boton>
            </>
          }
        >
          <p className="text-sm mb-3" style={{ color: C.charcoal }}>
            La hoja de encargo no se puede preparar todavía: llevaría instrucciones
            incompletas y ese fallo se repetiría en todas las fotos.
          </p>
          {avisoDescarga.sinAnio.length > 0 && (
            <>
              <p className="text-sm font-medium" style={{ color: C.ink }}>
                Sin año de boda ({avisoDescarga.sinAnio.length}):
              </p>
              <ul className="text-sm list-disc pl-5 mb-3" style={{ color: C.charcoal }}>
                {avisoDescarga.sinAnio.slice(0, 8).map((m) => (
                  <li key={m.clave}>{nombreMatrimonio(m)}</li>
                ))}
                {avisoDescarga.sinAnio.length > 8 && <li>…y {avisoDescarga.sinAnio.length - 8} más.</li>}
              </ul>
            </>
          )}
          {avisoDescarga.sinFoto.length > 0 && (
            <>
              <p className="text-sm font-medium" style={{ color: C.ink }}>
                Sin foto de boda ({avisoDescarga.sinFoto.length}):
              </p>
              <ul className="text-sm list-disc pl-5" style={{ color: C.charcoal }}>
                {avisoDescarga.sinFoto.slice(0, 8).map((m) => (
                  <li key={m.clave}>{nombreMatrimonio(m)}</li>
                ))}
                {avisoDescarga.sinFoto.length > 8 && <li>…y {avisoDescarga.sinFoto.length - 8} más.</li>}
              </ul>
            </>
          )}
        </ModalFlotante>
      )}

      {ventanaPregunta}
    </VentanaFlotante>
  );
}
