// Al volver a mirar el móvil, comprobar enseguida la conexión en vivo
// (v121.2, él, el día del evento: «se me queda tachado el icono de la
// Wi-Fi… me llegan mensajes… conéctate a la cuenta del anfitrión»).
//
// Con el móvil bloqueado o en otra app, iOS corta la conexión sin avisar.
// Al volver, la librería de Supabase la sigue dando por buena hasta que un
// latido se queda sin respuesta, y los latidos van cada 25 segundos: hasta
// casi un minuto en que las órdenes del mando se pierden sin decir nada, y
// luego el icono tachado mientras reconecta.
//
// Aquí, al volver: si no hay conexión, se abre; si la hay, un latido y, si
// en PLAZO_LATIDO no contesta nadie, un segundo latido, que hace a la
// librería darla por muerta, rehacerla y volver a unir los canales. Solo
// con lo público de la librería (isConnected, connect, sendHeartbeat,
// onHeartbeat): nada de sus tripas.
export const PLAZO_LATIDO = 2000;

export function crearComprobador(realtime, esperar = (fn, ms) => setTimeout(fn, ms)) {
  // Cuántos latidos han tenido respuesta: así se sabe si contestó el de la
  // comprobación, sin depender del reloj.
  let respuestas = 0;
  let ultima = 0;
  let enCurso = false;
  try {
    realtime?.onHeartbeat?.((estado) => {
      if (estado !== "ok") return;
      respuestas += 1;
      ultima = Date.now();
    });
  } catch {
    // Sin poder oír los latidos, se comprueba igual si hay conexión.
  }
  function comprobar() {
    // Una sola a la vez para toda la página: la conexión es una, aunque la
    // usen varios canales (música, vídeo, tablón). Dos latidos seguidos sin
    // esperar la darían por muerta sin estarlo.
    if (enCurso || !realtime) return;
    try {
      if (!realtime.isConnected()) {
        realtime.connect();
        return;
      }
      enCurso = true;
      const antes = respuestas;
      realtime.sendHeartbeat();
      esperar(() => {
        enCurso = false;
        try {
          if (respuestas === antes) realtime.sendHeartbeat();
        } catch {
          // Si ni esto se puede, queda el reintento de cada canal.
        }
      }, PLAZO_LATIDO);
    } catch {
      enCurso = false;
    }
  }
  // Sin prisa (v126.1, lib/sinRed.js, cada 4 u 8 segundos): un latido a secas.
  // El siguiente, si este sigue sin respuesta, hace lo mismo que el segundo
  // de arriba, pero habiendo dado de margen ese rato.
  comprobar.latir = () => {
    if (enCurso || !realtime) return;
    try {
      if (realtime.isConnected()) realtime.sendHeartbeat();
      else realtime.connect();
    } catch {
      // Queda el reintento de cada canal.
    }
  };
  // Cuándo contestó alguien por última vez (0: nunca).
  comprobar.ultimaRespuesta = () => ultima;
  return comprobar;
}
