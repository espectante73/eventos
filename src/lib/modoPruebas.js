// ¿Se exigen los requisitos de "antes rellena esto"? Una sola definición
// para toda la app (norma 7): en Modo Pruebas el anfitrión puede probar
// cualquier paso sin los datos previos -- enviar la invitación sin pago,
// mesa ni email; marcar el pago sin datos; la llegada sin datos, sin pago
// y con las llegadas cerradas; dar mesa a un no confirmado.
//
// Lo que NO se salta: la capacidad de las mesas y que una familia no se
// separe (reglas del mundo real), ni los permisos. En la base, la pareja
// de esto es modo_pruebas_activo() (schema.sql): ahí deja fuera a los
// colaboradores (salvo acreditar en la entrada con ese permiso, v89.8) y
// manda los correos solo al anfitrión.
import { PERMISOS } from "./permisos";

const PERMISO_PROBADOR = PERMISOS.ENTRAR_EN_PRUEBAS;

export function requisitosActivos(evento) {
  return !evento?.modoPruebasActivo;
}

// ¿Se le deja fuera mientras el Modo Pruebas está activo? A todos menos al
// anfitrión (v49) y a quien él elige para probar con él (v111.6, permiso
// «Entrar en Modo Pruebas»). La base lo comprueba igual (schema.sql).
export function fueraPorPruebas({ evento, esAnfitrion, colaborador }) {
  if (!evento?.modoPruebasActivo || esAnfitrion) return false;
  return !(Array.isArray(colaborador?.permisos) && colaborador.permisos.includes(PERMISO_PROBADOR));
}
