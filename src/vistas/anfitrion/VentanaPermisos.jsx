// Ventana "Permisos": qué colaborador tiene acceso a qué zona de la app,
// más allá de sus invitados asignados de siempre -- a petición del
// usuario, 2026-08-25, empezando por poder editar el texto de Novedades.
// Diseñada para crecer: cada permiso de GRUPOS_PERMISOS (lib/permisos.js)
// sale solo aquí, bajo el título de su zona (v91.7), sin tocar este
// fichero al añadir uno nuevo.
//
// Rediseño a petición del usuario (misma sesión): una sola columna (no
// varias etiquetas por fila, que obligaba a leer en zigzag), con el
// ancho de la ventana ajustado a la etiqueta más larga ("Enviar
// invitaciones (solo confirmados y pagados)") para que ninguna rompa
// línea. El colaborador se elige con un <select> (uno a la vez, no una
// lista larga con todos a la vista) -- los checkboxes de sus permisos
// quedan debajo: es el <select> el que hace pequeña la ventana, no un
// acordeón por persona (primer intento, descartado por el usuario). Lo que
// sí se pliega es cada zona de permisos (v91.8, él). El
// checkbox va a la DERECHA de su etiqueta -- mismo criterio "pulgar
// derecho" ya aplicado al resto de la app (botones flotantes, Modo
// Pruebas).
//
// Multimedia (v126.2, lib/permisoMultimedia.js): todo el mando o, en el
// apartado de debajo, solo los tiempos y las sorpresas que se marquen.
import { useState } from "react";
import { KeyRound } from "lucide-react";
import { C, inputStyle, OP } from "../../theme";
import { PERMISOS, ETIQUETAS_PERMISOS, GRUPOS_PERMISOS } from "../../lib/permisos";
import { multimediaDe, ponerTodo, alternarPieza, etiquetasDePermisos } from "../../lib/permisoMultimedia";
import { piezasDelMando } from "../../lib/mandoTiempos";
import { fijarClaves } from "../../lib/programacion";
import { VentanaFlotante } from "../../components/VentanaFlotante";
import { SeccionPlegable } from "../../components/SeccionPlegable";

export function VentanaPermisos({ data, onCerrar }) {
  const { colaboradores, persistColaboradores, evento, persistEvento } = data;
  const [seleccionadoId, setSeleccionadoId] = useState(colaboradores[0]?.id ?? null);
  // La zona de permisos abierta (una a la vez), o null: todas plegadas.
  const [abierto, setAbierto] = useState(null);
  const colaborador = colaboradores.find((c) => c.id === seleccionadoId) || null;
  const permisos = Array.isArray(colaborador?.permisos) ? colaborador.permisos : [];
  const colaboradoresConPermisos = colaboradores.filter((c) => Array.isArray(c.permisos) && c.permisos.length > 0);

  const cambiar = (cambio) =>
    persistColaboradores(colaboradores.map((c) => (c.id === seleccionadoId ? { ...c, permisos: cambio(Array.isArray(c.permisos) ? c.permisos : []) } : c)));
  const alternarPermiso = (clave) =>
    cambiar((actuales) => (clave === PERMISOS.MULTIMEDIA ? ponerTodo(actuales, !multimedia.todo) : actuales.includes(clave) ? actuales.filter((p) => p !== clave) : [...actuales, clave]));

  // Lo que lleva en Multimedia, y los botones que hay para elegir.
  const multimedia = multimediaDe({ colaborador, evento });
  const piezas = piezasDelMando(evento);
  const cuantosLleva = multimedia.tiempos.length + multimedia.sorpresas.length;
  const tiene = (clave) => (clave === PERMISOS.MULTIMEDIA ? multimedia.alguno : permisos.includes(clave));
  const alternarBoton = (pieza) => {
    // El permiso se guarda con la clave del tiempo: que la tengan ya todos.
    const bloques = fijarClaves(evento?.cronogramaBloques);
    if (pieza.tipo === "tiempo" && bloques !== evento.cronogramaBloques) persistEvento?.({ ...evento, cronogramaBloques: bloques });
    cambiar((actuales) => alternarPieza(actuales, evento, pieza));
  };
  // Una línea: el rótulo y, del lado del pulgar, su casilla.
  const casilla = (clave, texto, marcada, alternar) => (
    <label key={clave} className="flex items-center justify-between gap-3 text-sm py-0.5" style={{ color: C.charcoal }}>
      <span>{texto}</span>
      <input type="checkbox" checked={marcada} onChange={alternar} className="flex-shrink-0" style={{ width: 18, height: 18 }} />
    </label>
  );
  const botonesSueltos = !multimedia.todo && (
    <SeccionPlegable key="botones-multimedia" sencilla titulo="O solo algunos botones" resumen={`${cuantosLleva} de ${piezas.tiempos.length + piezas.sorpresas.length}`}>
      <div data-botones-multimedia className="flex flex-col gap-2">
        {[
          ["Tiempos", piezas.tiempos],
          ["Sorpresas", piezas.sorpresas],
        ].map(
          ([titulo, lista]) =>
            lista.length > 0 && (
              <div key={titulo} role="group" aria-label={titulo} className="flex flex-col gap-2">
                <span className="text-xs" style={{ color: C.charcoal, opacity: OP.secundario }}>
                  {titulo}
                </span>
                {lista.map((x) => casilla(`${x.tipo}:${x.clave}`, x.rotulo, multimedia.lleva(x), () => alternarBoton(x)))}
              </div>
            )
        )}
        <details className="text-xs" style={{ color: C.charcoal }}>
          <summary className="cursor-pointer" style={{ opacity: OP.secundario }}>
            Qué podrá hacer
          </summary>
          <p className="mt-1" style={{ opacity: OP.secundario }}>
            En su Multimedia verá solo esos botones. Un tiempo cambia todas las pantallas y se apunta en Tiempo real; mientras dura, quien lo lleva
            pasa las mesas. El volumen, el micro y los archivos, solo con todo el mando. La Programación es siempre del anfitrión.
          </p>
        </details>
      </div>
    </SeccionPlegable>
  );

  return (
    <VentanaFlotante
      clave="permisos"
      titulo="Permisos"
      onCerrar={onCerrar}
      ancho="min(420px, calc(100vw - 48px))"
    >
      <p className="text-xs mb-3" style={{ color: C.charcoal, opacity: OP.secundario }}>
        Acceso extra para un colaborador
      </p>
      {colaboradores.length === 0 ? (
        <p className="text-sm italic" style={{ color: C.charcoal, opacity: OP.secundario }}>
          Todavía no hay ningún colaborador.
        </p>
      ) : (
        <>
          {/* Etiqueta a la izquierda, <select> a la derecha -- mismo
              criterio "pulgar derecho" que el resto de la app (y que los
              checkboxes de abajo): el control que hay que tocar siempre
              del lado del pulgar, nunca al fondo a la izquierda. */}
          <div className="flex items-center justify-between gap-3 mb-3">
            <span className="text-sm" style={{ color: C.charcoal, opacity: OP.secundario }}>
              Colaborador
            </span>
            <select
              value={seleccionadoId ?? ""}
              onChange={(e) => setSeleccionadoId(e.target.value)}
              style={{ ...inputStyle, height: 42, textAlign: "right", width: "auto" }}
            >
              {colaboradores.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </div>

          {/* Por zona de la app (él, v91.7), y plegado como toda la app
              (él, v91.8: «la ventana permisos plegada, que es la filosofía
              de la app»): una zona abierta a la vez, con su rótulo y la
              flecha de los apartados de un formulario (SeccionPlegable
              sencilla); el resumen dice cuántos tiene marcados. */}
          <div className="flex flex-col">
            {GRUPOS_PERMISOS.map((grupo) => (
              <div key={grupo.titulo} role="group" aria-label={grupo.titulo}>
                <SeccionPlegable
                  sencilla
                  titulo={grupo.titulo}
                  resumen={`${grupo.claves.filter(tiene).length} de ${grupo.claves.length}`}
                  abierta={abierto === grupo.titulo}
                  onAlternar={() => setAbierto((a) => (a === grupo.titulo ? null : grupo.titulo))}
                >
                  <div className="flex flex-col gap-2 pb-2">
                    {grupo.claves.map((clave) => [
                      casilla(clave, ETIQUETAS_PERMISOS[clave], clave === PERMISOS.MULTIMEDIA ? multimedia.todo : tiene(clave), () => alternarPermiso(clave)),
                      clave === PERMISOS.MULTIMEDIA && botonesSueltos,
                    ])}
                  </div>
                </SeccionPlegable>
              </div>
            ))}
          </div>

          {/* Resumen de solo lectura de TODOS los colaboradores con algún
              permiso, no solo el elegido arriba -- venía de la ventana
              "Logística" (retirada el 2026-09-05 por quedarse sin
              utilidad real; esto era lo único de ella que el usuario
              quería conservar, y encaja aquí de forma natural). */}
          {colaboradoresConPermisos.length > 0 && (
            <div className="mt-4">
              <SeccionPlegable icono={KeyRound} titulo="Permisos concedidos" resumen={`${colaboradoresConPermisos.length} colaborador(es)`}>
              <div className="flex flex-col gap-1.5">
                {colaboradoresConPermisos.map((c) => (
                  <div key={c.id} className="text-sm" style={{ color: C.charcoal }}>
                    <span style={{ fontWeight: 600 }}>{c.nombre}:</span>{" "}
                    {etiquetasDePermisos(c.permisos, evento).join(", ")}
                  </div>
                ))}
              </div>
            </SeccionPlegable>
            </div>
          )}
        </>
      )}
    </VentanaFlotante>
  );
}
