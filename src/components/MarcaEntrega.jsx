// ¿Llegó el email? (v110): su marca, como en WhatsApp: ✓ salió, ✓✓ llegó,
// ✗ no llegó. El texto entero, al pasar o tocar (title). Una sola pieza para
// «Emails enviados» e Invitaciones; qué es cada estado, en lib/entregaEmail.js.
// v110.4 (él: «3 colores»): verde llegó, dorado aún sin saber, rojo no llegó.
import { Check, CheckCheck, X, Clock, TriangleAlert, CircleHelp } from "lucide-react";
import { C } from "../theme";
import { estadoEntrega, grupoEntrega, TEXTO_ENTREGA } from "../lib/entregaEmail";

const ICONO = { llego: CheckCheck, spam: TriangleAlert, reboto: X, rechazado: X, sinEnviar: X, retrasado: Clock, enCamino: Check, sinConfirmar: CircleHelp };
// El color de cada grupo, y su marca en el filtro de «Emails enviados» y en
// la pastilla de la familia en Invitaciones.
export const COLOR_GRUPO = { llego: C.verdeBien, sinSaber: C.gold, noLlego: C.peligro };
export const ICONO_GRUPO = { llego: CheckCheck, sinSaber: Check, noLlego: X };

// `estado`, si ya se sabe (la invitación de una familia); si no, el del `aviso`.
export function MarcaEntrega({ aviso, estado = estadoEntrega(aviso), tamano = 14 }) {
  const Icono = ICONO[estado] || CircleHelp;
  return (
    <span title={TEXTO_ENTREGA[estado]} data-entrega={estado} className="flex flex-shrink-0" style={{ color: COLOR_GRUPO[grupoEntrega(estado)] }}>
      <Icono size={tamano} aria-label={TEXTO_ENTREGA[estado]} />
    </span>
  );
}
