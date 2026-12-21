// «Sesiones abiertas» (v130), desde Mi cuenta y solo para el anfitrión: en
// qué dispositivos tiene la sesión iniciada, y cerrarlas a distancia: una,
// con su X (v130.1), o todas menos la que está usando. Lo que se sabe de cada una, en
// lib/sesionesAbiertas.js.
import { useEffect, useState } from "react";
import { LogOut, Monitor, Smartphone, Tablet } from "lucide-react";
import { C, OP, DEDO } from "../theme";
import { ModalFlotante } from "./VentanaFlotante";
import { Boton } from "./Boton";
import { LineaAviso } from "./LineaAviso";
import { IconoRedondo } from "./Widgets";
import { BotonQuitar, TAMANO_BOTON_QUITAR, usePreguntaSeguridad } from "./PreguntaSeguridad";
import { fechaYHora } from "../lib/formato";
import { leerSesiones, cerrarLasDemas, cerrarUna } from "../lib/sesionesAbiertas";

const ICONOS = { movil: Smartphone, tableta: Tablet, ordenador: Monitor };

function Fila({ sesion, alCerrar, cerrando }) {
  const Icono = ICONOS[sesion.tipo];
  const cuando = fechaYHora(sesion.ultimoUso);
  return (
    <li className="flex items-center gap-2 text-sm whitespace-nowrap" style={{ height: 40, borderBottom: `1px solid ${C.line}`, color: C.charcoal }}>
      <IconoRedondo icono={Icono} en3d={{ size: 16, style: { opacity: OP.secundario } }} />
      <span className="flex-1 min-w-0 truncate">{sesion.nombre}</span>
      <span className="text-xs tabular-nums" style={sesion.esta ? { color: C.ink, fontWeight: 600 } : { opacity: OP.secundario }}>
        {sesion.esta ? "Esta" : cuando}
      </span>
      {sesion.esta ? (
        <span style={{ width: TAMANO_BOTON_QUITAR, flexShrink: 0 }} />
      ) : (
        <BotonQuitar
          titulo={`Cerrar ${sesion.nombre}`}
          disabled={cerrando}
          pregunta={{ titulo: "¿Cerrar esta sesión?", texto: `${sesion.nombre}, ${cuando}. Ese dispositivo pedirá la contraseña para volver a entrar.` }}
          onClick={alCerrar}
        />
      )}
    </li>
  );
}

export function ModalSesiones({ onCerrar, leer = leerSesiones, cerrar = cerrarLasDemas, cerrarEsa = cerrarUna }) {
  const [sesiones, setSesiones] = useState(null);
  const [cerrando, setCerrando] = useState(false);
  const [aviso, setAviso] = useState(null); // { tipo, texto } | null
  const { preguntar, ventanaPregunta } = usePreguntaSeguridad();

  useEffect(() => {
    let sigue = true;
    leer().then((r) => {
      if (!sigue) return;
      if (r.error) setAviso({ tipo: "error", texto: "No se han podido leer. Mira si tienes conexión y vuelve a abrir esta ventana.", detalle: r.error });
      else setSesiones(r.sesiones);
    });
    return () => {
      sigue = false;
    };
  }, [leer]);

  const demas = (sesiones || []).filter((s) => !s.esta).length;

  const cerrarYa = async (cierre) => {
    setCerrando(true);
    setAviso(null);
    const r = await cierre();
    setCerrando(false);
    if (r.sesiones) setSesiones(r.sesiones);
    setAviso(
      r.error
        ? { tipo: "error", texto: "No se ha podido cerrar. Mira si tienes conexión y vuelve a probar.", detalle: r.error }
        : { tipo: "ok", texto: "Hecho. Donde la app esté abierta ahora mismo, puede tardar hasta una hora en salir." }
    );
  };

  return (
    <ModalFlotante
      titulo="Sesiones abiertas"
      onCerrar={onCerrar}
      ancho={340}
      acciones={
        <details className="text-xs w-full" style={{ color: C.charcoal }}>
          <summary className="cursor-pointer select-none" style={{ opacity: OP.secundario }}>
            Sobre las sesiones
          </summary>
          <p className="mt-2" style={{ opacity: OP.secundario }}>
            La fecha es la última vez que se usó la app en ese dispositivo; el sitio no se sabe. Si su navegador tiene guardada
            tu contraseña, cámbiala también en Mi cuenta, o se podría volver a entrar. «Cerrar sesión» las cierra todas, también
            esta.
          </p>
        </details>
      }
    >
      {!sesiones && !aviso && (
        <p className="text-sm" style={{ color: C.charcoal, opacity: OP.secundario }}>
          Leyendo…
        </p>
      )}
      {sesiones && (
        <ul className="overflow-y-auto" style={{ maxHeight: "50vh" }}>
          {sesiones.map((s) => (
            <Fila key={s.id} sesion={s} cerrando={cerrando} alCerrar={() => cerrarYa(() => cerrarEsa(s.id))} />
          ))}
        </ul>
      )}
      {aviso && (
        <div className="mt-3">
          <LineaAviso tipo={aviso.tipo}>{aviso.texto}</LineaAviso>
          {aviso.detalle && (
            <p className="text-xs mt-1" style={{ color: C.charcoal, opacity: OP.tenue }}>
              {aviso.detalle}
            </p>
          )}
        </div>
      )}
      {sesiones && demas === 0 && !aviso && (
        <p className="text-xs mt-3" style={{ color: C.charcoal, opacity: OP.secundario }}>
          No hay ninguna más abierta.
        </p>
      )}
      {demas > 0 && (
        <div className="flex justify-end zurdo:justify-start mt-4">
          <Boton
            variante="peligro"
            icono={LogOut}
            disabled={cerrando}
            style={{ minHeight: DEDO }}
            onClick={() =>
              preguntar({
                titulo: demas === 1 ? "¿Cerrar la otra sesión?" : `¿Cerrar las otras ${demas}?`,
                texto: "Esos dispositivos pedirán la contraseña para volver a entrar. Esta se queda abierta.",
                alConfirmar: () => cerrarYa(cerrar),
              })
            }
          >
            {cerrando ? "Cerrando…" : "Cerrar las demás"}
          </Boton>
        </div>
      )}
      {ventanaPregunta}
    </ModalFlotante>
  );
}
