// Utilidad compartida para los botones de negrita/cursiva/subrayado de
// cualquier <textarea> con HTML sencillo (mismo criterio ya usado en
// Novedades y en las plantillas de email de Configuración: <b>/<i>/<u>,
// nada más). Extraída de VentanaNovedades.jsx a un módulo aparte,
// 2026-08-27, para poder reutilizarla también en
// VentanaConfigPlantillasEmail.jsx sin duplicar la función.
//
// Envuelve la selección actual del textarea con <tag>...</tag> (o la
// inserta vacía si no hay nada seleccionado), y deja el cursor dentro de
// las etiquetas nuevas para poder seguir escribiendo o encadenar otro
// formato (p.ej. negrita + cursiva).
export function envolverSeleccion(textarea, valor, tag, onCambio) {
  const inicio = textarea.selectionStart;
  const fin = textarea.selectionEnd;
  const seleccion = valor.slice(inicio, fin);
  const nuevo = `${valor.slice(0, inicio)}<${tag}>${seleccion}</${tag}>${valor.slice(fin)}`;
  onCambio(nuevo);
  requestAnimationFrame(() => {
    textarea.focus();
    const nuevoInicio = inicio + tag.length + 2;
    textarea.setSelectionRange(nuevoInicio, nuevoInicio + seleccion.length);
  });
}

// Los saltos de línea de un texto con HTML sencillo (v109.4, él: «editar
// el texto de la invitación, el salto de línea no lo veo»). En HTML un
// Intro es un espacio más: sin `<br>`, el email y su vista previa salen en
// un solo párrafo. Cada Intro pasa a `<br>`, salvo justo detrás de algo
// que ya salta (un `<br>` escrito a mano, `</p>`, `</div>`…): así no
// salen dos. Los del final, fuera.
const YA_SALTA = /<\/?(?:br|p|div|li|ul|ol|h[1-6]|tr|table)\b[^>]*>\s*$/i;
export function conSaltosDeLinea(html) {
  const lineas = String(html ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/\s+$/, "")
    .split("\n");
  // Lo que mira es la línea de antes tal como se escribió: una vacía
  // (dos Intro seguidos) también salta.
  return lineas.reduce((salida, linea, i) => (i === 0 ? linea : salida + (YA_SALTA.test(lineas[i - 1]) ? "\n" : "<br>\n") + linea), "");
}
