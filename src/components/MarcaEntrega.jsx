// ¿Llegó el email? (v110): su marca, como en WhatsApp: ✓ salió, ✓✓ llegó,
// ✗ no llegó. El texto entero, al pasar o tocar (title). Una sola pieza para
// «Emails enviados» e Invitaciones; qué es cada estado, en lib/entregaEmail.js.
import { Check, CheckCheck, X, Clock, TriangleAlert, CircleHelp } from "lucide-react";
import { C } from "../theme";
import { estadoEntrega, TEXTO_ENTREGA } from "../lib/entregaEmail";

const ICONO = { llego: CheckCheck, spam: TriangleAlert, reboto: X, rechazado: X, retrasado: Clock, enCamino: Check, sinConfirmar: CircleHelp };
const COLOR = { llego: C.ink, spam: C.wax, reboto: C.wax, rechazado: C.wax, retrasado: C.gold, enCamino: C.charcoal, sinConfirmar: C.line };

// `estado`, si ya se sabe (la invitación de una familia); si no, el del `aviso`.
export function MarcaEntrega({ aviso, estado = estadoEntrega(aviso), tamano = 14 }) {
  const Icono = ICONO[estado] || CircleHelp;
  return (
    <span title={TEXTO_ENTREGA[estado]} data-entrega={estado} className="flex flex-shrink-0" style={{ color: COLOR[estado] }}>
      <Icono size={tamano} aria-label={TEXTO_ENTREGA[estado]} />
    </span>
  );
}
