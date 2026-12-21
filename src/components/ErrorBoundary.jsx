// Error Boundary de la app, en su propio fichero para que lo pueda
// importar cualquiera sin depender de App.jsx (VistaAnfitrion.jsx monta
// uno propio dentro de la ventana emergente de Música del evento, y un
// import cruzado con App.jsx sería un círculo).
import React from "react";
import { C, OP } from "../theme";
import { Boton } from "./Boton";
import { informarError } from "../lib/registroErrores";

// Un Error Boundary tiene que ser una clase (React todavía no ofrece el
// equivalente con hooks) — es el único mecanismo que puede capturar un
// error de renderizado en cualquier parte del árbol y mostrar algo en vez
// de dejar la pantalla completamente en blanco sin explicación.
//
// Dos props opcionales, para poder usarlo también dentro de una ventana
// emergente (usePopupWindow.js):
// - `ventana`: la ventana que hay que recargar. Sin ella se recargaría
//   la pestaña principal, que no es donde está el problema.
// - `alReiniciar`: acción de rescate propia de esa ventana (en Música
//   del evento, devolver el aspecto a como venía de fábrica) para poder
//   salir de un error sin abrir las herramientas de desarrollador.
export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    // eslint-disable-next-line no-console
    console.error("Error inesperado capturado por ErrorBoundary:", error, info);
    // Y se avisa al registro de errores: sin esto, un fallo atrapado aquí
    // se quedaba en la pantalla de quien lo sufría (2026-09-18). Solo va
    // la pila de componentes, ningún dato de la app.
    informarError(error, { pilaComponentes: info?.componentStack });
  }

  reintentar = () => this.setState({ error: null });

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div
        className="min-h-screen flex items-center justify-center px-4"
        style={{ background: C.paper, color: C.ink, fontFamily: "'Inter', sans-serif" }}
      >
        <div
          className="max-w-md w-full p-6 rounded-lg text-center"
          style={{ background: C.tarjeta, border: `1px solid ${C.line}` }}
        >
          <h1
            className="text-xl mb-2"
            style={{ fontFamily: "'Fraunces', serif", color: C.wax, fontWeight: 700 }}
          >
            Algo ha fallado
          </h1>
          <p className="text-sm mb-3" style={{ color: C.charcoal, opacity: OP.secundario }}>
            Ha ocurrido un error inesperado y esta pantalla no se puede seguir mostrando.
            Tus datos están a salvo en la base de datos — nada de esto los afecta.
          </p>
          {/* El mensaje real, a la vista. Sin esto, el único sitio donde
              se puede leer es la consola del navegador -- imposible en un
              móvil, y justo donde más falta hace para poder contar qué ha
              pasado. */}
          <p
            className="text-xs mb-4 px-3 py-2 rounded text-left"
            style={{
              fontFamily: "'IBM Plex Mono', monospace",
              background: C.paper,
              color: C.charcoal,
              border: `1px solid ${C.line}`,
              wordBreak: "break-word",
            }}
          >
            {String(this.state.error?.message || this.state.error)}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {/* ⚠️ En una ventana emergente NUNCA hay que recargar: se
                abrió con window.open() sin dirección, así que recargarla
                deja una página en blanco de verdad, sin nada que la
                vuelva a pintar. Ahí lo que sirve es reintentar (volver a
                montar el contenido) o cerrarla y abrirla desde el menú. */}
            <Boton variante="principal" onClick={this.props.ventana ? this.reintentar : () => window.location.reload()}>
              {this.props.ventana ? "Reintentar" : "Recargar la página"}
            </Boton>
            {this.props.alReiniciar && (
              <Boton variante="secundario" onClick={() => { this.props.alReiniciar(); if (this.props.ventana) this.reintentar(); else window.location.reload(); }}>
                Restablecer el aspecto
              </Boton>
            )}
            {this.props.ventana && (
              <Boton variante="secundario" onClick={() => this.props.ventana.close()}>
                Cerrar la ventana
              </Boton>
            )}
          </div>
        </div>
      </div>
    );
  }
}
