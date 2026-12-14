// «Tiempo real», a mano el día del evento (v109.2, él: «al botón "día del
// evento" debería tener un acceso directo de solamente "tiempo real"»).
// El Cronograma vertical ya marcando, y nada más: sin las duraciones ni el
// resto de ajustes de su ventana. Lo marcado es lo mismo que allí (una sola
// pieza: CronogramaVertical y evento.cronogramaReales).
//
// Una ventana de la barra del móvil: se deja abierta toda la noche y se
// vuelve a ella de un toque.
//
// Arriba, la alarma de los que faltan por entrar (v111.5): salta al marcar
// el paso de después de la Recepción (AlarmaLlegadas).
//
// Al marcar un paso, las pantallas ponen lo programado para él, como si se
// tocara en el mando (v125.5, CronogramaConPantalla).
import { VentanaFlotante } from "../../components/VentanaFlotante";
import { CronogramaConPantalla } from "../../components/CronogramaConPantalla";
import { marcasAbiertas } from "../../lib/tiemposReales";
import { AlarmaLlegadas } from "./AlarmaLlegadas";

export function VentanaTiempoReal({ data, onCerrar }) {
  const { evento } = data;
  const hayPasos = Array.isArray(evento.cronogramaBloques) && evento.cronogramaBloques.length > 0;
  return (
    <VentanaFlotante clave="tiempoReal" titulo="Tiempo real" onCerrar={onCerrar} ancho="min(420px, calc(100vw - 48px))">
      <AlarmaLlegadas data={data} />
      {hayPasos ? (
        <CronogramaConPantalla
          conPantalla={Boolean(data.esAnfitrion)}
          evento={evento}
          horaInicio={evento.cronogramaHoraInicio || "18:00"}
          bloques={evento.cronogramaBloques}
          reales={evento.cronogramaReales}
          puedeMarcar
          soloReal
          abierto={marcasAbiertas(evento)}
          onMarcar={data.marcarTiempoReal}
        />
      ) : (
        <p className="text-sm">Todavía no hay pasos: créalos en Configuración → Cronograma.</p>
      )}
    </VentanaFlotante>
  );
}
