// «Imprimir» de Acomodación (v109.2, él: «los tres botones para imprimir:
// sobres, tarjetas acomodación y tarjetas QR es para antes de ese día, es
// parte de la organización del evento, más bien en acomodación»). Vivían
// en «Día del evento»; se TRASLADAN aquí, no se copian (norma 7).
//
// Un botón con la impresora, con los demás de Acomodación (en el móvil, en
// su fila de iconos): apagado hasta marcar «Acomodación terminada» (las
// mesas aún pueden cambiar).
// Al tocarlo, el desplegable de la app (como «Memorias») con las tres; cada
// una abre su vista previa, y desde ella se descarga (él, v99.3: «primero
// ver, después descargar»).
import { useState } from "react";
import { Printer, QrCode, Contact, Mail } from "lucide-react";
import { Boton } from "../../components/Boton";
import { MenuFlotante } from "../../components/MenuFlotante";
import { tarjetasDeMesas } from "../../lib/pdfTarjetasQr";
import { fechaImpresa } from "../../lib/formato";
import { construirEnlaceTablon, construirEnlaceMesa } from "../../lib/url";
import { VentanaTarjetasAcomodacion } from "./VentanaTarjetasAcomodacion";
import { VentanaSobresMatrimonios } from "./VentanaSobresMatrimonios";
import { VentanaTarjetasQr } from "./VentanaTarjetasQr";

export const TITULO_IMPRIMIR_BLOQUEADO = "Imprimir: se activa al marcar «Acomodación terminada» (antes, las mesas aún pueden cambiar).";

// `rotulo`: el texto junto al icono (en el móvil, solo el icono).
export function ImprimirAcomodacion({ data, preguntar, rotulo }) {
  const { evento, invitados, obtenerQrMesas, tokenTablon } = data;
  const bloqueado = !evento?.acomodacionTerminada;

  // Las tarjetas QR de las mesas (v67.7): una por mesa, con su número
  // (v92.9) y el QR de SU mesa: el enlace del tablón con el código secreto
  // de la mesa (v93). Si falta algo, lo dice antes de abrir la vista previa.
  const [tarjetasQr, setTarjetasQr] = useState(null);
  const verTarjetasQr = async () => {
    if (!construirEnlaceTablon(evento.urlPublica, tokenTablon)) {
      preguntar({ titulo: "Todavía no", texto: "Falta la dirección pública de la app, en Configuración.", soloAviso: true });
      return;
    }
    const codigos = await obtenerQrMesas?.();
    if (!codigos) {
      preguntar({ titulo: "No se pudo", texto: "No se pudieron leer los códigos de las mesas. Prueba otra vez.", soloAviso: true });
      return;
    }
    const tarjetas = tarjetasDeMesas(codigos, (numero, codigo) => construirEnlaceMesa(evento.urlPublica, tokenTablon, numero, codigo));
    if (!tarjetas.length) {
      preguntar({ titulo: "Todavía no", texto: "No hay ninguna mesa: créalas primero.", soloAviso: true });
      return;
    }
    setTarjetasQr(tarjetas);
  };
  // Las de acomodación (v97), una por invitado; los sobres (v98), uno por matrimonio.
  const [verTarjetasAcomodacion, setVerTarjetasAcomodacion] = useState(false);
  const [verSobres, setVerSobres] = useState(false);

  // Con sus encabezados: un rótulo de menú cabe con 13 letras (norma 4),
  // y «Tarjetas de acomodación» no cabía.
  const opciones = [
    { id: "imprimir-tarjetas", encabezado: "Tarjetas" },
    { id: "imprimir-qr", etiqueta: "QR", icono: QrCode, onClick: verTarjetasQr },
    { id: "imprimir-acomodacion", etiqueta: "Acomodación", icono: Contact, onClick: () => setVerTarjetasAcomodacion(true) },
    { id: "imprimir-sobres-encabezado", encabezado: "Sobres" },
    { id: "imprimir-sobres", etiqueta: "Matrimonios", icono: Mail, onClick: () => setVerSobres(true) },
  ];

  return (
    <>
      <MenuFlotante
        anchor="bottom-left"
        opciones={opciones}
        render={({ ref, toggle }) => (
          <Boton
            ref={ref}
            variante="secundario"
            tamano="estrecho"
            icono={Printer}
            data-imprimir
            className="w-full"
            disabled={bloqueado}
            titulo={bloqueado ? TITULO_IMPRIMIR_BLOQUEADO : "Imprimir: tarjetas QR, tarjetas de acomodación y sobres de matrimonios"}
            onClick={toggle}
          >
            {rotulo}
          </Boton>
        )}
      />
      {tarjetasQr && <VentanaTarjetasQr nombreEvento={evento.nombre} tarjetas={tarjetasQr} onCerrar={() => setTarjetasQr(null)} />}
      {verTarjetasAcomodacion && <VentanaTarjetasAcomodacion invitados={invitados || []} fecha={fechaImpresa(evento)} onCerrar={() => setVerTarjetasAcomodacion(false)} />}
      {verSobres && <VentanaSobresMatrimonios invitados={invitados || []} fechaEvento={evento.fecha} fecha={fechaImpresa(evento)} onCerrar={() => setVerSobres(false)} />}
    </>
  );
}
