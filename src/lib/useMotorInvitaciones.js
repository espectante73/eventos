// "Motor" de enviar la invitación a una familia -- calcula qué familias
// están listas (confirmadas + pagadas + con mesa), resuelve a quién
// enviarle, genera la imagen y dispara el envío real. Extraído de
// VistaAnfitrion.jsx el 2026-08-25 (antes vivía inline ahí) para poder
// reutilizarlo también desde VistaColaborador.jsx -- el permiso
// "invitaciones_enviar" (ver lib/permisos.js) deja a un colaborador
// concreto enviar invitaciones, pero SOLO a las familias que este mismo
// cálculo ya considera "listas" (confirmadas + pagadas + con mesa), sin
// tener que duplicar el filtro en dos sitios.
import { useState } from "react";
import { generarInvitacionImagen } from "./imagenInvitacion";
import { resolverColaborador, emailDeInvitado, envioInvitacionesBloqueado, ENVIO_BLOQUEADO } from "./invitados";
import { familiasDelEvento, mesasYCantidad } from "./familiasInvitacion";
import { requisitosActivos } from "./modoPruebas";
import { avisoEnPantalla } from "./avisos";
import { matrizQr } from "./matrizQr";
import { construirEnlaceAcreditar } from "./url";
import { conSaltosDeLinea } from "./textoEnriquecido";

export function useMotorInvitaciones(data) {
  const { evento, colaboradores, invitados, ordenFamiliares, persistOrdenFamiliares, enviarInvitacionFamilia, codigoQrFamilia } = data;

  // Las familias con invitación: la familia entera pagada y con mesa
  // (lib/familiasInvitacion.js, la misma pieza que la lista de acomodadores).
  const todasLasFamilias = familiasDelEvento(invitados, ordenFamiliares, evento);
  const familiasListasParaInvitacion = todasLasFamilias.filter((f) => f.listaParaInvitacion);
  // Las que aún no (v90.8), con su motivo: listas + no listas = todas.
  const familiasNoListas = todasLasFamilias.filter((f) => !f.listaParaInvitacion).sort((a, b) => a.apellido.localeCompare(b.apellido, "es"));

  // Ficha o cuenta de colaborador: lib/invitados.js.
  const emailDe = (miembro) => emailDeInvitado(miembro, colaboradores);

  // A todos los confirmados de la familia con email, sin repetir (él,
  // v83.2: por si a uno no le llega o no la encuentra). El QR es de la
  // familia: vale el de cualquiera.
  const destinatariosConEmail = (familia) => {
    const correos = [...new Set(familia.confirmados.map(emailDe).map((e) => String(e || "").trim()).filter(Boolean))];
    // En Modo Pruebas el correo va al anfitrión: también sin email se prueba.
    return correos.length || requisitosActivos(evento) ? correos : [""];
  };

  const marcarInvitacionEnviada = (clave) => {
    persistOrdenFamiliares({
      ...ordenFamiliares,
      [clave]: {
        ...ordenFamiliares[clave],
        invitacionEnviada: true,
        invitacionEnviadaEn: new Date().toISOString(),
      },
    });
  };

  const [descargando, setDescargando] = useState(null);
  const [modoCalibracion, setModoCalibracion] = useState(false);
  // Hasta «Acomodación terminada», no sale ninguna (v90.7). Las ventanas
  // apagan sus botones; aquí se cierra también por si alguno se escapa.
  const envioBloqueado = envioInvitacionesBloqueado(evento);

  const generarImagenParaFamilia = async (familia, mostrarCuadricula = modoCalibracion) => {
    // Fraunces tiene que estar realmente cargada antes de dibujar en el
    // canvas — si no, el navegador la ignora en silencio y usa una por
    // defecto sin avisar.
    try {
      await document.fonts.load("bold 40px 'Fraunces'");
    } catch (_) {
      // Si falla la carga, se sigue igualmente con la fuente de reserva.
    }
    const nombres = familia.confirmados.map((m) => m.nombre);
    const { mesas, cantidad } = mesasYCantidad(familia);
    // "Mesa:"/"Mesas:" con dos puntos -- a petición del usuario,
    // 2026-08-27, para que coincida con "Barrios:"/"Colab.:" (las 3
    // etiquetas de la invitación llevan dos puntos por igual).
    const mesaTexto =
      mesas.length === 1
        ? `Mesa: ${mesas[0]} · ${cantidad} ${cantidad === 1 ? "invitado" : "invitados"}`
        : mesas.length > 1
        ? `Mesas: ${mesas.join(", ")} · ${cantidad} ${cantidad === 1 ? "invitado" : "invitados"}`
        : // Sin mesa solo pasa en Modo Pruebas: que se lea, no que parezca un fallo (él, v49.1).
          `Sin mesa · ${cantidad} ${cantidad === 1 ? "invitado" : "invitados"}`;
    // Colaborador de la familia -- será la primera cara amiga que vean
    // al llegar a Recepción, así que la invitación ya se lo dice de
    // antemano. Se toma del primer confirmado (todos los miembros de
    // una misma familia comparten colaborador en la práctica).
    const nombreColaborador = resolverColaborador(familia.confirmados[0], colaboradores)?.nombre || "";
    // El QR de la familia (v83.2). Sin él no sale la invitación: llegaría a
    // la entrada sin poder leerse, y nadie se enteraría hasta ese día.
    let qr = null;
    if (codigoQrFamilia) {
      const codigo = await codigoQrFamilia(familia.clave);
      if (!codigo) {
        avisoEnPantalla("No se ha podido preparar el código QR de esta familia. Vuelve a intentarlo en un momento.", "Invitación sin generar");
        return undefined;
      }
      qr = await matrizQr(construirEnlaceAcreditar(evento.urlPublica, codigo));
    }
    return generarInvitacionImagen(evento, familia.apellido, nombres, mesaTexto, mostrarCuadricula, nombreColaborador, qr);
  };

  const [previewInvitacion, setPreviewInvitacion] = useState(null); // { familia, dataUrl, destinatarios, solo } | null
  const [enviandoInvitacion, setEnviandoInvitacion] = useState(false);

  // `soloA` (v110.7, él: «enviar solamente al miembro de la familia que
  // tenía mal el email»): uno de sus emails; los demás no reciben otra.
  const abrirPreviewInvitacion = async (familia, soloA) => {
    if (envioBloqueado) {
      avisoEnPantalla(ENVIO_BLOQUEADO, "Envío de invitaciones");
      return;
    }
    const igual = (a, b) => String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase();
    const destinatarios = soloA ? destinatariosConEmail(familia).filter((e) => e && igual(e, soloA)) : destinatariosConEmail(familia);
    // En Modo Pruebas el correo va al anfitrión, así que se prueba igual.
    if (!destinatarios.length) {
      avisoEnPantalla(
        "Ninguno de los confirmados de esta familia tiene email guardado. " +
          "Rellena el de alguno de ellos (en su formulario de datos) para poder enviarle la invitación.",
        "No se puede enviar todavía"
      );
      return;
    }
    setDescargando(familia.clave);
    const dataUrl = await generarImagenParaFamilia(familia);
    setDescargando(null);
    if (dataUrl === undefined) return; // ya se ha avisado
    if (!dataUrl) {
      avisoEnPantalla(
        "Probablemente la URL de la imagen del evento no permite descargarla desde otro origen. Prueba con otra imagen alojada en un servicio que sí lo permita, o quita la URL para usar el fondo por defecto.",
        "No se ha podido generar la imagen"
      );
      return;
    }
    setPreviewInvitacion({ familia, dataUrl, destinatarios, solo: Boolean(soloA) });
  };

  // El mismo correo a cada uno, de uno en uno. Una familia con alguno que
  // haya salido cuenta como enviada; los que no, se dicen.
  // Cada Intro del texto, un salto de línea en el email (v109.4).
  const enviarATodos = async (correos, html, base64) => {
    const enviados = [];
    const fallidos = [];
    if (envioBloqueado) return { enviados, fallidos: [...correos] };
    const cuerpo = conSaltosDeLinea(html);
    for (const correo of correos) {
      if (await enviarInvitacionFamilia(correo, `Tu invitación — ${evento.nombre || "evento"}`, cuerpo, base64)) enviados.push(correo);
      else fallidos.push(correo);
    }
    return { enviados, fallidos };
  };

  const confirmarEnvioInvitacion = async () => {
    if (!previewInvitacion) return;
    setEnviandoInvitacion(true);
    const base64 = previewInvitacion.dataUrl.split(",")[1] || "";
    const { enviados, fallidos } = await enviarATodos(previewInvitacion.destinatarios, evento.plantillaInvitacionFamilia || "", base64);
    setEnviandoInvitacion(false);
    if (enviados.length) {
      marcarInvitacionEnviada(previewInvitacion.familia.clave);
      avisoEnPantalla(
        [enviados.join(", "), fallidos.length && `No se ha podido enviar a: ${fallidos.join(", ")}`].filter(Boolean).join("\n"),
        "Invitación enviada"
      );
      setPreviewInvitacion(null);
    }
  };

  return {
    envioBloqueado,
    familiasListasParaInvitacion,
    familiasNoListas,
    emailDeInvitado: emailDe,
    destinatariosConEmail,
    enviarATodos,
    marcarInvitacionEnviada,
    descargando,
    setDescargando,
    modoCalibracion,
    setModoCalibracion,
    generarImagenParaFamilia,
    previewInvitacion,
    setPreviewInvitacion,
    enviandoInvitacion,
    abrirPreviewInvitacion,
    confirmarEnvioInvitacion,
  };
}
