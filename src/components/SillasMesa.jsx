// Las sillas alrededor de una mesa redonda, como en el Plano de
// Acomodación: rectángulos redondeados, de cara a la mesa. Una sola pieza
// (norma 7) para el plano (Mesas.jsx) y las diapositivas de las mesas en
// la tele (DiapositivaMesa.jsx; v119.3, él: «que se vean las sillas en los
// 14 paneles de acomodación bien representadas como ya se ve en la sección
// acomodación»). Antes, en la tele, eran puntos.
//
// Las medidas van en proporción al radio de la mesa, las del plano: mesa
// de 21, sillas a 28 del centro, de 5 × 3 con la esquina de 1. Cada sitio
// la dibuja a su tamaño y con sus colores, dentro de su propio <svg>.
export const SILLA = { distancia: 28 / 21, ancho: 5 / 21, alto: 3 / 21, curva: 1 / 21, max: 16 };

export function SillasMesa({ centro, radioMesa, sillas, relleno, borde, grueso }) {
  const n = Math.max(0, Math.min(sillas, SILLA.max));
  const radio = radioMesa * SILLA.distancia;
  const ancho = radioMesa * SILLA.ancho;
  const alto = radioMesa * SILLA.alto;
  return Array.from({ length: n }, (_, i) => {
    const angulo = (2 * Math.PI * i) / n - Math.PI / 2;
    const cx = centro + radio * Math.cos(angulo);
    const cy = centro + radio * Math.sin(angulo);
    return (
      <rect
        key={i}
        data-silla
        x={cx - ancho / 2}
        y={cy - alto / 2}
        width={ancho}
        height={alto}
        rx={radioMesa * SILLA.curva}
        fill={relleno}
        stroke={borde}
        strokeWidth={grueso}
        transform={`rotate(${(angulo * 180) / Math.PI + 90} ${cx} ${cy})`}
      />
    );
  });
}
