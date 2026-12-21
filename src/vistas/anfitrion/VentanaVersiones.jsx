// Ventana "Versiones": historial de cambios de la app. No depende de
// ningún dato del evento — solo de sus propias constantes. Extraída de
// VistaAnfitrion.jsx en el reparto del 2026-08-08 (Fase 4, Ronda 1).
import { C, OP } from "../../theme";
import { VERSION_APP } from "../../constants";
import { Stamp } from "../../components/Widgets";
import { VentanaFlotante } from "../../components/VentanaFlotante";

// Versiones anteriores ya cerradas (números enteros completos): un resumen
// breve por versión mayor, en vez de listar cada sub-versión — ocupa menos
// espacio en la sección "Versiones".
const RESUMEN_VERSIONES_ANTERIORES = [
  {
    version: "5",
    cambios:
      'Enlace del anfitrión cerrado con token secreto. Avisos automáticos por email (Resend) para asignación de invitados, datos completos y pagos completos, y envío de la invitación (con imagen adjunta) a cada familia, todo con vista previa y confirmación explícita — nunca disparado solo. Formulario del colaborador rediseñado para móvil. Cuadrícula de calibración para posicionar fecha/hora/lugar sobre la imagen de la invitación. Zona de Reinicio para limpiar datos de pruebas sin borrar invitados ni colaboradores.',
  },
  {
    version: "4",
    cambios:
      "Migración a una web real: los datos ya no viven en un Artifact sino en una base de datos compartida (Supabase), con web propia (Vite) desplegada automáticamente desde GitHub. El aislamiento entre colaboradores (cada uno solo ve sus invitados asignados) se cumple en el propio servidor, no solo en la pantalla.",
  },
  {
    version: "3",
    cambios:
      "Los campos de edición se movieron a Configuración; portada solo lectura con la fecha en formato largo.",
  },
  {
    version: "2",
    cambios:
      "Cobro automático por edad y precios, invitación generada con plantilla vertical (Familia/Mesa/PAGADO integrado), alergias con selectores dedicados y aviso en mesa, BORRAR TODO en Configuración, y encabezados sin flecha.",
  },
  {
    version: "1",
    cambios:
      "Primera versión estable: tabla ordenable, imagen de cabecera incrustada, enlaces de colaborador vía URL pública, foto de boda por familia, y límite de capacidad respetado en mesas.",
  },
];

// A partir de la 6.0, "cambios" es una lista de párrafos cortos (uno por
// área mejorada) en vez de un único bloque de texto largo — más fácil de
// leer de un vistazo.
const HISTORIAL_VERSIONES = [
  {
    version: "133.3",
    cambios: [
      "Con una paleta de noche, los contornos eran muy tenues (los apartados de Apariencia, las casillas, las ventanas, las tablas). Ahora tienen el contraste que se pide a un contorno, el doble que antes, en las cinco paletas de noche y en toda la app. De día, igual que antes.",
    ],
  },
  {
    version: "133.2",
    cambios: [
      "Con una paleta de noche, la etiqueta del número de versión, arriba en la foto de la portada, salía blanca y sin letra: ahora va del color de las tarjetas, con su letra. De día, igual que antes.",
    ],
  },
  {
    version: "133.1",
    cambios: [
      "Con la piel 2D, el icono redondo del menú sale también en las cabeceras de los apartados plegables (Apariencia, Invitaciones, Contabilidad, Datos del evento, Plantillas de email…), en las filas de «Día del evento» y en las de «Sesiones». Es la misma pieza que el menú, así que los círculos son iguales en toda la app. Los textos de ayuda siguen en una sola línea. En la 3D no cambia nada.",
    ],
  },
  {
    version: "133",
    cambios: [
      "Mi cuenta → Apariencia → Colores: además de las de día, cinco paletas de noche (Dorada, Azul, Burdeos, Bosque y Grafito), con el fondo oscuro y la letra clara, en la piel 3D y en la 2D. Lo que va sobre dorado lleva la letra oscura, y los avisos en rojo se siguen leyendo.",
      "Lo que se imprime desde una paleta de noche sale claro, como siempre. Los colores propios de «Personalizar», por ahora, solo con las de día. El tablón, la tele, los PDF y el mando de Multimedia no cambian.",
    ],
  },
  {
    version: "132.3",
    cambios: [
      "Con la piel 2D, cada icono del menú va dentro de un círculo, como en los bocetos. Y en Apariencia → Piel se elige el menú: oscuro, con las filas del color principal, o claro, con las filas blancas. Las de peligro (Borrado total, Modo pruebas) siguen en rojo. En la 3D, el menú no cambia.",
    ],
  },
  {
    version: "132.2",
    cambios: [
      "Mi cuenta → Apariencia → «Piel»: 3D, con relieve, la de siempre; o 2D, plana, con las esquinas más redondeadas y los botones a la altura del dedo. En la 2D, el botón principal va del color de acento con letra blanca, y las letras de los menús y cabeceras salen casi blancas en todas las paletas.",
      "Con un color de fondo propio muy fuerte (un naranja, por ejemplo), la app lo aclara un poco más para que también se lea bien el texto gris. El tablón, la tele, lo impreso y el mando de Multimedia no cambian.",
    ],
  },
  {
    version: "132.1",
    cambios: [
      "Mi cuenta → «Apariencia»: elegir los colores de la app entre seis paletas de día (Siempre, Salvia, Arena, Niebla, Lavanda y Rosa), o poner un color principal y un fondo propios. La app cuida sola que todo se siga leyendo.",
      "Y el fondo: el papel de siempre con renglones, liso o una foto tuya. Cada dispositivo guarda los suyos; al elegir, la app se recarga un momento y vuelve con la ventana abierta. El tablón de los invitados y lo impreso siguen con los colores de siempre.",
    ],
  },
  {
    version: "132",
    cambios: [
      "Primer paso para elegir los colores de la app (Mi cuenta → Apariencia, que llega después): todos los colores salen ahora de una sola paleta, también los de los botones verdes, los menús y los latidos. A la vista no cambia nada.",
      "Lo impreso (invitación, tarjetas, sobres, listas en PDF, tarjetas QR y acuses) se queda siempre con los colores de siempre, aunque la pantalla se vea con otros.",
    ],
  },
  {
    version: "131.2",
    cambios: [
      "Email de aniversario, en Día del evento debajo del del álbum: a cada esposo y esposa cuya familia tiene foto de aniversario, con su enlace personal; si la pareja comparte email, les llega uno. Sale con el álbum abierto y al mismo ritmo que los demás. Su texto se cambia en Plantillas de email → «Fotos de aniversario».",
      "Su botón «Ver las fotos» abre su tablón en «Sus fotos de aniversario»: la foto de boda que dio la familia y la de aniversario del evento, cada una con «Descargar». Solo la ve ese matrimonio; si la familia no dio la de boda, sale solo la de aniversario.",
    ],
  },
  {
    version: "131.1",
    cambios: [
      "La opinión del evento, en el tablón: debajo de la participación y la opinión general, cada parte del evento con sus estrellas, de más a menos. En «Opiniones», el mismo orden. Una pregunta larga ya no sale cortada: se lee entera.",
      "Mientras el resultado está publicado, el recuadro verde de los datos del evento, «Tu colaborador» y la FAQ con las Novedades se quedan plegados, como el día de las fotos. Al quitarlo, todo vuelve a estar como siempre.",
    ],
  },
  {
    version: "131",
    cambios: [
      "Modo local, primer paso: en Configuración, la ventana «Modo local» crea la llave que se pega en el Mac del evento, dice quién manda (la nube o el Mac) y, si el Mac se rompe, vuelve a abrir la nube.",
      "Mientras manda el Mac, aquí no se cambian las llegadas, las mesas, los pagos, las bajas de última hora, los tiempos reales ni Multimedia: se cambian allí. Lo demás sigue igual. Al terminar, el Mac sube lo suyo, y lo que cambió en los dos sitios se elige en esa ventana.",
    ],
  },
  {
    version: "130.1",
    cambios: [
      "En «Sesiones abiertas» se puede elegir cuál cerrar: cada línea lleva su X, menos la que se está usando. Pregunta antes, y las demás siguen abiertas. «Cerrar las demás» sigue igual.",
    ],
  },
  {
    version: "130",
    cambios: [
      "Sesiones abiertas: en Mi cuenta, el botón «Sesiones» enseña en qué dispositivos está abierta la cuenta del anfitrión, una línea por cada uno, con el navegador y la última vez que se usó. Solo lo ve el anfitrión.",
      "«Cerrar las demás» las cierra a distancia, todas menos la que se está usando, y pregunta antes. Donde la app esté abierta en ese momento, puede tardar hasta una hora en salir.",
    ],
  },
  {
    version: "129.3",
    cambios: [
      "En el mando de Multimedia, las cuatro secciones llevan la misma caja: esquinas redondas, borde y fondo de su color, y la franja arriba. Pantallas y Sonido eran franjas de lado a lado; ahora son como Tiempos y Sorpresas, y siguen fijas abajo.",
      "En el iPad y en el ordenador, las cuatro quedan alineadas: Pantallas bajo una columna y Sonido bajo la otra.",
      "Los avisos y por dónde va una sorpresa o una pista, sobre una placa, para que se lean bien con cualquier acabado.",
    ],
  },
  {
    version: "129.2",
    cambios: [
      "En el mando de Multimedia, los botones de Tiempos y Sorpresas, más altos y con más aire entre ellos. La medida la da el alto de la pantalla: en un móvil grande caben los siete tiempos sin deslizar.",
      "Las dos columnas se mueven en el propio mando: se arrastra una por su franja de color hasta el otro lado, o se toca su ⇄. Cada dispositivo recuerda cómo las quiere. Ya no hace falta abrir la paleta.",
      "El aviso de que la pantalla principal aún no puede sonar, más corto: en una sola línea.",
    ],
  },
  {
    version: "129.1",
    cambios: [
      "El mando de Multimedia, en cuatro secciones de cuatro colores: Tiempos (verde oliva) y Sorpresas (cobre), con los botones estrechos en dos columnas, también en el móvil; Pantallas (granate, antes «Ahora») y Sonido (azul), juntas y fijas abajo del todo.",
      "Las dos columnas se cambian de lado en la paleta, con «Cambiar de lado». Cada dispositivo recuerda cómo las quiere. Sustituye a «Mover paneles».",
      "En el móvil, «Pantallas» sale plegada: su franja dice por dónde va la noche, y tocarla enseña las cuatro pantallas. Los avisos y lo que se está usando (pasar las mesas, el estilo del marcador, por dónde va una sorpresa) se ven siempre.",
      "El Piloto automático pasa a ser el último botón de Sorpresas. Adelantar o atrasar la pista, plegado en la franja de «Sonido»: se toca y sale.",
    ],
  },
  {
    version: "129",
    cambios: [
      "El mando de Multimedia, en cajas: cada grupo con su color, su icono y su nombre. «Ahora», del color contrario al fondo; los Tiempos, en verde oliva; las Sorpresas, en cobre; el Piloto automático, en gris; el Sonido y la Pista, en azul. El dorado queda solo para lo que está puesto, y el rojo, para lo abierto y los errores.",
      "El Sonido va fijo abajo: silenciar, bajar y subir el volumen, y el Micro, siempre a mano sin deslizar, también mientras se programa. En su franja, lo que suena.",
      "Los tiempos, uno por línea y en orden: los ya pasados, apagados y con su hora real. Todas las líneas miden lo mismo, para que nada se mueva al cambiar de tiempo.",
      "Lo que se está usando sale dentro de «Ahora»: Anterior y Siguiente de las mesas, el estilo del marcador y por dónde va una sorpresa.",
      "En el iPad y en el ordenador, dos columnas. «Mover paneles» mueve cada caja y la pasa de una columna a otra. Se conserva el acabado elegido; la colocación empieza de nuevo.",
    ],
  },
  {
    version: "128.1",
    cambios: [
      "Al pulsar «Enviar» en el email de opinión y fotos (o en el del álbum), los emails salen de uno en uno y con una pausa: como mucho 4 por segundo. El servicio de correo admite 10, y hasta ahora el ritmo lo ponía la conexión. La tanda automática ya iba despacio desde la versión 127.2.",
    ],
  },
  {
    version: "128",
    cambios: [
      "El álbum admite vídeos tuyos, en MP4 y de menos de 12 MB. Se añaden como las fotos, en «Elegidas», y salen arriba del todo, en «Vídeos», con su portada. Al tocar uno, empieza; no se baja nada hasta entonces, para no gastar los datos de quien solo mira las fotos (con el SQL de esta versión).",
      "Al revisar el álbum, una línea dice dónde acaba lo que verán los invitados: lo de debajo, «Sin elegir», solo lo ves tú.",
      "Si un invitado elimina su foto, se borran también las copias pequeñas que la app hizo para el álbum.",
    ],
  },
  {
    version: "127.4",
    cambios: [
      "Aprobar una a una las fotos de los invitados. En «Revisar el álbum» → «Ver», debajo del álbum está «Sin elegir»: las que han subido y no están en él. Solo las ve el anfitrión y ninguna entra sola. Toca una para verla en grande: «Al álbum» la añade y sale la siguiente; si no, pasa de largo y se queda fuera.",
      "Las más nuevas, primero. Si quitas del álbum una de un invitado, vuelve ahí. La primera vez tardan un poco en verse: la app prepara su copia pequeña. Elegirlas con el ZIP sigue igual.",
      "Arreglado: en el álbum, las fotos de familia en vertical salían recortadas, con las cabezas cortadas. Ahora cada una se ve entera. En «Momentos», que van en cuadrados, el recorte respeta más la parte de arriba.",
    ],
  },
  {
    version: "127.3",
    cambios: [
      "Revisar el álbum antes de abrirlo. En «Día del evento», «Revisar el álbum» → «Ver» lo enseña tal como lo verán los invitados. Toca una foto para quitarla o cambiarla de sitio («A Familia» / «A Momentos»): al quitarla se pasa a la siguiente (con el SQL de esta versión).",
      "Quitar una foto de un invitado no la borra: sale del álbum y sigue en el ZIP. Una tuya sí se borra, y la pregunta lo avisa.",
    ],
  },
  {
    version: "127.2",
    cambios: [
      "Arreglado: en «Tuyas», con muchas fotos las miniaturas salían aplastadas unas sobre otras. Ahora se ven enteras, la lista se desliza y, si ensanchas la ventana, caben más por fila.",
      "Arreglado: la tanda automática de los emails (opinión y fotos, álbum) salía toda de golpe y el servicio de correo solo acepta 10 por segundo: de la segunda tanda del email de opinión se perdieron unos 40. Ahora salen de 8 en 8, cada 5 minutos desde las 10:00 (con el SQL de esta versión).",
    ],
  },
  {
    version: "127.1",
    cambios: [
      "Tus fotos del álbum, también desde el móvil. Con muchas seguidas, un iPhone podía quedarse sin memoria a medias: ahora la app suelta cada foto al terminarla, la pantalla no se apaga mientras suben y, si se corta la conexión un momento, lo intenta otra vez.",
      "En el móvil, la línea de «Elegidas» habla de «Elegir», no de arrastrar.",
    ],
  },
  {
    version: "127",
    cambios: [
      "El álbum admite fotos tuyas, además de las de los invitados. En «Día del evento», arrástralas a «Elegidas» (o con «Elegir»): las que no vienen en el ZIP ya no se rechazan; la app pregunta si se añaden y si son de familia (arriba) o van a «Momentos». No quita ninguna de las que ya están y, si arrastras la misma otra vez, no se repite.",
      "Debajo, «Tuyas», plegado: la miniatura de cada una y su papelera. Elegir otra vez las del ZIP no toca las tuyas, y en el ZIP no salen.",
      "Las HEIC del iPhone se añaden con la app abierta en Safari. Los vídeos, en el siguiente paso.",
    ],
  },
  {
    version: "126.3",
    cambios: [
      "Limpieza de Multimedia (paso 6, el último de la reforma). Fuera lo que quedaba de antes y ya no usaba nadie: la pestaña «Audio», con sus paneles, su apariencia y su luz de «sonando»; los tres permisos que se juntaron en uno; y las órdenes que el mando antiguo daba a las pantallas. Tus vídeos, tus pistas, la programación y el acabado que elegiste siguen igual.",
      "Arreglado: si quitabas en Multimedia un vídeo que se estaba viendo, todas las pantallas saltaban al Logo y olvidaban por qué tiempo iban. Ahora el Piloto automático entra solo en la pantalla de ese ordenador; el tiempo, su música y las demás pantallas siguen.",
      "Si lo que quitas es una sorpresa que se está viendo y el ordenador es el de la principal, se acaba en todas, como si hubiera terminado: es la que suena.",
    ],
  },
  {
    version: "126.2",
    cambios: [
      "Un solo permiso para Multimedia (paso 5). Antes eran cuatro que se pisaban: Multimedia, Marcar tiempos reales, Llamar a las mesas y Poner el marcador. Se podía marcar un tiempo y que las pantallas no se movieran. Ahora se da en Permisos → Música, de dos maneras: todo el mando, o solo los tiempos y las sorpresas que marques.",
      "Quien lleva solo algunos ve en su Multimedia esos botones, por dónde va la noche y nada más. El capitán de acomodadores, por ejemplo, «3 · Acomodación»: la pone él en todas las pantallas, sin esperar a que otro la marque, y va pasando las mesas.",
      "Tocar un tiempo lo apunta siempre en Tiempo real, lo toque quien lo toque, y marcarlo en el Cronograma mueve siempre las pantallas.",
      "Para que un toque sin querer no mueva la noche: a quien lleva solo algunos botones, la app le pregunta antes de volver atrás o de saltarse un tiempo.",
      "Quien ya tenía alguno de los permisos de antes pasa solo al nuevo al subir el SQL. La Programación sigue siendo solo del anfitrión.",
    ],
  },
  {
    version: "126.1",
    cambios: [
      "Si falla la conexión, las pantallas se defienden solas (paso 4, segunda entrega; tú: «la salvaguarda es que cuando no haya conexión se ponga el piloto automático… me refiero al resto de pantallas»). A los 30 segundos sin internet, todas menos la principal pasan al Piloto automático, hicieran lo que hicieran. Solo si están a mitad de una sorpresa, la terminan antes. Al volver la wifi se ponen solas en el tiempo en que esté la principal. Un corte más corto no cambia nada.",
      "La principal sigue con su imagen y su música. Solo se le va el marcador, porque sus cifras estarían paradas; vuelve con la wifi.",
      "Y la noche puede seguir desde el ordenador de la principal: su mando y su pantalla se hablan por dentro, sin internet. Los tiempos, las sorpresas, las mesas y el volumen funcionan como siempre, con un aviso en rojo de que solo lleva esa pantalla. Lo que se toque se apunta en Tiempo real al volver la wifi, con la hora a la que se tocó.",
      "Un vídeo dañado, o que se queda congelado 15 segundos, deja paso al Piloto automático, y el mando dice cuál falla y en qué pantalla. Si era el que sonaba, suena la pista del Piloto, para que la fiesta no se quede muda. Si falla una sorpresa en la principal, se acaba en todas.",
      "Arreglado de paso: al tocar una sorpresa y enseguida el Piloto, la sorpresa entraba igual un segundo después.",
    ],
  },
  {
    version: "126",
    cambios: [
      "El mando ya no finge (paso 4, primera entrega). Sin conexión lo dice en rojo: «No estoy conectado», con lo último que supo («2 · Cóctel, hace 20 s»). Los botones se quedan como estaban, apagados. Antes, a los 10 segundos ponía «Sin abrir» y todo en ▶, aunque las teles siguieran bien: es lo que pasó la noche del evento.",
      "Lo que se toca sin conexión sale por otra vía, y dice si ha salido o si hay que volver a tocar. Si no ha salido, tampoco se apunta en Tiempo real, y nada se queda guardado para saltar más tarde.",
      "«No contesta», en rojo, en la pantalla que se para mientras las demás siguen: es la señal para que otra haga de ella. La que se cierra a propósito sigue siendo «Sin abrir». Si callan todas y el móvil está bien (se cae la wifi del local), también lo dice.",
      "Al desbloquear el móvil: «Conectando…», con lo que se sabía a la vista, hasta que se pone al día solo.",
      "Y con conexión: si se toca un botón y ninguna pantalla lo hace, avisa de que no ha llegado.",
    ],
  },
  {
    version: "125.9",
    cambios: [
      "Las reglas del sonido (paso 3). Vuelve la cortinilla: suena en la pantalla principal al pasar al tiempo siguiente, mientras la música de antes baja y la nueva sube. No suena con las sorpresas, ni al volver atrás, ni si el tiempo que empieza es del DJ. Su archivo se carga con los demás, en «Archivos de este ordenador».",
      "En Programación, «Cortinilla»: cuánto destaca sobre la música (se conserva tu +35), con − y +, y «Probar» para oírla. Si no puede sonar, dice por qué.",
      "En «Se oye», «Nada» pasa a llamarse «DJ» (tú: «no hay un tiempo de nada»): la imagen sigue en pantalla y la app no suena. Y si en ese tiempo se pone una sorpresa, al acabar vuelve el Logo sin música: antes habría sonado encima del DJ.",
      "Las sorpresas tienen además «Sigue igual»: unas fotos sin sonido salen en pantalla y la música que había sigue, sin cortarse ni empezar de nuevo. Es también lo que queda puesto si la principal deja de enseñar el vídeo de la sorpresa.",
      "No hay botón «DJ» en el mando (tú): si toca, él baja en su mesa el canal de los vídeos y sube el suyo.",
    ],
  },
  {
    version: "125.8",
    cambios: [
      "Los mismos archivos en todos los ordenadores (tú: «lo sensato es que estén todos los archivos en todos los lugares disponibles, se muestren o no»), paso 2.3. «Vídeos de este ordenador» pasa a «Archivos de este ordenador»: la lista entera, con los vídeos y las pistas de cada tiempo, las sorpresas y el Piloto, y su cuenta («12/14»). Es la misma sea cual sea su número.",
      "El relevo (tú: «si surge una emergencia, elegir que la pantalla 2 se comporte como la 1, porque ya lo tiene todo»): en «Ahora», se toca el número de la pantalla que falla y se elige cuál hace de ella, también desde el móvil. Cada una dice si está lista, si le faltan archivos o si hay que tocarla una vez para que suene.",
      "La que toma el puesto lo hace en el momento: la imagen que tocaba allí y, si era la principal, la pista por donde iba y el micrófono. La otra se calla; si estaba apagada y vuelve, también, sola. «Devolver» deja a cada una en lo suyo.",
      "Arreglado de paso: cambiar el número de una pantalla a mitad de un tiempo la dejaba con su imagen de antes y sin sonido hasta tocar otro tiempo.",
      "Lo que la app no puede evitar: si la 1 solo pierde la wifi, sigue sonando sola y no oye que otra hace de ella: se oirían las dos. El mando lo avisa antes de elegir.",
    ],
  },
  {
    version: "125.7",
    cambios: [
      "Multimedia, una sola (paso 2.2): ya no hay «Audio». El ordenador dice al entrar qué es: «Pantalla 1, 2, 3 o 4» (se abre sola, con ese número; la principal lleva su altavoz) o «Solo mando». Sea cual sea, también es mando. El móvil y el iPad, siempre mando.",
      "El número es uno solo: el de esa pregunta y el de la propia pantalla. Cambiarlo en un sitio lo cambia en el otro.",
      "El micrófono de emergencia suena por la pantalla principal (cuando ya se ha tocado una vez) y, mientras se habla, baja todo lo que suena en ella: la pista y el vídeo. Su ruedita guarda los ajustes allí. El ordenador que ES la principal no tiene «Micro»: se oiría a sí mismo.",
      "La pista del tiempo que suena (tú: «son pistas de unos 20 minutos… la música del DJ ya pregrabada»): en el mando, su nombre y por dónde va («4:12 / 20:00»), con « y » para adelantarla o atrasarla 10 s, 30 s o 1 min (lo eliges al lado). Al volver a ese tiempo, sigue donde se dejó.",
      "Las pistas ya cargadas siguen donde estaban (Programación → «Se oye»). Fuera también el reloj de la cabecera («En hora» / «retraso»), que medía el bloque de «Audio»: el tiempo y su hora real ya están en «Ahora». La cortinilla vuelve en el paso 3.",
    ],
  },
  {
    version: "125.6",
    cambios: [
      "El mando y Tiempo real, lo mismo (tú: «el mando ya es tiempo real, ahora son lo mismo»): quitar la última marca en Tiempo real es volver atrás, como en el mando, y las pantallas vuelven al tiempo de antes (si no queda ninguno, el Piloto automático). Antes solo lo hacía el mando.",
      "Volver a un tiempo ya marcado (atrás, o tras una sorpresa) no lo vuelve a empezar: «desde las…» dice su hora real, la misma que Tiempo real.",
      "La norma del CLAUDE.md (1.11.8) lo dice así: el mando y Tiempo real son lo mismo; tocar un tiempo es marcarlo, y volver atrás, desmarcar.",
    ],
  },
  {
    version: "125.5",
    cambios: [
      "El mando nuevo de Multimedia (tu boceto, paso 2.1): un botón por cada tiempo del Cronograma («1 · Acreditación», «2 · Cóctel»…), uno por sorpresa y el Piloto automático. Al tocar uno, cada pantalla enseña lo programado para ella y la principal suena: la pista en bucle, el sonido del vídeo o nada.",
      "Arriba, «Ahora»: el tiempo en que se está y desde qué hora, lo que enseña cada pantalla (la principal, con su altavoz verde) y qué suena. El que se ve va partido en ⏮ | ⏸ / ▶; los tiempos ya pasados llevan su hora real («✓ 19:58»), y el que le falta algo en alguna pantalla lo dice («Falta en la 2»).",
      "Una sorpresa sale encima del tiempo, que sigue marcado con «Ahora»: tocarlo vuelve a lo suyo. Al acabar la sorpresa, el Piloto automático en todas.",
      "Tiempo real y el mando, una sola pieza: tocar un tiempo en el mando lo apunta en Tiempo real (el día del evento o en Modo Pruebas), y marcarlo en Tiempo real lo pone en las pantallas. Volver atrás quita las marcas de después.",
      "Un solo volumen, el de la pantalla principal: ya no se elige aquí cuál suena. Las mesas y el marcador salen con el tiempo que los tiene programados; del marcador, aquí solo se cambia el estilo.",
      "Mientras llega el paso 2.2, la parte «Audio» sigue ahí: no la uses a la vez, o sonarían las dos.",
    ],
  },
  {
    version: "125.4",
    cambios: [
      "Pantalla principal (tú: «la pantalla elegida como principal distinta al resto… con icono verde audio, las demás icono tachado rojo»): la elegida va en color invertido, como la pestaña abierta, con el altavoz verde; las otras tres, con el altavoz tachado en rojo.",
      "Arreglo (tú: «aquí el fondo oscuro no pone la letra clara»): en Multimedia, lo elegido relleno de dorado («Vídeo», «Horizontal», «Listo», el salto de segundos) llevaba letra oscura sobre el dorado oscuro de Champán y Marfil. Ahora, sobre fondo oscuro, letra clara siempre.",
    ],
  },
  {
    version: "125.3",
    cambios: [
      "Arreglo (tú: «hay una norma que impide botones desiguales»): en Programación, los botones de cada línea («Se ve», «Se oye», el Piloto) son todos iguales y llenan la línea. Si el más largo no cabe, todos se abrevian («Marcador» → «Marc.»); en el ordenador, donde caben, enteros.",
      "Las pestañas, como en tu boceto: «Pantalla 1… 4» y, tras una raya, lo que se ve en ella; en el ordenador, el nombre del vídeo si está cargado. El recuadro sigue con el color de ahora (el A, elegido por ti).",
      "Letras claras sobre fondo oscuro (tú: «no se aclaran las letras si el fondo es oscuro»): los rótulos y los botones no elegidos se leen bien en el recuadro oscuro y en las Apariencias oscuras.",
    ],
  },
  {
    version: "125.2",
    cambios: [
      "Programación, primero la pantalla (tú: «lo primero sería elegir la pantalla… ¿qué es lo que se ve? ¿qué es lo que se oye?»). Al abrir un tiempo salen los números de las pantallas, cada uno con lo que enseña debajo; el elegido se pinta en color invertido de la Apariencia puesta y, pegado a él, su recuadro: «Se ve» (Vídeo, Mesas, Marcador o Piloto) y su archivo.",
      "La pantalla principal (tú: «se elige una vez para toda la noche… el ordenador más potente, el que da el sonido»), arriba de todo. Solo ella suena: su recuadro dice «Con sonido» en verde y trae «Se oye» (Pista, Del vídeo o Nada); las demás, «Sin sonido» en rojo y «Suena la principal». «Del vídeo» solo vale si la principal enseña un vídeo.",
      "Las sorpresas, igual: en cada pantalla, su «Vídeo» o «Sigue igual» (lo que ya se veía). El Piloto automático, uno para todas, suena en la principal. Lo ya elegido en la 125 se respeta.",
    ],
  },
  {
    version: "125.1",
    cambios: [
      "Ajuste (tú: «dentro de Audio, Mezcla indica una mezcla de audio»; «¿ese botón es Solo audio?»): en Programación, el audio suelto de un tiempo o una sorpresa pasa a llamarse «Solo audio»: «Audio: Solo audio · Del vídeo · Ninguno». Es el mismo de antes; lo ya elegido no cambia.",
      "Cada archivo sale justo debajo de lo que lo pide, con el rótulo «Archivo»: el vídeo bajo la Imagen (en las sorpresas y el Piloto, bajo el Nombre) y el audio bajo el Audio. En el móvil, una nota dice que se cargan en el ordenador.",
    ],
  },
  {
    version: "125",
    cambios: [
      "Paso 1 de la reforma de Multimedia (tú: «el mando marca el tiempo real»). «Ordenar botones» pasa a «Programación» (Apariencia → Vídeo, solo tú), en tres grupos: los Tiempos del Cronograma, con su número y su nombre («1 · Acreditación», «2 · Cóctel»…); las Sorpresas (los vídeos sueltos: se añaden, renombran, ordenan y quitan); y el Piloto automático (el Logo), uno para todas las pantallas.",
      "Cada uno, plegado, dice en una línea qué se ve, dónde y qué suena; al tocarlo se abre (uno a la vez): Imagen (Vídeo, Mesas, Marcador o Piloto), Pantallas (de la 1 a la 4) y Audio (Mezcla, Del vídeo o Ninguno, para cuando toca el DJ). En el ordenador, además, sus archivos: el vídeo y la mezcla, que se guardan en ese ordenador. Lo ya cargado sigue valiendo: la pista de cada bloque de Audio es la mezcla de su tiempo.",
      "La programación de un tiempo va dentro de su paso del Cronograma: renombrarlo o moverlo allí no la pierde. El registro de Tiempo real y las opiniones siguen yendo por el nombre del paso, como hasta ahora.",
      "Este paso solo programa: el mando y las pantallas funcionan como antes hasta el paso 2.",
    ],
  },
  {
    version: "124.3",
    cambios: [
      "Arreglo (visto en tu prueba): el remitente salía «Las Bodas de todos.», con el punto final que el resto de la app quita (el asunto, WhatsApp). Ahora sale sin él. Necesita el SQL de esta versión.",
    ],
  },
  {
    version: "124.2",
    cambios: [
      "Ajuste (tú, al ver la prueba): el email de opinión y fotos llegaba de «tu-invitacion@…», el remitente de la invitación. Ahora cada uno trae el suyo, con el nombre del evento delante: «tu-opinion@…» el de opinión y fotos, «tu-album@…» el del álbum. La invitación sigue como estaba.",
      "Lo de «[PRUEBA] para …» delante del asunto solo sale en Modo Pruebas, para saber a quién habría ido; al invitado le llega el asunto sin eso.",
      "Necesita el SQL de esta versión; hasta subirlo, salen con el remitente de antes.",
    ],
  },
  {
    version: "124.1",
    cambios: [
      "Ajuste (tú: «en la app todo tiene vista previa»): «Enviar» en «Email de opinión y fotos» y en «Email del álbum» ya no pregunta sin más. Abre una vista previa: a cuántas personas sale hoy y cuántas quedan para los días siguientes, el asunto y el mensaje tal cual llega, con las estrellas y los botones; arriba, del lado del pulgar, «Cancelar» y «Aceptar y enviar».",
      "En la vista previa los enlaces no se pueden tocar: llevarían al tablón de un invitado.",
      "Necesita el SQL de esta versión para enseñar también las estrellas y los botones; hasta subirlo, enseña tu texto y avisa de que falta.",
    ],
  },
  {
    version: "124",
    cambios: [
      "Nuevo email de opinión y fotos (a petición tuya: que la encuesta y las fotos entren por email). En Día del evento, «Email de opinión y fotos · X de Y»: uno a cada persona con email, con su enlace personal, en tandas como el del álbum (60 al día como mucho, sin partir familias; el resto sale solo al día siguiente a las 10:00). Solo con las fotos abiertas. En Modo Pruebas, uno solo, a ti.",
      "El email lleva tu texto (Plantillas de email → «Opinión y fotos»), la pregunta «El evento en general» con cinco estrellas y dos botones, «Danos tu opinión» y «Sube tu foto». Tocar una estrella abre la encuesta con esa nota ya puesta; solo falta «Guardar».",
      "Quien entra en el tablón con su enlace personal (por email o por WhatsApp) sube fotos sin escanear ningún QR. Quien entra con su nombre y su año, como antes, confirma el móvil con el QR.",
      "Necesita el SQL de esta versión: hasta subirlo, las dos filas de email dicen que falta.",
    ],
  },
  {
    version: "123.1",
    cambios: [
      "Arreglo: en «Canciones para bailar», «Exportar CSV» abría sus opciones («La lista», «Para Apple Music», «Pasar a Spotify») por debajo del botón, que está al pie de la ventana, y quedaban fuera de la pantalla. Ahora, si debajo no caben, se abren hacia arriba. Vale igual para los demás menús que se abren hacia abajo (el del DJ, «Lista para acomodadores»).",
    ],
  },
  {
    version: "123",
    cambios: [
      "Nueva marca en la Lista, «Baja de última hora», para quien estaba confirmado y no fue en el último momento. Se pone en «Editar», con el botón que hay junto a «Confirm.»: pregunta si es para toda la familia (si hay alguien más) y si se queda su entrada pagada. «Sí»: su dinero sigue en las cuentas, porque no se devuelve, y el local cuenta su cubierto, porque lo cobró. «No»: se le devolvió y cuenta como baja con 0 €.",
      "Para todo lo demás es como «No asiste»: sin mesa, sin tablón y fuera de la acreditación. En la columna se lee «Baja». Volver a confirmarle quita la baja.",
      "En Contabilidad → A pagar, las bajas salen en su propia línea: en «Entra», cuántas fueron y lo que se quedó («5 bajas de última hora (4 pagadas)»); en «Sale → Local», sus cubiertos. Recaudado y lo previsto a recoger cuentan ese dinero, y el cuadre con los acuses también.",
      "Necesita el SQL de esta versión: hasta subirlo, el botón sale apagado.",
    ],
  },
  {
    version: "122.5",
    cambios: [
      "Arreglo visto en el registro de Supabase de la noche del evento: cada invitado con el tablón abierto (y el enlace del DJ, y la pantalla de entrar) intentaba entrar cada 2 segundos en el canal de las llegadas, que es solo del anfitrión y los colaboradores. Supabase lo rechazaba y apuntaba un error cada vez: miles en un día. Ahora solo lo intenta quien puede entrar.",
    ],
  },
  {
    version: "122.4",
    cambios: [
      "Pantallas que se ponen al día solas: una orden que no llega a una pantalla (su conexión falla un rato) ya no la deja atrás para siempre. Cada pantalla cuenta las órdenes que ha visto y, si oye a otra que va por delante, copia lo que ve esa: el mismo vídeo en el mismo punto, la pausa, las mesas, el marcador y cuál suena. Pasó en el evento: la principal se quedó con el karaoke mientras las demás obedecían.",
      "Una pantalla que se abre o se recarga a mitad de fiesta se pone con lo que ven las demás, en vez de quedarse en el Logo quieto. Con una sola pantalla no hay a quién copiar: sigue como antes.",
    ],
  },
  {
    version: "122.3",
    cambios: [
      "Marcador de la tele: la pastilla de cada familia se va rellenando de verde según llega (1 de 3, un tercio; 2 de 3, dos tercios) y queda entera cuando están todos. Antes, a medias solo cambiaba el borde y «2/3»: desde lejos parecía que no se movía, aunque los números sí. El nombre se lee igual sobre las dos partes.",
    ],
  },
  {
    version: "122.2",
    cambios: [
      "La versión de la tele no se veía a pantalla completa: era blanca sobre el Logo, que también es blanco. Ahora va en una pastilla oscura y un poco hacia dentro, porque muchas teles recortan los bordes de la imagen.",
    ],
  },
  {
    version: "122.1",
    cambios: [
      "La pantalla de la tele lleva su versión, diminuta, abajo a la izquierda.",
      "Si en el mismo Mac se actualiza la app y la tele se queda con la versión anterior, la ventana principal lo avisa arriba: cuando no se esté viendo nada importante, clic en la ventana de la tele, Comando + R y «Pantalla completa». No se recarga sola: saldría de pantalla completa delante de los invitados. El mando dice lo mismo de las pantallas de otros ordenadores.",
      "Esta vez, la tele abierta todavía no lo trae: hay que recargarla a mano una vez.",
    ],
  },
  {
    version: "122",
    cambios: [
      "Tiempo real y la pantalla de la tele, sincronizados: al marcar «Acreditación» sale el marcador (en la pantalla que ya lo tenía o, si no, en la 1); al marcar «Cóctel» se quita y vuelve el Logo; al marcar «Acomodación» empieza la primera mesa en todas las pantallas. Al momento, sin tocar el mando.",
      "Solo al marcar: desmarcar no cambia la pantalla, y lo que se ponga después desde el mando manda. Pasar de mesa sigue siendo desde el mando. Vale también para el colaborador que marca Tiempo real, si su permiso le deja usar la pantalla.",
    ],
  },
  {
    version: "121.2",
    cambios: [
      "Multimedia, el mando del móvil: al volver a mirarlo (tras bloquearlo o estar en otra app), comprueba la conexión al momento y, si se había cortado, la rehace sola en unos 2 segundos. Antes podía tardar casi un minuto, con el icono de la Wi-Fi tachado y las órdenes perdidas.",
      "En ese rato, «Acomodación» y «Marcador» decían «Ábrelas con la cuenta del anfitrión» sin motivo: ahora dicen «La pantalla aún no contesta» y piden a la pantalla que se ponga al día.",
    ],
  },
  {
    version: "121.1",
    cambios: [
      "«Tiempo real» se activa en un solo sitio: Día del evento → Tiempo real (con la alarma de los que faltan por entrar). En Configuración → Cronograma ya no está el botón: ahí se prepara el plan. Los colaboradores con permiso siguen marcando desde su panel.",
    ],
  },
  {
    version: "121",
    cambios: [
      "El día del evento, el sello «¡Es hoy!» lo celebra: late más fuerte y, con cada latido (cada 3 s), sale confeti dorado, verde y blanco y suben tres cohetes que estallan en chispas. En la app (desde el sello de la esquina) y en el tablón de los invitados (desde el recuadro verde). No estorba: se puede tocar todo lo de debajo.",
      "Con movimiento natural (boceto 3): el confeti cae con su peso, frena con el aire y se da la vuelta como un papel; las chispas se abren, caen despacio y se apagan. Con «Reducir movimiento» activado en el móvil, no sale.",
    ],
  },
  {
    version: "120.4",
    cambios: [
      "Micrófono de emergencia: conecta mucho antes. Cada dispositivo esperaba siempre 2,5 s antes de mandar sus caminos; ahora los manda en cuanto tiene el de fuera (medido: de 2,5 s a 0,5 s por lado). Si el wifi no deja llegar a Google, espera lo de antes.",
      "La voz llega algo antes: va en paquetes de 10 ms en vez de 20 (el móvil espera menos para mandar cada trozo) y con prioridad de voz en el wifi, para no esperar detrás de los demás móviles del local. Si el navegador no lo admite, sigue como antes.",
    ],
  },
  {
    version: "120.3",
    cambios: [
      "Tarjetas de acomodación: nueva opción «Quiénes». Con «Todos», como siempre; con «Elegir», se marcan en una lista (con buscador por nombre o apellido; dan igual las tildes) los invitados que se quieran y salen solo sus tarjetas, cada una con su mesa y su letra de familia. Para los cambios de última hora.",
    ],
  },
  {
    version: "120.2",
    cambios: [
      "La pantalla de la tele: si se abre otra en el mismo ordenador (pasó al «Actualizar» con la pantalla abierta), la nueva sustituye a la anterior: la anterior se cierra sola y la nueva arranca. Antes la nueva se quedaba en negro para siempre, aunque se cerrara la otra.",
      "Si la anterior es de una versión que no sabe cerrarse, la nueva dice «Cerrando la pantalla anterior…» y arranca sola en cuanto se cierra aquella.",
    ],
  },
  {
    version: "120.1",
    cambios: [
      "Multimedia → Vídeo → «Vídeos de este ordenador»: mientras la pantalla de ese ordenador está abierta, «Abrir la pantalla» pasa a «PANTALLA ABIERTA», en el rojo de lo encendido del mando y latiendo. Tocarlo la trae delante. Al cerrarla, vuelve solo a «Abrir la pantalla».",
    ],
  },
  {
    version: "120",
    cambios: [
      "Multimedia → Vídeo: los botones se pueden ordenar y renombrar, y se pueden añadir vídeos nuevos (antes, tres como mucho y con su nombre fijo). Se hace desde la Apariencia, en Vídeo, con «Ordenar botones»: cada botón en una línea, con su asa para arrastrarlo, el nombre tras el lápiz (se escribe encima), las flechas y la papelera.",
      "El Logo, «Acomodación» y «Marcador» se ordenan y se renombran, pero no se quitan. «+ Añadir vídeo» crea el botón; su archivo se carga después en «Vídeos de este ordenador», en cada ordenador que pone vídeo.",
      "El orden y los nombres se guardan en la base: los mismos en todos los dispositivos. Solo los cambia el anfitrión. Si la app trae algún botón nuevo, entra al final.",
    ],
  },
  {
    version: "119.3",
    cambios: [
      "Multimedia → Vídeo → «Acomodación»: en la diapositiva de cada mesa, las sillas alrededor de la mesa se dibujan como en el Plano de Acomodación (rectángulos redondeados, de cara a la mesa), en dorado sobre el verde. Antes eran puntos. Es la misma pieza en los dos sitios.",
    ],
  },
  {
    version: "119.2",
    cambios: [
      "Multimedia → cabecera: una ruedita junto a «Micro» abre «Ajustes del micro», cuatro líneas con − y +: «Volumen del micro» (1 a 10; el 6 es lo de antes), «Filtro de eco» (deja pasar la voz directa y calla el eco en las pausas), «Cortar graves» (lo grave es lo que más rebota en una sala) y «Bajada de la música» mientras se habla (de «No baja» a «Se apaga»; antes, fija a un tercio).",
      "Se nota al momento, con el micro abierto. Se puede tocar desde el móvil o desde el ordenador que suena, y se guarda en ese ordenador. «Restablecer» vuelve a los de fábrica; al pie, «Cómo ajustarlo».",
    ],
  },
  {
    version: "119.1",
    cambios: [
      "Micrófono de emergencia, más fuerte: el móvil vuelve a usar su volumen automático de voz, como en una llamada (en la v119 estaba quitado y el micro de solapa casi no se oía), y el ordenador la sube tres veces, con un tope para que no sature.",
      "Multimedia → cabecera: Audio, Vídeo y Micro juntos en un mismo recuadro. La parte que se ve y el micro abierto se encienden en rojo. El micro sale solo en el mando; en el ordenador que suena, debajo, en rojo, «Suena el micrófono del móvil».",
    ],
  },
  {
    version: "119",
    cambios: [
      "Multimedia → en el móvil (el mando), dentro de «Volumen», un botón «Micrófono» de emergencia, para avisos. Tocado, lo que oye el móvil (o el micrófono de solapa enchufado) sale por los altavoces del ordenador que reproduce el sonido. Tocado otra vez, se cierra.",
      "Mientras suena, la música baja a un tercio y, al cerrar, vuelve a donde estaba. En el ordenador sale en rojo: «Suena el micrófono del móvil».",
      "La voz va por la red y llega con un poco de retraso, como en una videollamada. Si el wifi no deja que el móvil y el ordenador se conecten, el móvil lo dice: entonces, probar con el móvil en datos (4G).",
    ],
  },
  {
    version: "118",
    cambios: [
      "«Abrir sección…» tiene un botón nuevo, «Logística»: la organización previa, lo que ya se hizo. Dentro van Acomodación, Aniversarios, Colaboradores, Contabilidad e Invitados, cada uno con lo suyo de siempre. Fuera, a mano, quedan Configuración, Día del evento, Mi cuenta y Multimedia.",
      "El número de tu formulario pendiente marca el camino también desde «Logística».",
      "El mapa de secciones se ha redibujado con el menú nuevo.",
    ],
  },
  {
    version: "117.1",
    cambios: [
      "Multimedia → Vídeo: el botón «Abrir la pantalla» queda siempre a la vista, debajo del título de «Vídeos de este ordenador», aunque esté plegado. En la v117 se había quedado escondido dentro.",
    ],
  },
  {
    version: "117",
    cambios: [
      "Multimedia → Apariencia, un único sitio de mando: arriba, «Audio | Vídeo» elige qué parte se configura (la ventana la enseña detrás). Cada parte guarda su acabado, su imagen, si va en horizontal o en vertical y el orden de sus paneles.",
      "Vídeo también tiene paneles que se colocan: «En pantalla», «Botones» (con Marcador, Acomodación y la barra de avance), «Sonido del vídeo» y «Vídeos de este ordenador».",
      "«Mover paneles», rehecho: se coge un panel por su barra y sigue al dedo o al ratón; los demás se apartan deslizándose y, cerca del borde, la ventana se desplaza sola. Funciona también en el iPhone y el iPad. Siguen las flechas.",
      "Papelera roja a la izquierda en cada vídeo cargado, en cada pista y en la cortinilla. Pregunta antes «¿Eliminar… de este ordenador?»; borra la copia guardada, no el archivo del Mac. Si se quita el vídeo que se ve, las pantallas vuelven al Logo.",
      "«Vídeos de este ordenador» nace plegado, como «Pistas por bloque»: se abre tocando su título.",
    ],
  },
  {
    version: "116.7",
    cambios: [
      "Multimedia → Apariencia: el propio panel flotante cambia con lo que eliges. Con Champán se pone champán, con Grafito, grafito… (su fondo, sus teclas y sus letras), en vez de quedarse siempre verde.",
    ],
  },
  {
    version: "116.6",
    cambios: [
      "Barra de ventanas del móvil: el icono de Equipo (colaboradores y acomodadores) va también dentro de la flecha, haya ventanas abiertas o no, junto a la casita. Antes, con ventanas abiertas, desaparecía.",
      "El número de la flecha cuenta todos los iconos que esconde: las ventanas, Equipo y la casita. Abrir Equipo también vuelve a esconderlos.",
    ],
  },
  {
    version: "116.5",
    cambios: [
      "Multimedia: la paleta abre la «Apariencia» en un panel flotante como el de «Acciones» de la Lista (verde, borde dorado, título y X), con los acabados en fila: Verde, Champán, Grafito, Marfil y Mi imagen, cada uno con su color de muestra. «Restablecer», en su barra.",
      "Se queda abierto mientras eliges —el cambio se ve detrás al momento—, se arrastra por su barra y recuerda dónde lo dejaste; lo cierra su X o la paleta. Vale para Audio y Vídeo; en Audio lleva además «Mover paneles» (y, en el ordenador que suena, «En horizontal / En vertical»).",
    ],
  },
  {
    version: "116.4",
    cambios: [
      "Barra de ventanas del móvil, como un submenú: con ventanas abiertas, abajo solo se ve una flecha «« 3», quieta en la esquina del pulgar, con cuántas hay. Lo de detrás queda a la vista.",
      "Al tocarla salen las ventanas, cada una con su X, y la casita; la flecha pasa a «»» y las vuelve a esconder. Al elegir una ventana (o la casita), se esconden solas. Sin ventanas abiertas, sigue saliendo solo Equipo.",
    ],
  },
  {
    version: "116.3",
    cambios: [
      "Contabilidad → «+ Propina», más sencillo: fuera los botones «Propina / Corrección». El importe acepta un menos delante (−10), con el teclado normal, que el de números del iPhone no lo trae. Así se corrige algo contado de más, en su propia línea, sin tocar el asiento de antes.",
      "El segundo campo se llama ahora «Concepto»: de quién es la propina o, si va en negativo, el motivo (sin él, no se guarda).",
    ],
  },
  {
    version: "116.2",
    cambios: [
      "Contabilidad → A pagar: la ventanita de «+ Propina» tiene arriba dos botones, «Propina» y «Corrección». La corrección es otro asiento que corrige uno anterior sin tocarlo: día, motivo (por ejemplo, «propina contada de más») y lo que resta.",
      "Sale bajo «Propinas» como su propia línea, «Corrección: …», en negativo y con su papelera. Resta en Propinas, en lo que entra y en el Balance; los acuses siguen tal como se apuntaron.",
    ],
  },
  {
    version: "116.1",
    cambios: [
      "Barra de ventanas del móvil: si hay ventanas que no caben, en ese lado sale una flecha dorada con cuántas hay escondidas («‹ 2»). Tocarla desliza la fila hasta ellas; con el dedo se sigue pudiendo deslizar. Sustituye al difuminado del borde.",
      "Tocar el cuadradito de la ventana que ya está delante la minimiza: se va al inicio, como con la casita, sin cerrarla ni perder lo escrito. Tocarlo otra vez la trae de vuelta.",
    ],
  },
  {
    version: "116",
    cambios: [
      "Contabilidad → A pagar → Entra: junto a «Propinas», el botón «+ Propina», para las propinas que llegan aparte, sin acuse. Abre una ventanita con el día (hoy, cambiable), de quién (si se quiere) y el importe.",
      "Cada una sale debajo de las de los acuses, con su papelera a la izquierda (pregunta antes de eliminar). Suman en «Propinas», en lo que entra y en el Balance, pero no en «Ya entregado»: no pasan por ningún colaborador.",
    ],
  },
  {
    version: "115.9",
    cambios: [
      "Multimedia: la paleta de arriba (la apariencia) no abría nada estando en Vídeo: su panel solo se dibujaba dentro de Audio. Ahora se abre en las dos partes y lo que se elige viste las dos. En Vídeo sale solo «Acabado»; «Colocación» sigue en Audio, que es donde están los paneles que ordena.",
    ],
  },
  {
    version: "115.8",
    cambios: [
      "Multimedia → Vídeo, botón partido: estaba al revés. Ahora se resalta lo que hace el toque: con el vídeo en marcha, ⏸ (pausar); en pausa, ▶ (seguir). La mitad sigue en dorado mientras va.",
    ],
  },
  {
    version: "115.7",
    cambios: [
      "Multimedia → Vídeo: en los cinco botones, el nombre va arriba y el icono debajo. El vídeo que está en la tele se parte por la mitad: a la izquierda ⏮, que lo vuelve a empezar en todas las pantallas (si está en pausa, se queda en pausa, al principio); a la derecha ⏸ / ▶, que lo pausa o lo sigue.",
      "En esa mitad se resalta el estado: en marcha, ▶ y la mitad rellena de dorado; en pausa, ⏸ resaltado sobre oscuro. El dorado y el oscuro son los de la apariencia elegida, así que cambian con ella.",
    ],
  },
  {
    version: "115.6",
    cambios: [
      "En el móvil y el iPad, Multimedia llega hasta abajo del todo: desaparece la franja blanca que quedaba bajo la barra de ventanas. Lo último de la página (el volumen) se puede subir por encima de la barra.",
      "La barra de ventanas de abajo, en toda la app: sin el difuminado blanco detrás de sus botones, que sobre Multimedia se veía como una mancha; cada botón lleva ahora un contorno dorado más grueso.",
    ],
  },
  {
    version: "115.5",
    cambios: [
      "Contabilidad → «Lo que cobra el local» → «Otros del local»: un importe se puede escribir en negativo, con el signo menos (−84), para lo que el local descuenta o invita. En el iPhone, ese campo abre el teclado normal, que sí trae el signo menos.",
      "En «A pagar», cada importe en negativo sale como su propio apunte, con su nombre, y resta del local; los cargos siguen juntos en «Otros del local». En la «Cuenta del local» sale en su línea y el total a pagar al local baja.",
    ],
  },
  {
    version: "115.4",
    cambios: [
      "La pantalla de la tele, al abrirse, enseña el Logo quieto y espera a que se le dé al ▶ desde el mando; el toque de «Pantalla completa» ya no lo arranca. Al terminar Fotos 1 o Fotos 2 sigue volviendo sola al Logo, en marcha.",
      "Multimedia → Vídeo: cada botón lleva su icono. En Logo, Fotos 1 y Fotos 2, ▶ lo pone y, si ya está puesto, ⏸ lo pausa en todas las pantallas (ahora también el Logo). En «Acomodación» y «Marcador», ▶ los pone y ■ los quita. Desaparece el botón grande de debajo, que hacía lo mismo; queda la barra de por dónde va.",
      "El botón «Mesas» pasa a llamarse «Acomodación». Mientras está apagado dice «Se enciende en Tiempo real»; encendido, debajo siguen «Anterior» / «Siguiente» y «Terminar».",
    ],
  },
  {
    version: "115.3",
    cambios: [
      "Multimedia: el iPad y el móvil entran siempre como mando, sin preguntar (no pueden reproducir: las canciones y los vídeos se cargan en el ordenador).",
      "El ordenador pregunta al entrar «¿Qué hace este ordenador?»: AUDIO (la música, por los altavoces; solo uno), VÍDEO (abre la pantalla de la tele) o Solo mando. Audio y Vídeo pueden ir juntos, y lo elegido sale ya marcado la próxima vez.",
      "Arriba, junto al título, se ve siempre qué hace cada dispositivo: «Audio · Vídeo», «Audio», «Vídeo» o «Mando».",
    ],
  },
  {
    version: "115.2",
    cambios: [
      "El marcador se maneja solo desde Multimedia: en «Día del evento», abrir la «Acreditación» abre Multimedia en Vídeo (en el Mac, sola), donde está el botón «Marcador» para ponerlo en la tele. Si Multimedia ya estaba abierta, pasa sola a Vídeo sin cortar lo que suena.",
      "Con la acreditación abierta, «Marcador en Multimedia» lleva allí cuando haga falta (en el móvil, que no lo abre solo). Desaparece la ventana «Acreditación» aparte, que no estaba conectada con la tele.",
    ],
  },
  {
    version: "115.1",
    cambios: [
      "Marcador: las pastillas de las familias, pegadas a la esquina de la derecha, y los números «Ya están» y «Faltan», bastante más grandes.",
      "La ventana «Acreditación» ya no lleva la franja «Cambiar»: con relleno o sin él se elige en el mando de Multimedia, y la ventana sigue lo elegido en ese aparato.",
      "«Marcador» y «Mesas» con una pantalla abierta antes de publicar: el mando dice que la cierres y la vuelvas a abrir, en vez de no hacer nada o de decir que le faltan los nombres.",
    ],
  },
  {
    version: "115",
    cambios: [
      "Marcador de la entrada nuevo: a la izquierda, «Ya están» y «Faltan», cada uno en su recuadro; a la derecha, en tres columnas, una pastilla por familia (la de su QR), de la A a la Z. Al acreditarla se pone verde; si falta alguien de la familia, lleva el borde verde y la cuenta («1/4»). Sin iconos y sin ninguna referencia a los pagos.",
      "Con relleno o sin relleno, a elegir: en la ventana «Acreditación», con «Cambiar» arriba (lo recuerda cada aparato); en las pantallas, desde el mando.",
      "Multimedia → Vídeo, botón nuevo «Marcador»: lo pone en la pantalla que se elija (1, 2, 3…) y las demás quedan con el Logo. «Ninguna» lo quita, y se quita solo al marcar «Cóctel» en Tiempo real. La pantalla que se abre después aprende de las demás en cuál va.",
      "Permiso nuevo «Poner el marcador de la entrada en la pantalla» (Permisos → El día del evento): con él, un colaborador ve en Multimedia solo «Marcador». Ni el permiso Multimedia lo da; el anfitrión, siempre.",
    ],
  },
  {
    version: "114.1",
    cambios: [
      "Permiso nuevo «Llamar a las mesas en la pantalla» (Permisos → El día del evento), pensado para el capitán de acomodadores: en Multimedia ve solo el botón «Mesas», con Anterior, Siguiente y Terminar; ni Audio, ni los vídeos, ni el sonido.",
      "«Mesas» se enciende cuando se marca «Acomodación» en Tiempo real; hasta entonces sale apagado y dice cuándo se enciende. Vale para todos los colaboradores; el anfitrión lo puede usar siempre. Para probarlo antes del día, Modo Pruebas (y el permiso «Entrar en Modo Pruebas»).",
    ],
  },
  {
    version: "114",
    cambios: [
      "Multimedia → Vídeo, botón nuevo «Mesas»: llama a las mesas en las pantallas, una diapositiva por mesa, en el mismo orden que la lista para acomodadores «Por mesas» (el turno del Plano) y, al final, el EQUIPO.",
      "Cada diapositiva: «MESA», el número en el círculo dorado de la tarjeta QR, la mesa con sus sillas («7/9») y las familias, el apellido en negrita con sus dos puntos y los nombres en letra normal. Si no caben, la letra baja hasta que caben, cada familia en su línea.",
      "En el mando: «Mesa 9 · 1 de 13», Anterior / Siguiente y «Terminar», que vuelve al Logo. Todas las pantallas cambian a la vez; si sonaba un vídeo, se calla.",
      "Las pantallas tienen que estar abiertas con la cuenta del anfitrión: los nombres son suyos. Si una no lo está, el mando lo dice.",
    ],
  },
  {
    version: "113.3",
    cambios: [
      "La pantalla del vídeo no enseña el aviso rojo de versión nueva: abierta antes de publicar, seguía con la vieja sin decir nada (por eso el botón no cambiaba al pausar). Ahora cada pantalla le dice al mando su versión, y el mando avisa el primero: «La pantalla 1 tiene una versión anterior: ciérrala y vuelve a abrirla».",
    ],
  },
  {
    version: "113.2",
    cambios: [
      "Multimedia → Vídeo, con las piezas de Audio. Debajo de los tres botones, una línea dice qué se ve y cómo: «Fotos 1 · En marcha», «En pausa» o «Logo, en bucle», con el tiempo (1:12 / 3:40) y la barra de avance.",
      "El botón dorado de Audio: pausa el vídeo en todas las pantallas; al reanudar, todas siguen desde el mismo punto y a la vez. El Logo no se pausa (lo dice).",
      "En «Sonido del vídeo», el volumen como en Audio: silenciar, la barra y − / + con el porcentaje (manteniendo pulsado sigue). Es el de la pantalla que suena; con «Ninguna», apagado. El tope es el volumen del propio ordenador: déjalo alto.",
    ],
  },
  {
    version: "113.1",
    cambios: [
      "La pantalla del vídeo, antes de «Pantalla completa»: el recuadro con el número es casi opaco. Tapa el centro del logo, y sus letras se mezclaban con los números 1-4 y con el texto (visto en tu captura).",
      "La dirección de la pantalla ya no lleva «=1» («?pantalla»): con «PANTALLA 2» en ella, parecía otro número. Las ya abiertas siguen funcionando.",
    ],
  },
  {
    version: "113",
    cambios: [
      "Multimedia → Vídeo con varias pantallas: un solo mando maneja todos los ordenadores que tengan «Abrir la pantalla», cada uno con su login. Al poner un vídeo, todas arrancan a la vez.",
      "Cada pantalla lleva su número (1, 2, 3, 4), que se elige en ese ordenador antes de «Pantalla completa» y se queda guardado. La primera vez propone el siguiente libre; si dos tienen el mismo, lo avisa.",
      "En el mando: «En pantalla: Fotos 1 · 3 pantallas», y si a alguna le falta un vídeo, cuál («Falta «Fotos 2» en la pantalla 3»); se pone en las demás.",
      "«Sonido del vídeo»: por defecto, «Ninguna», todas en silencio. Tocas el número de una y solo suena esa. El Logo, siempre en silencio. Una pantalla sale apagada hasta que alguien la toca una vez (por ejemplo, «Pantalla completa»): sin ese toque, el navegador no deja sonar.",
      "Cada ordenador necesita los vídeos cargados en él (Multimedia → Vídeo → Vídeos de este ordenador).",
    ],
  },
  {
    version: "112.7",
    cambios: [
      "Equipo → «Acomodador»: el mismo teléfono del Formulario al final de cada fila; un toque y llama. Tú lo ves siempre en tu inicio; un colaborador, solo si le marcas en Permisos «Llamar a los acomodadores» (en «El día del evento»).",
      "Los teléfonos son privados: la base solo se los da a quien tiene ese permiso. No sale en la fila de quien mira ni en quien no tiene teléfono en su ficha.",
    ],
  },
  {
    version: "112.6",
    cambios: [
      "«ORDEN ACOMODACIÓN» (la lista por mesas), con el boceto que aprobaste: dentro del recuadro verde, junto al número, la mesa con todas sus sillas y «los de aquí / sitios». La mesa 9 con 7 en la lista y 2 del EQUIPO dice 7/9 arriba y 2/9 en el EQUIPO; una mesa de 9 donde aquí se sientan 2 dice 2/9 con sus 9 sillas.",
      "Todas las mesas llevan su dibujo: con una sola familia, la fila se agranda para que quepa.",
      "Los que cenan sin sitio propio (los Muñoz) no salen en ninguna de las dos listas: a esa hora no estarán, solo vienen a bailar.",
    ],
  },
  {
    version: "112.5",
    cambios: [
      "«Lista para acomodadores» por mesas: el encabezado de la hoja dice «ORDEN ACOMODACIÓN» (a petición tuya). La de por apellido sigue con su título.",
    ],
  },
  {
    version: "112.4",
    cambios: [
      "«Lista para acomodadores» por mesas: el fondo de cada mesa se pinta de una pieza. Visto en tu captura: pintado fila a fila, entre una familia y la siguiente asomaba una raya fina.",
    ],
  },
  {
    version: "112.3",
    cambios: [
      "«Lista para acomodadores» con el mismo toque cálido que la de alergias (a petición tuya): los fondos alternos y la columna de cuántos son, en champán muy suave en vez de gris. En blanco y negro salen como grises muy claros.",
    ],
  },
  {
    version: "112.2",
    cambios: [
      "Lista de alergias / intolerancias con un toque más cálido (a petición tuya): una fila sí y otra no, en el champán de la paleta, muy pastel, en vez del rosa de aviso.",
    ],
  },
  {
    version: "112.1",
    cambios: [
      "Lista de alergias / intolerancias (Imprimir de la Lista): la mesa pasa a ser la primera columna, con el número en blanco y negrita sobre un recuadro oscuro, como en la lista para acomodadores (a petición tuya). Al imprimir, el recuadro sale también en el papel.",
      "El CSV de alergias, en el mismo orden: Mesa, Invitado, Alergia.",
    ],
  },
  {
    version: "112",
    cambios: [
      "«Lista para acomodadores» por mesas, con el boceto A que elegiste: el número de cada mesa sale una sola vez, grande, en un recuadro oscuro tan alto como todas sus familias, y una raya separa una mesa de la siguiente.",
      "Sin mesa, el «NO» en rojo también sale una sola vez. La lista por apellido sigue como estaba: el número en cada fila.",
    ],
  },
  {
    version: "111.9",
    cambios: [
      "«Lista para acomodadores»: el número de mesa va en color invertido, en blanco y en negrita sobre un recuadro oscuro (a petición tuya: con la misma letra que la cantidad se confundían). Cuántos son sigue igual, en tinta normal.",
    ],
  },
  {
    version: "111.8",
    cambios: [
      "«Lista para acomodadores»: nada partido entre dos hojas (a petición tuya: la mesa 11 y el equipo salían en dos). Por mesas, si las familias de una mesa no caben en lo que queda de hoja, pasan todas juntas a la siguiente.",
      "El EQUIPO, igual, en las dos listas: su título con todas sus familias en la misma hoja.",
    ],
  },
  {
    version: "111.7",
    cambios: [
      "«Orden para sentar», en el Plano de mesas (Acomodación): con el botón puesto, toca las mesas en el orden en que se sientan, por ejemplo las más lejanas primero. Cada una enseña su turno en una pastilla en la esquina (1.º, 2.º…), sin tapar su número; tocarla otra vez se lo quita, y la X lo borra todo.",
      "«Lista para acomodadores» (en el Imprimir de la Lista) pregunta el orden: «Por mesas», en ese turno, para que el capitán llame mesa a mesa, o «Por apellido», de la A a la Z, como antes. En las dos, la mesa es la primera columna; por mesas, cada mesa va en su tono para ver sus familias juntas.",
      "El EQUIPO sigue al final, también en ese orden. Las mesas sin turno van detrás, por su número; las familias sin mesa, al final con su «NO» en rojo.",
      "Necesita el SQL v111.7.",
    ],
  },
  {
    version: "111.6",
    cambios: [
      "Modo Pruebas con otras personas (a petición tuya: con él activo, nadie del equipo podía entrar). En Permisos hay un grupo nuevo, «Modo Pruebas», con la casilla «Entrar en Modo Pruebas».",
      "Quien la tenga entra mientras dure la prueba, con el letrero rojo arriba, y puede hacer lo que le dejan sus permisos de siempre. Los demás siguen viendo «Modo pruebas», sin tocar nada: su trabajo real queda a salvo.",
      "Activar y desactivar sigue siendo solo tuyo. Al desactivar, todo vuelve atrás, también lo que hayan hecho los probadores, y la casilla si la marcaste con la prueba ya activa. Los emails, mientras tanto, solo te llegan a ti.",
      "Necesita el SQL v111.6.",
    ],
  },
  {
    version: "111.5",
    cambios: [
      "Tiempo real (a petición tuya): al marcar el paso que va después de la Recepción (por ejemplo, Cóctel), si queda alguien sin acreditar sale arriba un aviso rojo: «Faltan por entrar · 3», con una línea por familia y sus nombres. Son los mismos que «Faltan» en el marcador de la entrada.",
      "Cada familia lleva «Acreditar», que abre lo mismo que en la entrada: «¿Vienen todos?» y, con «No», eliges quiénes. Para cuando veas que sí están en el local y fue un despiste del acomodador. El marcador y la Lista se ponen al día al momento.",
      "El aviso se queda hasta que no falte nadie o hasta que pulses «Entendido». Solo lo ves tú.",
    ],
  },
  {
    version: "111.4",
    cambios: [
      "Fotos de la fiesta (idea tuya): quien no escaneó el QR de su mesa en el evento puede confirmar su móvil con el QR de su invitación. En la tarjeta de fotos del tablón: «¿Sin la tarjeta de la mesa? Usa el QR de tu invitación» y el botón «Usar mi invitación».",
      "Como la invitación suele estar en el mismo móvil, se elige su imagen (o una captura del email) o se le hace una foto; la app lee el QR de la imagen.",
      "Solo vale si es la invitación de SU familia, con su año, y si consta acreditado en la entrada (tu condición: quien no fue no se acreditó). Si no consta: «No consta que llegaras al evento. Pregúntale a tu colaborador.» La de otra familia cuenta como fallo (5 en 15 minutos bloquean).",
      "El QR de la mesa sigue igual. Necesita el SQL v111.4.",
    ],
  },
  {
    version: "111.3",
    cambios: [
      "Lector de QR de la entrada (a petición tuya: faltaba notar la lectura). Al leer un QR que vale suena un bip como el de la caja del súper y el recuadro de la cámara destella en verde.",
      "Si no vale (no es una invitación, ya están acreditados, las llegadas están cerradas o nadie está en regla): dos bips graves y destello rojo, para notarlo sin mirar.",
      "El bip suena aunque el móvil esté en silencio. En Android, además, vibra: una vez si vale, dos si no. En el iPhone no puede vibrar: Apple solo deja vibrar a una página cuando el dedo toca un botón, y leer un QR no es un toque.",
    ],
  },
  {
    version: "111.2",
    cambios: [
      "Email del álbum en tandas (a petición tuya): como mucho 60 al día, para dejar sitio a los demás emails, y sin partir familias. Si una familia no cabe entera, pasa entera al día siguiente.",
      "Pulsas «Enviar» una vez: la primera tanda sale en ese momento y las demás salen solas, una por día, a las 10:00. La pregunta de antes dice cuántos salen ahora y cuántos cada día.",
      "La fila lo cuenta: «Programados 56: el siguiente, mañana a las 10:00». Los que esperan no se vuelven a mandar. Con el álbum cerrado no sale ninguno; salen cuando lo abras.",
      "Con el Modo Pruebas no sale ninguna tanda: solo el uno de prueba, a ti.",
      "Necesita el SQL v111.2 (pone en marcha el reloj de la base de datos, gratis en Supabase).",
    ],
  },
  {
    version: "111.1",
    cambios: [
      "Álbum del evento (paso 2). En Día del evento, «Email del álbum · 40 de 113»: cuántos lo tienen ya. «Enviar» pregunta antes y manda uno a cada persona con email, con su propio enlace (el único con el que se ve el álbum). Solo con el álbum abierto.",
      "El límite gratis es de 100 emails al día: sale hasta donde quepa y lo dice; a los demás, pulsando «Enviar» otro día. Al que no le llegó (rebotó o pasó el límite) se le vuelve a enviar con el mismo botón.",
      "El texto se cambia en Plantillas de email → «Álbum del evento». El asunto («Álbum del evento — …») y el botón «Ver el álbum» los pone la app. En «Emails enviados», tipo «Álbum».",
      "Con el Modo Pruebas, sale uno solo, a tu email, para verlo.",
      "Necesita el SQL v111.1.",
    ],
  },
  {
    version: "111",
    cambios: [
      "Álbum del evento (paso 1). En Día del evento, debajo de «Descargar»: «Elegidas». Se eligen las fotos fuera de la app, como siempre, y se arrastran ahí las del ZIP (o se escogen con «Elegir»). La app las reconoce por el nombre que les dio el ZIP: no hay que cambiárselo.",
      "No se vuelven a subir: solo dos copias pequeñas de cada una (el almacén gratis no da para dos copias). Si alguna de las que ya estaban no viene, pregunta si se quita.",
      "«Álbum · cerrado / abierto»: abrirlo pregunta antes. Abierto, lo ve en su tablón SOLO quien tiene email y entra con su enlace personal: arriba las fotos de familia, debajo los momentos. Ninguna dice de quién es.",
      "Al tocar una, se ve en grande («12 de 52»), con flechas para pasar y «Descargar» (la original; en el móvil, con «Guardar imagen»).",
      "Necesita el SQL v111. El email del álbum, en el paso 2.",
    ],
  },
  {
    version: "110.9",
    cambios: [
      "Acomodación: al soltar una familia en una mesa llena, pregunta «¿Cenan en los sitios de otros de la mesa?». Con «Sí», se sienta ahí sin ocupar sitio: es la familia que llega tarde y cena en los sitios de los anfitriones mientras bailan.",
      "Se ve con un reloj en la familia y, en la mesa, «10/10 +2». Su invitación lleva esa mesa y no llevan tarjeta de acomodación (esos sitios ya tienen las suyas). Llevada a otra mesa con sitio, o a «Sin mesa», recupera el suyo.",
      "Necesita el SQL v110.9.",
    ],
  },
  {
    version: "110.8",
    cambios: [
      "Invitaciones: al abrir una familia, junto al porqué de un email que falló, el botón «Solo a este». Abre la vista previa de siempre con solo ese email; los demás de la familia no reciben otra.",
      "Sale con el email ya corregido (sin reenviar) o si no salió por el límite de 100 al día. Si rebotó, primero se corrige el email y entonces aparece.",
    ],
  },
  {
    version: "110.7",
    cambios: [
      "Arreglado: al corregir un email, la familia se ponía verde (como si hubiera llegado) aunque no se hubiera reenviado. Solo se miraban los emails a los que ya se había enviado; el corregido, sin ninguna, no contaba.",
      "Ahora un email de la familia al que aún no ha salido la invitación cuenta como no llegado: «Sin reenviar» si era el único, «1 falló» si a los demás sí les llegó, y al abrirla lo dice junto a ese email. La familia sale en rojo (Falló) y, si no le llegó a nadie, vuelve a Faltan.",
      "La lista de emails traía solo los 200 últimos: con los reenvíos, las invitaciones antiguas se habrían quedado fuera. Ahora trae todas las invitaciones (SQL v110.7).",
    ],
  },
  {
    version: "110.6",
    cambios: [
      "Invitaciones: arriba, junto a Faltan y Enviadas, los tres colores de las pastillas con su cifra: Llegó (verde), Sin saber (dorado) y Falló (rojo: rebotó, no salió o falló a alguno). Tocar uno deja solo esas familias; otra vez, todas.",
      "Así la roja «1 falló» ya no se pierde entre las verdes.",
    ],
  },
  {
    version: "110.5",
    cambios: [
      "Invitaciones: las cifras de arriba (Faltan, Enviadas, Sin email, No listas) son ahora botones. Tocar una abre «Enviar» con solo esas familias, sin bajar a buscarlas; otra vez, o su X, todas.",
      "Cada familia dice el porqué: «Rebotó» (el email está mal: corrígelo y reenvíala), «No salió» (pasado el límite de 100 al día: reenvíala mañana), «1 falló» (a cuál, al abrirla), «Enviada» (aún sin saber) o «Llegó». Rojo, dorado y verde.",
      "Datos de colaboradores: los colaboradores van plegados, como «Emails enviados»; un apartado abierto a la vez.",
    ],
  },
  {
    version: "110.4",
    cambios: [
      "¿Llegó el email?, en tres colores: verde llegó, dorado aún sin saber, rojo no llegó. En «Emails enviados» y en las familias de Invitaciones (si falló a alguno de la familia, también rojo).",
      "«Emails enviados»: al lado del tipo, tres cifras con su color. Tocar una deja solo esos; otra vez, todos. Se combina con el tipo: «Invitación» + rojo = las invitaciones que no llegaron.",
      "Para que quepa en una línea en el móvil, el tipo (Todos, Asignados, Datos, Invitación) va ahora en un desplegable.",
    ],
  },
  {
    version: "110.3",
    cambios: [
      "Lo comprobado hoy: Resend aceptó las 113 invitaciones (ninguna se quedó fuera por el límite). Para saber si llegaron o rebotaron, la llave de Resend tiene que ser «Full access»: la de ahora solo deja enviar.",
      "Ese aviso solo salía en «Emails enviados»; ahora también en Invitaciones → Enviar, para que no parezca que todo llegó.",
    ],
  },
  {
    version: "110.2",
    cambios: [
      "Arreglado: no salía ninguna familia en rojo aunque Resend avisó del límite. La base guardaba la respuesta de Resend a cada envío (las 113 invitaciones de hoy la tenían), pero la forma de leerla fallaba en silencio: no se leyó ninguna. Pasaba también antes: la marca de «aceptado» de «Emails enviados» se quedaba siempre sin confirmar.",
      "Ahora la base lee esa respuesta directamente. Necesita el SQL de la versión 110.2; después, al abrir Invitaciones, en un par de minutos se ve qué llegó y qué no.",
    ],
  },
  {
    version: "110.1",
    cambios: [
      "Invitaciones: al tocar una familia en rojo o en dorado, debajo de sus emails dice por qué no llegó a cada uno: «Resend lo rechazó (por ejemplo, pasado el límite de 100 al día)» → reenviarla otro día; o «rebotó» → la dirección está mal, corregirla y reenviarla. En el móvil, el texto de la marca no salía al tocarla.",
    ],
  },
  {
    version: "110",
    cambios: [
      "¿Llegó el email? (lo pediste: «quiero una comprobación de que el email llegó»). Hasta ahora la app solo sabía si Resend lo había aceptado, no si llegaba: una dirección mal escrita salía igual con ✓. Ahora la base le pregunta a Resend cómo acabó cada envío.",
      "En «Emails enviados» (Colaboradores → Datos Colab.), como en WhatsApp: ✓ salió, ✓✓ llegó, ✗ rebotó (la dirección está mal o no existe); el reloj, retrasado (buzón lleno, por ejemplo). Tocando la marca, lo dice entero.",
      "En Invitaciones, cada familia enviada dice «Llegó»; en rojo, «No llegó» si no le llegó a ninguno de sus emails, y en dorado si falló alguno. Tocando la familia, la marca sale junto al email que falló. Cuenta la última enviada a cada email.",
      "El límite de Resend gratis: 100 emails al día, y se vuelve a empezar a medianoche. Lo que pasa de ahí, Resend lo rechaza y no lo reintenta; la app lo daba por enviado. Ahora esas familias salen en «No llegó» y vuelven a «Faltan», así que «Enviar a…» se las vuelve a mandar solo a ellas.",
      "«Llegó» es que el correo de esa persona la aceptó: puede estar en spam, y si la ha leído no se sabe. Se pregunta mientras una de esas dos ventanas está abierta (cada minuto) y vale también para lo enviado estos días.",
      "Necesita el SQL de la versión 110. Si la llave de Resend solo deja enviar, la ventana lo dice: habría que crear otra «Full access» en Resend.",
    ],
  },
  {
    version: "109.6",
    cambios: [
      "El apellido de la familia en la invitación (lo viste: «es Gatell y la app la envía como Fernández»). Se tomaba el de la primera persona de la familia en la Lista, que va por orden alfabético: una Fernández iba delante de los Gatell, y a veces incluso alguien que no viene. Ahora es el de la primera persona que nombra la invitación.",
      "Ese orden lo eliges tú con las flechas de Invitaciones: quien pongas primero da el apellido («Gatell: Jordi, Rosa y Nil»). Lo mismo en la lista de acomodadores y en «De dónde venimos» del tablón.",
      "«De dónde venimos» lo monta la base: necesita el SQL de la versión 109.6. La invitación ya funciona sin él.",
    ],
  },
  {
    version: "109.5",
    cambios: [
      "Lo escrito ya no se pierde al cerrar (lo contaste: «lo cambié en el móvil, cerré y no cambió»). Los textos se guardaban al salir del campo; en el móvil, tocar la X de la ventana no saca del campo, así que se cerraba sin guardar. Ahora se guarda también al cerrar, al plegar y al cambiar de app.",
      "Pasaba en varios sitios, todos arreglados: las plantillas de email (invitación incluida), los mensajes de WhatsApp, el aviso de pago y la nota de privacidad; Novedades (título, texto, «De dónde venimos» y el enlace del grupo); las preguntas de la encuesta; Gastos (importe y concepto); y los campos de la Lista y los emails de Invitaciones y del Equipo.",
      "Sin SQL. Una prueba vigila que ningún campo nuevo que guarde al salir se quede sin guardar al cerrar.",
    ],
  },
  {
    version: "109.4",
    cambios: [
      "Los textos de los emails respetan el Intro (lo pediste: «quiero que todos los textos editables sí tengan salto con Intro», como Novedades). Antes, al ser HTML, un Intro era un espacio más y todo salía seguido: hacía falta escribir <br>. Ahora cada Intro es un salto de línea, y dos dejan una línea en blanco.",
      "Vale para la invitación a la familia (en su vista previa y en el email) y para los tres avisos automáticos: al colaborador, datos completos y pagos completos. Los <br> que ya tengas escritos se quedan como están: no salen dobles.",
      "Los tres avisos automáticos los monta la base: necesitan el SQL de la versión 109.4. La invitación ya funciona sin él.",
    ],
  },
  {
    version: "109.3",
    cambios: [
      "Acomodación: «Imprimir» pasa a la fila de botones, justo antes de la ruedita. Junto a «Acomodación terminada», en el móvil caía a una línea propia; ahora son ocho iconos en una sola fila.",
      "En el Mac, con ocho botones no cabían en la misma línea que «Acomodación terminada»: tres rótulos se acortan (si no cabe, se abrevia): «Asignar» (antes «Auto-asignar»), «Vaciar» (antes «Vaciar mesas») y «Añadir» (antes «Añadir mesa»). Al pasar el ratón por encima siguen diciendo el nombre entero.",
    ],
  },
  {
    version: "109.2",
    cambios: [
      "«Día del evento» tiene una fila nueva, «Tiempo real», justo debajo de Acreditación: dice cuántos pasos llevan ya su hora («3 de 8») y «Abrir» abre una ventana con solo el Cronograma, ya marcando, sin las duraciones ni el resto de ajustes. Lo marcado es lo mismo que en la ventana del Cronograma. En el móvil va a la barra de ventanas, para dejarla abierta toda la noche.",
      "Lo de imprimir se ha ido a Acomodación, porque se prepara antes del día: un botón «Imprimir», con su impresora, pegado a «Acomodación terminada», que es lo que lo desbloquea. Al tocarlo, Tarjetas QR, Tarjetas de acomodación y Sobres de matrimonios, cada una con su vista previa, como antes.",
    ],
  },
  {
    version: "109.1",
    cambios: [
      "«Tiempo real» con límites, para que el registro sea fiable (lo pediste al ver Acomodación marcada antes que Acreditación y Cóctel sin marcar). Los pasos se marcan en orden: solo se puede tocar el siguiente; los de después, apagados. Si un paso no se hizo, se marca justo antes del siguiente.",
      "Para corregir, solo se quita la última marca (pregunta antes), como un deshacer hacia atrás. Y nunca una hora anterior a la del paso de antes: si el reloj de un móvil va atrasado, lo dice y no marca.",
      "La base lo frena también: si dos personas marcan a la vez, vale la primera y la otra ve al momento lo que hay. Solo se marca el día del evento, hasta las 12 del día siguiente (hora de Canarias), o con el Modo Pruebas puesto; fuera de eso, los círculos quietos y lo dice.",
      "Necesita el SQL de la versión 109.1: hasta subirlo, al marcar avisa de que falta.",
    ],
  },
  {
    version: "109",
    cambios: [
      "«Tiempo real» en el Cronograma (tu idea, con el boceto aprobado): un botón en su cabecera. Con él puesto, el círculo de cada paso se toca cuando ese paso empieza de verdad y apunta la hora del móvil, sin preguntar. Tocar uno ya marcado pregunta «¿Quitar la hora real?».",
      "A la derecha de cada paso marcado, la hora real y cuánto se ha retrasado (en rojo) o adelantado. Bajo la sombra verde (lo estimado), una línea dorada con lo que duró de verdad, que se sabe al marcar el paso siguiente. Al final, «Fin real», para saber lo que duró el último.",
      "Lo puedes marcar tú y los colaboradores a los que des el permiso nuevo «Marcar tiempos reales» (Permisos → El día del evento); ellos, en su Cronograma. Cada marca guarda solo su paso: dos móviles a la vez no se pisan. Lo marcado con el Modo Pruebas puesto se borra al salir de él.",
      "Necesita el SQL de la versión 109: hasta subirlo, al marcar avisa de que falta.",
    ],
  },
  {
    version: "108.5",
    cambios: [
      "Cronograma: el icono de «Acreditación» es ahora un móvil en la mano con un QR en la pantalla, con sus tres recuadros y su cuadrito sólido dentro, como los de verdad. El de antes no parecía un QR.",
    ],
  },
  {
    version: "108.4",
    cambios: [
      "Cronograma: «Despedida» lleva una mano fina, abierta y algo inclinada, diciendo adiós, con sus rayitas de movimiento y un corazón pequeño, como la de tu programa. Sustituye a la mano gruesa de antes.",
    ],
  },
  {
    version: "108.3",
    cambios: [
      "Cronograma: «Acreditación» lleva ahora un QR (se acredita con el de la invitación) en vez de una puerta; la puerta queda para pasos como «Llegada» o «Recepción».",
      "«Acomodación», una silla de respaldo ovalado como la de tu programa, en vez del sillón.",
    ],
  },
  {
    version: "108.2",
    cambios: [
      "Cronograma: el icono de «Picoteo Cena» (y de cualquier paso de cena o comida) es ahora el de tu programa: tenedor, plato en el centro y cuchillo, en vez de los cubiertos cruzados. Los iconos tienen todos el mismo hueco, así que los nombres siguen empezando a la misma altura.",
    ],
  },
  {
    version: "108.1",
    cambios: [
      "El Cronograma, en vertical (tu idea, con el boceto aprobado): cada paso con su hora a la izquierda y lo que dura debajo, su número en el círculo de la encuesta unido por la línea dorada, su icono y su nombre. Debajo, una sombra verde de lo que dura, a escala con el paso más largo (Baile ocupa todo el ancho). Al final de la línea, el fin estimado.",
      "Los iconos salen solos del nombre del paso (cubiertos para «Picoteo Cena», nota musical para «Baile»…); si un nombre no encaja con ninguno, unos destellos.",
      "Sustituye a la imagen horizontal en la ventana Cronograma (también al imprimir: una columna centrada) y en lo que ven los colaboradores y el DJ. La cuadrícula de Multimedia no cambia. Las duraciones se escriben igual en todas partes: «25 min», «1 h 30».",
    ],
  },
  {
    version: "108",
    cambios: [
      "«Tu opinión del evento», como en el boceto aprobado: arriba, «El programa», los pasos del Cronograma en su orden (números en círculo y una línea dorada). Tocar un paso abre sus 5 estrellas (uno abierto cada vez); los puntuados enseñan sus estrellas en pequeño, los demás «Puntuar».",
      "Debajo, «Y además»: Fotos de aniversario, las dos de Sí / No, «El evento en general» (la única obligatoria) y el comentario. Las antiguas Cóctel, Bienvenida, Recepción, Cena, Postre y Baile ya no están: ahora son los pasos.",
      "Los pasos salen solos del Cronograma: si cambias un nombre allí, cambia en la encuesta (lo opinado con el nombre viejo deja de contar, así que mejor tenerlo cerrado antes de abrirla). En Opiniones salen primero, con su media.",
    ],
  },
  {
    version: "107.4",
    cambios: [
      "Una sola hora de fin, estimada: el inicio del Cronograma más los minutos de todos sus bloques. Se ve en Cronograma, en la misma línea que «Inicio» («Fin estimado 00:30»), y es la que se apunta en «Añadir a mi calendario» (antes ponía 23:45, una hora escrita aparte que no se veía en ningún sitio). Para acabar a las 00:00, basta con quitar minutos a algún bloque.",
    ],
  },
  {
    version: "107.3",
    cambios: [
      "«Tu opinión del evento»: justo bajo el título, un aviso rojo que no se mueve al desplazarse, en dos líneas: «ES ANÓNIMA: ni tu colaborador, ni el anfitrión, ni familia o amigos verán tus respuestas.» Sustituye a la frase gris que había arriba (la de la tarjeta del tablón se queda).",
    ],
  },
  {
    version: "107.2",
    cambios: [
      "Tablón, en el móvil: la imagen de una entrada ocupa toda la pantalla, de arriba abajo, sin márgenes; mientras está abierta, el tablón de detrás no se mueve. La X, arriba, te devuelve a él como estaba. En el ordenador sigue en una ventana de su medida.",
      "Arreglado lo que asomaba por arriba: la ventana bajaba 8 píxeles porque heredaba la separación entre las entradas de la FAQ, y por esa franja se veía el tablón. Ya no le pasa a ninguna ventana.",
    ],
  },
  {
    version: "107.1",
    cambios: [
      "Tablón (tras tu captura): la imagen de una entrada ya no se abre en una ventana del alto de la pantalla con dos franjas vacías arriba y abajo. La ventana mide lo que la imagen, que llega hasta el borde y sale algo más grande; la X, arriba como siempre.",
    ],
  },
  {
    version: "107",
    cambios: [
      "Novedades: cada entrada tiene una línea «Imagen» con «Añadir» (o «Cambiar») y el círculo rojo para quitarla. La imagen se reduce sola y se guarda donde la portada; tocando su miniatura se ve entera.",
      "Tablón: una entrada con imagen lleva el dibujo de una imagen en vez de la flecha, y al tocarla se abre la imagen entera a pantalla completa, con su X arriba para volver al tablón. Con imagen, el texto de esa entrada no se ve.",
      "Necesita el SQL de la versión 107; hasta entonces, «Añadir» sale apagado y lo dice.",
    ],
  },
  {
    version: "106.1",
    cambios: [
      "Equipo: en vez de dos botones, una sola franja como «Mostrar / Ocultar», en claro: «Colaborador / Acomodador», con la lista que se ve en negrita, y «Cambiar ⇄» del lado del pulgar; un toque pasa a la otra. Cuántos hay va en la cabecera de la tabla («3 acomodadores»).",
    ],
  },
  {
    version: "106",
    cambios: [
      "Equipo: arriba, dos botones, «Colaboradores» y «Acomodadores», con cuántos hay; se ve una lista u otra. Acomodadores son los confirmados con la función «Acomodador» en la Lista; el capitán (el responsable de ese papel) sale marcado «(capitán)». Quien es las dos cosas sale en las dos. Lo ven todos los colaboradores.",
    ],
  },
  {
    version: "105.3",
    cambios: [
      "Lista de invitados con el número rojo puesto: los iconos de WhatsApp, todos en una columna, al borde de la lista del lado del pulgar (a la derecha; con la mano izquierda, a la izquierda, delante del nombre). El día en que se mandó, pegado al icono.",
    ],
  },
  {
    version: "105.2",
    cambios: [
      "Lista de invitados: con el número rojo del tablón puesto, solo se ve la columna del nombre, con su WhatsApp: nada más hace falta para mandar el enlace. Al quitar el filtro vuelven tus columnas como las tenías en «Columnas». Al ponerlo se quitan los filtros de las demás columnas, para que no falte nadie por algo que no se ve.",
    ],
  },
  {
    version: "105.1",
    cambios: [
      "Lista de invitados, en el móvil: con un nombre largo, el WhatsApp del número rojo (y el circulito del tablón) se cortaba en el borde de la columna y casi no se podía tocar. Ahora el nombre se acorta con «…» y lo de detrás se ve siempre entero.",
    ],
  },
  {
    version: "105",
    cambios: [
      "El tablón, al momento: cuando tú o un colaborador guardan algo (abrir o cerrar las fotos, una novedad, un pago…), cada tablón abierto se pone al día en uno o dos segundos, sin esperar al minuto. Es un aviso sin datos («ha cambiado algo»); si alguna vez no llega, el tablón se pone al día al minuto, como antes.",
      "Lista de invitados: el número rojo de la cabecera («Aún no han entrado al tablón») se toca y deja solo a esos, como «Faltan». Se quita tocándolo otra vez o con su X.",
      "Con ese filtro puesto, en la fila de cada uno, en lugar del circulito rojo, el WhatsApp con su enlace personal ya escrito: lo mandas tú, una última vez. Queda apuntado el día («✓ 30 nov»). Quien entra, se pone en verde y sale del filtro.",
      "El texto se cambia en Datos del evento → «Recordatorio del tablón», junto a los otros de WhatsApp. Empieza por «Te escribe el ANFITRIÓN…» y no habla del chat con el colaborador.",
    ],
  },
  {
    version: "104.1",
    cambios: [
      "Para probar las opiniones sin dejar rastro: las que se den con el Modo Pruebas puesto quedan marcadas como prueba y se borran solas al salir de él (y las fotos se cierran, como todo Día del evento). Las de verdad no se tocan nunca. En Día del evento → «Opiniones», con el Modo Pruebas puesto, lo dice.",
    ],
  },
  {
    version: "104",
    cambios: [
      "«Tu opinión del evento», en el tablón: sale con las fotos de la fiesta y es anónima. Una ventana a pantalla entera con estrellas (de 1 a 5) o Sí / No por pregunta y un comentario de 500 caracteres; «Guardar» y «Cancelar». Solo «El evento en general» es obligatoria, y se puede cambiar desde el mismo móvil mientras esté abierta.",
      "Anónima de verdad: la base guarda cada opinión sin nombre ni hora, y aparte, sin unirla a ninguna, una marca de quién ya opinó, para que nadie opine dos veces.",
      "Día del evento: las fotos y las opiniones se abren y se cierran juntas, y ahora con fecha de cierre («Se cierran solas el…»): pasado ese día, se cierran solas. Vacía, como antes, hasta cerrarlas a mano.",
      "Día del evento → «Opiniones»: cuántos han opinado de los que entraron al tablón, los que nunca entraron y los que no tienen tablón; la media de cada pregunta, los Sí y los No y los comentarios, sin nombres. Con las fotos cerradas, «Publicar en el tablón» enseña a todos la participación y la opinión general.",
      "Las preguntas las cambias tú: Datos del evento → «Encuesta del evento», junto a los textos de email y WhatsApp.",
    ],
  },
  {
    version: "103.5",
    cambios: [
      "En el tablón, la fecha de publicación de cada noticia va debajo de su etiqueta «NOVEDADES» o «FAQ», corta («28 nov»): se ve sin abrirla. Dentro ya no se repite. «De dónde venimos» no lleva fecha (no se publica un día concreto).",
    ],
  },
  {
    version: "103.4",
    cambios: [
      "La foto de boda que ya tienen, se puede cambiar: pagada la ficha, su colaborador ya no puede tocarla. En el Formulario (Lista → Formulario → buscar → Boda), tocándola sale en grande con «Cambiar foto»; la nueva se ve con «Nueva» y se sube al «Guardar». En Aniversarios, en grande, la original de Boda también tiene «Cambiar foto».",
      "La nueva va encima de la vieja, en el mismo archivo: no queda ningún resto. La de Aniversario montada con la vieja no cambia sola: hay que montarla de nuevo.",
    ],
  },
  {
    version: "103.3",
    cambios: [
      "La app, siempre en claro: con el Mac o el iPhone en modo oscuro, Safari (su «Adaptive Dark Mode», desde la 27.3) repintaba de negro las páginas claras; la Lista salía negra y la papelera en rosa. Ahora la app le dice que es solo clara, también en las ventanas aparte (Lista, Novedades…), y se ve como siempre.",
    ],
  },
  {
    version: "103.2",
    cambios: [
      "Todos los que invita el evento, registrados igual: el DJ también lleva el regalo de «Lo invita el evento» (se lo puso el SQL de esta versión), y sale pagado sin que nadie lo marque: regalo en la Lista y en su tablón, sello PAGADO en su invitación. La zona «DJ» queda para su papel (cascos, canciones, mesa, fuera del equipo); el dinero lo decide solo el regalo. Si se le quita, pagaría como cualquiera.",
      "Contabilidad: «Invitación del DJ: 1 adulto» es ya el mismo apunte que los demás (el primero); en la cuenta del local, una sola nota para todos: «(3 personas invitadas por el evento)».",
    ],
  },
  {
    version: "103.1",
    cambios: [
      "Tablón: a quien lo invita el evento, la guía muestra en «Recaudación» el regalo dorado (el de la Lista) en vez del visto, junto a «Pagado».",
    ],
  },
  {
    version: "103",
    cambios: [
      "«Lo invita el evento»: en la Lista, con «Editar», el regalo de la columna «Pagado». Pregunta si es para toda la familia (con «No», solo esa persona). Quedan pagados sin que nadie les cobre: la invitación sale con el sello PAGADO, y valen el QR, el tablón («Pagado», sin cifra) y la entrada. Antes tienen que estar sus datos (año y alergias), como al cobrar. Fuera de «Editar», el regalo dorado en vez del visto.",
      "Contabilidad: no están en «Entra» (no traen dinero). En «Sale → Local», cada familia en su propio apunte, «Invitación de Barrios: 2 adultos», como el del DJ; la cuenta del local lo aclara. El colaborador no puede quitarles el pago: se le dice que lo cambia el anfitrión.",
    ],
  },
  {
    version: "102.2",
    cambios: [
      "Multimedia, con dos ordenadores abiertos a la vez: los dos podían elegir «Este reproduce el sonido». Los dos obedecían al mando y le mandaban su estado, que se pisaba, y el mando se bloqueaba. Ahora solo puede sonar uno: el segundo lo dice («Ya suena otro ordenador») y deja elegir «Mando a distancia» o Vídeo. Si aun así coinciden, todos lo avisan en rojo.",
    ],
  },
  {
    version: "102.1",
    cambios: [
      "Canciones para bailar, «Exportar CSV» → «Pasar a Spotify»: copia cada canción una vez y abre aparte la página de TuneMyMusic que la pasa a Spotify. Allí se pega, se entra con la cuenta de Spotify y se crea la lista. La tiene también el DJ, con lo que esté viendo.",
      "Permisos, «El día del evento» → «Ver el cronograma»: quien lo tenga (el DJ) ve el cronograma del día en su inicio, aunque no esté visible para todos los colaboradores.",
    ],
  },
  {
    version: "102",
    cambios: [
      "Día del evento, sobres de los matrimonios y tarjetas de acomodación: la fecha del evento («11 diciembre 2026»), abajo del todo y en dorado. En el sobre, alineada como el nombre; en la tarjeta, centrada en cada cara, en la línea de la letra de la familia.",
      "Sale de la fecha del evento guardada en la app. Si está marcada como sin confirmar, no se imprime.",
    ],
  },
  {
    version: "101.9",
    cambios: [
      "Tablón, «Comprueba tus datos»: en una franja de otro tono, que dice que ahí hay algo plegado, con el rótulo dentro y, del lado del pulgar, «Mostrar» o «Ocultar» y su flecha (el modelo B del boceto). Toda la franja se toca.",
      "Queda como modelo de la app para lo plegado que esconde algo que hay que ver.",
    ],
  },
  {
    version: "101.8",
    cambios: [
      "Contabilidad, «Entra»: ya no sale la línea del DJ a 0 €. En «Entra» va el dinero que llega de verdad al administrador, y del DJ no llega nada. Su invitación sigue en «Sale», en su propio apunte, «Invitación del DJ». Las cifras no cambian.",
    ],
  },
  {
    version: "101.7",
    cambios: [
      "Tarjetas de acomodación y tarjetas QR, para el rotulista: en «Hoja», la nueva «Suelta». Cada tarjeta sale en su propio archivo, con la medida de siempre (8,56 × 10,8 cm la de plegar, 8,56 × 5,4 la de una cara; las QR, 10,5 × 29,7 abiertas) y sin marcas de corte: el borde es el corte. Llegan todas juntas en un .zip, numeradas en el orden de las mesas. Con vista previa, como siempre.",
      "«Descargar» se parte en dos: «PDF» y «PNG». El PNG, a calidad de imprenta (300 ppp) y con su medida dentro. Con A4 o A3, el PDF es el de siempre; el PNG, una imagen por hoja.",
      "Contabilidad, Cuenta del local: bajo «Adultos», «(El DJ lo invita el evento)», entre paréntesis y sin el 1, que confundía: ya está dentro de los adultos.",
    ],
  },
  {
    version: "101.6",
    cambios: [
      "Recuento del tablón en la Lista: el negro es quien NO PUEDE entrar, porque no tiene teléfono, tenga la edad que tenga; el rojo, quien puede y aún no ha entrado; el verde, quien ya entró. Los menores, que antes no contaban, cuentan como todos: con teléfono, rojo o verde; sin él, negro.",
      "El negro es fijo: depende de los datos de cada invitado, no de si entra o no.",
    ],
  },
  {
    version: "101.5",
    cambios: [
      "Lista de invitados, el recuento del tablón: un tercer circulito, negro, con quienes no tienen tablón porque no tienen teléfono (su enlace personal se manda por WhatsApp). El rojo cuenta ahora solo a quienes sí podrían entrar y aún no lo han hecho; el verde, a quienes ya entraron.",
      "Tras cada nombre, el mismo color: negro, «Sin tablón». Si alguien sin teléfono entra igualmente, sale en verde.",
    ],
  },
  {
    version: "101.4",
    cambios: [
      "Acomodación: «Vaciar mesas» deja de estar encima de «Sin mesa» y pasa a la fila de botones, junto a «Auto-asignar»: siete botones iguales, en una sola línea con «Acomodación terminada» (en el móvil, los siete iconos en una fila).",
      "Los siete, algo más estrechos (mismo alto y misma letra) para caber en una línea. En un móvil estrecho, si no cabe, se acorta el rótulo «Acomodación terminada», nunca su Sí/No.",
    ],
  },
  {
    version: "101.3",
    cambios: [
      "Acomodación, arriba en una sola línea: «Acomodación terminada» con su Sí/No pegado al rótulo (antes, con la ventana a pantalla entera, quedaba al otro extremo) y, al lado, los seis botones iguales. En el móvil, los botones van solo con su icono, los seis en una fila.",
      "Las mesas libres de cada tamaño del local, en la cabecera junto a Confirmados y Sin confirmar. Cómo va la prueba («PRUEBA · sin cambios»), al pie, junto a «Descartar» y «Aplicar a la Lista». La ventana se llama como en el menú: «Acomodación».",
      "«Canciones cerradas», en la Lista: su Sí/No, también pegado a su rótulo.",
    ],
  },
  {
    version: "101.2",
    cambios: [
      "Acomodación: botón «Del local» (con la ruedita), para poner cuántas mesas tiene el local de cada tamaño (por ejemplo, 4 de 11 y 10 de 9). Al pie dice cuántos comensales caben como mucho.",
      "Es el máximo: el «+» de una mesa no pasa del tamaño más grande, ni deja tener más mesas de un tamaño de las que hay; bajar sitios y mover mesas, siempre. «Añadir mesa» la crea del tamaño más grande que quede libre, y si no queda ninguna, lo dice. Cada mesa ocupa una del local, la más pequeña en que cabe (una de 10, una de 11).",
      "Debajo de los botones, cuántas quedan libres de cada tamaño («Libres de 11: 1 de 4»); en rojo, si faltan. Sin configurar, Acomodación sigue sin límites.",
    ],
  },
  {
    version: "101.1",
    cambios: [
      "Acomodación: botón «Van juntos», para familias que viajan juntas y deben sentarse juntas sin hacerlas una familia (la invitación, el pago y las fotos siguen siendo de cada una). En su ventanita se elige una familia «con» otra y «Juntar»; si la segunda ya tiene mesa, la primera se sienta con ella, en la prueba, y si no caben no se juntan y lo dice con la cifra. Cada grupo, en una línea con su X para separarlas.",
      "En las mesas, cada familia que va con otras lleva una cadena con el número de su grupo. Al mover una, va todo el grupo (todo o nada, también con mesas bloqueadas), y «Auto-asignar» las sienta juntas.",
    ],
  },
  {
    version: "101",
    cambios: [
      "Acomodación: cada mesa lleva bajo su número una casilla «Bloquear», para los invitados que sí o sí tienen que ir en esa mesa. Bloqueada, nadie sale de ella: ni moviéndolo (lo avisa), ni con su «Vaciar», ni con «Vaciar mesas», y no se puede quitar. Sus sitios libres sí se pueden llenar, a mano o con «Auto-asignar». Se guarda al momento, como los sitios, y va en las memorias.",
    ],
  },
  {
    version: "100.3",
    cambios: ["Entrada al tablón: bajo el título «Hola…», 20 puntos en vez de 64 (la opción B). Entre el texto, el año y «Entrar» se quedan los 32."],
  },
  {
    version: "100.2",
    cambios: ["Entrada al tablón: entre el texto, el año y «Entrar», tres huecos iguales (32 puntos), y bajo el título «Hola…», el doble (64)."],
  },
  {
    version: "100.1",
    cambios: ["Entrada al tablón: todavía más aire entre el texto, el desplegable del año y el botón «Entrar» (de 20 a 32 puntos)."],
  },
  {
    version: "100",
    cambios: [
      "Entrada al tablón con el enlace personal: más aire entre «Para entrar, elige tu año de nacimiento.», el desplegable del año y el botón «Entrar».",
    ],
  },
  {
    version: "99.9",
    cambios: [
      "Tablón, «De dónde venimos»: tocando una zona, se abre debajo quién viene de ella, una línea por familia como en la invitación («Abreu: Luis y Ana»), por orden alfabético. Una zona abierta a la vez, en dorado. Solo nombres y apellidos: nada más de la ficha. La vista previa de Novedades lo enseña igual.",
      "Nota de privacidad: en «Quién lo ve» se añade que entre los invitados solo se ven los nombres, los apellidos y la zona de quienes vienen.",
    ],
  },
  {
    version: "99.8",
    cambios: [
      "Tarjetas de acomodación: nuevo desplegable «Formato», junto a «Hoja» y «Cortar con». «Para plegar», como hasta ahora: dos caras que se doblan y quedan de pie. «Una cara»: cada tarjeta, plana y del tamaño de una tarjeta bancaria, sin doblez; caben 10 por A4 y 21 por A3. Vale para los cuatro acabados y también para la hoja de muestra.",
    ],
  },
  {
    version: "99.7",
    cambios: [
      "Tarjetas de acomodación: un cuarto acabado para elegir, «Marco fino, número grande». Sin círculo: «MESA» y el número grande a la derecha, separados del nombre por una línea dorada. También sale en la hoja de muestra, con el número 4.",
    ],
  },
  {
    version: "99.6",
    cambios: [
      "Tarjetas de acomodación: los marcos, con esquinas rectas. En los dos de doble marco, la línea gruesa es el doble de gruesa y hay el doble de aire entre la fina y la gruesa.",
      "Tarjetas de acomodación: el adorno de la esquina, más adentro, con las puntas de las hojas justo sobre la línea gruesa (en el marco fino, sobre su línea).",
      "Tarjetas de acomodación: el círculo del número, más pequeño (de 60 a 40 puntos de ancho), con el número a su escala.",
    ],
  },
  {
    version: "99.5",
    cambios: [
      "Revisión, «Fotos sin familia»: cada familia lleva su papelera. Pregunta antes y borra para siempre sus fotos (de la app y del almacén). La ayuda ya no da por hecho que se cambió el código: también puede ser una familia borrada.",
      "Lista de invitados: al eliminar a la última persona de una familia, la pregunta avisa de que también se borran sus fotos, y se borran con ella. Antes se quedaban colgando en «Fotos sin familia».",
    ],
  },
  {
    version: "99.4",
    cambios: [
      "Tarjetas QR: el número, como en los sobres: círculo dorado claro con el número en verde, en la letra de «LAS BODAS», y algo más pequeño que antes.",
      "Tarjetas QR y tarjetas de acomodación: en la esquina, un adorno nuevo de hojas de olivo y volutas doradas, entero y cerca del borde. El marco dorado pasa entero por debajo. Sustituye a las hojas de antes, que salían cortadas por el borde.",
      "Tarjetas de acomodación: en los dos acabados de doble marco, la línea gruesa es casi el doble de gruesa, para que se note bien la diferencia con la fina.",
    ],
  },
  {
    version: "99.3",
    cambios: [
      "Sobres de matrimonios: con las letras y el corazón de las tarjetas de acomodación. El APELLIDO encima (si se elige «Con apellido»), los nombres en letra caligráfica dorada, el corazón debajo y, bajo él, el número de la mesa en su círculo dorado: todo en una columna centrada. La letra, más grande que en el primer boceto, en todos los tamaños de sobre.",
      "Bajo un nombre largo, el corazón no crece más que bajo uno corto.",
      "Tarjetas QR: «Ver» en vez de «Descargar», como las tarjetas de acomodación y los sobres. Abre la vista previa de todos los folios y, desde ella, «Descargar».",
    ],
  },
  {
    version: "99.2",
    cambios: [
      "Tarjetas de acomodación: línea nueva con el estilo de la invitación, en blanco. Las hojas de olivo en la esquina, el APELLIDO con la letra de «LAS BODAS», el nombre en letra caligráfica dorada con el corazón debajo, y el número de la mesa en su círculo dorado.",
      "Tres acabados: marco fino, doble marco grueso por fuera y doble marco grueso por dentro. Los seis de antes se quitan; quien tuviera uno elegido pasa al de marco fino.",
      "La hoja de muestra trae los tres en una sola hoja, A4 o A3. Las letras y las hojas van dentro del PDF, así que salen igual en cualquier impresora.",
    ],
  },
  {
    version: "99.1",
    cambios: [
      "Tarjetas de acomodación: botón «Muestra», entre «Cancelar» y «Descargar». Descarga un PDF de una sola hoja con los seis acabados: tres tarjetas de ejemplo, cada cara con un acabado distinto, para imprimirla y elegir viéndolos de verdad. Lleva la hoja y las marcas de corte elegidas.",
      "En la esquina de cada cara, el número del acabado (1 a 6), y arriba la leyenda con sus nombres. La paleta de la ventana enseña los mismos números. La tarjeta de ejemplo lleva ahora la mesa 12, para que no se confunda con esos números.",
    ],
  },
  {
    version: "99",
    cambios: [
      "Tarjetas de acomodación: junto a «Hoja», «Cortar con», para que la hoja lleve las marcas de cada forma de cortar. Guillotina (la de entrada): rayitas cortas fuera de las tarjetas, como las de imprenta. Tijera o cúter: una línea entera por cada corte. Plóter: un cuadrado y tres escuadras en las esquinas, las que lee la máquina.",
      "En las tres, el doblez sigue marcado a los lados con una raya de puntos. Se recuerda lo elegido en cada aparato.",
    ],
  },
  {
    version: "98.9",
    cambios: [
      "Tarjetas de acomodación: cada cara, del tamaño de una tarjeta bancaria (8,56 × 5,4 cm); abierta, el doble de alto. Caben 4 por hoja A4 y 9 por A3. El ancho de 9,5 cm se retira: solo queda el de la tarjeta bancaria.",
      "El APELLIDO arriba, en mayúsculas y negrita, y el nombre debajo, en dos líneas.",
      "Marcas de corte como las piden las imprentas: rayitas negras, cortas y bien visibles, fuera de las tarjetas, en cada línea de corte; y a los lados, una discontinua a la altura del doblez.",
      "La letra de la familia (A, B, C…) solo la llevan las familias de dos o más en la mesa: quien viene solo, sin letra, para que no parezca que va con otro.",
    ],
  },
  {
    version: "98.8",
    cambios: [
      "Acomodación, en el Mac: «Sin mesa» se pliega a la izquierda, en una tira estrecha con su nombre en vertical, y las mesas ganan el sitio. En la tira se siguen dejando familias. En el móvil se sigue plegando hacia arriba.",
      "La X roja de quitar la mesa, en la esquina de arriba del recuadro verde; «Vaciar», abajo, a la altura del −.",
    ],
  },
  {
    version: "98.7",
    cambios: [
      "Acomodación: «Sin mesa» se pliega con su flecha; plegada queda solo su cabecera, y en ella se pueden seguir dejando familias. Cada aparato recuerda cómo la dejaste.",
      "Los recuadros de «Sin mesa» y de las mesas, todos del mismo ancho: el del nombre más largo, y nunca más estrechos que la cabecera de la mesa. En el móvil, centrados; en el Mac, caben más mesas por fila.",
    ],
  },
  {
    version: "98.6",
    cambios: [
      "Acomodación: el círculo dorado con el número de la mesa, casi el doble de grande y en el centro del recuadro verde. La cuenta de sentados y sillas (4/10) pasa a estar entre el + y el − de las sillas, en pequeño; en rojo si la mesa se pasa.",
    ],
  },
  {
    version: "98.5",
    cambios: [
      "Acomodación, la cabecera de cada mesa: el número va en el círculo dorado de las tarjetas de acomodación y los sobres, en lugar de «Mesa 1», con la ocupación debajo. Poner y quitar sillas, en vertical; «Vaciar», debajo de la X roja; y sin la raya dorada.",
    ],
  },
  {
    version: "98.4",
    cambios: [
      "Acomodación: al quitar una mesa, las demás se corren y quedan 1, 2, 3…, sin huecos; cada una se lleva a su gente, sus sitios y su lugar en el plano, como al arrastrarlas. Quien estaba en la quitada, sin mesa. Si alguna con invitaciones enviadas cambiara de número, no se quita y se dice.",
    ],
  },
  {
    version: "98.3",
    cambios: [
      "Al cambiar el código de una familia (por ejemplo «Luis» por «Luis03»), sus fotos de boda y de aniversario, el QR de su invitación y su orden se van con ella al código nuevo. Antes se quedaban colgando del viejo y no se veían. Si el código nuevo ya tiene sus fotos, no se pisan.",
      "Antes de hacer ese cambio en la Lista o en «Editar invitado», si la familia tiene fotos o la invitación enviada, la app pregunta Sí/No y dice qué pasará. Si se va uno solo, todo se queda con los demás.",
      "La Revisión de la Lista enseña «Fotos sin familia»: las de un código que ya no lleva nadie, para devolvérselas a su familia.",
    ],
  },
  {
    version: "98.2",
    cambios: [
      "Tarjetas de acomodación, modelo 6: sin el dorado de fuera. Fondo blanco con el rectángulo dorado, una línea gruesa del dorado del círculo. El doblez y los cortes, en el gris de siempre, como en los demás sobre blanco.",
    ],
  },
  {
    version: "98.1",
    cambios: [
      "Tarjetas de acomodación: se quita el acabado 7 (letra dorada con aura verde). Tras varias pruebas no llegaba a lo buscado; quedan seis. Quien lo tuviera elegido vuelve al primero.",
      "La letra de la familia (A, B, C…), sobre fondo blanco, en el verde oscuro de la app: se lee mejor que el dorado.",
    ],
  },
  {
    version: "98",
    cambios: [
      "Nuevo en «Día del evento», con «Acomodación terminada»: «Sobres de matrimonios». Un sobre por cada matrimonio confirmado, para imprimir directamente en sobres blancos: sus nombres en una línea («Luis y Ana», o con el apellido: «ABREU, Luis y Ana»), el círculo dorado con el número de su mesa y el logo del evento, sin fondo.",
      "Antes de descargar, la vista previa de todos. Se elige el sobre (Foto 10×15 (C6), Americano o C5, cada uno con sus medidas al lado), el nombre con o sin apellido, dónde va (esquinas o centro) y dónde el logo (encima, debajo, al lado, en el centro del sobre o sin logo). Lo elegido se recuerda en ese aparato.",
      "Salen en el orden de las mesas; los matrimonios sin mesa, al final y sin número, y se avisa cuántos son.",
    ],
  },
  {
    version: "97.2",
    cambios: [
      "La edad para dar el email y el teléfono, y para subir las fotos de la fiesta, baja de 16 a 15 años (cumplidos el día del evento). Cambia también en la Lista, en el formulario del colaborador, en el tablón y en el texto de las tarjetas QR («solo a partir de 15 años»).",
      "Las fotos, en la base de datos: hace falta pegar el SQL de esta versión en Supabase.",
    ],
  },
  {
    version: "97.1",
    cambios: [
      "«Día del evento» destaca en el menú de «Abrir sección…»: marco dorado más grueso y un brillo dorado alrededor. Con su ventana abierta, se rellena de dorado como las demás, así se sigue viendo si está abierta.",
    ],
  },
  {
    version: "97",
    cambios: [
      "Tarjetas de acomodación, en «Día del evento» (con la acomodación terminada): una por invitado, bebés incluidos, con «APELLIDO, Nombre», el número de su mesa y la letra de su familia en la mesa. Se doblan a lo largo y se leen por los dos lados.",
      "Antes de descargar, la vista previa de todas las hojas, tal cual saldrán en el PDF.",
      "Se elige la hoja (A4 o A3), el ancho de la tarjeta (8,56 cm, la de una tarjeta bancaria, o 9,5 cm) y el acabado, de una paleta de siete: verde, blanco con letra dorada, blanco con letra y marco verdes, recuadro verde, borde verde, borde dorado y blanco con aura verde bajo el nombre. Se recuerda lo elegido en cada aparato.",
      "La ventana «Día del evento», un poco más ancha: ya no se corta ningún rótulo.",
    ],
  },
  {
    version: "96.2",
    cambios: [
      "Mapa de la app: ahora se dibuja leyendo el menú de verdad, no una lista aparte. Ya enseña lo de dentro de «Invitados» (Formulario, Invitaciones, Lista) y «Avisar equipo» en Colaboradores, que faltaban.",
      "Si el menú cambia y el mapa no se redibuja, la app no deja publicar la versión.",
    ],
  },
  {
    version: "96.1",
    cambios: [
      "«Invitaciones» pasa del menú principal de «Abrir sección…» a «Invitados», como tercer botón junto a «Formulario» y «Lista»: es un paso que llega después de tener atendidos a todos los invitados.",
    ],
  },
  {
    version: "96",
    cambios: [
      "«Novedades» pasa del menú principal de «Abrir sección…» a Configuración, entre «Modo pruebas» y «Permisos»: es algo que se edita y se configura. Se abre igual, en su propia ventana.",
    ],
  },
  {
    version: "95.9",
    cambios: [
      "Todos los difuminados de la app, un poco más suaves: menos blancos.",
      "«Abrir sección…» difumina ahora toda la pantalla al abrirse, como los submenús, en vez de solo alrededor de sus botones.",
    ],
  },
  {
    version: "95.8",
    cambios: [
      "Menús en el móvil: cada submenú que se abre deja detrás todo lo anterior difuminado, y solo él se ve nítido. Antes, en «Abrir sección… › Colaboradores › Formularios», la lista de colaboradores caía encima del primer menú y se mezclaban los botones.",
      "Tocar fuera de un submenú vuelve un paso atrás (cierra solo ese), sin cerrar el menú entero.",
    ],
  },
  {
    version: "95.7",
    cambios: [
      "Cronograma: la Recepción ya no es automática. Antes la atendían solos los colaboradores con invitados confirmados; ahora, con la acreditación por QR en la puerta, se elige en «¿Quién lo atiende?» como en cualquier otro bloque: el acomodador y quienes le acompañen.",
    ],
  },
  {
    version: "95.6",
    cambios: [
      "Contabilidad: el DJ no paga entrada, lo invita el evento. En «Entra» sale aparte, «1 DJ, lo invita el evento», a 0 €, y los acuses cuadran sin la línea rosa.",
      "Contabilidad › A pagar › Sale: lo que cobra el local por el DJ va en su propio apunte, «Invitación del DJ: 1 adulto × precio», separado del resto de los adultos; el total del local no cambia.",
      "Cuenta del local: bajo «Adultos», «De ellos, el DJ: lo invita el evento».",
    ],
  },
  {
    version: "95.5",
    cambios: [
      "Contabilidad › A pagar: cuando la diferencia en rosa es la entrada del DJ que entró en un acuse cerrado mientras era gratis, lo dice: «Entrada del DJ (acuse a 0 €)», con su importe, en vez de «Acuses con otro importe».",
    ],
  },
  {
    version: "95.4",
    cambios: [
      "Vuelve lo de la 95.2, que era lo correcto: el DJ paga su entrada (47 € de adulto) y cuenta como uno más de los adultos en «Recaudado» y en la cuenta del local. La 95.3 lo había quitado por error.",
    ],
  },
  {
    version: "95.3",
    cambios: [
      "Se deshace la 95.2, que fue un malentendido: el DJ no paga entrada (0 €), como antes. Lo que cobra el local no cambia: el DJ siempre ha contado ahí como un adulto más.",
    ],
  },
  {
    version: "95.2",
    cambios: [
      "El DJ (la zona DJ) paga su entrada como cualquier invitado, según su edad: 47 € de adulto. Se acaba el «0 € para el DJ» en la Lista, el tablón, el cobro por familias, lo previsto a recoger y Contabilidad. Sigue sin recoger dinero como colaborador.",
    ],
  },
  {
    version: "95.1",
    cambios: [
      "Permisos: «Ver la contabilidad» sale en el aviso rojo del colaborador que lo tiene («Tienes permiso en la app»), como los demás permisos que son una responsabilidad.",
    ],
  },
  {
    version: "95",
    cambios: [
      "Permisos › Contabilidad: «Ver la contabilidad (solo cifras, para repasarla)». Quien lo tenga ve en su menú «Contabilidad»: el Resumen, A pagar, la Cuenta del local, sus Gastos y lo entregado y por entregar de cada colaborador, sin un solo nombre de invitado y sin poder tocar nada. Necesita su SQL.",
      "Contabilidad › Recaudado por colaborador › Entregas: un botón con un ojo, «Ver», enseña el acuse de esa entrega sin enviarlo a nadie, con «Descargar».",
      "Contabilidad: la vista previa del acuse ocupa toda la pantalla, con «Cancelar» y «Aceptar» arriba, del lado del pulgar.",
    ],
  },
  {
    version: "94.6",
    cambios: [
      "Contabilidad › A pagar: bajo «Propinas», cada propina en su línea, con el colaborador y el día del acuse, para comprobarlas con lo apuntado.",
      "Contabilidad: el acuse de un colaborador con muchos invitados (más de 15) sigue en una segunda hoja; ya no se cortan el total, la fecha ni la firma. Con menos, sale igual que antes.",
    ],
  },
  {
    version: "94.5",
    cambios: [
      "Contabilidad › A pagar: «Recaudado» desglosado por edades: cuántos pagaron como adultos (8 años o más) y como niños, a qué precio y cuánto suma cada grupo; los bebés, gratis. Debajo, «Total bruto que entra» (recaudado más propinas).",
      "Contabilidad › A pagar: la comprobación con los acuses: lo ya entregado (con propinas) y lo que aún tienen los colaboradores. Si no suman el total bruto, sale la diferencia en rosa y, si la app la ve, la causa: pagados sin colaborador, invitados de un acuse que ya no figuran como pagados o acuses con otro importe que el de hoy.",
    ],
  },
  {
    version: "94.4",
    cambios: [
      "Mesas › Plano de mesas: la lupa acerca y aleja de 10 en 10 % (100, 110, 120… hasta 300), como el tamaño de las mesas.",
    ],
  },
  {
    version: "94.3",
    cambios: [
      "Mesas › Plano de mesas: la lupa acerca y aleja de 25 en 25 % (100, 125, 150… hasta 300); antes saltaba de 100 a 150 de golpe.",
    ],
  },
  {
    version: "94.2",
    cambios: [
      "Mesas › Plano de mesas: todos los botones (dibujo del local, imprimir, tamaño de las mesas y zoom) en una sola línea arriba, que se queda quieta: lo que se desliza es solo el plano. Al 100 % el plano cabe entero en la ventana. La ayuda, al pie y plegada. En el móvil, solo iconos.",
      "Mesas › Plano de mesas: si falta el SQL de la 94.1, los botones del tamaño de las mesas lo dicen y no dejan tocarlo; antes parecía guardarse y volvía solo al 100 %.",
    ],
  },
  {
    version: "94.1",
    cambios: [
      "Mesas › Plano de mesas: + y − en la esquina para acercar o alejar el plano, solo para mirar (no se guarda ni sale en el papel). Ampliado, el plano se desliza con el dedo o arrastrando el fondo con el ratón; arrastrar una mesa la sigue moviendo.",
      "Mesas › Plano de mesas: «Tamaño de las mesas» las agranda o encoge, de 10 en 10 %, para que encajen en el dibujo del local como en la realidad. Se guarda y sale igual al imprimir.",
    ],
  },
  {
    version: "94",
    cambios: [
      "Mesas › Plano de mesas: botón «Plano del local» para poner de fondo el dibujo del local (sin las mesas: las pone la app). Las mesas se arrastran encima y ahora crecen y encogen con el plano, para que guarden la proporción con el local. Se imprime todo junto en A2.",
      "Mesas › Plano de mesas: «Imprimir» imprime la ventana del plano; en el Mac, Mesas es una ventana aparte y se imprimía la de detrás.",
    ],
  },
  {
    version: "93.9",
    cambios: [
      "Mesas › Plano de mesas: en el Mac, las mesas del plano no se movían. Mesas es una ventana aparte y la mesa escuchaba el ratón en la ventana principal (el mismo fallo que la v80.1 arregló en las ventanas flotantes de la Lista). Ahora escucha en la suya; una prueba vigila que nada vuelva a escuchar el ratón en la principal.",
    ],
  },
  {
    version: "93.8",
    cambios: [
      "Las ventanas aparte (Lista de invitados, Novedades, Cronograma, Mesas, marcador) se veían rotas unos segundos al abrirse: volvían a pedir los estilos por internet y, mientras llegaban, salían sin formato. Ahora copian los que la app ya tiene cargados y se abren bien desde el primer momento.",
    ],
  },
  {
    version: "93.7",
    cambios: [
      "Lista › Acciones: «Importar tel.» y «Exportar contactos» son ahora «Contactos», con un icono de entrada y otro de salida (al pasar el ratón dice cuál es cuál): «Exportar contactos» se salía del botón.",
      "Por lo mismo, «Editar» / «Terminar edición» es siempre «Edición», en dorado mientras está abierta, como Formulario o Importar; y, en el menú del colaborador, «Canciones para bailar» es «Canciones», como en el del anfitrión. Una prueba vigila que ningún rótulo de menú pase de 13 letras.",
    ],
  },
  {
    version: "93.6",
    cambios: [
      "«Exportar contactos»: el aviso ya no habla de «Actualizar». En el Mac, si Contactos avisa de repetidos, se acepta y los une en una sola ficha con las dos notas: la que ya tenía y la del evento. «Revisar» cierra Contactos (fallo de Apple).",
    ],
  },
  {
    version: "93.5",
    cambios: [
      "«Exportar contactos»: cada contacto lleva además, en Notas, «Evento: Las Bodas de todos» (el nombre del evento, sin el punto final), para saber de qué se conoce a cada uno.",
    ],
  },
  {
    version: "93.4",
    cambios: [
      "Lista de invitados › Acciones: «Exportar contactos», lo contrario de «Importar tel.». Descarga contactos-invitados.vcf, una ficha por invitado con nombre, apellidos, teléfono y email (de todos), para completar la agenda del teléfono.",
      "En el Mac: Contactos › Archivo › Importar…; con los que ya están, «Actualizar» añade lo que falta a la misma ficha sin repetirla. Contactos los reconoce por el nombre. Mejor en el Mac que en el iPhone, que los duplicaría.",
    ],
  },
  {
    version: "93.3",
    cambios: [
      "Contabilidad: «Cuenta del local» pasa a ser su propia sección, después de «A pagar», con su total a la vista estando plegada. Dentro, lo mismo de la 93.1: personas, cada servicio con su desglose y «Total a pagar al local».",
      "«Precios del local» es ahora su configuración: la ruedita dentada de la sección, del lado del pulgar. «A pagar» ya no lleva botones.",
    ],
  },
  {
    version: "93.2",
    cambios: [
      "Arreglo: enviar el acuse de recogida tardaba un minuto o más. El PDF llevaba la hoja como imagen sin comprimir, casi 6 MB, que el móvil tenía que subir entera. Ahora va comprimida, sin perder nitidez: unos 160 KB, y se envía en segundos. El colaborador también lo recibe mucho más ligero.",
      "De paso, los iconos del PDF de los acomodadores, también comprimidos.",
    ],
  },
  {
    version: "93.1",
    cambios: [
      "Contabilidad › A pagar: botón nuevo «Cuenta del local», junto a «Precios del local». Abre su propia ventana, sin lo recaudado ni las propinas, para enseñársela al local al pagarle.",
      "Arriba, las personas: adultos, niños (con sus edades) y bebés, gratis; los confirmados de la Lista, el DJ también. Debajo, cada servicio de «Precios del local» (cóctel, cena, tarta…) con su total y el desglose «98 adultos × 15 €», «14 niños × 8 €»; lo demás del local; y «Total a pagar al local», el mismo de la línea «Local».",
    ],
  },
  {
    version: "93",
    cambios: [
      "Tarjetas QR: cada QR es el de SU mesa, con el número y un código secreto de la mesa (el número solo se ve en la tarjeta y cualquiera podría escribirlo).",
      "Tablón, Fotos de la fiesta: para confirmar el móvil ya no se elige la mesa. Al escanear el QR de su mesa se comprueba solo; con el de otra mesa: «Ese QR es de otra mesa: escanea el de la tuya.». Sin haberlo escaneado: «Para subir fotos desde este móvil, escanea con la cámara el QR de tu mesa.».",
      "El QR leído se recuerda en ese móvil: si el tablón no se abre con el QR («Solo con el enlace personal»), al entrar luego con el enlace personal se confirma igual.",
      "Día del evento: las tarjetas QR solo se descargan con «Acomodación terminada» (las mesas aún pueden cambiar). Necesita el SQL «v93-qr-mesas».",
    ],
  },
  {
    version: "92.9",
    cambios: [
      "Tarjetas QR (Día del evento): una por mesa, dos por folio. En las dos caras, el número de la mesa en grande, en dorado sobre un círculo verde con doble aro, sin la palabra «Mesa».",
      "Una cara lleva el texto: «Puedes subir hasta 2 fotos del evento:», con «1. La foto de tu unidad familiar, hecha hoy, el día del evento (la sube solo uno).» y «2. Lo que para ti significó el evento: un momento que describa «Las Bodas de todos».»; «Si eres menor, solo a partir de 16 años y con el permiso de tus padres.» y «El código para subirlas, al otro lado.».",
      "La otra, el QR: «Escanea el código: se abre tu tablón.», «Si no se abre, usa el enlace que tu colaborador te envió a tu WhatsApp semanas antes.» y «Qué fotos subir, al otro lado.». Fuera la frase de horizontal o vertical y la de entrar con el apellido y el nombre.",
      "Sin mesas, avisa de crearlas primero en Acomodación.",
    ],
  },
  {
    version: "92.8",
    cambios: [
      "Tablón: al cambiar sus canciones, en una sola línea, «Hasta 3 canciones, ¿para qué son?». Al tocar la pregunta se abre: «Con ellas conocemos el perfil musical y generacional de todos los invitados, para crear un ambiente que integre a todos por igual. No será posible ponerlas todas, pero tus canciones sirven de orientación para dar forma a la identidad musical del evento.»",
    ],
  },
  {
    version: "92.7",
    cambios: [
      "Arreglo: al cambiar sus canciones en el tablón decía «Las pondrá el DJ en la fiesta». No es así: las canciones sirven para conocer el perfil musical y generacional de cada invitado, no para ponerlas todas. Ahora solo dice «Hasta 3.».",
    ],
  },
  {
    version: "92.6",
    cambios: [
      "Tablón: bajo la fecha, la hora y el lugar, «Añadir a mi calendario». Guarda el evento en el calendario del móvil con un aviso la víspera; en Android abre Google Calendar con el evento ya escrito. Solo con la fecha confirmada.",
      "Empieza a la hora del evento y acaba a la del fin del cronograma. Lo ya añadido no cambia solo si luego cambia la fecha.",
      "El mismo botón al final del email de la invitación, debajo de «Ubicación del evento», en cuanto se suba su SQL.",
    ],
  },
  {
    version: "92.5",
    cambios: [
      "Tablón: al cambiar sus canciones en «Comprueba tus datos», cada una escrita lleva su ▶ de escucha previa (30 s de Deezer), como en el formulario del colaborador. Solo con el enlace personal.",
      "Los 3 huecos van sobre un recuadro claro dentro del verde, para que el ▶ y lo que encuentra se lean bien.",
    ],
  },
  {
    version: "92.4",
    cambios: [
      "Arreglo: con el tablón ya abierto, si el anfitrión abría las canciones («Canciones cerradas: No»), el botón «Cambiar» no salía hasta pasado un minuto. Ahora el tablón vuelve a leerlo al desplegar «Comprueba tus datos» y al volver a su ventana en el ordenador.",
    ],
  },
  {
    version: "92.3",
    cambios: [
      "Tablón: las canciones vuelven a «Comprueba tus datos», donde están todos los datos que dio cada uno. Con su enlace personal, junto a «Canciones:» sale un botón dorado «Cambiar»; al tocarlo, ahí mismo los 3 huecos con «Cancelar» y «Guardar».",
      "Se quita la tarjeta aparte «Tus canciones para bailar», que no se encontraba. Por la puerta general, o con «Canciones cerradas», solo se ven.",
    ],
  },
  {
    version: "92.2",
    cambios: [
      "Arreglo: «Tus canciones para bailar» no salía si el tablón se abría sin la clave personal en la dirección (desde el enlace general, el icono instalado o un marcador), aunque en ese móvil ya se hubiera entrado con el enlace personal. Ahora sale.",
      "Lo mismo para el email en «Comprueba tus datos» y para el aviso rojo de arriba («Es tu enlace personal…»).",
    ],
  },
  {
    version: "92.1",
    cambios: [
      "Tablón: quien entra con su enlace personal tiene, plegada bajo el recuadro verde, «Tus canciones para bailar»: los mismos 3 huecos (canción y artista) que usa el colaborador, con «Cancelar» y «Guardar». Por la puerta general, no.",
      "«Canciones para bailar» del anfitrión: arriba, la casilla «Canciones cerradas». Con «Sí», en el tablón ya solo se ven, con «Si necesitas cambiar algo, díselo a tu colaborador».",
      "Lo que cambia un invitado le sale al DJ en rojo, y en «Repasar» como pendiente. Ni caduca la invitación ni avisa al colaborador.",
      "«Comprueba tus datos» ya no repite las canciones a quien las puede cambiar en su tarjeta.",
    ],
  },
  {
    version: "92",
    cambios: [
      "Cuenta del DJ: si hay canciones nuevas o cambiadas, le sale un aviso rojo en su inicio («2 canciones nuevas o cambiadas desde el 18 nov»); al tocarlo se abre la lista.",
      "En «Canciones para bailar», las nuevas llevan el título en rojo, y el recuadro rojo de arriba, al tocarlo, deja solo esas: también al imprimir o exportar.",
      "Sin pulsar nada: la app compara con la última lista que vio un día anterior. Lo nuevo sigue marcado todo el día aunque abra varias veces, y lo que llega cuando ya no mira le sale al día siguiente.",
      "Se recuerda en cada aparato: si lo ve en el móvil y luego abre el ordenador, ahí le vuelve a salir.",
    ],
  },
  {
    version: "91.9",
    cambios: [
      "Vista previa de la invitación: «Aceptar y enviar» y «Cancelar» pasan arriba, justo debajo de los emails, y se ponen del lado del pulgar que cada uno elige.",
      "En el móvil, la barra de ventanas de abajo ya no tapa el final de ninguna ventana de este tipo (vistas previas, preguntas).",
      "Las vistas previas del acuse de pago y del aviso al colaborador también respetan el lado del pulgar.",
    ],
  },
  {
    version: "91.8",
    cambios: [
      "Ventana Permisos plegada, como el resto de la app: cada zona muestra solo su título y cuántos permisos tiene marcados el colaborador (por ejemplo «Música 2 de 2»). Se abre tocándola, y una a la vez.",
    ],
  },
  {
    version: "91.7",
    cambios: [
      "Ventana Permisos ordenada por zonas de la app, cada una con su título: Textos del evento, Invitaciones y entrada, Música (Multimedia y Canciones para bailar, juntas) y Cómo está hecha la app.",
      "«Permisos concedidos» los cuenta en ese mismo orden.",
    ],
  },
  {
    version: "91.6",
    cambios: [
      "Tablón: con el enlace personal, el aviso rojo de arriba dice «Es tu enlace personal: te lo ha enviado tu colaborador y es solo para ti.», en vez de hablar del grupo de WhatsApp.",
      "Con el enlace general (solo si está quitada la casilla «Solo con el enlace personal») sigue diciendo lo del grupo, que es de donde viene.",
    ],
  },
  {
    version: "91.5",
    cambios: [
      "Permiso nuevo en Permisos: «Canciones para bailar (ver la lista del DJ)». Quien lo tiene ve en su menú «Canciones para bailar», con lo mismo que la página del enlace: buscar, tramos de edad, ordenar, exportar, imprimir y escuchar 30 segundos.",
      "Pensado para el DJ con su cuenta, en los días antes del evento. La página del enlace con clave sigue funcionando hasta que se quite.",
      "La página del enlace y la ventana nueva usan la misma pieza: dicen siempre lo mismo.",
    ],
  },
  {
    version: "91.4",
    cambios: [
      "El aviso rojo de permisos del colaborador: «Tienes permisos de edición» sale solo con los que dejan editar texto (Novedades y los datos del evento). Enviar invitaciones, Multimedia y acreditar en la entrada salen aparte, como «Tienes permisos en la app».",
      "La etiqueta de Multimedia, con el mismo estilo que las demás: «Multimedia (manejar la música y el vídeo con el mando)».",
    ],
  },
  {
    version: "91.3",
    cambios: [
      "Datos de colaboradores: si la cuenta de un colaborador no tiene email y su ficha de la Lista sí, junto al campo sale «Usar el de su ficha», que lo pone con un toque. Para los creados antes de la 91.2, que nacían sin email.",
    ],
  },
  {
    version: "91.2",
    cambios: [
      "Arreglado: al dar de alta a alguien como colaborador desde su ficha, su cuenta empezaba sin email y no cogía el de la ficha. Ahora lo coge, también en un relevo.",
      "Arreglado: por eso mismo pasaba a «datos incompletos». Mientras su cuenta no tenga email, cuenta el de su ficha.",
    ],
  },
  {
    version: "91.1",
    cambios: [
      "Cuenta para el DJ: se le da de alta como colaborador desde su ficha (la de zona «DJ») y en Permisos se le marca solo «Multimedia». Entra con su email y contraseña y maneja la música, el vídeo y la cortinilla.",
      "Como no lleva invitados, queda fuera de los desplegables para asignarlos (Lista y Nuevo invitado), de Progreso, de «Recaudado por colaborador», de «Avisar al equipo», del colaborador de Invitaciones y del Equipo que ven los demás. Sigue en Permisos, en Datos de colaboradores y en «Cambiar vista».",
      "En su pantalla no sale «Formulario»: solo Multimedia y Mi cuenta.",
    ],
  },
  {
    version: "91",
    cambios: ["Invitaciones, apartado «No listas»: «Sin mesa» en rojo lleno con letra blanca."],
  },
  {
    version: "90.9",
    cambios: [
      "Invitaciones, apartado «No listas»: «Sin pagar» en dorado, el del importe, y «Sin mesa» en rojo, para distinguirlos de un vistazo. «No asiste» se ve también en las filas de fondo oscuro.",
    ],
  },
  {
    version: "90.8",
    cambios: [
      "Invitaciones: las cuentas cuadran con la Lista. Arriba, una cifra nueva, «No listas»: Faltan + Enviadas + No listas = todas las familias. En el móvil, la última se ve deslizando el recuadro.",
      "Apartado nuevo «No listas»: una línea por familia que aún no tiene invitación y por qué (sin confirmar, sin pagar, sin mesa). En gris, las que ya dijeron que no vienen.",
      "El resumen de «Enviar» dice también cuántas no tienen email.",
    ],
  },
  {
    version: "90.7",
    cambios: [
      "Candado en el envío de invitaciones: arriba de Acomodación, «Acomodación terminada» con Sí/No. Mientras diga «No», no se envía ninguna invitación, ni desde Invitaciones ni desde la pantalla de un colaborador; descargarlas para revisarlas sí se puede.",
      "Marcar «Sí» pregunta antes y avisa si quedan confirmados sin mesa o una prueba sin aplicar. Volver a «No» cierra el envío otra vez, sin preguntar.",
      "En Modo Pruebas no cierra nada: los correos le llegan al anfitrión.",
    ],
  },
  {
    version: "90.6",
    cambios: [
      "Invitaciones, renovada como Contabilidad: al abrirla, todo plegado, con las cifras arriba (Faltan, Enviadas, Sin email) y cuatro apartados con su resumen: Enviar, Plantilla, Qué se imprime y Calibración (y Carpeta, en el ordenador). Uno abierto a la vez.",
      "En «Enviar», una línea por familia con «Enviada», descargar y enviar. Tocar el apellido enseña el orden de los nombres con sus flechas y el email de cada uno, que se puede corregir ahí mismo y se guarda en su ficha.",
      "Fecha, hora y lugar se eligen con el Sí/No de la app; quitar la plantilla, con el círculo rojo, que pregunta antes; y al descargar una invitación avisa de en qué carpeta quedó.",
      "Iconos nuevos: Contabilidad, el euro; Invitaciones, un móvil con un QR en la pantalla.",
    ],
  },
  {
    version: "90.5",
    cambios: [
      "Barra de ventanas del móvil: la casita ya no se desliza con las demás. Queda quieta en la esquina del pulgar (a la derecha; a la izquierda para el zurdo), y las ventanas se deslizan a su lado.",
      "Equipo sale solo cuando no hay ventanas abiertas, en esa misma esquina. El sello de los días, igual: con ventanas abiertas quedaba borroso debajo de la barra.",
    ],
  },
  {
    version: "90.4",
    cambios: [
      "En el móvil, TODAS las ventanas entran en la barra de abajo (Lista, Acomodación, Progreso, Día del evento, Acreditación, Datos del evento, Permisos, Versiones…): se abren a pantalla entera, con su cuadradito, y se pasa de una a otra con un toque.",
      "Si hay más cuadraditos de los que caben, la barra se desliza de lado con el dedo; el borde que esconde alguno se difumina, y la recién abierta se ve siempre. Equipo se queda quieto en su esquina.",
      "Detrás de los cuadraditos, el mismo halo claro que «Abrir sección…», para que se lean bien encima de lo que haya. En el ordenador, las ventanas siguen flotando como siempre.",
    ],
  },
  {
    version: "90.3",
    cambios: [
      "En el móvil, Contabilidad e Invitaciones entran en la barra de ventanas de abajo, como el Formulario y Multimedia: se abren a pantalla entera, con su cuadradito (la cartera y el sobre) junto a la casita y Equipo.",
      "Se pasa de una a otra con un toque y cada una sigue como se dejó; la X de su cuadradito la cierra. En el ordenador, siguen como siempre.",
    ],
  },
  {
    version: "90.2",
    cambios: [
      "Contabilidad, ventana «Conceptos»: el nombre de cada concepto ya se puede corregir. Se toca, se escribe y se guarda al salir o con Intro, igual que el precio fijo. Antes solo se podía quitar.",
      "El nombre corregido cambia también en los gastos ya apuntados con ese concepto, para que no queden dos nombres para lo mismo. Si el nombre nuevo ya está en la lista, lo dice y deja el que había.",
    ],
  },
  {
    version: "90.1",
    cambios: [
      "Lista de invitados, para acreditar: tocando «Faltan» en el marcador de arriba quedan solo los que aún no han llegado; cada uno que se acredita desaparece de la lista en ese momento. Tocando «Ya están», solo los que están dentro.",
      "La cifra tocada queda en dorado con su X; tocarla otra vez, o la X, vuelve a enseñar a todos. Cuenta a los mismos que el marcador (confirmados, pagados y sin «No asiste») y se suma a los demás filtros, como el tramo de edad.",
      "Columna Mesa: el número y su ocupación, centrados en la casilla.",
    ],
  },
  {
    version: "90",
    cambios: [
      "Lista de invitados: filtro por tramo de edad, sin columna nueva. Se toca el recuadro «Edad media» de arriba y se escribe «De [60] a [90] años»: la lista se filtra mientras se escribe. Con uno de los dos vacío no hay límite por ese lado («de 65» son los de 65 o más).",
      "Con el tramo puesto, arriba queda en dorado («De 60 a 90 años» y cuántos son), con su X para quitarlo, y al lado la edad media de esas personas. Se combina con los demás filtros.",
      "La edad es la que cumplen el año del evento. Quien no tiene año de nacimiento queda fuera mientras haya un tramo puesto.",
    ],
  },
  {
    version: "89.9",
    cambios: [
      "Arreglado: «Diseño de la app» y las demás ventanas de «Mi cuenta» (cambiar el email, «¿Qué mano usas?») salían cortadas por los lados y por abajo, metidas dentro de la foto del Inicio. Venía de la 88.3, que redondeó las esquinas de la foto recortándola; ese recorte cortaba también lo que se abría desde dentro.",
      "Ahora se abren encima de toda la pantalla, como las demás ventanas.",
    ],
  },
  {
    version: "89.8",
    cambios: [
      "Con el Modo Pruebas activo, el colaborador que tenga el permiso «Acreditar en la entrada» ya puede leer los QR de las invitaciones, para probar la entrada con su móvil. Antes le decía, sin ser verdad, que no tenía permiso.",
      "Los demás colaboradores siguen fuera mientras dura la prueba, y lo acreditado se borra al restaurar, como todo lo demás.",
      "Necesita el SQL de la versión 89.8 subido.",
    ],
  },
  {
    version: "89.7",
    cambios: [
      "Lista de invitados, columna Mesa: se ve solo el número de la mesa, grande y en negrita, y al lado su ocupación entre paréntesis, más pequeña. La palabra «Mesa» sobraba: ya la dice la columna.",
      "Al tocarla se abre igual que antes, con todas las mesas y cuántos sitios quedan en cada una.",
    ],
  },
  {
    version: "89.6",
    cambios: [
      "Lista de invitados: el nombre de quien ya llegó va en una pastilla verde con letra dorada, con un margen alrededor para que las filas se sigan distinguiendo. Se ve de un vistazo, también desde lejos.",
      "La columna «Llegó» se quita: ya lo dice el nombre. Con ella se van su filtro y su orden; el recuento de arriba («Ya están / Faltan») sigue igual.",
      "Las llegadas se siguen marcando igual: con el QR de la entrada y desde la pantalla de cada colaborador.",
    ],
  },
  {
    version: "89.5",
    cambios: [
      "En el móvil, la Lista de invitados ocupa la pantalla entera: sin márgenes a los lados y hasta abajo. Se cierra con su X de arriba, como siempre.",
      "En el ordenador no cambia: sigue en su propia ventana.",
    ],
  },
  {
    version: "89.4",
    cambios: [
      "Lista de invitados → Acciones → «Columnas» ya no abre una ventana aparte: sus botones salen pegados al lado, uno por columna. Las que se ven, en dorado; tocar una la enseña o la oculta, y el panel sigue abierto.",
      "Con alguna oculta, al final aparece «Ver todas», que vuelve a la Lista original.",
      "El panel pegado sale por el lado de la pantalla que tiene sitio, y sube si no cabe hacia abajo.",
    ],
  },
  {
    version: "89.3",
    cambios: [
      "Lista de invitados → Acciones → «Columnas»: una casilla por columna para verla u ocultarla; el nombre se ve siempre. «Volver a la original» las enseña todas.",
      "Cada aparato recuerda la suya: el móvil puede llevar solo Invitado, Mesa y Llegó, sin deslizar de lado, y el ordenador la Lista entera. Arriba de la Lista, «N columnas ocultas · Ver todas» recuerda que está recortada.",
      "Al ocultar una columna se quitan también su filtro y su orden, para que no desaparezcan filas por algo que no se ve.",
    ],
  },
  {
    version: "89.2",
    cambios: [
      "Mi cuenta → «Novedades» ya no abre el enlace general del tablón, que con «Solo con el enlace personal» solo dice que se pida el acceso: abre el enlace personal de quien lo pulsa (anfitrión o colaborador), que saluda por su nombre y solo pide el año de nacimiento.",
    ],
  },
  {
    version: "89.1",
    cambios: [
      "«Aviso de pago»: al tocar WhatsApp queda apuntado en la base el día del aviso de esa persona (una marca y el día en su línea), y se ve en el Mac y en el móvil. Si después paga, sale de la lista; reiniciar su pago también borra la marca.",
      "El texto del aviso se cambia en Datos del evento → «Aviso de pago», junto a los otros mensajes de WhatsApp, con deshacer e historial. Mientras no se cambie, a quien viene solo le sale en singular.",
    ],
  },
  {
    version: "89",
    cambios: [
      "Lista de invitados → Acciones → «Aviso de pago»: una línea por cada persona confirmada que no ha pagado, agrupadas por familia, con lo que debe toda la familia. Arriba se elige la fecha límite.",
      "Al tocar WhatsApp se abre el chat con el mensaje ya escrito, firmado por el ANFITRIÓN: la fecha de hoy, los días que quedan para la boda, lo que debe la familia, la fecha límite («si el pago no está resuelto antes del…, no podrán continuar como invitados») y su colaborador. Solo falta pulsar «Enviar». Es el mismo mensaje para toda la familia, con el nombre de cada uno.",
      "Quien no tiene teléfono sale con «Sin teléfono». Enviar a todos de un solo toque no se puede sin el servicio de pago de WhatsApp.",
    ],
  },
  {
    version: "88.9",
    cambios: [
      "Alergias, «Otras»: se guarda con la primera letra en mayúscula y el resto en minúscula («MARISCO» y «marisco» → «Marisco»). Lo que ya estaba escrito de otra forma se ve igual en todas partes: la ventana de Alergias, su CSV, las mesas y el tablón.",
      "La ventana de Alergias de la Lista: el título, en el dorado de las demás ventanas, y la lista en verde oscuro. En rojo no se leían bien.",
    ],
  },
  {
    version: "88.8",
    cambios: [
      "Alergias, «Otras»: el campo admitía solo 15 letras; ahora hasta 60, y ocupa todo el ancho para que se lea entero.",
      "Arreglado: si lo de «Otras» llevaba comas («Gambas, nueces y almendras»), al volver a abrir la ficha solo quedaba la primera parte («Gambas»), y al guardar se perdía el resto. Ahora vuelve entero.",
    ],
  },
  {
    version: "88.7",
    cambios: [
      "Contabilidad → Gastos: tocando el título «Fecha» o «Concepto» se ordenan los gastos, igual que en la Lista de invitados. Primer toque ▲ (de la fecha más antigua a la más reciente, o de la A a la Z), segundo ▼ (al revés), tercero lo quita. La columna que ordena se ve en dorado.",
      "Se pueden combinar: tocando «Fecha» y luego «Concepto», ordena por fecha y, dentro de cada día, por concepto (el numerito dice cuál manda). Sin ninguno, lo último apuntado sigue arriba.",
    ],
  },
  {
    version: "88.6",
    cambios: [
      "Tablón, casilla nueva «Solo con el enlace personal» (Novedades → Grupo de WhatsApp y pregunta de acceso). Marcada, el enlace general del tablón solo dice «Pídele a tu colaborador el acceso al tablón.», sin pedir nombre ni año: entra solo quien tiene su enlace personal, el que manda su colaborador desde su formulario, y elige su año.",
      "Quien ya había entrado con su enlace personal sigue dentro sin volver a elegir el año. Quien entró por el enlace general, al marcarla vuelve a la puerta y ve el mensaje.",
      "Necesita el SQL de esta versión; sin él, la casilla sale apagada.",
    ],
  },
  {
    version: "88.5",
    cambios: [
      "Revisión de la Lista, aviso nuevo «¿La misma persona con otro nombre?»: dos fichas con el mismo año de nacimiento, el mismo email o teléfono y un nombre en común (por ejemplo, con el apellido de casada y el de soltera). Antes solo se avisaba con el mismo nombre y apellido, y una así se colaba.",
      "Si es la misma persona, se borra la que sobra; si son dos distintas, se marca como excepción.",
    ],
  },
  {
    version: "88.4",
    cambios: [
      "Arreglado: «Crear acceso directo», «Instalar» o «Añadir a pantalla de inicio» desde el enlace del DJ abría la pantalla de entrada de la app. Ahora abre sus canciones, con el nombre «Canciones» bajo el icono (como el tablón, que ya lo hacía). La clave se pide una vez dentro.",
    ],
  },
  {
    version: "88.3",
    cambios: [
      "Portada: «Abrir sección…», cerrado, lleva detrás el mismo velo claro esmerilado que al desplegarlo. Con la mano izquierda el botón cae sobre la parte verde con texto, y ahora se distingue.",
      "Abierto, el velo es solo el del menú (dos juntos se verían más blancos).",
    ],
  },
  {
    version: "88.2",
    cambios: [
      "Contabilidad: el apartado de gastos, plegado, decía «9 · 144 €» y de un vistazo parecía 9.144. Ahora el número va en el título («9 gastos») y a la derecha solo el total.",
    ],
  },
  {
    version: "88.1",
    cambios: [
      "Arreglado: al publicar la 88, el aviso rojo dijo «Actualización sin número nuevo» sin serlo: la página nueva llegó un momento antes que su número. Ahora, con el número de antes, espera unos minutos; si sigue sin llegar, entonces sí avisa.",
    ],
  },
  {
    version: "88",
    cambios: [
      "Contabilidad, apartado nuevo «A pagar»: lo que ENTRA (recaudado + propinas) frente a lo que SALE a cada acreedor —el local, el DJ y tus gastos— y lo que sobra o falta.",
      "«Precios del local»: lo que cobra el local por persona, en partidas (menú, cóctel, tarta…) con precio de adulto y de niño, y lo demás del local a mano. Las personas las cuenta la app con los confirmados de la Lista (el DJ también), con las edades de Datos evento; sin año, como adulto.",
      "Lo del DJ se escribe en su línea. Tus gastos, la suma de la hoja de Gastos. El precio de la entrada de los invitados no cambia: solo se comparten las edades.",
      "El Balance del Resumen es el mismo «Sobran/Faltan» de «A pagar», y su casilla «Total gastos» pasa a «Total a pagar».",
      "Arreglado: un bebé nacido el año del evento contaba como adulto (pagaba entrada) y no se podía guardar su año.",
    ],
  },
  {
    version: "87.4",
    cambios: [
      "«Añadir» se llama ahora «Formulario», en la Lista y en el menú «Invitados» de la portada: ya no solo añade, también busca, confirma y corrige. Su icono, un portapapeles con lápiz.",
      "En «Buscar en la lista», un desplegable por colaborador («Bravo, Yeray (12)», o «Sin colaborador»): «Elegir invitado» enseña solo los suyos. Editando a alguien, no sale.",
    ],
  },
  {
    version: "87.3",
    cambios: [
      "Tablón: sin pagar, «Te falta» ya no se cierra (ni X ni «Entendido»): el tablón queda atenuado hasta que su colaborador le marque como pagado, y entonces se abre solo (como mucho en un minuto, o al volver a la pestaña).",
      "Dice: «Si ya has pagado, dile a tu colaborador que te marque como pagado en la aplicación. Así podrás ver el tablón.» Lleva «Cambiar», para que en un móvil de la familia pueda entrar otro.",
      "Ya pagado, la foto de boda o las alergias que falten siguen saliendo con «Entendido».",
    ],
  },
  {
    version: "87.2",
    cambios: [
      "Tablón: al entrar, a cada invitado le sale «Te falta» con el resto atenuado. Primero y muy resaltado, el importe de su entrada (nunca al DJ); debajo, más apagados, la foto de boda (solo el matrimonio, sin «No tienen») y las alergias. Se cierra con «Entendido» y vuelve a salir cada vez que lo abre.",
      "«Comprueba tus datos»: con su enlace personal ve su email entero, para avisar si está mal escrito. Por el enlace general sigue saliendo «Sí» o «No», con cómo verlo.",
      "Arreglado: sin «De dónde venimos» publicado, al DJ le salía el importe de adulto en la guía del tablón.",
      "Necesita el SQL «v87.2-tablon-te-falta».",
    ],
  },
  {
    version: "87.1",
    cambios: [
      "Lista de invitados, «Añadir»: también Canciones, Observaciones, Alergias y «Después del evento» (la autorización para guardar sus datos), plegados y en el orden de la ficha del colaborador. Un solo apartado abierto a la vez.",
      "Al editar a uno desde ahí, se guarda solo lo que se toca. Alergias y la autorización son la misma pieza que usa el colaborador.",
    ],
  },
  {
    version: "87",
    cambios: [
      "Contabilidad, «Recaudado por colaborador»: un colaborador puede entregar el dinero en varias veces. Lo cobrado y aún no entregado sale como «Por entregar: 141 € (3 invitados)» con «Confirmar entrega»: su importe, su propina y un acuse solo con esos invitados.",
      "Sus entregas, plegadas debajo («Entregas (2)»), una por línea con su fecha, importe y propina, y su acuse para reenviar. Deshacer, solo la última.",
      "Arriba, los que tienen algo por entregar; abajo, los que lo han entregado todo. Las propinas de todas las entregas suman al balance.",
      "Progreso: el dorado sale solo con datos y pagos al 100 % y nada por entregar.",
      "La recogida que ya estaba apuntada es ahora la primera entrega de ese colaborador. Necesita el SQL «v87-entregas-colaborador».",
    ],
  },
  {
    version: "86.2",
    cambios: [
      "Progreso de recopilación: el colaborador que ha terminado su parte sale destacado, en dorado y con la marca de hecho delante del nombre. Terminado es: datos y pagos al 100 % y el dinero ya entregado (acuse enviado en Contabilidad). Las invitaciones no cuentan: las manda el anfitrión.",
    ],
  },
  {
    version: "86.1",
    cambios: [
      "Contabilidad, «Recaudado por colaborador»: arriba, los que faltan por entregar; al enviar el acuse, ese colaborador baja con los ya recogidos. Dentro de cada grupo, por orden alfabético.",
    ],
  },
  {
    version: "86",
    cambios: [
      "Contabilidad, vista previa del acuse (al confirmar la recogida o al probarlo): además del destinatario, el importe y el PDF, el texto del email tal cual llega, con su asunto. Sale de la misma pieza que lo envía: lo que se ve es lo que se manda.",
    ],
  },
  {
    version: "85.9",
    cambios: [
      "Contabilidad, al confirmar la recogida de un colaborador: junto al importe, «+ propina». Si la hubo, sale en el acuse como una línea más («Propina») y el total entregado la incluye; en «Recogido», «94 € + 20 € de propina».",
      "Resumen: una casilla «Propinas» al lado de «Recaudado», y el balance, abajo a todo el ancho, ya las suma (recaudado + propinas − gastos). Deshacer la recogida quita también su propina.",
      "Necesita el SQL «v85.9-propina-recogida».",
    ],
  },
  {
    version: "85.8",
    cambios: [
      "El DJ no paga, también al cobrar por familias: «por cobrar», la pregunta del pago y el mensaje de WhatsApp le cuentan 0 € (antes, el precio de adulto). En su tablón, «Pagado» sin importe. Sigue contando como una persona más: invitación, QR y mesa.",
      "Necesita el SQL «v85.8-zona-dj-familias».",
    ],
  },
  {
    version: "85.7",
    cambios: [
      "Día del evento: el ZIP de las fotos se llama como el evento, «Fotos de Las Bodas de todos.zip», y no «Fotos de la fiesta»: es algo más que una fiesta.",
    ],
  },
  {
    version: "85.6",
    cambios: [
      "Fotos de la fiesta: con las dos subidas, la tarjeta dice solo «Ya tienes tus 2 fotos.» (sin «Para cambiar una, elimínala…»: ya lo dice su papelera).",
    ],
  },
  {
    version: "85.5",
    cambios: [
      "Tablón, con las fotos de la fiesta abiertas: la tarjeta de las fotos va lo primero, dorada, con la cámara en grande y latiendo suave; el recuadro verde se pliega a lo básico (nombre, hora y lugar, y el círculo, quieto) y se abre entero tocándolo; «Tu colaborador» y la FAQ, plegados en una línea. Al cerrar la recogida, todo vuelve a estar como siempre.",
      "Fotos de la fiesta: «Si vienen en familia, una foto de toda la familia: que la suba solo uno de ustedes. Las demás son personales: lo que para ti ha sido el evento.» Quien la sube marca su foto con «Familia»; una por familia, y a los demás les sale «Foto de familia: ya la subió …». Quien viene solo, solo las suyas.",
      "El ZIP de las fotos, en una sola carpeta: cada foto empieza por el apellido de quien la subió, y la de familia lo dice detrás del nombre.",
      "Necesita el SQL «v85.5-foto-de-familia».",
    ],
  },
  {
    version: "85.4",
    cambios: [
      "Tablón, recuadro verde más corto: los días que faltan, en el círculo dorado del inicio de la app (la misma pieza, con su latido, aquí en su sitio y no en la esquina), y el lugar con su dirección en un solo apartado: «Rte. El Rincón» en negrita, la calle detrás y el pueblo debajo.",
      "«Comprueba tus datos»: solo «Si ves algún error, dile a tu colaborador que lo corrija.», y debajo los datos.",
    ],
  },
  {
    version: "85.3",
    cambios: [
      "Tablón: «Comprueba tus datos» pasa de la tarjeta de su colaborador al recuadro verde, plegado justo debajo de la ronda «Datos», para que «Datos» no salga dos veces por separado. El rótulo en dorado y los datos en blanco, como las rondas.",
    ],
  },
  {
    version: "85.2",
    cambios: [
      "Formulario del colaborador: en la fila de cada invitado con teléfono, el auricular y, a su derecha, WhatsApp, también con la familia pagada (la ficha ya no se abría y no se llegaba a los mensajes). Mientras su menú está abierto, el recuadro de esa persona se pone dorado: así se ve a quién va el mensaje.",
      "Nuevo mensaje de WhatsApp, «Enlace tablón», en dorado con letra verde: su enlace PERSONAL al tablón de «Las Bodas de todos», con la cabecera de siempre y, en otro párrafo, que cree un acceso directo en el móvil. Editable en Datos del evento ({enlace} es donde va el enlace; si se borra, va al final).",
      "Tablón: con el enlace personal, la puerta saluda («Hola, Pacheco, Ana») y solo pide el año; «¿No eres tú? Entra con tu nombre» vuelve a la de siempre, que sigue abierta. El acceso directo creado desde el tablón abre ese tablón, no la entrada de la app.",
      "Tablón: «Lo que te ha apuntado» pasa a «Comprueba tus datos», con su frase («…si ves algún error, dile a tu colaborador que los corrija»), su nombre tal como está registrado y si dio email para la invitación (Sí o No).",
      "Necesita el SQL «v85.2-enlace-personal-tablon» (con el de la v85.1 dentro).",
    ],
  },
  {
    version: "85.1",
    cambios: [
      "Tablón: en la tarjeta «Tu colaborador», plegado, «Lo que te ha apuntado»: alergias, canciones (hasta 3), la boda en una línea («1990 · 36º aniversario en 2026», solo los matrimonios) y si quiere que se guarden sus datos tras el evento. Solo se ve; al pie, «¿Algo no está bien? Díselo a tu colaborador». Nunca el año de nacimiento (es la llave de la puerta), ni el email ni el teléfono.",
      "Necesita el SQL «v85.1-tablon-lo-apuntado»: hasta subirlo, el apartado no sale.",
    ],
  },
  {
    version: "85",
    cambios: [
      "Lista de invitados, filtro «Datos»: además de «Completos» y «Por recopilar», «Sin email», «Sin tel.», «Sin alerg.» y «Sin año». El email y el teléfono, solo de 16 en adelante (a quien se le piden); las alergias faltan si no están contestadas («No» ya es respuesta). Se combinan con los demás: «Confirmado» + «Sin email» dice en «Mostrando» cuántos confirmados de 16 en adelante no lo tienen, y quiénes.",
      "La columna «Datos», un poco más ancha, para que quepa «Sin alerg.».",
    ],
  },
  {
    version: "84.9",
    cambios: [
      "Contabilidad → Resumen: «Previsto a recoger» va arriba, a todo el ancho; debajo, Recaudado, Pendiente de cobro, Total gastos y Balance.",
    ],
  },
  {
    version: "84.8",
    cambios: [
      "Contabilidad → Resumen: nueva casilla «Previsto a recoger», a todo el ancho. Suma lo de los confirmados con su edad (lo mismo que Recaudado + Pendiente de cobro) y los sin confirmar como si fueran todos adultos, la cifra más alta. Los de «No asiste» no cuentan; el DJ, a 0 €.",
      "Fuera el texto de explicación del pie del Resumen («Lo que entra… Lo que sale…»): lioso. Si hace falta alguna aclaración, se añadirá.",
    ],
  },
  {
    version: "84.7",
    cambios: [
      "«Añadir» (Invitados) busca también a los que ya están en la lista, confirmados o no: arriba, «Buscar en la lista». Al elegir a uno, la ventana pasa a «Editar invitado» con sus datos puestos; se toca solo lo que falta y «Guardar» cambia solo eso, con las mismas reglas que la Lista (cambio de familia avisado, confirmar le sienta con su familia). La ✕ vuelve a «Nuevo invitado»; con algo a medio escribir, pregunta antes.",
      "En el desplegable de la búsqueda, tras el nombre, «sin confirmar» o «no asiste», y la familia si dos se llaman igual.",
      "El buscador de invitados (también al dar de alta o relevar a un colaborador) usa el desplegable de los formularios, del mismo alto que el campo de al lado, y dice «Elegir invitado» (el rótulo largo se cortaba en el móvil).",
    ],
  },
  {
    version: "84.6",
    cambios: [
      "Diseño app: las reglas del SQL salen de la guía a una skill aparte (sql-supabase), que solo se abre cuando se toca la base. La guía baja de 4.452 a 4.128 palabras y conserva su numeración.",
    ],
  },
  {
    version: "84.5",
    cambios: [
      "Aniversarios: la foto ampliada se ve sobre negro y sin el marco champán, como en la pantalla del local. Con el champán, el fondo parecía parte de la foto.",
    ],
  },
  {
    version: "84.4",
    cambios: [
      "Aniversarios: la cabecera verde de la foto ampliada lleva los datos del panel dorado (familia, pareja, año de boda y años de casados), para comprobar de un vistazo que el sello coincide con lo guardado.",
    ],
  },
  {
    version: "84.3",
    cambios: [
      "Canciones para bailar: marca «No pasar al DJ», por canción. Queda tachada en tu lista y no le llega al DJ, ni a lo que imprima o exporte, ni a la duración; sigue en la ficha del invitado y nadie más lo sabe. Si se corrige cómo está escrita en todas sus peticiones, la marca se mantiene.",
    ],
  },
  {
    version: "84.2",
    cambios: [
      "El DJ contratado (la zona DJ): su entrada vale 0 € en toda la app, y sigue siendo un invitado más, con mesa e invitación con QR. Lleva unos auriculares junto a su nombre en la Lista y en los formularios del colaborador, y en Acomodación su etiqueta va en blanco y en negrita.",
    ],
  },
  {
    version: "84.1",
    cambios: [
      "«De dónde venimos»: casilla «Zona DJ visible en el tablón», sin marcar de entrada. Oculta, esa zona no sale ni suma en el total de confirmados y zonas. No afecta a nada más de la app.",
    ],
  },
  {
    version: "84",
    cambios: [
      "«De dónde venimos»: las cantidades del pie (confirmados, zonas y niños) van en negrita, como las de cada zona. La vista previa de Novedades se dibuja con las mismas piezas que el tablón: fondo champán, tarjeta blanca, etiqueta y zona en verde.",
    ],
  },
  {
    version: "83.9",
    cambios: [
      "«De dónde venimos»: al pie, en gris, cuántos niños vienen (de 0 a 4 años y de 5 a 11), solo en total. Y en Novedades, al desplegarla, una vista previa con lo que verá el invitado, esté publicada o no.",
    ],
  },
  {
    version: "83.8",
    cambios: [
      "Acreditación: en «Acreditados», el botón «Leer el siguiente QR» enciende la cámara dentro de la misma página y se lee una familia tras otra sin salir. Las demás pantallas llevan «Leer otro QR», para seguir si un QR no vale o una familia no puede entrar. La cámara normal del móvil sigue sirviendo.",
    ],
  },
  {
    version: "83.7",
    cambios: [
      "Ventanas aparte: cerrar la acreditación con el marcador abierto daba «Algo ha fallado», porque la app intentaba repintar la ventana justo al cerrarla. La acreditación sí se cerraba; ya no se rompe la pantalla.",
    ],
  },
  {
    version: "83.6",
    cambios: [
      "Acreditación: la pregunta de cerrarla y el rótulo «Marcado cerrado» de la Lista hablan ya de los acomodadores de la entrada y del QR, no de los colaboradores.",
    ],
  },
  {
    version: "83.5",
    cambios: [
      "Acreditación: el marcador grande se quedaba quieto al leer un QR, porque esa pantalla guardaba la llegada sin avisar a los demás aparatos. Ahora avisa como las otras formas de marcar, y el número cambia al momento.",
    ],
  },
  {
    version: "83.4",
    cambios: [
      "Invitaciones: fuera la elección de un solo destinatario y su etiqueta «destinatario» junto al email. La invitación llega a todos los confirmados de la familia que tengan email, y en cada sitio salen todos sus correos.",
    ],
  },
  {
    version: "83.3",
    cambios: [
      "Invitaciones: el envío en bloque («Revisar y enviar a N familias») también llega a todos los confirmados de la familia con email; hasta ahora solo el envío de una en una. En la lista de repaso salen todos los correos.",
    ],
  },
  {
    version: "83.2",
    cambios: [
      "Acreditar por QR: cada invitación lleva un QR de su familia, justo encima del recuadro de datos. El acomodador lo lee con la cámara del móvil y se abre «¿Vienen todos?»; con «No», elige quiénes. Funciona en varios móviles a la vez: si otro ya la leyó, sale «Ya acreditados», y se puede corregir. Solo para el anfitrión y quien tenga el permiso nuevo «Acreditar en la entrada». Quien lea su propio QR sin cuenta no ve datos ni puede acreditar.",
      "La invitación llega a todos los confirmados de la familia que tengan email, no solo a uno; también la nueva de «Cambiar mesa».",
    ],
  },
  {
    version: "83.1",
    cambios: [
      "Con la invitación enviada, la mesa de esa familia queda fija: candado en Acomodación y en la Lista. No se arrastra; «Vaciar», «Auto-asignar» y las memorias la respetan; su mesa no se puede quitar ni cambiar de número.",
      "Como último remedio, al tocarla, «Cambiar mesa»: elige otra donde quepa la familia entera y, en un solo paso, cambia la mesa y le envía la invitación nueva con el número nuevo y el aviso «Por cuestiones organizativas hemos tenido que cambiar su mesa asignada. Ahora su mesa asignada es la 5.». Si el correo fallara, avisa y queda pendiente en Invitaciones.",
      "Arreglado: cualquier cambio del anfitrión en la ficha de alguien (corregir una canción, un teléfono) daba la invitación de su familia por no enviada. Ahora solo cuentan los cambios reales de confirmación, pago, mesa o familia.",
    ],
  },
  {
    version: "83",
    cambios: [
      "Acomodación, con el ratón: una mesa se arrastra por su cabecera sobre otra, ocupa su lugar y las demás se corren. Todas se renumeran 1, 2, 3… en el orden en que quedan, y cada una se lleva a su gente, sus sitios y su lugar en el plano. Va a la prueba, como sentar: «Descartar» lo deshace y solo se guarda con «Aplicar a la Lista».",
    ],
  },
  {
    version: "82.9",
    cambios: [
      "Foto de boda: una familia con su foto puesta y a la vez marcada «No» se quedaba atascada: la ficha escondía la foto y no dejaba desmarcar la casilla. Ahora manda la foto: al abrir la app esas familias salen con su foto, y subir una foto quita el «No» en el mismo guardado.",
    ],
  },
  {
    version: "82.8",
    cambios: [
      "Canciones de quien ya ha pagado: al tocar su nombre, su colaborador abre una ventana solo con sus 3 canciones, para cambiarlas o añadir más; el resto de la ficha sigue cerrado. No toca el pago: ni caduca la invitación ni salta el aviso «Familia pagada». Al marcar un pago, la pregunta dice ahora: «Al marcar como pagado, los datos del invitado quedarán bloqueados, solo podrás añadir nuevas canciones.» En «Lo nuevo», hasta el 22 de noviembre.",
    ],
  },
  {
    version: "82.7",
    cambios: [
      "WhatsApp, en el móvil: se abre con el enlace propio de su app y en la misma ventana. Antes pasaba por su página web en una ventana nueva, y al volver a la app quedaba una ventana del navegador en blanco que había que cerrar. En el ordenador sigue igual: su página, para elegir la app del Mac o WhatsApp Web. Vale para la ficha del invitado (mensajes y chat) y para «Compartir con el DJ».",
    ],
  },
  {
    version: "82.6",
    cambios: [
      "Mensajes de WhatsApp, por familia: el mismo mensaje para todos sus miembros, y solo cambia a quién va. Lo encabeza la app con el apellido familiar en mayúsculas, una coma y el nombre («PACHECO, Omar: …»); las plantillas son lo que sigue. Sale si le toca a alguien de la familia: lo que falta, por persona («Omar (alergias) y Lucía (año de nacimiento)») y la foto o el año de boda una sola vez; el pago, el total pendiente de la familia. Cuenta los miembros que lleva ese colaborador. A quien viene solo, lo suyo y en singular, mientras no haya textos propios.",
    ],
  },
  {
    version: "82.5",
    cambios: [
      "«Lo nuevo», en el Inicio de cada colaborador: una línea más, con el icono de WhatsApp, para los mensajes ya escritos («lo que le falta, sus canciones (hasta 3) o su pago»). Plegado dice «WhatsApp, avisos y canciones». Al ser algo nuevo, sale hasta el 19 de noviembre (antes, el 18).",
    ],
  },
  {
    version: "82.4",
    cambios: [
      "Mensajes de WhatsApp a los invitados, una plantilla por caso: «Faltan datos», «Música» (hasta 3 canciones) y «Pagos». En la ficha del invitado, el icono de WhatsApp abre un menú solo con los que le tocan (le falta algún dato obligatorio; no ha pedido canción; está confirmado y no ha pagado) y «Mensaje libre». Elegido, WhatsApp se abre con el mensaje ya escrito, con su nombre, la fecha, lo que le falta y su importe: solo queda pulsar «Enviar». Sin nada que le toque, abre el chat como antes.",
      "Los textos, en Datos del evento, junto a las plantillas de email, con Deshacer e historial; solo el anfitrión los cambia. Huecos: {nombre}, {fecha}, {faltan} e {importe}. Enviar sin pulsar exige la plataforma de pago de WhatsApp: descartado.",
    ],
  },
  {
    version: "82.3",
    cambios: [
      "Aniversarios, en el ordenador: «Descargar» también en la vista en grande de Boda. Baja la que se ve: la original («Familia - Nombres - año.jpg») o la de plantilla, con «con plantilla» al final del nombre para que no se pisen en Descargas. Antes solo estaba en las de aniversario.",
    ],
  },
  {
    version: "82.2",
    cambios: [
      "Aniversarios: con una foto abierta en grande, ← → del teclado o las flechas ‹ › a sus lados pasan a la anterior o la siguiente sin cerrarla. Recorre la columna abierta (Aniversario o Boda, en Boda con la misma versión, original o con plantilla, si la tiene), en el orden de la lista y con sus filtros, saltando las que no tienen foto; al final vuelve a la primera. Arriba, «3 de 48».",
      "Diseño app, norma 1.2: fuera lo que ya cuentan el código o una prueba, y dos frases que no eran verdad (una prueba que no vigilaba lo que decía y una lista de ventanas incompleta).",
    ],
  },
  {
    version: "82.1",
    cambios: [
      "Aniversarios, solo en el ordenador: un botón ⬇ en la cabecera de la columna «Aniv.» baja todas las fotos de aniversario en un solo ZIP («Fotos de aniversario.zip»), y en la vista en grande de cada una, «Descargar» baja esa sola. Cada foto con su nombre, «Familia - Nombres - año.jpg», como las originales. Al terminar avisa de que está en la carpeta de Descargas.",
    ],
  },
  {
    version: "82",
    cambios: [
      "«Lo nuevo», en el Inicio de cada colaborador: los pasos para instalar la app (iPhone y Android, con el icono) y activar los avisos salen siempre al desplegarlo. Antes se escondían a quien ya la tenía instalada o entraba desde el ordenador, y la línea de los avisos quedaba sin instrucciones.",
    ],
  },
  {
    version: "81.9",
    cambios: [
      "«Lo nuevo» sale del panel y pasa a lo más alto del Inicio de cada colaborador, del ancho de la portada y plegado en una línea («llamar, avisos y canciones»); al tocarlo, las novedades y, en el móvil sin instalar, cómo instalar la app con su icono. Es temporal y sin «Entendido»: se quita solo pasado el 18 de noviembre, o antes si llega algo nuevo que lo sustituya.",
    ],
  },
  {
    version: "81.8",
    cambios: [
      "«Lo nuevo», en la vista previa del anfitrión (Colaboradores → Formularios): sale siempre y abierta en el formulario de cada colaborador; su «Entendido» solo la pliega. Antes lo recordaba el aparato y, pulsado una vez, desaparecía en todos los formularios. A cada colaborador le sigue saliendo hasta su propio «Entendido».",
    ],
  },
  {
    version: "81.7",
    cambios: [
      "«Lo nuevo», arriba del todo en el panel de cada colaborador y abierto al entrar: llamar o escribir por WhatsApp a su invitado desde la ficha, avisos en el móvil y escuchar en la ficha la canción que pidió. Se cierra con «Entendido» y no vuelve en ese móvil.",
      "Debajo, «Instala la app» en tres líneas (iPhone y Android) con el icono de «Las Bodas». En el móvil sigue saliendo mientras no la abran instalada, y se va sola al abrirla desde su icono; en el ordenador no sale. Los pasos son los mismos que en «Avisos en este móvil».",
    ],
  },
  {
    version: "81.6",
    cambios: [
      "El aviso rojo de «Actualizar», para todos los que entran con su cuenta: el número de la versión nueva y, en 2 o 3 líneas, qué cambia, se corrige o se añade. Si alguna vez llegara una actualización sin número nuevo, al anfitrión se lo dice, para preguntar antes. «Actualizar» se pone del lado del pulgar elegido.",
      "No se publica nada sin número nuevo y su explicación: lo impide un freno antes de subir.",
    ],
  },
  {
    version: "81.5",
    cambios: [
      "Inicio → Abrir sección → Invitados: dos opciones, «Añadir» (el formulario «Nuevo invitado», sin abrir antes la Lista) y «Lista».",
    ],
  },
  {
    version: "81.4",
    cambios: [
      "«Nuevo invitado», más regular: los desplegables (Familia, Rol, Zona, Colaborador) miden lo mismo que los campos y los «＋» (en Safari quedaban más bajos); «Confirmado» lleva su rótulo como los demás y es una sola pieza Sí | No del alto de un campo; en «Boda», el año y la foto, cada uno con su rótulo.",
    ],
  },
  {
    version: "81.3",
    cambios: [
      "«Nuevo invitado»: «Confirmado» Sí / No (de entrada, No). Con Sí y colaborador asignado, le llega el aviso de invitado nuevo.",
      "«Nuevo invitado», al esposo o la esposa: apartado «Boda» con su año y la foto, por si la adelantan. Son de la pareja: el año que ya tiene la familia sale puesto, y si la familia ya tiene foto, se enseña.",
    ],
  },
  {
    version: "81.2",
    cambios: [
      "«Canciones para bailar»: la ventana mide lo que la canción más larga, no un ancho fijo; en el móvil cabe en la pantalla y las largas se recortan. El título queda en «Canciones para bailar». Igual en la página del DJ.",
      "El ▶ de escuchar, en dorado y relleno, como las estrellas.",
    ],
  },
  {
    version: "81.1",
    cambios: [
      "Escucha previa: un ▶ junto a cada canción suena 30 segundos de Deezer; si no aparece, está mal escrita. En la ficha del invitado (colaborador y anfitrión) y en «Corregir canción», debajo salen hasta 3 que se llaman parecido, cada una con su ▶ y «Usar así» para dejarla escrita como en Deezer. También en «Canciones para bailar», en «Repasar» y en la página del DJ.",
      "Perdona lo mal escrito: letras de más o de menos («despasito»), y si con el cantante no sale, busca solo por el título («Tu cariñito» de Elvis Crespo → las que se llaman así).",
    ],
  },
  {
    version: "81",
    cambios: [
      "«Canciones para bailar» para el DJ: botón «DJ» en la ventana de canciones. Crea un enlace exclusivo (para DJ Brown) y una clave de 5 letras y números que se le da por teléfono; se manda por WhatsApp o se copia. Se ve cuándo entró por última vez, y se puede crear un enlace nuevo o dejar de compartir. Tras 10 claves equivocadas se bloquea.",
      "La página del DJ: sin nombres, una línea por petición con estrellas y edad, y las cifras arriba. Busca por canción o artista, filtra por tramo de edad, ordena, exporta a CSV e imprime o guarda en PDF. Cada canción se abre en Deezer. Se actualiza sola cada minuto, y su aparato recuerda la clave.",
      "Exportar CSV de canciones tiene ahora dos opciones: «La lista» y «Para Apple Music» (cada canción una vez, canción y artista aparte), para pasarla a Apple Music con TuneMyMusic.",
    ],
  },
  {
    version: "80.5",
    cambios: [
      "«Canciones para bailar»: las cifras (Peticiones · Distintas · Duración) pasan a la cabecera de la ventana, junto al título, como en la Lista de invitados. Antes iban en una franja que se cortaba al desplazar la lista.",
    ],
  },
  {
    version: "80.4",
    cambios: [
      "Canciones: una canción corregida se vuelve a buscar en Deezer aunque solo cambie el artista. Antes «Tu Cariñito — Edwin Rivera», ya bien escrita, seguía como no encontrada y en rojo. Las que estaban como no encontradas se vuelven a buscar al abrir «Repasar».",
    ],
  },
  {
    version: "80.3",
    cambios: [
      "«Corregir canción» abierta desde el lápiz de «Repasar»: vuelve a decir quién la pidió, con su edad, para poder consultarle. Si la pidieron varios, salen todos.",
    ],
  },
  {
    version: "80.2",
    cambios: [
      "Las ventanas de la Lista que sirven para imprimir (Canciones para bailar, Alergias y la de Imprimir) ya se mueven arrastrando su cabecera, sin salirse de la pantalla. Al imprimir salen en su sitio.",
      "«Canciones para bailar» y la de Imprimir: su título iba en verde oscuro sobre la cabecera verde y no se leía; ahora va en dorado, como todas.",
    ],
  },
  {
    version: "80.1",
    cambios: [
      "Dentro de la Lista de invitados (su ventana aparte), las ventanas flotantes no se dejaban mover: ahora se arrastran y se agrandan. También cierra Escape.",
      "«Repasar canciones»: cada fila lleva un lápiz para escribirla a mano, en todas sus peticiones a la vez; la corregida se vuelve a buscar en Deezer sola.",
      "En «Canciones para bailar», las que Deezer no encuentra salen en rojo y negrita.",
    ],
  },
  {
    version: "80",
    cambios: [
      "«Canciones para bailar», arriba, sus cifras: Peticiones · Distintas · Duración de todas juntas.",
      "Botón «Repasar»: busca cada canción distinta en Deezer (gratis, sin cuenta) y propone cómo dejarla escrita, con la canción y el cantante cada uno en su hueco aunque el colaborador los metiera juntos. Se marca lo que se quiere corregir y se cambia en todas las fichas que la pidieron. Las que Deezer no encuentra salen aparte, para corregirlas a mano.",
      "La duración sale de Deezer; la canción que aún no la tiene cuenta 3½ min, y entonces la cifra lleva «≈».",
    ],
  },
  {
    version: "79.6",
    cambios: [
      "«Canciones para bailar»: tocando una canción se abre «Corregir canción», con Canción y Artista tal como lo escribió esa persona (y quién la pidió). Al guardar se corrige en su ficha, también si ya pagó. Solo el anfitrión.",
      "La misma canción también cuenta junta aunque cambien guiones, puntos o espacios: «yeye» y «YE-YE» son una.",
    ],
  },
  {
    version: "79.5",
    cambios: [
      "«Canciones para bailar», sin nombres: una línea por cada vez que se pide una canción, con la edad de quien la pidió y una estrella por cada vez que se ha pedido en total (de 6 en adelante, «★ 7»). La misma canción se escribe igual en todas sus líneas aunque cada uno la escribiera a su manera. Tocando las cabeceras se ordena: al abrir, las más pedidas; «Edad», de mayor a menor y, otra vez, de menor a mayor. Imprimir y Exportar CSV salen igual.",
    ],
  },
  {
    version: "79.4",
    cambios: [
      "Mi cuenta: el apartado se llama «Avisos móvil» (el nombre largo se cortaba) y, activados, «✓ Activados.» y «Quitar» van en la misma línea.",
    ],
  },
  {
    version: "79.3",
    cambios: [
      "Avisos al móvil del anfitrión: en Mi cuenta, «Avisos en este móvil». Llega un aviso cuando una familia completa los datos de todos o queda pagada, con cada foto de boda nueva, cuando un colaborador pulsa «Datos completados» o «Pagos completos» y cuando responde a un impago (va o no asiste). Con el nombre del colaborador al final; los cambios propios no avisan. Cada aviso nuevo sustituye al anterior del mismo tipo.",
    ],
  },
  {
    version: "79.2",
    cambios: [
      "«Avisar equipo»: un apartado plegado, «Quién los tiene», con los colaboradores por nombre: primero los que tienen los avisos activos (✓, y cuántos móviles si son más de uno) y después los que aún no, para saber a quién recordárselo.",
    ],
  },
  {
    version: "79.1",
    cambios: [
      "Panel del colaborador, en el móvil: abrir «Avisos en este móvil» dejaba la ventana en blanco y no se podía cerrar (la app lo tomaba por la ficha de un invitado y escondía todo lo demás). Arreglado.",
    ],
  },
  {
    version: "79",
    cambios: [
      "Avisos al móvil, como los de una app instalada. Cada colaborador los activa en su panel, en «Avisos en este móvil» (en el iPhone, con la app añadida a la pantalla de inicio y abierta desde su icono).",
      "Llegan solos cuando se le asignan invitados nuevos («Tienes 3 invitados nuevos»), a la vez que el email, que sigue de respaldo. Y el anfitrión puede escribir uno a todo el equipo desde Colaboradores → «Avisar equipo», por ejemplo para contar una función nueva.",
    ],
  },
  {
    version: "78.4",
    cambios: [
      "La app ya se puede instalar en el móvil como una app, sin tiendas: en el iPhone, Safari → Compartir → «Añadir a pantalla de inicio»; en Android, Chrome → «Instalar». Se abre a pantalla completa, con su icono (dos anillos de boda en dorado sobre el verde) y su nombre, «Las Bodas». Es el primer paso para poder mandar avisos al móvil.",
      "Quien ya tenía el acceso directo: borrarlo y volver a añadirlo una vez, y entrar de nuevo con su contraseña dentro de la app instalada.",
    ],
  },
  {
    version: "78.3",
    cambios: [
      "Lista de invitados: el buscador ya no se fija en tildes, comillas ni apóstrofos. «N´gabu», «N'gabu» y «Ngabu» encuentran a la misma familia, la escriba como la escriba. Y la coma tampoco cuenta: «pacheco ruben» encuentra a «Pacheco, Rubén». Igual en el buscador de invitados de Colaboradores.",
    ],
  },
  {
    version: "78.2",
    cambios: [
      "Lista de invitados: «Acciones → Importar tel.» pone los teléfonos desde el archivo que exporta Contactos del Mac, sin escribirlos uno a uno. El archivo se lee en el ordenador y no sale de él: de cada contacto solo se miran el nombre y los teléfonos.",
      "Antes de guardar, una lista de repaso: Nuevos (ya marcados), Distintos al de la app (no se cambian si no se marcan), Dudosos (se elige el contacto o ninguno), Ya están y Sin encontrar. Solo se guarda lo marcado.",
    ],
  },
  {
    version: "78.1",
    cambios: [
      "Lista de invitados: con «Editar», una columna Teléfono junto al nombre, para poner o corregir el de cualquiera, también de los que ya han pagado. Fuera de «Editar», la Lista sigue como siempre, sin ella. Las mismas reglas que en la ficha: desde los 16 años y guardado con su prefijo.",
    ],
  },
  {
    version: "78",
    cambios: [
      "El teléfono del invitado, para que su colaborador le llame o le escriba. Se apunta en la ficha («Año nac. · Tel. · Email») o al añadirlo en «Nuevo invitado»; opcional y desde los 16 años, como el email. Se escribe como sea y se guarda con su prefijo (+34).",
      "En el panel del colaborador: en cada fila, el auricular con flecha, en dorado oscuro, llama sin abrir la ficha. En la ficha, del lado del pulgar, el auricular y el número para llamar y, al otro lado, el icono de WhatsApp para escribirle. Con la mano izquierda, en espejo.",
      "Lo ven el anfitrión y el colaborador de ese invitado; nunca el tablón.",
    ],
  },
  {
    version: "77",
    cambios: [
      "Lista de invitados: «Acciones → Añadir» abre ahora un formulario flotante, «Nuevo invitado», pensado para el móvil en vertical: Apellido · Nombre, Familia · Rol, Zona · Colaborador y, plegado, Año nac. · Email. Ya no hay campos en la cabecera de la Lista.",
      "Familia y Zona se eligen de las que ya hay, escritas como en la Lista; lo nuevo va aparte, con su «＋» (una familia nueva empieza con el apellido, «Apellido01»). Una zona nueva que ya existe con otra grafía usa la de la Lista y lo dice.",
      "Al guardar, el formulario sigue abierto con Familia, Zona y Colaborador puestos, para seguir con el siguiente de la misma familia. El email, solo a partir de 16 años, como en el formulario del colaborador.",
    ],
  },
  {
    version: "76",
    cambios: [
      "Contabilidad: los gastos, como una hoja de cálculo. Fecha · Concepto · Importe, una línea cada uno, con la fila de escribir siempre arriba: Intro o ＋ y el gasto queda justo debajo. Lo último apuntado, arriba; al pie, el Total.",
      "La fecha se elige en un calendario y puede ser de otro día: el orden sigue siendo por cuándo se apuntó, así que un gasto del mes pasado apuntado hoy sale arriba igual.",
      "El concepto se elige de una lista propia («Conceptos»), que sustituye a la categoría. Un concepto puede llevar precio fijo (una suscripción): al elegirlo, el importe se pone solo, y si un mes cambia se corrige en la fila de ese gasto.",
      "Todo gasto apuntado está pagado: desaparece la casilla «Pagado» y el balance resta todos los gastos.",
    ],
  },
  {
    version: "75.4",
    cambios: [
      "Lista de invitados: en la cabecera, el puntito verde y el rojo van arriba, donde los demás recuadros llevan su rótulo, y la cifra debajo; así el recuadro mide lo mismo que los otros. Y los puntitos llevan un aro blanco: sobre el verde, el rojo casi no se veía.",
    ],
  },
  {
    version: "75.3",
    cambios: [
      "Lista de invitados: arriba, junto a las demás cifras, el circulito verde con cuántos han entrado al tablón y el rojo con cuántos no, sin más. Cuenta lo mismo que los circulitos de las filas.",
    ],
  },
  {
    version: "75.2",
    cambios: [
      "Lista de invitados: un circulito tras el nombre dice quién ha entrado al tablón, sin columna nueva. Verde claro, ha entrado; rojo, todavía no. Al pasar el ratón, cuándo fue la última vez.",
      "Solo cuentan las entradas desde el 18 de octubre, cuando la puerta empezó a pedir también el año. Y solo llevan circulito quienes pueden entrar: confirmados, no excluidos del tablón, de 16 años cumplidos.",
    ],
  },
  {
    version: "75.1",
    cambios: [
      "Acomodación: «Auto-asignar» sienta siempre a todos, también a los que aún no han confirmado (sombreados, como siempre), para contar con los posibles invitados. Los «No asiste», nunca.",
      "«Vaciar mesas», arriba en la cabecera de «Sin mesa»: deja todas las mesas vacías de una vez, en la prueba. Las mesas se quedan; pregunta antes y «Descartar» lo deshace.",
    ],
  },
  {
    version: "75",
    cambios: [
      "Acomodación: «Memorias», en la línea de botones de arriba, con el desplegable de toda la app. Guarda hasta tres acomodaciones (Acomodación 1, 2 y 3) con todo: las mesas, sus sitios, su sitio en el plano y quién se sienta en cada una.",
      "Pulsar una la carga como prueba, mesas incluidas, para comparar sin riesgo: nada cambia hasta «Aplicar a la Lista», y «Descartar» lo deja como estaba. La que está en pantalla sale en dorado. Guardar encima de una que ya tiene algo pregunta antes.",
      "Quien se añadió a la Lista después de guardar una, al cargarla se sienta con su familia; quien se borró, ya no aparece.",
    ],
  },
  {
    version: "74.9",
    cambios: [
      "Acomodación: el aviso de alergias o intolerancias ya no va en la cabecera de la mesa, sino en cada familia que las tiene (una mesa puede tener varias). Al pasar por encima del icono se ve quién y qué.",
    ],
  },
  {
    version: "74.8",
    cambios: [
      "Acomodación: en la cabecera de cada mesa, una línea dorada fina separa los controles de «Mesa 3 · 5/9».",
      "Una mesa llena ya no lleva solo el recuadro: va rellena entera del mismo dorado, y en rojo si se pasa de sitios. Se ve de un vistazo.",
    ],
  },
  {
    version: "74.7",
    cambios: [
      "En «Abrir sección…», «Mesas y acomodación» se llama ahora «Acomodación»: el nombre largo se salía del botón. Va la primera, por orden alfabético, y «Mi cuenta» queda entre Invitados y Multimedia. Una prueba vigila que ningún nombre del menú vuelva a salirse.",
    ],
  },
  {
    version: "74.6",
    cambios: [
      "Mesas y Repartir familias, en una sola ventana: «Mesas y acomodación». En el Mac se abre aparte y en grande, como la Lista. Arriba, «Plano de mesas», «Auto-asignar» y «Añadir mesa», del mismo ancho.",
      "Cada mesa lleva arriba sus controles (− y + sitios, el aviso de alergias, Vaciar y quitarla) y debajo «Mesa 3 · 5/9». Llena, un recuadro dorado grueso alrededor; pasada, en rojo.",
      "Qué se guarda y cuándo: las mesas y sus sitios, al momento; sentar, Vaciar y Auto-asignar son la prueba, que no toca la Lista hasta «Aplicar a la Lista». Auto-asignar propone y avisa ahí mismo de las familias que no caben.",
    ],
  },
  {
    version: "74.5",
    cambios: [
      "Se deshace lo de la 74.4: las ventanas vuelven a poder agrandarse hasta abajo del todo, tapando el sello de los días y el cuadradito de Equipo, que son para verlos en el inicio. En el móvil, con el formulario o Multimedia abiertos, la barra sigue por encima para cambiar de una a otra.",
      "Cronograma: el nombre de un bloque ya admite tildes («Acomodación»). Pasaba en las ventanas que se abren aparte; ahora una prueba vigila que ningún campo de esas ventanas vuelva a perderlas.",
    ],
  },
  {
    version: "74.4",
    cambios: [
      "El sello de los días que faltan, siempre por encima, como el cuadradito de Equipo: la ventana de Mesas lo tapaba. Y ninguna ventana baja ya hasta la franja de abajo (la de la barra y el sello), ni al abrirse ni al moverla ni al agrandarla.",
    ],
  },
  {
    version: "74.3",
    cambios: [
      "Repartir familias: arriba, el recuadro de cifras con los confirmados y los que aún no han confirmado. Es la misma cuenta que la cabecera de la Lista de invitados, así que las dos dicen siempre lo mismo.",
    ],
  },
  {
    version: "74.2",
    cambios: [
      "Repartir familias: salen también las familias que aún no han confirmado, sombreadas hasta que confirmen, y se sientan como las demás para cuadrar con tiempo. Su sitio queda reservado y cuenta en la mesa (también en Mesas y en la Lista); «No asiste» lo libera y eliminar a alguien lo quita de todo. Con parte de la familia sin confirmar, la cifra sale así: «2+1».",
      "Al pulsar «Aplicar a la Lista», lo dice: «Guardado en la Lista: 3 familias cambian de mesa».",
    ],
  },
  {
    version: "74.1",
    cambios: [
      "Repartir familias: cada familia, con los colores de la mesa invertidos (dorado y letra verde), para no confundirla con la cabecera de una mesa. La que tienes cogida en el móvil, con el borde verde.",
    ],
  },
  {
    version: "74",
    cambios: [
      "Mesas → «Repartir familias»: en su ventana propia (en el Mac, aparte, para verla en grande), una columna por mesa y otra de «Sin mesa». Cada familia sale con el nombre de su «O» (o de su primer adulto) y cuántos confirmados son; se arrastra de una mesa a otra o, en el móvil, se toca la familia y luego la mesa. Cada mesa dice sus sitios ocupados de los que tiene, y no deja sentar a más.",
      "Es una prueba: nada cambia en la Lista hasta «Aplicar a la Lista»; «Descartar» pregunta antes. La prueba no se pierde al cerrar la ventana.",
      "El aviso de «no cabe», también en la Lista: con 0 sitios dice «no queda ningún sitio».",
    ],
  },
  {
    version: "73.5",
    cambios: [
      "Avisos a los colaboradores: «nuevo» es solo el invitado que acabas de asignarle y del que aún no se le avisó. Cambiar la mesa, el pago o cualquier dato de la ficha ya no lo vuelve «nuevo», así que no le llegan correos repetidos con gente que ya tenía.",
      "Un solo correo por colaborador, en dos partes: «Invitados nuevos asignados» y, aparte, «Recuerda: aún faltan los datos de estos invitados, que ya tenías asignados (no son nuevos)». La pregunta al cerrar la Lista dice cuántos nuevos tiene cada uno (SQL v73.5).",
    ],
  },
  {
    version: "73.4",
    cambios: [
      "Lista de invitados en el Mac: al cerrarla con el botón rojo de su ventana, si hay colaboradores con invitados nuevos por avisar, sale la pregunta de siempre («Resumen de asignaciones») en la pantalla principal. Antes solo salía con la X de la app, que esa ventana no tiene. «Seguir editando» la vuelve a abrir.",
    ],
  },
  {
    version: "73.3",
    cambios: [
      "Inicio del anfitrión y del colaborador: abajo, a un lado el sello de los días que faltan y, en la esquina del pulgar, la barra con un cuadradito fijo: Equipo. Al abrir una ventana en el móvil, la casita y su icono salen al lado de Equipo, que no se mueve. Equipo deja de estar en el menú: ya está siempre a la vista.",
    ],
  },
  {
    version: "73.2",
    cambios: [
      "Equipo: al pie de la lista, su frase: «Este es el equipo al completo: todos somos compañeros con las mismas tareas, para consultarles cuando lo necesites.»",
    ],
  },
  {
    version: "73.1",
    cambios: [
      "Panel del colaborador: un sello con los días que faltan para el evento, siempre a la vista, abajo y del lado contrario al pulgar. La misma cuenta que el tablón («¡Es hoy!» ese día). Late despacio, cada 3 segundos, con un halo dorado y verde: más tranquilo que el sello rojo de las fichas que faltan.",
      "Panel del colaborador: «Equipo», en su menú. Todos los colaboradores con su zona, en orden alfabético y con el esposo antes que la esposa; el suyo, marcado «(tú)». Sale de la Lista en cada momento: quien deja de ser colaborador desaparece y quien entra aparece (SQL v73.1).",
    ],
  },
  {
    version: "73",
    cambios: [
      "Tablón: «De dónde venimos», una noticia más (la primera, plegada) con las zonas de los confirmados y cuántos vienen de cada una. En orden alfabético, para que sea imparcial, dos por línea, y la zona de quien la mira en verde. Solo cifras, nunca nombres.",
      "Novedades: aparece como AUTOMÁTICA, con su título y su casilla «Publicada (visible en el tablón)». Su contenido no se escribe: sale de la Lista, con cada zona tal como está escrita allí. Nace sin publicar (SQL v73).",
    ],
  },
  {
    version: "72.7",
    cambios: [
      "El nombre de un colaborador sale siempre de su ficha de invitado. Antes se copiaba al hacerle colaborador y, si se corregía la ficha, la copia se quedaba con la errata (en la Lista, el tablón, los correos y el acuse) sin ningún sitio donde cambiarla. Lo mantiene la base de datos (SQL v72.7).",
    ],
  },
  {
    version: "72.6",
    cambios: [
      "Lista de invitados: la columna con un filtro o un orden puesto va con los colores de la cabecera invertidos, fondo dorado y letra verde (título y filtro). El dorado translúcido de la 72.5 no se notaba a simple vista.",
    ],
  },
  {
    version: "72.5",
    cambios: [
      "Lista de invitados: ordenar se suma como un filtro más, como en una hoja de cálculo. El primer título que tocas manda y el siguiente ordena dentro de él (Zona ▲1, Familia ▲2), hasta 3. Otro toque invierte el sentido y otro más lo quita. Por debajo, las familias siempre juntas y cada persona por su nombre.",
      "Toda columna con algo puesto, un filtro o un orden, queda señalada en dorado (su título y su filtro): así se ve qué está limitando la lista.",
    ],
  },
  {
    version: "72.4",
    cambios: [
      "El script anti-robots (el captcha de Cloudflare) se descarga solo en la pantalla de entrar. Antes se descargaba al abrir la app siempre, también con la sesión ya iniciada y en el tablón de los invitados.",
    ],
  },
  {
    version: "72.3",
    cambios: [
      "Abrir la app, más ligero: lo que solo usa una ventana se trae al abrirla, no al abrir la app ni en cada actualización. Cuentas (los gastos), Colaboradores (el historial de emails y la comprobación de si llegaron) y Novedades (sus textos, la pregunta y los accesos al tablón). Mientras llega, la ventana dice «Cargando…» y no deja tocar nada; abierta, se sigue actualizando sola.",
    ],
  },
  {
    version: "72.2",
    cambios: [
      "Abrir la app, más rápido: lo que pide al servidor ya no va una cosa detrás de otra (unas 16 en el anfitrión), sino todo a la vez. Y al anfitrión ya no se le pregunta antes si es un colaborador. La actualización automática de cada minuto (y la de cada 8 segundos el día del evento) va igual de rápida.",
    ],
  },
  {
    version: "72.1",
    cambios: [
      "Aniversarios: la hoja de encargo pide la foto terminada como ya la entrega la otra IA: en 4K, en PNG y dentro de un ZIP, con el nombre de la original («… - 2006.png»).",
    ],
  },
  {
    version: "72",
    cambios: [
      "Aniversarios: la hoja de encargo pide la foto terminada en 4K (3840x2160), la misma medida que luego exige la subida. Pedía 1920x1080 y la app la rechazaba por no llegar a 4K.",
    ],
  },
  {
    version: "71.9",
    cambios: [
      "Ventanas: al agrandarlas por la esquina o al moverlas ya no se salen del navegador, así su esquina y su X quedan siempre a mano. Si el navegador se hace más pequeño, se encogen y se recolocan dentro. Y al arrastrar ya no se selecciona todo en azul.",
    ],
  },
  {
    version: "71.8",
    cambios: [
      "Invitaciones: el hueco de la etiqueta «destinatario» se reserva en todas las filas, así los recuadros del email miden igual en todas.",
    ],
  },
  {
    version: "71.7",
    cambios: [
      "Invitaciones: cada persona con «Apellido, Nombre» (norma 15) en el orden de los nombres, en «Se enviará a» y en el resumen del envío por bloques. La columna del nombre tiene ancho fijo, así las flechas quedan alineadas. El texto de la invitación no cambia.",
    ],
  },
  {
    version: "71.6",
    cambios: [
      "Formulario del colaborador: el email se puede poner desde los 16 años (cumplidos el día del evento), no desde los 18. Para un hijo de 16 o 17 es opcional: el email de la familia lo sigue dando un adulto.",
    ],
  },
  {
    version: "71.5",
    cambios: [
      "Aniversarios: un filtro debajo de cada columna, como en la Lista de invitados, con la cifra en cada opción. Boda: «Con» o «Sin» foto. Aniv.: «Hechas» o «Faltan». Con Boda «Con» y Aniv. «Faltan» quedan las que se pueden montar ya; con Boda «Sin», las que hay que pedir al colaborador.",
    ],
  },
  {
    version: "71.4",
    cambios: [
      "Aniversarios: en la cabecera, un recuadro de cifras como el de la Lista de invitados: «Matrimonios» (los confirmados), «Aniversario» (los que ya tienen su foto) y «Faltan» (en rojo). El circulito rojo de la columna Aniv. se quita: esa cuenta está ya en «Faltan».",
    ],
  },
  {
    version: "71.3",
    cambios: [
      "Aniversarios: solo salen los matrimonios confirmados (en pareja, los dos confirmados; quien viene sin su pareja, él o ella confirmado). Las cuentas y las descargas, «Todas» y «Nuevas», cuentan también solo los confirmados.",
    ],
  },
  {
    version: "71.2",
    cambios: [
      "Aniversarios, «Nuevas»: el ZIP trae ya su hoja de encargo. Antes se comprobaban también los matrimonios que aún esperan su foto de boda, y la hoja no salía nunca.",
    ],
  },
  {
    version: "71.1",
    cambios: [
      "Aniversarios: dos botones para descargar las fotos de boda originales. «Todas», como hasta ahora, y «Nuevas (N)», solo las de los matrimonios que aún no tienen su foto en la columna Aniversario: las que quedan por montar, sin buscarlas entre las ya hechas. Cada descarga trae la hoja de encargo solo de sus fotos.",
    ],
  },
  {
    version: "71",
    cambios: [
      "Quien está casado pero viene sin su pareja, si lo has marcado como excepción en la Revisión («Cónyuge sin su pareja»), ya sale en Aniversarios con su propio nombre, su año de boda y su aniversario, para poder subir su foto terminada. También cuenta en «Matrimonios» y deja de salir en rojo como «Sin pareja». Sin esa excepción, una marca suelta sigue siendo un error que corregir.",
    ],
  },
  {
    version: "70.9",
    cambios: [
      "Aniversarios: fuera el falso aviso «Sin plantilla». La foto terminada, con la plantilla, se sube en la columna Aniversario; la columna Boda es solo la original del colaborador, así que ya no marca nada que falte ni ofrece «Subir con plantilla». La cuenta de las que faltan queda en Aniv.",
    ],
  },
  {
    version: "70.8",
    cambios: [
      "«Día del evento», más sencilla: Llegadas y el marcador son ya una sola fila, «Acreditación · cerrada / abierta». «Abrir» deja acreditar y, en el Mac, abre a la vez el marcador grande; «Cerrar» pregunta antes y cierra las dos cosas. Si el marcador se cierra aparte (o en el móvil, donde no se abre solo), «Ver marcador» lo vuelve a abrir. Quedan tres secciones: Acreditación, Fotos y Tarjetas QR.",
    ],
  },
  {
    version: "70.7",
    cambios: [
      "Acreditación (el marcador): todo centrado en la ventana, los dos rótulos a la misma altura y los dos números también. Los números ocupan unos dos tercios del alto de la pantalla, y los rótulos y el «de N que han pagado» crecen con ella, para leerse a 10 metros.",
    ],
  },
  {
    version: "70.6",
    cambios: [
      "«Día del evento»: el marcador se llama ahora «Acreditación» (también su ventana). Su botón funciona como los demás: «Abrir» relleno y, con la ventana abierta, «Cerrar», que la cierra. Los tres «Abrir» son iguales. Y entre sección y sección, una línea dorada fina y más aire.",
    ],
  },
  {
    version: "70.5",
    cambios: [
      "Tablón: mientras las fotos de la fiesta están abiertas, la FAQ entera se pliega en una sola línea, «FAQ», para que mande la tarjeta de las fotos. Se abre tocándola. Con las fotos cerradas, la FAQ se ve como siempre.",
    ],
  },
  {
    version: "70.4",
    cambios: [
      "Novedades: la ayuda del campo de la pregunta de acceso dice ya que se comprueban apellido, nombre y año de nacimiento.",
    ],
  },
  {
    version: "70.3",
    cambios: [
      "Fotos de la fiesta: la mesa se elige ya sentado, viendo el número en la propia mesa. Los textos lo dicen así: «elige el número de tu mesa: lo ves en ella» y, si no coincide, «Revisa el número de tu mesa: es el que ves en ella».",
    ],
  },
  {
    version: "70.2",
    cambios: [
      "Tablón: los textos de la entrada y de las fotos ya no hablan de «tu invitación» (muchos no la tienen), sino del formulario que tiene su colaborador, y si no puede entrar, que le pregunte a él.",
    ],
  },
  {
    version: "70.1",
    cambios: [
      "Tablón, guía de las rondas: «Pagado» lleva ya el importe de su entrada («Pagado · 94 €»), calculado con los precios del evento y su edad, igual que cuando cobra el colaborador.",
    ],
  },
  {
    version: "70",
    cambios: [
      "Tablón, más seguro: para entrar hacen falta el apellido y el nombre y, además, el año de nacimiento, elegido en un desplegable al lado (sin teclado). El servidor lo comprueba en la puerta y en todo lo que pide el tablón después. Si la ficha de alguien aún no tiene el año, le sale: «Tu ficha aún no tiene tu año de nacimiento. Pídeselo a tu colaborador.» Quien ya había entrado tendrá que volver a entrar una vez, ahora con su año.",
      "Fotos de la fiesta: para confirmar el móvil basta ya con la mesa; el año lo dio al entrar.",
      "Necesita el SQL «v70-tablon-anio».",
    ],
  },
  {
    version: "69.4",
    cambios: [
      "Tablón: en la tarjeta del evento, la guía de las tres rondas (Datos, Recaudación, Acreditación) al ritmo de cada invitado. Sin los datos completos está en Datos; con ellos, en Recaudación, aunque su colaborador no le haya pedido aún el dinero; el día del evento, al abrir las Llegadas, todos en Acreditación. La suya, en negrita con «Ahora»; las cumplidas, claras y con su visto («Completos», «Pagado», «Ya estás dentro»); las demás, difuminadas pero legibles. Necesita el SQL «v69.4-tablon-rondas».",
    ],
  },
  {
    version: "69.3",
    cambios: [
      "Tablón: la tarjeta del evento enseña ya la dirección del restaurante, igual que la Portada (calle en una línea y el resto en otra). Antes se había quedado sin ella.",
    ],
  },
  {
    version: "69.2",
    cambios: [
      "«Día del evento»: fila nueva «Marcador», con «Abrir». Abre el marcador de llegadas: dos números enormes, «YA ESTÁN» en verde y «FALTAN» en rojo, y debajo «de 112 que han pagado». Cambia solo cada vez que un colaborador acredita a alguien. En el Mac sale en una ventana propia, para llevarla a otra pantalla o a la tele; en el móvil, dentro de la app.",
      "El marcador pequeño de la cabecera de la Lista de invitados cuenta ahora igual que el grande: los confirmados que han pagado y no han dicho «No asiste».",
    ],
  },
  {
    version: "69.1",
    cambios: [
      "Tablón: en la tarjeta verde del evento, junto al nombre, la cuenta atrás en grande y en dorado: «FALTAN 54 DÍAS». Con un día, «FALTA 1 DÍA»; el mismo día, «¡Es hoy!»; después del evento desaparece. Si la fecha no está confirmada, no sale.",
    ],
  },
  {
    version: "69",
    cambios: [
      "Hasta 3 canciones por invitado. En el formulario del colaborador, el apartado se llama «Canciones» y trae tres huecos, cada uno con «Canción» y «Artista» en la misma línea; los que no hagan falta se quedan vacíos. La canción que ya tuviera cada uno pasa a ser la primera.",
      "En la Lista de invitados, «Acciones → Canciones» las enseña en lista: una fila numerada por canción, con el nombre y la edad en la primera. El archivo que se descarga trae una línea por canción.",
    ],
  },
  {
    version: "68.7",
    cambios: [
      "Arreglado en el Mac: la Lista de invitados en su propia ventana dejaba de filtrar (ni el buscador ni ningún filtro). Cuando sale una versión nueva la pestaña se recarga sola, pero la ventana de la lista seguía abierta con la versión de antes, desconectada: se veía igual y no respondía, y al volver a abrirla salía esa misma lista muerta encima. Ahora, al recargarse la pestaña, sus ventanas se cierran, y al abrir una se vacía antes lo que hubiera de antes.",
    ],
  },
  {
    version: "68.6",
    cambios: [
      "Lista de invitados en el móvil, en horizontal: la X de cerrar quedaba fuera de la ventana, empujada por los recuadros de cifras. Ahora la X está siempre a la vista (en todas las ventanas), y si las cifras no caben, se desplazan de lado con el dedo.",
      "Y la lista ya no se queda en una franja de cuatro filas: ocupa todo el alto de la ventana y desplaza ella, con la cabecera quieta. La Revisión, si es larga, se desplaza en su propio recuadro.",
    ],
  },
  {
    version: "68.5",
    cambios: [
      "Lista de invitados, con el móvil en horizontal: el panel de «Acciones» no enseñaba todos sus botones («Editar» e «Importar» quedaban escondidos y no había forma de llegar a ellos). Ahora el panel puede ocupar todo el alto de la pantalla y, si aun así no caben, sus botones se desplazan con el dedo. Se sigue arrastrando, pero desde su barra de título, como las ventanas.",
    ],
  },
  {
    version: "68.4",
    cambios: [
      "Arreglado en el iPhone: al tocar un campo para escribir (por ejemplo el buscador de la Lista de invitados), Safari acercaba la pantalla y la dejaba así, con la ventana cortada y sin su X a la vista. Ya no la acerca. Ampliar con dos dedos sigue funcionando.",
    ],
  },
  {
    version: "68.3",
    cambios: [
      "Fotos de la fiesta: el año y la mesa son obligatorios los dos, siempre. Antes, si a alguien le faltaba uno en su ficha, se comprobaba solo el otro, y eso era tener un solo filtro preguntando por dos. Ahora, sin año o sin mesa en la ficha, no se puede subir y le sale: «Para subir fotos, tu ficha tiene que tener tu año de nacimiento y tu mesa. Pregúntale a tu colaborador.» Necesita el SQL «v68.3-fotos-dos-claves», que además borra las confirmaciones de prueba.",
    ],
  },
  {
    version: "68.2",
    cambios: [
      "Fotos de la fiesta: el año de nacimiento y la mesa se eligen en desplegables, sin teclado (en el móvil abren su rueda). Los años van del más reciente al más antiguo de la lista de invitados, y las mesas son las que hay. Va en el mismo SQL que la v68.",
    ],
  },
  {
    version: "68.1",
    cambios: [
      "Fotos de la fiesta: para que nadie suba ni borre fotos haciéndose pasar por otro, la primera vez que alguien va a subir una foto desde un móvil escribe su año de nacimiento y su número de mesa. El servidor los coteja con su ficha de la lista de invitados y, si coinciden, ese móvil queda recordado. Tras 5 fallos con el mismo nombre se bloquea 15 minutos. Si a alguien le falta uno de los dos datos en su ficha, se comprueba solo el otro. Va en el mismo SQL que la v68.",
    ],
  },
  {
    version: "68",
    cambios: [
      "Fotos de la fiesta, más justas: 2 fotos por invitado de 16 años o más, en vez de 3 por familia (una familia de 4 tenía las mismas que una persona sola). En el tablón la tarjeta es personal: «Tus fotos · 1 de 2», cada una con su miniatura. Solo se puede eliminar una foto desde el móvil que la subió: quien entre con el nombre de otro no le borra nada. A quien tiene 16 o 17 años le sale además «Puedes subir la foto con el permiso de tus padres, si eres menor de edad»; a un menor de 16, «Las fotos las suben los mayores de 16 años». Cada foto pesa como mucho 1,5 MB, para caber en el almacén gratuito. Las tarjetas QR dicen «Puedes subir hasta 2 fotos del evento (mayores de 16 años)» y llevan abajo la frase del permiso. Necesita el SQL «v68-fotos-por-persona».",
    ],
  },
  {
    version: "67.9",
    cambios: [
      "Tarjetas QR: el título pasa a «Puedes subir hasta 3 fotos del evento por familia», en dos líneas y algo más pequeño para que quepa con aire hasta el marco.",
    ],
  },
  {
    version: "67.8",
    cambios: [
      "Tarjetas QR: el título pasa a «Sube tus fotos del evento.»",
    ],
  },
  {
    version: "67.7",
    cambios: [
      "«Día del evento»: fila «Tarjetas QR» con «Descargar». Baja «tarjetas-qr.pdf»: un folio con dos tarjetas de pie para las mesas. Se corta a lo alto por la línea discontinua y cada tira se dobla a lo ancho por la de puntos; la cara de arriba va del revés para que, doblada, se lea desde los dos lados. Cada cara: «Sube tus fotos de la fiesta», el QR que abre el tablón, «Escanea el código y entra con tu apellido y tu nombre», la frase de hacerla en horizontal y el nombre del evento, con los colores del evento con discreción.",
    ],
  },
  {
    version: "67.6",
    cambios: [
      "«Día del evento»: con alguna foto subida, una fila nueva con la cuenta («12 fotos», «De 5 familias, en un ZIP.») y el botón «Descargar». Baja todas las fotos de la fiesta en un solo archivo, «Fotos de la fiesta.zip», con una carpeta por familia y cada foto con quién la subió y a qué hora («Medina, Ana · 22.47.jpg»). Al terminar avisa de dónde está. Se eligen fuera de la app.",
    ],
  },
  {
    version: "67.5",
    cambios: [
      "Fotos de la fiesta en el tablón: cada foto que subes lleva su miniatura (en el marco 16:9 de la app), para saber cuál eliminar. Se guarda en tu propio móvil: el cajón sigue cerrado y nadie más la ve. Las de otros familiares salen con el marco vacío; si la subiste desde otro móvil o borraste los datos de Safari, también.",
    ],
  },
  {
    version: "67.4",
    cambios: [
      "Fotos de la fiesta en el tablón del invitado: con las fotos abiertas (en «Día del evento») le sale la tarjeta «Fotos de la fiesta» con la cuenta de su familia («Tu familia · 2 de 3»), una línea por foto subida («Medina, Ana · 22:47»), sin ver las fotos, y la papelera en las suyas para cambiarlas (pregunta antes). «Elegir foto» busca en la galería del móvil; el propio móvil la reduce a menos de 2 MB antes de subirla. Debajo, la frase: «Puedes hacerla en horizontal o en vertical; solo ten en cuenta que en horizontal se verá mejor en una pantalla.» Con las 3 de la familia, el botón desaparece.",
    ],
  },
  {
    version: "67.3",
    cambios: [
      "«Día del evento», fila de Llegadas: el texto pasa a «Permitir acreditar invitados.» (abiertas, «Dejar de permitir acreditar invitados.»).",
    ],
  },
  {
    version: "67.2",
    cambios: [
      "«Día del evento», fila de Fotos: el texto pasa a «Permitir subir fotos.» (abiertas, «Dejar de permitir subir fotos.»).",
    ],
  },
  {
    version: "67.1",
    cambios: [
      "«Día del evento», más sencilla: la ventana es estrecha y debajo de cada fila solo dice para qué es el botón («Abrir para acreditar a los invitados», «Abrir para que los invitados puedan subir fotos»; abiertas, «Cerrar para…»).",
    ],
  },
  {
    version: "67",
    cambios: [
      "Fotos de la fiesta, primer paso visible: en «Día del evento», debajo de Llegadas, la fila «Fotos · abiertas / cerradas» con su botón «Abrir» o «Cerrar» (cerrar pregunta antes) y la cuenta: «12 fotos de 5 familias». Los dos botones miden lo mismo. Por dentro, el servidor ya tiene el cajón cerrado de las fotos (2 MB y solo JPEG) y cuenta 3 por familia. La parte de subirlas desde el tablón llega en el paso siguiente.",
    ],
  },
  {
    version: "66.1",
    cambios: [
      "«Día del evento»: las llegadas ya no son una barra que parecía un cartel. Ahora es una fila con el estado a un lado («Llegadas · abiertas» en verde, o «cerradas» en rojo) y, del lado del pulgar, el botón de la app con lo que hace: «Abrir» o «Cerrar». Cerrar pregunta antes, porque los colaboradores dejarían de poder marcar a quien llega.",
    ],
  },
  {
    version: "66",
    cambios: [
      "Sección nueva en «Abrir sección…», solo para el anfitrión: «Día del evento», con lo que se abre o se usa ese día. De momento, el botón de las llegadas («Llegadas: abiertas / cerradas»), que se traslada aquí desde Datos Colab. Después vendrán las fotos de la fiesta.",
    ],
  },
  {
    version: "65",
    cambios: [
      "La cabecera de la Lista de invitados cuenta las «Familias»: las unidades familiares de toda la lista, confirmadas o no. Cuenta los grupos, no los apellidos: dos familias distintas con el mismo apellido (Abreu01 y Abreu02) son dos.",
    ],
  },
  {
    version: "64.9",
    cambios: [
      "La Revisión de la Lista solo avisa de datos y de nombres mal escritos en los invitados confirmados: a los demás todavía no se les han pedido. Lo que depende de cómo está montada la lista (papeles, grupos, repetidos, reparto entre colaboradores) sigue mirando a todos.",
    ],
  },
  {
    version: "64.8",
    cambios: [
      "Aniversarios: ninguna foto terminada se queda sin 4K. Las subidas antes en Full HD llevan encima la marca roja «Falta 4K» y cuentan en el sello de las que faltan, hasta que se vuelvan a subir. Y si se intenta subir una que no llega a 4K, no se guarda: la app dice cuánto mide y pide el archivo en 4K.",
    ],
  },
  {
    version: "64.7",
    cambios: [
      "Las fotos terminadas de Aniversarios (boda con plantilla y aniversario) se guardan ahora en 4K (hasta 3840×2160), con más calidad. Cada una lleva además una copia pequeña para las filas de la ventana, que así sigue abriendo rápido; la 4K se ve al ampliarla. Las ya subidas siguen en Full HD hasta que se vuelvan a subir.",
    ],
  },
  {
    version: "64.6",
    cambios: [
      "El reproductor de Multimedia en el ordenador ya no se desconecta y vuelve cuando queda detrás de otras ventanas: su sesión se renueva también por detrás (caducaba cada hora y el mando perdía la conexión), y el latido que mantiene viva la conexión no se frena aunque la página no se vea. Lo mismo para la página de la pantalla.",
    ],
  },
  {
    version: "64.5",
    cambios: [
      "La Revisión de la Lista busca sola, entre todos los invitados (confirmados o no), lo que está mal escrito y te enseña solo esos:",
      "«Apellido distinto al de su familia»: el apellido de la ficha no coincide con el de su grupo (Medinas en Medina01). Con eso no podrían entrar al tablón. Mayúsculas, tildes y espacios no cuentan, igual que en el tablón.",
      "«Familias con el apellido casi igual»: dos grupos a una sola letra (Gonzalez01 y Gonzales02).",
      "«Nombres que parecen mal escritos»: a una letra de un nombre habitual, con la sugerencia (Pedo · ¿Pedro?). Si alguno está bien, se marca la excepción y deja de salir.",
    ],
  },
  {
    version: "64.4",
    cambios: [
      "El recordatorio al colaborador en el tablón dice ahora: «Recuerda: eres colaborador. Entra con tu cuenta e introduce los datos de tus invitados en el formulario».",
    ],
  },
  {
    version: "64.3",
    cambios: [
      "En el tablón, «Tu colaborador» sale a todos, también a quien es su propio colaborador (con «(tú)» detrás). Y a quien es colaborador le recuerda, dentro de la misma tarjeta: «Recuerda: eres colaborador. Entra con tu cuenta y revisa los formularios de tus invitados», con un enlace para entrar.",
    ],
  },
  {
    version: "64.2",
    cambios: [
      "En el tablón, arriba y en pequeño: «Has entrado como Apellido, Nombre» y un botón «Cambiar». Al tocarlo, ese móvil olvida el nombre y lo vuelve a preguntar: así, en un móvil que comparte la familia, cada uno puede entrar con el suyo y ver a su colaborador.",
    ],
  },
  {
    version: "64.1",
    cambios: [
      "«Tu colaborador» en el tablón, bien resaltado: tarjeta propia en el dorado de la app, justo debajo de la fecha, la hora y el lugar, con el nombre en grande.",
    ],
  },
  {
    version: "64",
    cambios: [
      "En el tablón, cada invitado confirmado ve quién le atiende antes del evento: «Tu colaborador: Apellido, Nombre», debajo de la fecha, la hora y el lugar, con una línea que explica que recoge sus datos y el importe de la entrada. Solo el nombre. No sale si todavía no tiene colaborador o si es él mismo.",
    ],
  },
  {
    version: "63.8",
    cambios: [
      "Al escribir en las novedades, las FAQ y los textos largos de Configuración (plantillas de email, nota de privacidad), la ventana ya no parpadea en cada letra ni se va hacia arriba: el recuadro crece con el texto sin moverse, y escribiendo al final la ventana baja sola para que siempre se vea lo que se escribe.",
    ],
  },
  {
    version: "63.7",
    cambios: [
      "El velo de «Abrir sección…» ya no tiene el borde marcado, que parecía una caja pegada: se desvanece poco a poco a lo largo del margen, como un halo alrededor de los botones.",
    ],
  },
  {
    version: "63.6",
    cambios: [
      "Al desplegar «Abrir sección…», el velo esmerilado ya no cubre toda la portada: solo queda detrás de los botones, con un margen del grosor de un dedo. El resto se sigue viendo nítido.",
    ],
  },
  {
    version: "63.5",
    cambios: [
      "Lo que se abre encima ya no oscurece la pantalla: la aclara con un velo marfil esmerilado, como un cristal. Vale para las ventanas que hay que atender (Mi cuenta, las preguntas Sí/No, los avisos, Imprimir…) y para el menú «Abrir sección…» al desplegarlo. Las ventanas que se mueven y el panel «Acciones» de la Lista siguen sin velo, para trabajar con lo de detrás.",
    ],
  },
  {
    version: "63.4",
    cambios: [
      "La lista para acomodadores es ahora un solo PDF, por familia (el de por mesa desaparece): primero todas las familias de la A a la Z y, aparte y al final, «EQUIPO · se sientan al final», con las familias de los colaboradores y de los acomodadores, que son las últimas en sentarse.",
    ],
  },
  {
    version: "63.3",
    cambios: [
      "Seguridad: la pieza que usa el generador de PDF, actualizada (tenía un fallo conocido); en lo que llega a la web ya no queda ninguno. Y la web lleva sus cabeceras de protección: ninguna otra página puede meter la app dentro de la suya para engañar con clics. En pantalla no cambia nada.",
    ],
  },
  {
    version: "63.2",
    cambios: [
      "Seguridad: sin cuenta ya no se ven los grupos familiares (los apellidos de las familias invitadas), ni si tienen foto de boda, ni a cuáles se les ha enviado la invitación. Las fotos por familia las ven el anfitrión y sus colaboradores; el orden de las familias, solo el anfitrión. En pantalla no cambia nada.",
    ],
  },
  {
    version: "63.1",
    cambios: [
      "Con el SQL ya subido y todo comprobado, la app deja de tener la reserva de leer el evento como antes: ahora solo lo pide al servidor.",
    ],
  },
  {
    version: "63",
    cambios: [
      "Seguridad: los datos del evento ya no se pueden leer directamente de la base sin pasar por la app. El enlace del grupo de WhatsApp (el primer filtro para llegar al tablón) y el email del anfitrión solo los da el servidor al anfitrión y, el enlace, al colaborador que publica las Novedades. Para los invitados y en pantalla no cambia nada.",
    ],
  },
  {
    version: "62.7",
    cambios: [
      "Aspecto más profesional, 3.ª parte (por dentro): los colores escritos a mano en las pantallas salen ahora todos del archivo central de colores de la app, también los translúcidos, el acuse de recibo y la lista de acomodadores. En pantalla no cambia nada, pero ya no pueden aparecer tonos «casi iguales». Una prueba avisa si alguien vuelve a escribir un color a mano. El mando de Música conserva su paleta propia.",
      "El aviso de «cambió su email de acceso» en Datos Colab. lleva el icono dibujado de información en vez del símbolo de teclado.",
    ],
  },
  {
    version: "62.6",
    cambios: [
      "En «Incompletos», quien ya tiene todos sus datos pero sigue ahí dice debajo, en rojo, qué le falta a su familia para pasar a «Familias»: «Falta la foto de boda, o marcar «No»», «Falta el año de boda» o «Faltan los datos de (Apellido, Nombre)». Antes la fila parecía completa y no se sabía por qué no avanzaba.",
    ],
  },
  {
    version: "62.5",
    cambios: [
      "El número de «Incompletos» cuenta las fichas que se ven en la sección: también a quien ya tiene sus datos pero su familia todavía no está cerrada (por ejemplo, un matrimonio sin foto de boda ni «No»). Antes solo contaba las de datos a medias, y podía salir sin número con fichas debajo.",
    ],
  },
  {
    version: "62.4",
    cambios: [
      "Aspecto más profesional, 2.ª parte: en el formulario del colaborador, «Invitados INCOMPLETOS (2)» pasa a «Incompletos (2)», en una sola línea y con el mismo título que «Familias». El botón de al lado, que era una píldora hecha a mano con el texto «Datos completos», es ahora el botón de la app con el avión de papel y el texto «Avisar», que dice lo que hace. Los dos botones de su ventana también son los de la app, a todo el ancho.",
    ],
  },
  {
    version: "62.3",
    cambios: [
      "En «Acciones», «Añadir invitado» pasa a decir solo «Añadir»: el icono de la persona con «+» ya dice que es un invitado.",
    ],
  },
  {
    version: "62.2",
    cambios: [
      "«Añadir invitado», en «Acciones»: el icono es ahora una persona con «+», que deja el mismo hueco hasta el texto que los demás (el «+» suelto dejaba más). Y al estar abierta, la opción solo cambia de color, sin negrita, para que el texto no llegue al borde.",
    ],
  },
  {
    version: "62.1",
    cambios: [
      "En los menús («Acciones», «Abrir sección…»), lo que está abierto ya no lleva un visto añadido que sacaba el texto del botón: se pinta en dorado con la letra verde.",
    ],
  },
  {
    version: "62",
    cambios: [
      "Aspecto más profesional, 1.ª parte: los símbolos de teclado (⚠, ✓, ▸, ▾, ✗) se cambian por iconos dibujados, los mismos del resto de la app. Los avisos llevan su triángulo o su visto delante, el menú marca lo que está abierto con un visto, y las filas del formulario llevan flechas del tamaño del candado.",
    ],
  },
  {
    version: "61.4",
    cambios: [
      "Todos los importes de la app se escriben igual, como en España: «47 €», y con coma solo si hay céntimos, «47,50 €». Antes convivían tres formatos («€ 141.00», «47,00 €» y «47 €»). También en el acuse de recibo y en Cuentas.",
    ],
  },
  {
    version: "61.3",
    cambios: [
      "Las preguntas sin texto (como «¿Descartar los cambios?») ya no dejan una franja vacía entre el título y los botones.",
    ],
  },
  {
    version: "61.2",
    cambios: [
      "Cerrar el formulario con una ficha a medio escribir ya no pierde lo escrito sin avisar: tanto la X de la ventana como la X de su cuadradito en la barra del móvil preguntan «¿Descartar los cambios?», igual que «Cancelar».",
    ],
  },
  {
    version: "61.1",
    cambios: [
      "El aviso rojo del pago pendiente se puede tocar en cualquier momento, no solo al vencer: pregunta «¿Ha pagado…?» y con «Sí» queda acreditado el pago. Con «No», «¿Va a ir a la fiesta?»: «No» lo deja en «No asiste»; «Sí», si el plazo sigue en curso, lo deja como está sin gastar otro plazo, y si ya venció, empieza uno nuevo.",
    ],
  },
  {
    version: "61",
    cambios: [
      "Al cobrar a una familia sin que paguen todos, por cada uno que no paga se pregunta «¿Va a ir a la fiesta?». «Sí»: su pago queda pendiente una semana, con un aviso en rojo bajo su familia. «No»: queda como «No asiste», deja de contar como confirmado y libera su sitio en la mesa.",
      "Si vence el plazo, el aviso lo dice y al tocarlo se vuelve a preguntar. Como mucho 3 plazos: después solo se puede marcar «No asiste», y en Progreso el anfitrión ve «último plazo vencido» en ese colaborador.",
      "En la Lista de invitados, quien no asiste se ve como «No asiste» (en rojo), aparte de los que todavía no han confirmado, con su propio recuadro y su opción en el filtro. Tocarlo lo vuelve a confirmar.",
    ],
  },
  {
    version: "60.4",
    cambios: [
      "En el móvil, el formulario a pantalla entera se ve como una ventana: ocupa todo el alto, con sus bordes a los lados y su X arriba para cerrarla. La barra de cuadraditos flota encima de su parte de abajo, y el contenido se puede subir por encima de ella.",
    ],
  },
  {
    version: "60.3",
    cambios: [
      "En el móvil, el formulario a pantalla entera se puede volver a desplazar: no dejaba bajar, y lo de abajo (por ejemplo «Guardar» y «Cancelar» al elegir quién paga en una familia) quedaba fuera de la pantalla.",
    ],
  },
  {
    version: "60.2",
    cambios: [
      "Los botones «Sí» y «No» de las preguntas ocupan ahora todo el ancho de la ventana, a partes iguales, y tienen la altura mínima del dedo. Con el texto corto habían encogido al ancho de una palabra y costaba acertar.",
    ],
  },
  {
    version: "60.1",
    cambios: [
      "En el móvil, el formulario a pantalla entera empieza debajo del letrero rojo del Modo Pruebas (y del de versión nueva): antes le tapaba el título. Y el letrero ocupa siempre una sola línea; si no cabe, se recorta el final.",
    ],
  },
  {
    version: "60",
    cambios: [
      "Cobrar y acreditar, por familias. En el formulario del colaborador, las familias con los datos ya completos pasan a «Familias»: una fila por familia con su pago («Pago · 188 €» o el sello «Pagado»), su nombre y su llegada. Quien viene solo es su propia familia. Las que aún tienen datos a medias siguen persona a persona en «Incompletos».",
      "Al tocar el pago o la llegada de una familia: «¿Pagan todos?» o «¿Han llegado todos?», Sí o No. Con «No» la familia se abre para elegir quién, cada uno con su ✓ o ✕ y la cuenta arriba («1 de 2»), y se guarda con «Guardar».",
      "Tocar el nombre de una familia enseña a sus miembros; los suyos abren su ficha, por si hay que corregir algo antes de pagar. La familia se ve entera aunque algún miembro lo lleve otro colaborador.",
    ],
  },
  {
    version: "59.1",
    cambios: [
      "Texto simplificado en los botones de las preguntas: ahora se responde «Sí» o «No» (antes «Sí, quitarla», «Sí, toda la familia», «Cancelar»…). Solo lo que borra para siempre sigue diciendo qué borra («Sí, eliminar», «Sí, borrar todo», «Sí, descartar»), para no borrar nada por un «Sí» con prisas.",
    ],
  },
  {
    version: "59",
    cambios: [
      "Progreso de recopilación: la fecha de uso de cada colaborador sale ahora del dato más fiable de Supabase, la hora exacta en que su sesión se renovó. Eso solo pasa con la app abierta y a la vista: al abrirla, y cada hora mientras sigue delante.",
    ],
  },
  {
    version: "58.9",
    cambios: [
      "Progreso de recopilación: la fecha de cada colaborador es ahora la última vez que USÓ la app, no la última vez que escribió su contraseña. Como la sesión se queda abierta días, antes decía \"hace 50 d\" de quien entraba a diario.",
    ],
  },
  {
    version: "58.8",
    cambios: [
      "El anfitrión que también es colaborador queda unido a su ficha de colaborador al entrar, como cualquier colaborador: una persona con dos papeles. En Progreso de recopilación ya no sale como \"sin cuenta\"; su recuadro dice cuándo entró.",
    ],
  },
  {
    version: "58.7",
    cambios: [
      "Progreso de recopilación: en el recuadro de cada colaborador, una línea nueva con su cuenta. Si la tiene, cuándo entró por última vez (\"hoy\", \"ayer\", \"hace 5 d\"); si todavía no se ha dado de alta, \"sin cuenta\" en rojo. Se actualiza al abrir la ventana y cada minuto.",
    ],
  },
  {
    version: "58.6",
    cambios: [
      "Corregido: el botón \"Abrir formulario\" del correo de aviso a un colaborador (\"Tus invitados asignados\") llevaba un enlace viejo. Quien lo abría sin haber iniciado sesión veía \"No tienes acceso\". Ahora lleva a la app, donde inicia sesión con su cuenta.",
    ],
  },
  {
    version: "58.5",
    cambios: [
      "Invitados → Acciones: sus opciones salen ahora en un panel que se queda abierto mientras trabajas. Elegir una opción o tocar fuera no lo cierra; su X sí, y la ventana de Invitados sigue abierta. Cerrar Invitados lo cierra también.",
      "El panel se mueve manteniéndolo pulsado y arrastrando, para apartarlo cuando tape al invitado que editas, y recuerda dónde lo dejaste. Un toque en una opción la usa, como siempre.",
    ],
  },
  {
    version: "58.4",
    cambios: [
      "Foto y año de boda, en bloque: con la foto puesta, Guardar exige el año. Avisa \"Falta el año de boda: con la foto, va su año\", abre el apartado Boda y marca el año en rojo.",
    ],
  },
  {
    version: "58.3",
    cambios: [
      "Formulario, apartado Boda: las tres celdas (año | foto de boda | No) se reparten a lo ancho, con más aire alrededor de las rayas.",
    ],
  },
  {
    version: "58.2",
    cambios: [
      "Formulario, apartado Boda: tres celdas separadas por una raya, año | foto de boda | No. La casilla \"Sí\" pasa a ser \"No\" (no tienen foto): \"Sí\" marcado sin foto confundía. Con «No» marcado, el hueco de la foto desaparece.",
      "Un matrimonio ya no se guarda sin la foto de boda o sin «No» marcado: Guardar avisa \"Falta la foto de boda: súbela, o marca «No» si no tienen\" y abre el apartado. Lo ya guardado no se toca.",
    ],
  },
  {
    version: "58.1",
    cambios: [
      "Pantalla de la tele: \"Arrastra esta ventana a la tele y pulsa\" y el botón \"Pantalla completa\" van sobre un fondo oscuro. Encima del logo, que es claro, el texto no se leía.",
    ],
  },
  {
    version: "58",
    cambios: [
      "Vídeo en Multimedia: arriba, dos pestañas, Audio (la música, como hasta ahora) y Vídeo. En Vídeo, tres botones: Logo, Fotos 1 y Fotos 2, con el que está en pantalla marcado. La música no se corta al cambiar de pestaña.",
      "La pantalla de la tele es una página propia: en el ordenador conectado a la tele, Multimedia → Vídeo → \"Abrir la pantalla\", se arrastra a la tele y se pulsa \"Pantalla completa\". El logo se ve en bucle desde el primer momento; Fotos 1 y Fotos 2 entran con un fundido, se ven una vez y vuelven solas al logo. Siempre en silencio: el sonido llegará en el paso 2.",
      "Los tres vídeos se cargan una vez en ese mismo ordenador (Multimedia → Vídeo → Vídeos de este ordenador) y quedan guardados en su navegador: esa noche no se descarga nada.",
      "Solo el anfitrión y quien tenga el permiso Multimedia pueden manejar la pantalla.",
    ],
  },
  {
    version: "57.3",
    cambios: [
      "La sección \"Música\" se llama ahora \"Multimedia\", con un icono de pantalla con el botón de reproducir: hoy maneja el sonido, y cuando se haga el vídeo irá dentro, en dos partes (Audio y Vídeo). Cambia en \"Abrir sección\" (anfitrión y colaborador), en la barra de cuadraditos del móvil y en el título de la ventana.",
    ],
  },
  {
    version: "57.2",
    cambios: [
      "Permiso nuevo, \"Multimedia\": el colaborador que lo tenga ve Música en su \"Abrir sección\" y maneja la música con el mando desde su propia cuenta, sin la del anfitrión. Uno solo para música y vídeo; quién lleva qué lo acuerdan entre ellos.",
    ],
  },
  {
    version: "57.1",
    cambios: [
      "En el móvil, el Formulario se abre a pantalla entera, como Música, y entra en la barra de ventanas con su cuadradito: casita, formulario y Música, y se pasa de uno a otro con un toque. Lo que tengas a medias en el formulario no se pierde al cambiar.",
      "El anfitrión que vuelve a su vista puede seguir tocando el cuadradito del formulario: la app vuelve sola a la vista de ese colaborador.",
    ],
  },
  {
    version: "57",
    cambios: [
      "Barra de ventanas en el móvil: al abrir Música aparecen abajo, del lado del pulgar, una casita (volver al inicio) y un cuadradito con la nota de Música. Tocar uno lo pone delante; se ve una sola pantalla a la vez y el mando sigue conectado aunque no esté delante.",
      "Encima de cada cuadradito, su X para cerrarlo, separada del icono para no tocarla sin querer; pregunta antes de cerrar. La casita no se cierra.",
      "En el móvil, Música ya no se abre en una pestaña aparte del navegador: va dentro de la app, igual de grande. En el ordenador sigue siendo su ventana propia.",
    ],
  },
  {
    version: "56.1",
    cambios: [
      "Música en una ventana ancha y baja: los cuadros de los momentos ya no pisan la tarjeta del reproductor (un nombre largo, como \"Sentar invitados y Cena\", los ensanchaba), y la fila de la cortinilla ya no se sale de la tarjeta del volumen: si no cabe, la tarjeta crece.",
    ],
  },
  {
    version: "56",
    cambios: [
      "Música del evento es ahora una página propia. Si se cierra la app, la música sigue sonando y el mando la sigue manejando. Al pulsar Música otra vez sale al frente la misma ventana, nunca un segundo reproductor: antes, al volver a abrirla, sonaban dos canciones a destiempo.",
      "Si por error se abre una segunda Música en el mismo aparato, avisa de que ya está abierta y no suena.",
      "En el móvil, el mando se abre en su propia pestaña: la app queda en la otra y se pasa de una a otra con el botón de pestañas del navegador. Y el móvil recuerda que es el mando: ya no lo pregunta cada vez.",
    ],
  },
  {
    version: "55",
    cambios: [
      "El mando de la música y el aviso de llegadas ya no aceptan a nadie sin sesión. Antes, cualquiera que conociera el nombre del canal podía pausar la música, cambiarla o meter llegadas falsas en el recuento. Ahora el mando solo obedece al anfitrión, y las llegadas, al anfitrión y a los colaboradores.",
    ],
  },
  {
    version: "54.3",
    cambios: [
      "Lista para acomodadores: al terminar, la app avisa de que las dos listas se han descargado y de dónde están. Ya no pasa en silencio.",
      "Las hojas llevan tres cabeceras: \"Familia\", el icono de la mesa y el de persona. En las filas quedan solo los números, y la columna del medio va en un tono muy suave para distinguir las tres.",
    ],
  },
  {
    version: "54.2",
    cambios: [
      "Lista para acomodadores: ahora sí llegan los dos PDF, por mesa y por familia (el navegador guardaba solo el segundo). Sin mesa, un \"NO\" en rojo en lugar del icono de la mesa tachado.",
    ],
  },
  {
    version: "54.1",
    cambios: [
      "Lista para acomodadores: en Lista de invitados → Imprimir, el botón \"Lista para acomodadores\" descarga dos PDF a la vez, uno ordenado por mesa y otro por familia. Una línea por familia, con la misma etiqueta que su invitación: el icono de la mesa y su número, el de persona y cuántos son, y la familia con sus nombres. Sin mesa, la mesa tachada en rojo. Hecho para imprimir en hoja blanca.",
    ],
  },
  {
    version: "54",
    cambios: [
      "Cuando un invitado está pagado, su ficha se cierra para el colaborador: ya no la puede abrir ni ver, y en su lugar sale un candado. Sobre esos datos ya se han sacado las listas de canciones, edades y alergias, así que solo el anfitrión los cambia. Si el colaborador quita el pago (una devolución), la ficha se vuelve a abrir.",
      "La foto de boda se cierra cuando la pareja ha pagado, y un colaborador solo puede subir la de sus propios matrimonios.",
      "Al marcar el pago, la pregunta avisa: \"Después ya no podrás cambiar sus datos ni su foto.\"",
    ],
  },
  {
    version: "53.8",
    cambios: [
      "Eliminar desde la Lista de invitados a quien es colaborador lo elimina del todo: la persona, su función de colaborador y su cuenta de acceso. Sus invitados quedan pendientes de un colaborador nuevo, y la app dice quiénes. Antes no dejaba borrarlo.",
    ],
  },
  {
    version: "53.7",
    cambios: [
      "Al publicarse una versión nueva con la app abierta, mientras se recarga sola sale \"Abriendo…\" en vez de un error (el que llegaba a Sentry).",
    ],
  },
  {
    version: "53.6",
    cambios: [
      "Al fallar la entrada, el mensaje dice qué hacer: si todavía no tienes cuenta, \"Crear cuenta\"; si no recuerdas la contraseña, \"He olvidado mi contraseña\". Sin decir si el correo está registrado, para que nadie pueda averiguarlo.",
    ],
  },
  {
    version: "53.5",
    cambios: [
      "Al eliminar un colaborador se borra también su cuenta de acceso (nunca la del anfitrión, ni una que use otra ficha), y la pregunta de eliminar lo avisa. El Deshacer sigue funcionando: la ficha vuelve, y la cuenta se une sola cuando esa persona la vuelva a crear.",
    ],
  },
  {
    version: "53.4",
    cambios: [
      "Seguridad: una cuenta nueva ya nunca se hace anfitriona sola, y un colaborador no puede cambiar el \"Email anfitrión\". Y una cuenta que ya existía se une sola a su ficha de colaborador al entrar, si el correo coincide y está confirmado.",
    ],
  },
  {
    version: "53.3",
    cambios: [
      "Crear cuenta con un email que ya la tiene: la app lo comprueba sola y lo dice (\"Ese email ya tiene cuenta. Entra con tu contraseña o pulsa «He olvidado mi contraseña».\"), en vez de decir que la cuenta está creada sin haber enviado nada.",
    ],
  },
  {
    version: "53.2",
    cambios: [
      "Arreglado: tras crear la cuenta, al pulsar \"Ya la he confirmado — entrar\" el formulario volvía sin la comprobación de seguridad y el botón \"Entrar\" no hacía nada. Le pasaba a todo colaborador nuevo.",
    ],
  },
  {
    version: "53.1",
    cambios: [
      "Si el servidor no contesta al abrir la app, a los 8 segundos lo dice (\"El servidor tarda en responder. Inténtalo en un momento.\") con un botón \"Volver a intentar\". Y ya no dice, en falso, que la cuenta no está vinculada cuando lo que pasa es que el servidor no responde.",
    ],
  },
  {
    version: "53",
    cambios: [
      "Entrar con el correo sin confirmar: en vez de \"Email o contraseña incorrectos\", la app dice que falta confirmar el correo y ofrece \"Reenviar correo de confirmación\". Y si se llega desde un enlace de correo caducado o ya usado, lo dice al entrar.",
    ],
  },
  {
    version: "52.4",
    cambios: [
      "Formulario del colaborador: en Boda, el recuadro de la foto ya no se sale por la derecha en el móvil (cajas del año más estrechas y menos hueco).",
    ],
  },
  {
    version: "52.3",
    cambios: [
      "Formulario del colaborador: al pie, \"* Obligatorios\" y, si falta algo, \"Faltan datos\", abreviados para que quepan en una línea junto a Guardar y Cancelar también en el móvil.",
    ],
  },
  {
    version: "52.2",
    cambios: [
      "Formulario del colaborador: al abrir un apartado ya no se repite su encabezado dentro, y una línea suave separa los apartados.",
    ],
  },
  {
    version: "52.1",
    cambios: [
      "Formulario del colaborador: los apartados vuelven al aspecto de antes, solo con una flecha grande en el lado del pulgar (sin tarjetas ni colores nuevos), y toda la línea se toca. En Boda, el año, la casilla y el recuadro de la foto van en una sola línea.",
    ],
  },
  {
    version: "52",
    cambios: [
      "Formulario del colaborador en seis apartados plegados, uno abierto a la vez: Año nac. · Email, Boda (solo a esposo o esposa), Canción, Observaciones, Alergias y Después del evento. Cerrado, cada uno enseña lo que tiene. Fuera las casillas \"Sí\": lo que no es obligatorio y se deja vacío no cuenta en \"datos X de Y\". En Alergias, \"Otras\" abre su campo. Al guardar con algo obligatorio vacío, se abre su apartado.",
    ],
  },
  {
    version: "51.4",
    cambios: [
      "Arreglado: en la Lista de invitados abierta en su ventana aparte, el \"Buscar...\" no dejaba escribir tildes. La tilde se escribe en dos pasos y la ventana principal devolvía el campo atrás justo en medio.",
    ],
  },
  {
    version: "51.3",
    cambios: [
      "\"Cuentas\" se llama ahora \"Contabilidad\", en el menú, en su ventana y en el panel del colaborador: así no se confunde con \"Mi cuenta\". Y \"Mi cuenta\" se distingue en el menú con fondo champán y letra verde, sin el rojo, que se queda para lo que borra.",
    ],
  },
  {
    version: "51.2",
    cambios: [
      "El sello rojo vuelve a la derecha, como en \"Abrir sección…\". En las líneas del menú va montado sobre el final del texto, para que el borde no lo corte.",
    ],
  },
  {
    version: "51.1",
    cambios: [
      "El sello rojo va a la izquierda, en el botón \"Abrir sección…\" y en las líneas del menú: a la derecha lo cortaba el borde.",
    ],
  },
  {
    version: "51",
    cambios: [
      "Todos los botones en un solo sitio: \"Abrir sección…\". El anfitrión tiene dentro \"Mi cuenta\", en su orden alfabético. El colaborador tiene ahora su propio \"Abrir sección…\" con Formulario, Mi cuenta y, si tiene permiso, Datos evento, Invitaciones y Novedades; el sello rojo de sus fichas incompletas late encima del botón. El anfitrión, que también es colaborador, ve el suyo en su botón (se le reconoce por su email).",
    ],
  },
  {
    version: "50.5",
    cambios: [
      "Formulario del colaborador: fuera el \"datos X de Y\" repetido (ya lo dice la fila). El importe sube a la línea de la familia, y el nombre del invitado gana tamaño.",
    ],
  },
  {
    version: "50.4",
    cambios: [
      "Formulario del colaborador: al pulsar Guardar con algo sin rellenar, la pantalla va al primer dato que falta y deja el cursor ahí; cada dato que falta late en rojo hasta rellenarlo, y junto a Guardar pone \"Faltan datos por rellenar\".",
    ],
  },
  {
    version: "50.3",
    cambios: [
      "Formulario del colaborador: arriba, en pequeño, la familia y los datos que faltan. Debajo, el nombre con su zona (letra un punto más grande) y el importe en el extremo derecho, al revés de color (dorado sobre verde), para que no compitan.",
    ],
  },
  {
    version: "50.2",
    cambios: [
      "Formulario del colaborador: \"Familia …\" arriba del todo, en letra pequeña, y la zona al lado del nombre.",
    ],
  },
  {
    version: "50.1",
    cambios: [
      "Formulario del colaborador: \"* Campos obligatorios\" pasa al pie, sin fondo, junto a Guardar y Cancelar.",
    ],
  },
  {
    version: "50",
    cambios: [
      "Formulario del colaborador más simple: arriba solo \"* Campos obligatorios\"; el email lleva asterisco cuando le toca a esa persona, en vez del aviso largo. Lo escrito no se sube hasta pulsar \"Guardar\", al final del formulario, y \"Guardar\" no deja subirlo sin los obligatorios: los marca en rojo. \"Cancelar\" pregunta \"¿Descartar los cambios?\" y no sube nada. Ya no hay botón \"Cerrar\" arriba, y con una ficha abierta solo se sale por esos dos botones.",
    ],
  },
  {
    version: "49.2",
    cambios: [
      "La invitación de una familia sin mesa dice \"Sin mesa\", más corto: \"Sin mesa asignada\" no cabía en el recuadro.",
    ],
  },
  {
    version: "49.1",
    cambios: [
      "Modo Pruebas: al pulsarlo sale directamente la pregunta (activar o desactivar), sin la ventana de antes. Y la invitación de una familia sin mesa dice \"Sin mesa asignada\" en vez de dejar el hueco vacío.",
    ],
  },
  {
    version: "49",
    cambios: [
      "Modo Pruebas para probarlo todo: mientras está activo puedes enviar la invitación sin pago, mesa ni email, marcar el pago sin datos y la llegada sin datos, sin pago y con las llegadas cerradas. Todos los correos te llegan solo a ti, con \"[PRUEBA] para …\" en el asunto. Los colaboradores solo ven \"Modo pruebas. Se restaurará en unos minutos.\" Ya no hay que elegir qué colaboradores siguen trabajando.",
    ],
  },
  {
    version: "48",
    cambios: [
      "Ubicación del evento en el correo de la invitación: en Configuración → Datos del evento, debajo de Dirección, hay un campo nuevo, \"Enlace de Google Maps\". Con él puesto, el correo de la invitación lleva un botón \"Ubicación del evento\" que abre el restaurante en Google Maps. Vacío, sale sin botón.",
    ],
  },
  {
    version: "47.5",
    cambios: [
      "Invitaciones: el texto de arriba dice ahora solo lo que hace: \"Cuando han pagado, genera la invitación familiar con su mesa ya asignada. Se envía al email de la familia registrado en la app.\"",
    ],
  },
  {
    version: "47.4",
    cambios: [
      "Arreglado: los botones de las preguntas (\"Sí, quitarla\", \"Sí, lo lleva\"...) no hacían nada en el ordenador. Al apretarlos, la ventana de detrás se ponía delante y tapaba la pregunta. Vale para todas las ventanas.",
    ],
  },
  {
    version: "47.3",
    cambios: [
      "Arreglado en Invitaciones: \"Quitar y usar la plantilla incluida\" pulsaba también \"Subir\", y subir no llegaba a abrir el archivo. El mismo fallo podía darse en la portada, la imagen de WhatsApp, las plantillas de email y la foto de boda: arreglado en todas a la vez.",
    ],
  },
  {
    version: "47.2",
    cambios: [
      "Antes de subir una plantilla de invitación, la app pregunta si lleva el sello PAGADO: la plantilla DEBE traerlo dibujado, porque la app no lo añade.",
    ],
  },
  {
    version: "47.1",
    cambios: [
      "La pregunta de la familia, con botones como los de toda la app: \"Sí, toda la familia\" y \"No, solo Juan\", en vez de un \"Sí\" y un \"No\" pelados.",
    ],
  },
  {
    version: "47",
    cambios: [
      "Pago y llegada para toda la familia: al marcar (o quitar) el pago o la llegada de uno, la app pregunta si es para toda la familia, con Sí o No. Al cobrar enseña lo que paga cada uno y el total. Vale aunque un cónyuge lo lleve otro colaborador: a ese le aparecerá ya pagado o llegado. Si alguien de la familia todavía no puede (le faltan datos, o no ha pagado para la llegada), lo dice y solo deja marcar a esa persona.",
    ],
  },
  {
    version: "46.6",
    cambios: [
      "Formulario del colaborador: vuelven la campana y la palabra \"datos\" (\"datos 0 de 6\"). Con el nombre ya entero, caben.",
    ],
  },
  {
    version: "46.5",
    cambios: [
      "Formulario del colaborador: cada fila enseña solo lo de su ronda. Con datos a medias, \"0 de 6\" y el nombre (sin campana ni la palabra \"datos\"); el pago y el check de llegada aparecen cuando los datos están completos. El nombre ya cabe entero.",
    ],
  },
  {
    version: "46.4",
    cambios: [
      "Diseño app avisa cuando toca repasar el documento: si crece más de 150 palabras en un día, el sello de palabras se pone rojo (\"hoy +180 · repasar\") y el botón \"Diseño app\" de Mi cuenta lleva un puntito rojo. El repaso lo hace Claude leyendo, buscando ideas repetidas o contrarias.",
    ],
  },
  {
    version: "46.3",
    cambios: [
      "Diseño app: la frase de arriba pasa a ser \"Documento para construir la app\", más corta, y ya cabe en una línea.",
    ],
  },
  {
    version: "46.2",
    cambios: [
      "Diseño app: el sello de palabras dice lo que subió o bajó el documento en el día, con \"hoy\" delante: por ejemplo \"4557 palabras (hoy −7777)\". Cada día empieza de cero, en hora de Canarias; si ese día no se toca, no sale nada.",
    ],
  },
  {
    version: "46.1",
    cambios: [
      "Diseño app: el sello de palabras dice cuánto creció o encogió el documento con el último cambio, por ejemplo \"4533 palabras (−4)\". Es la señal de que engorda.",
      "El documento tiene salvaguardas automáticas: 5.000 palabras como mucho, ninguna trampa de más de 8 líneas, ninguna fecha, y todo archivo o función que nombra tiene que existir.",
    ],
  },
  {
    version: "46",
    cambios: [
      "Diseño app: las reglas de la Parte 1 van numeradas dentro de cada sección (se puede citar \"1.6, regla 3\"), y la app las cuenta: \"PARTE 1 — 12 secciones\" y debajo \"63 reglas que hay que obedecer siempre\".",
    ],
  },
  {
    version: "45.9",
    cambios: [
      "Diseño app: el título de cada parte lleva la cifra dentro y todo en una línea: \"PARTE 1 — 12 secciones de reglas que hay que obedecer siempre · 3284 palabras\" y \"PARTE 2 — 10 trampas ya pagadas · 759 palabras\".",
    ],
  },
  {
    version: "45.8",
    cambios: [
      "Diseño app: bajo el título de cada parte pone ahora \"12 secciones · 3284 palabras\" y \"10 trampas · 759 palabras\", en su propia línea (antes \"12 · 3284\" se leía como una sola cifra). Y el total de arriba es la suma exacta de las partes.",
    ],
  },
  {
    version: "45.7",
    cambios: [
      "Reinicios y Borrado total decían \"se descargará una copia de seguridad\" y \"no se puede deshacer\". Las dos cosas eran falsas desde la v34: ya no se descarga nada, se guarda una copia en el servidor y se puede deshacer con el botón «Deshacer» de la misma ventana.",
    ],
  },
  {
    version: "45.6",
    cambios: [
      "Diseño app: cuando una norma lleva una lista dentro, ahora sale con sangría debajo de su norma, y la numeración sigue seguida (antes volvía a empezar en 1 y era un lío citar un número).",
    ],
  },
  {
    version: "45.5",
    cambios: [
      "Diseño app: los sellos salen de la cabecera y van debajo de la primera frase, que ahora es grande y en negrita, en una sola línea.",
    ],
  },
  {
    version: "45.4",
    cambios: [
      "Diseño app: en la cabecera de la ventana, dos sellos verde y dorado con el total de palabras del documento y el día y la hora de su último cambio.",
    ],
  },
  {
    version: "45.3",
    cambios: [
      "En Novedades, si un cambio no se puede guardar (por ejemplo, sin conexión), ahora sale un aviso dentro de la ventana. Antes la lista volvía a como estaba sin decir nada, y lo escrito desaparecía sin explicación.",
    ],
  },
  {
    version: "45.2",
    cambios: [
      "En Novedades, si el navegador no deja copiar el enlace, ahora sale un aviso dentro de la ventana con el enlace a la vista para copiarlo a mano. Antes salía una ventanita del navegador, que en las ventanas emergentes puede colgarse.",
    ],
  },
  {
    version: "45.1",
    cambios: [
      "Ahora sí aparece «Diseño app» en Mi cuenta. En la 45 estaba construido pero no se veía: el aviso de mostrarlo se perdía por el camino.",
    ],
  },
  {
    version: "45",
    cambios: [
      "Nuevo en Mi cuenta: «Diseño app». Es el documento con el que se construye la app, para que puedas consultarlo tú mismo, plegado por secciones y con lo que pesa cada una. Se actualiza solo con cada versión.",
      "Se puede dar permiso a un colaborador para verlo desde la ventana Permisos («Ver el diseño de la app»). Es un permiso de vista: no deja cambiar nada.",
    ],
  },
  {
    version: "44",
    cambios: [
      "La portada y la plantilla de la invitación dejan de guardarse DENTRO de la ficha del evento y pasan al almacén. Eran 830 KB que se descargaban enteros cada vez que alguien abría la app, y otra vez cada minuto.",
      "Las dos que ya estaban dentro se sacan volviéndolas a subir una vez desde la propia app: no hace falta ningún botón especial ni ningún paso raro.",
    ],
  },
  {
    version: "43.2",
    cambios: [
      "Arreglado el «Algo ha fallado» al filtrar por Acomodador en la Lista de invitados. Era un fallo mío de la versión anterior: la lista se filtraba antes de que existiera uno de los valores que necesitaba. Los datos nunca estuvieron en peligro.",
    ],
  },
  {
    version: "43.1",
    cambios: [
      "El filtro de la columna «Función» ya incluye «Colaborador»: llevar 10 o 12 invitados es una función del día, igual que ser acomodador. Ordenar por esa columna también los agrupa.",
      "Y «Sin función» pasa a significar sin NINGÚN papel del día: un colaborador ya no aparece ahí, porque función tiene.",
    ],
  },
  {
    version: "43",
    cambios: [
      "En la Lista de invitados, quien además es colaborador lleva un filete dorado en el borde izquierdo de su fila y el nombre en negrita. Antes era una estrellita detrás del nombre, tan pequeña y tan clara que no se veía.",
      "El filete va en el BORDE y no en el fondo a propósito: el fondo rojo que late sigue siendo solo del invitado al que le faltan datos, así que una fila puede ser las dos cosas sin confundirse.",
    ],
  },
  {
    version: "42.9",
    cambios: [
      "La Revisión avisa si la misma persona está dos veces en la lista. Cada ficha cuenta por separado en el aforo, en la mesa y en las invitaciones, y hasta ahora un doble solo se veía al añadirlo, nunca después. Si son dos personas distintas que se llaman igual, se marca como excepción.",
    ],
  },
  {
    version: "42.8",
    cambios: [
      "A las personas se las nombra «Apellido, Nombre» en toda la app, también en los avisos y en las preguntas de confirmación, que decían «Juan Gatell». El buscador acepta las dos formas: puedes escribir «Gatell, Juan» o solo «juan».",
    ],
  },
  {
    version: "42.7",
    cambios: [
      "En «¿Quién lo atiende?» todos salen con su apellido y la lista va ordenada por él. Antes, quien solo era invitado con rol de trabajo salía con el nombre de pila suelto y al final de la lista.",
      "La Revisión de la lista avisa de los colaboradores que están invitados pero cuya cuenta no está unida a su ficha. Ese enlace decide si su email cuenta para su familia, si el motor de invitaciones los encuentra y si les sale la ★ en la lista.",
    ],
  },
  {
    version: "42.6",
    cambios: [
      "Los nombres duplicados de «¿Quién lo atiende?» ya se juntan de verdad: antes solo se reconocía a la misma persona si el colaborador estaba enlazado a su ficha de invitado, y ninguno lo está. Ahora también se reconocen por nombre y apellido.",
    ],
  },
  {
    version: "42.5",
    cambios: [
      "En «¿Quién lo atiende?» cada persona sale una sola vez: quien es colaborador y además acomodador aparecía dos veces, una en cada lista. Ahora va en una línea, con su rol de trabajo al lado.",
      "Al desplegar «¿Quién lo atiende?» en un bloque nuevo ya se ve la lista: antes, hasta que no elegías Interno o Externo, debajo de los dos botones no aparecía nada.",
    ],
  },
  {
    version: "42.4",
    cambios: [
      "En la imagen del cronograma, el ancho de cada recuadro vuelve a ser proporcional a sus minutos en TODO el dibujo, no solo dentro de su fila: antes cada fila se estiraba hasta el borde, así que un bloque corto que cayera solo en su fila salía enorme. Ahora el bloque más largo ocupa una fila entera y los demás se miden contra él.",
    ],
  },
  {
    version: "42.3",
    cambios: [
      "Arreglado el error \"No se pudo guardar la configuración del evento\" que salía al tocar el Cronograma: la app mandaba la ficha entera del evento (con las dos imágenes dentro, unos 830 KB) cada vez que cambiabas una letra, y la base de datos cortaba el guardado por tardar demasiado. Ahora solo se manda lo que cambia.",
    ],
  },
  {
    version: "42.2",
    cambios: [
      "Cronograma: «¿Quién lo atiende?» se pliega con la misma pieza que el resto de la app, así que se abre y se ve igual que cualquier otra sección plegada.",
      "Reinicios: la explicación de cinco líneas que había encima del formulario pasa al pie de la ventana, plegada. Lo que protege de verdad (la copia de seguridad y escribir REINICIAR) sigue saliendo al confirmar.",
    ],
  },
  {
    version: "42.1",
    cambios: [
      "En la lista del colaborador, todas las filas van en columnas fijas: los nombres empiezan todos en el mismo sitio y el botón de llegada cae siempre en la misma columna, a la derecha. Si un nombre no cabe se recorta con puntos suspensivos; entero se lee al abrir la ficha.",
      "Todos los botones de la fila miden lo mismo de alto, así que ninguno se deforma por llevar un nombre largo.",
      "\"Pendiente de pago\" pasa a llamarse \"Pago pendiente\".",
    ],
  },
  {
    version: "42",
    cambios: [
      "En el formulario del colaborador, la zona del invitado se ve resaltada con la misma pastilla dorada que el importe. Es solo para mirarla: ahí no se cambia.",
      "El aviso de que a la familia le falta el email ya dice quién puede darlo: a un matrimonio le basta con el de uno de los dos, quien viene sin pareja lo tiene obligatorio, y a un menor no se le pide.",
    ],
  },
  {
    version: "41.7",
    cambios: [
      "La columna nueva ya está como las demás: \"Función\" de título arriba, \"Todos\" de filtro abajo, y se puede ordenar por ella igual que por el resto.",
    ],
  },
  {
    version: "41.6",
    cambios: [
      "El filtro de la última columna se llama \"Función\": es la palabra que usas tú para lo que hace cada uno el día del evento.",
    ],
  },
  {
    version: "41.5",
    cambios: [
      "El filtro nuevo dice \"Trabajo\" en vez de \"Todos\": está en la columna de los iconos, que no tiene título, y había dos filtros de \"rol\" sin forma de distinguirlos.",
    ],
  },
  {
    version: "41.4",
    cambios: [
      "El filtro de rol de trabajo ya tiene el mismo aspecto que los demás: llevaba el estilo de las columnas estrechísimas, sin flecha y centrado.",
    ],
  },
  {
    version: "41.3",
    cambios: [
      "En Invitaciones, los ajustes de la plantilla se pliegan: lo que se viene a hacer ahí es mandar invitaciones, no cambiar la imagen.",
      "Y corregido un texto que llevaba meses mintiendo: decía que la app no podía enviar correos, cuando hay un botón de enviar por email justo debajo.",
    ],
  },
  {
    version: "41.2",
    cambios: [
      "Filtro por rol de trabajo en la Lista de invitados: ya puedes ver de un vistazo quiénes son los acomodadores, o quién no tiene ningún rol. Está en la última columna, la de los iconos.",
    ],
  },
  {
    version: "41.1",
    cambios: [
      "Terminado el blindaje de la Lista de invitados: las 16 operaciones que tocan tus datos ya están fuera de la pantalla, con 27 pruebas automáticas.",
      "Nuevo aviso: si cambias el apellido o el grupo familiar de alguien que tiene familia en la lista, se te dice cuántos se quedan atrás — porque a partir de ahí ya no se sentarán juntos.",
    ],
  },
  {
    version: "41",
    cambios: [
      "Primera ronda para blindar la Lista de invitados: añadir, importar y eliminar salen de la pantalla y pasan a tener 14 pruebas automáticas. No cambia nada de lo que ves.",
      "Y de paso aparecieron dos fallos que llevaban ahí desde el principio: importar dos veces la misma lista duplicaba a todo el mundo en silencio, y borrar a un invitado que además es colaborador le dejaba la cuenta sin ficha sin avisar. Los dos, corregidos.",
    ],
  },
  {
    version: "40.3",
    cambios: [
      "El ojo para ver la contraseña, en los cuatro sitios donde se escribe una: entrar, crear cuenta y las dos de cambiarla.",
      "Y en el tablón, cuando un invitado no acierta su nombre, se le dice en qué se ha podido equivocar: primero el apellido, después el nombre, y que las mayúsculas y las tildes dan igual.",
    ],
  },
  {
    version: "40.2",
    cambios: [
      "Al crear la cuenta, el colaborador ya no se queda mirando el mismo formulario sin saber si funcionó: sale una pantalla entera que dice que su cuenta está creada y que revise el correo, avisando de que suele caer en spam.",
      "Y el correo con el que los invitas también lo avisa antes, para que vayan a buscarlo.",
    ],
  },
  {
    version: "40.1",
    cambios: [
      "El mismo arreglo de la v40, aplicado a todo lo demás: novedades, fotos de boda, mesas, colaboradores, gastos y orden de familias. Ninguno vuelve a mandar la lista entera al guardar.",
      "Hacía falta porque tú eres anfitrión y colaborador a la vez: con el móvil y el portátil abiertos, ya son dos personas escribiendo.",
    ],
  },
  {
    version: "40",
    cambios: [
      "Arreglado un fallo que aún no había dado la cara: al guardar la Lista de invitados se mandaba la lista entera, así que podías borrar sin enterarte lo que un colaborador acabara de rellenar en ese minuto. Ahora se manda solo lo que has cambiado tú.",
      "Con un colaborador era casi imposible que pasara. Con cinco rellenando a la vez, no.",
    ],
  },
  {
    version: "39.4",
    cambios: [
      "La nota de privacidad ya se puede editar, en Datos del evento, con el mismo editor que los textos de email (formato, deshacer e historial).",
      "La puede cambiar quien tenga el permiso \"Editar los datos del evento\". No basta con el de Novedades: la nota dice tus plazos y lo que te comprometes a hacer con los datos de la gente.",
    ],
  },
  {
    version: "39.3",
    cambios: [
      "El tablón del invitado lleva al pie un link discreto, \"Tus datos, en claro\", que abre la nota de privacidad en una ventana.",
    ],
  },
  {
    version: "39.2",
    cambios: [
      "En el formulario de cada invitado, una casilla: \"Autorizo expresamente a que guarden mis datos\". Nace desmarcada: la marca quien contesta, no quien rellena.",
      "El Borrado total la respeta: quien autorizó se queda con sus datos personales, y se le quita todo lo de este evento (mesa, pago, confirmación y colaborador). La pregunta de seguridad dice cuántos son.",
    ],
  },
  {
    version: "39.1",
    cambios: [
      "El invitado vuelve a ver el tablón completo: la fila de la fecha se enseña siempre, y cuando no hay día cerrado pone \"No hay fecha confirmada\", igual que lo ves tú.",
      "Retirada la opción \"Ocultar la fecha en el tablón\": era un parche para el mismo problema, y escondía la fila entera sin explicar por qué.",
    ],
  },
  {
    version: "39",
    cambios: [
      "En Datos del evento, una casilla \"Todavía no hay fecha confirmada\": al marcarla, la portada y el tablón dicen \"No hay fecha confirmada\" en vez de una raya, y las invitaciones salen sin fecha.",
      "La fecha escrita no se borra: el año sigue haciendo falta para calcular los aniversarios de cada matrimonio, y si se confirma ese mismo día no hay que volver a teclearlo.",
    ],
  },
  {
    version: "38.9",
    cambios: [
      "En el login, \"He olvidado mi contraseña\" y \"Crear cuenta\" pasan a ser links subrayados en gris suave, como en cualquier web, en vez de botones.",
      "Y el aviso del proyecto queda en una sola línea: \"Tienes permiso para ver el proyecto en GitHub\", donde esa última parte es el link.",
    ],
  },
  {
    version: "38.8",
    cambios: [
      "El acceso al proyecto deja de ser un botón grande y pasa a ser un link dorado, que armoniza mejor dentro del aviso.",
      "Y ya no repite la palabra GitHub: si el aviso de arriba lo dice, abajo basta con \"Link para acceder al proyecto\".",
    ],
  },
  {
    version: "38.7",
    cambios: [
      "El aviso vuelve a decir \"Tienes permiso para ver el proyecto en GitHub\", igual que dice los de edición. El link va debajo.",
      "Y el link respeta la mano elegida: a la derecha con el pulgar derecho, a la izquierda con el izquierdo. Se había quedado fijo a la izquierda.",
    ],
  },
  {
    version: "38.6",
    cambios: [
      "El link al proyecto en GitHub deja de estar escondido en \"Mi cuenta\": ahora está en el propio aviso que anuncia el permiso. Donde se anuncia es donde se entra.",
      "Va con relieve, como todo lo que se pulsa en la app, y dice claramente a dónde lleva.",
    ],
  },
  {
    version: "38.5",
    cambios: [
      "El aviso rojo \"Tienes permisos de edición\" ya no mete en la lista los permisos que solo dejan mirar (el mapa del sitio y el código de la app). Prometía algo que no era.",
      "Y la etiqueta \"Ver el código de la app\" deja de mencionar GitHub, que no le decía nada a quien no programa.",
    ],
  },
  {
    version: "38.4",
    cambios: [
      "Un tercer aro, el de más afuera, en un rojo más vivo que el burdeos de la app: así el borde de la onda se ve y no se disuelve en la foto.",
    ],
  },
  {
    version: "38.3",
    cambios: [
      "El latido del sello rojo gana un segundo aro, más grande y más suave: la onda llega casi el doble de lejos.",
    ],
  },
  {
    version: "38.2",
    cambios: [
      "El sello rojo late más fuerte: el halo casi dobla y el número crece un poco al latir.",
      "Y lleva un contorno blanco muy fino, para que se recorte bien sobre la foto y sobre las filas doradas.",
    ],
  },
  {
    version: "38.1",
    cambios: [
      "El número rojo del botón \"Abrir formulario\" late, igual que las fichas incompletas: mismo aviso, mismo latido. El botón no cambia.",
      "Más valores sueltos que se habían escapado del repaso de acabados (redondeos escritos como texto y opacidades de lo desactivado) pasan también a la escala.",
    ],
  },
  {
    version: "38",
    cambios: [
      "Acabado más fino, con el mismo estilo de siempre: los tamaños de letra pasan de 13 distintos a 6, los redondeos de esquina de 5 a 2, los grises del texto secundario de 9 a 2 y las sombras de 8 a 3.",
      "Un punto más de aire en tarjetas, paneles y formularios. Las tablas se quedan igual de compactas a propósito: con 140 invitados, más aire sería una lista que no cabe.",
      "El mando de la Música no se toca: tiene su propio aspecto, ya aprobado.",
      "Y para que no vuelva a desordenarse solo, hay una prueba que salta si alguien escribe un tamaño o un redondeo a mano.",
    ],
  },
  {
    version: "37.13",
    cambios: [
      "Corregido un fallo grave: si algún invitado tenía mesa asignada, no se podía salir del Modo Pruebas ni usar el Deshacer. La restauración devolvía los invitados antes que las mesas, y la mesa de cada uno apuntaba a una mesa que todavía no existía.",
      "Cuando algo falla, el aviso dice ahora el motivo exacto en letra pequeña, en vez de un \"no se pudo\" a secas.",
    ],
  },
  {
    version: "37.12",
    cambios: [
      "Ya no queda ni un aviso de los del navegador: todos salen en la ventana de la app, con el mismo aspecto que las preguntas de seguridad.",
      "Y salen en la ventana que estás mirando: si el aviso se dispara desde la Lista de invitados, Novedades o Música (que son ventanas aparte), aparece ahí y no en la pestaña de detrás.",
    ],
  },
  {
    version: "37.11",
    cambios: [
      "Email con casilla \"Sí\" marcada por defecto: si un adulto no da email, el colaborador la desmarca y deja de contar. Quien viene solo (S) tiene que darlo: para él no hay casilla.",
      "Al menos un email por familia (el del esposo o el de la esposa): si nadie de la familia lo tiene, el colaborador ve un aviso en el formulario, y la Revisión lo señala al anfitrión.",
    ],
  },
  {
    version: "37.10",
    cambios: [
      "Canción con la casilla \"Sí\" marcada por defecto, como la foto de boda: el colaborador escribe la canción o la desmarca, y ese \"no\" se guarda. Observaciones sigue sin marcar, y alergias sin ninguna casilla marcada (hay que contestar a propósito).",
    ],
  },
  {
    version: "37.9",
    cambios: [
      "Lista del colaborador: la sección \"Invitados NUEVOS\" pasa a llamarse \"Invitados INCOMPLETOS\" y recoge toda ficha que no esté en \"N de N\". El contador del botón \"Abrir formulario\" y el aviso \"Datos completos\" al anfitrión usan la misma regla.",
      "La ficha incompleta, más roja y con el latido más marcado.",
      "Los avisos de \"Datos completos\" y \"Pagos completos\" salen en una ventana de la app, no en la del navegador.",
    ],
  },
  {
    version: "37.8",
    cambios: [
      "Foto de boda con casilla \"Sí\", marcada por defecto. Si un matrimonio no tiene foto, el colaborador la desmarca: deja de contar como dato pendiente (vale para los dos cónyuges), en Aniversarios sale \"No tienen\" y la hoja de encargo ya no la espera.",
    ],
  },
  {
    version: "37.7",
    cambios: [
      "Lista del colaborador: cada ficha cerrada que no esté en \"N de N\" se ve con fondo rojo suave y un latido lento, para que se note sin molestar. Abierta no late.",
    ],
  },
  {
    version: "37.6",
    cambios: [
      "\"Datos X de Y\" de un invitado que también es colaborador: su email cuenta aunque lo haya puesto el anfitrión en Colaboradores (antes salía \"3 de 4\" en vez de \"4 de 4\").",
    ],
  },
  {
    version: "37.5",
    cambios: [
      "Formulario del colaborador: \"datos X de Y\" cuenta solo lo que se le pide a esa persona, así que completo es siempre \"N de N\" (un niño, por ejemplo, \"2 de 2\").",
      "Canción y observaciones llevan una casilla \"Sí\", como las alergias: sin marcar es \"no\", se quedan plegadas y no cuentan. Marcada, aparece el campo y cuenta. Desmarcarla con algo escrito pregunta antes de borrarlo.",
    ],
  },
  {
    version: "37.4",
    cambios: [
      "Revisión: excepciones. Junto a cada nombre hay un botón \"Excepción\" para dar por bueno un caso consciente (p. ej. la madre que va con el grupo de su hija para sentarse juntas). Pregunta antes, y la Revisión deja de avisar solo de ese caso; los demás casos iguales se siguen avisando. Abajo, en \"Excepciones permitidas\", se ven y se pueden quitar.",
    ],
  },
  {
    version: "37.3",
    cambios: [
      "Revisión de la Lista de invitados: botón \"Cerrar\" arriba y a la vista (antes tocar el título solo la plegaba y volvía a abrirse, y el cierre estaba al final de todo). Al cerrarla, la lista vuelve a como estaba antes de abrirla, aunque se haya pulsado algún nombre del informe.",
    ],
  },
  {
    version: "37.2",
    cambios: [
      "La Revisión avisa del colaborador que tenga menos de 10 o más de 12 invitados asignados, para que todos lleven el mismo trabajo y el mismo dinero a recoger. Pulsando su nombre, la lista enseña sus invitados. Los colaboradores sin ningún invitado no se avisan.",
    ],
  },
  {
    version: "37.1",
    cambios: [
      "La Revisión avisa del matrimonio con uno confirmado y el otro no: o falta confirmar al otro, o el que viene solo tiene que llevar P o S.",
    ],
  },
  {
    version: "37",
    cambios: [
      "Una familia no se separa en las mesas: al poner (o quitar) la mesa a uno, se pone (o se quita) a toda su familia confirmada. Si no caben todos, no se sienta a nadie y la app dice cuántos son y cuántos sitios quedan.",
      "Al confirmar a alguien cuya familia ya tiene mesa, se sienta con los suyos.",
      "La Revisión avisa de las familias que ya estaban repartidas en varias mesas.",
    ],
  },
  {
    version: "36.3",
    cambios: [
      "Las fotos de matrimonio, sobre champán en vez de verde: una línea dorada muy fina y aire hasta la foto, como un paspartú. En las miniaturas y en la vista en grande, en Aniversarios y en el formulario del colaborador.",
    ],
  },
  {
    version: "36.2",
    cambios: [
      "El año de boda se comparte entre los dos cónyuges, como la foto: el colaborador lo escribe en la ficha de uno y aparece también en la del otro. Antes el otro se quedaba sin año, o con uno distinto.",
    ],
  },
  {
    version: "36.1",
    cambios: [
      "La vibración en el iPhone, de verdad: Apple cerró en iOS 26.5 la forma que usaba la 36, así que no vibraba. Ahora cada botón lleva dentro un interruptor invisible que el dedo toca, y eso sí hace vibrar al iPhone.",
      "El clic se oye más (el de la 36 era casi inaudible en el altavoz del móvil). Con el iPhone en silencio no suena, como los clics del teclado.",
      "Mesas: los botones van del lado del pulgar, y \"Auto-asignar\" pierde el \"(preliminar)\".",
    ],
  },
  {
    version: "36",
    cambios: [
      "Todo lo que se pulsa tiene relieve y se hunde al tocarlo, también los desplegables de las tablas (asignar mesa, colaborador), los títulos que se pliegan y lo que antes era texto subrayado (\"Vaciar mesa\", \"Entendido\"…). Al pulsar suena un clic muy suave y el móvil vibra.",
      "Todos los botones de quitar son el mismo círculo rojo: X para quitar, papelera para borrar para siempre. Se ven pequeños, pero el dedo acierta en la medida mínima de un móvil (44 px).",
      "Nada se quita ni se borra sin preguntar antes. Hasta ahora, eliminar un invitado, un colaborador o una novedad se hacía de un solo toque.",
      "Las preguntas salen en una ventana de la app, no en la del navegador.",
      "Estado de cuentas: sus tres partes (Resumen, Recaudado por colaborador, Gastos) plegadas y solo una abierta a la vez, como en el tablón.",
    ],
  },
  {
    version: "35",
    cambios: [
      "Pulgar derecho o izquierdo: la primera vez que se entra desde el móvil, una ventanita pregunta con qué mano se usa, y los botones se colocan de ese lado. El móvil lo recuerda. Se cambia cuando se quiera en Mi cuenta. En el ordenador no cambia nada.",
    ],
  },
  {
    version: "34.10",
    cambios: [
      "Mi cuenta, todavía más estrecha: en el móvil ya no ocupa casi toda la pantalla. Lo de dentro —una contraseña, un email y los botones— cabe de sobra.",
    ],
  },
  {
    version: "34.9",
    cambios: [
      "Los botones de Mi cuenta, más estrechos: miden lo mismo que las filas del menú \"Abrir sección…\", y los rótulos se abrevian para caber (\"Código app\", \"Errores app\", \"Cambiar clave\").",
    ],
  },
  {
    version: "34.8",
    cambios: [
      "Los botones de Mi cuenta son ahora iguales que los del menú \"Abrir sección…\": misma pastilla, icono a la izquierda, y todos del ancho que marca el texto más largo. A la derecha, para el pulgar.",
      "La explicación sobre el email de acceso baja al pie de la ventana, plegada: la abre quien la necesite.",
    ],
  },
  {
    version: "34.7",
    cambios: [
      "Los botones de Mi cuenta van ahora a la derecha de la ventana, todos del mismo ancho: la app se maneja con el pulgar derecho.",
    ],
  },
  {
    version: "34.6",
    cambios: [
      "Todos los botones de Mi cuenta vuelven al estilo de inicio —la pastilla verde con letra dorada de la portada— y miden todos lo mismo, incluidos \"Cambiar contraseña\" y \"Cambiar email\".",
    ],
  },
  {
    version: "34.5",
    cambios: [
      "Mi cuenta es ahora una ventana estrecha, del ancho de un móvil, también en el ordenador: solo tiene una contraseña, un email y unos pocos accesos.",
      "Y esos accesos (Cerrar sesión, Novedades, Mapa del sitio…) miden todos lo mismo, en vez de cada uno lo que su texto.",
    ],
  },
  {
    version: "34.4",
    cambios: [
      "En Mi cuenta hay un botón nuevo, \"Errores de la app\", que abre directamente el panel donde se ven los fallos. Solo lo ve el anfitrión.",
    ],
  },
  {
    version: "34.3",
    cambios: [
      "Registro de errores: si a alguien le falla algo en la app, el fallo llega solo a Sentry, con la pantalla, el aparato y lo que pasó. Antes no quedaba rastro salvo que te lo contaran.",
      "Los avisos no llevan datos de los invitados: ni nombres, ni emails, ni la llave del tablón. Solo el error técnico.",
    ],
  },
  {
    version: "34.2",
    cambios: [
      "Nuevo permiso \"Ver el código de la app\": a quien se lo marques le aparece en Mi cuenta un enlace al código en GitHub. Pensado para el desarrollador que revisa la app: lo encuentra ahí dentro sin tener que mandárselo por otro lado.",
      "Ojo: el código está publicado, así que el permiso decide quién ve el enlace, no quién puede entrar.",
    ],
  },
  {
    version: "34.1",
    cambios: [
      "La app pesa casi tres veces menos al abrirla: lo primero que se descarga baja de 1,2 MB a 443 KB. Quien más lo nota es el invitado que abre el tablón desde el móvil.",
      "Lo que casi nunca se usa —el generador de PDF de los acuses o este historial— se descarga ahora solo cuando lo abres.",
      "La ventana de Música se queda siempre cargada a propósito: en el local no puede quedarse esperando al wifi.",
    ],
  },
  {
    version: "34",
    cambios: [
      "Deshacer de verdad. Antes de un reinicio, del borrado total o de salir del Modo Pruebas, la app guarda una copia EN EL SERVIDOR y aparece un botón \"Deshacer\" con la hora.",
      "Lo pulsas y todo vuelve a como estaba. Sin archivos, sin adjuntar nada a nadie.",
      "Se acabaron las descargas automáticas de copias: no se podían volver a subir a ninguna parte, así que no servían de nada.",
      "Solo se guarda la última: deshacer algo de anteayer sigue siendo cosa de la copia nocturna.",
    ],
  },
  {
    version: "33",
    cambios: [
      "La ventana del colaborador se abre con todo plegado, como Novedades: \"Tus datos\" y \"Estado de cuentas\" ya no ocupan sitio hasta que los abres.",
      "Solo puede haber una cosa abierta a la vez. Al abrir la ficha de un invitado se cierra lo demás.",
      "En el móvil, la ficha abierta es lo único en pantalla: para ver otra cosa hay que cerrarla. En el ordenador se sigue viendo la lista entera.",
    ],
  },
  {
    version: "32.5",
    cambios: [
      "Ahora sí: los títulos de los campos del formulario (EMAIL, AÑO NAC., CANCIÓN…) se ven en verde sobre el dorado. En la versión anterior el cambio no llegaba a aplicarse.",
    ],
  },
  {
    version: "32.4",
    cambios: [
      "Todo el texto del formulario del colaborador va ya en el mismo verde que el nombre de la persona. Quedaban letras en dorado que sobre el fondo dorado casi no se leían.",
      "El importe vuelve a fondo dorado con letra verde, pero en un dorado más claro que la ficha y con un filete verde fino, para que se recorte.",
      "Y más separación entre el año de boda y la foto.",
    ],
  },
  {
    version: "32.3",
    cambios: [
      "El importe del formulario lleva un filete verde muy fino, para que se recorte bien sobre el dorado de la ficha.",
    ],
  },
  {
    version: "32.2",
    cambios: [
      "El formulario del colaborador adopta la combinación de Aniversarios: la ficha en dorado con las letras en verde, sobre fondo verde.",
      "El importe se invierte para seguir destacando: ahora va en verde con letra dorada.",
    ],
  },
  {
    version: "32.1",
    cambios: [
      "La foto de boda del formulario del colaborador se ve y se maneja igual que en Aniversarios: recuadro en 16:9, se toca para subirla y, si ya está, se abre en grande.",
      "Desde esa vista grande se cambia la foto, y la papelera pide confirmación antes de borrarla.",
      "Fuera el botón \"Subir foto\" y la miniatura cuadrada: eran otra manera de hacer lo mismo.",
    ],
  },
  {
    version: "32",
    cambios: [
      "Retirado el botón \"Backup\" de Configuración. No tenía utilidad real: guardaba menos de la mitad de los datos y no se podía restaurar.",
      "La copia de seguridad de verdad se sigue haciendo sola cada noche, completa, fuera de la app.",
      "Y la copia que se descarga antes de un borrado o un reinicio sigue igual: esa no dependía de este botón.",
    ],
  },
  {
    version: "31.9",
    cambios: [
      "En el formulario del colaborador, el importe se ve al revés que el resto: fondo dorado y letra verde, y un punto más grande. Es el dato que más se mira.",
      "Y más aire entre el año de boda y el botón de subir foto, que estaban pegados.",
    ],
  },
  {
    version: "31.8",
    cambios: [
      "Arreglado el botón \"Acciones\" de la Lista de invitados, que se rompió al unificar los botones: había perdido el color claro sobre la barra verde y el enlace con su desplegable.",
    ],
  },
  {
    version: "31.7",
    cambios: [
      "\"Subir foto\" y \"Cerrar\" son ya idénticos: mismo alto, misma letra y el mismo contorno dorado. Antes el primero era más pequeño y llevaba otro borde.",
    ],
  },
  {
    version: "31.6",
    cambios: [
      "\"Subir foto\", en el formulario del colaborador, se ve ya como el botón \"Cerrar\" de esa misma pantalla: verde con letra dorada y relieve. Con solo contorno sobre el fondo verde parecía texto escrito en el fondo, no algo que se pulsa.",
    ],
  },
  {
    version: "31.5",
    cambios: [
      "Los botones de la app pasan a ser todos la misma pieza, con tres tipos claros: el principal de cada pantalla (verde), los secundarios (solo contorno) y los de peligro (rojo, para lo que no tiene vuelta atrás).",
      "Antes había 179 botones escritos uno a uno, con 12 tamaños distintos. Ahora 83 salen de una sola receta: si algún día cambia el aspecto, cambia en todos a la vez.",
      "Los botones de subir foto también tienen ya relieve, así se ve que se pueden pulsar.",
      "Se quedan como estaban, a propósito, el mando de música y los botones verdes sobre la foto de portada: tienen su propio estilo.",
    ],
  },
  {
    version: "31.4",
    cambios: [
      "Los botones de subir foto ya se pueden usar con el teclado. Estaban escondidos de una forma que dejaba fuera al tabulador, en las 11 pantallas donde se sube una imagen.",
      "Aviso: si en Safari el tabulador solo salta entre casillas de texto, no es la app. Es una opción suya: Safari → Ajustes → Avanzado → \"Pulsar Tab para resaltar cada elemento\". Con Opción + Tab funciona sin cambiar nada.",
    ],
  },
  {
    version: "31.3",
    cambios: [
      "Accesibilidad: al moverse por la app con el tabulador, ahora se ve un aro alrededor del botón donde está el cursor. Antes no se marcaba, y quien no usa ratón se perdía.",
      "Los botones que son solo un icono (papelera, cerrar, flechas del reproductor…) tienen ya un nombre que los lectores de pantalla pueden leer.",
      "No cambia nada de lo que ves con el ratón.",
    ],
  },
  {
    version: "31.2",
    cambios: [
      "En el formulario del colaborador, el año de nacimiento pasa a ser el PRIMER dato, por delante del email.",
      "Tiene sentido: de ese año depende todo lo demás. Si la persona es menor, el email ni se pide — y antes era justo lo primero que aparecía.",
    ],
  },
  {
    version: "31.1",
    cambios: [
      "El archivo que descargas incluye ahora una \"Hoja de encargo\": un bloque por foto, ya redactado, con los nombres, el año de boda y los años que cumplen, listo para copiar y pegar en ChatGPT.",
      "Solo se prepara si están todos los datos recogidos. Si falta algún año de boda o alguna foto, la app te dice quiénes son y te deja descargar solo las fotos.",
    ],
  },
  {
    version: "31",
    cambios: [
      "Las fotos de boda que suben los colaboradores se guardan ahora como ORIGINALES, a buen tamaño y en el almacén, sin hacer más pesada la app.",
      "Nuevo botón \"Originales\" en Aniversarios: descarga todas en un solo archivo, cada una con su nombre y año de boda, por ejemplo \"Abreu01 - Gustavo y Míriam - 1998.jpg\". Si alguna no tiene año, avisa antes.",
      "Después de montarlas en la plantilla, se suben desde la vista grande de la columna Boda. La original no se pierde: se puede comparar con la terminada y volver a ella.",
      "Mientras falte la de plantilla, la columna Boda enseña la original con la marca \"Sin plantilla\", y el círculo rojo de la cabecera cuenta cuántas quedan.",
    ],
  },
  {
    version: "30.16",
    cambios: [
      "En Aniversarios, pinchar una foto ya subida la abre en grande, en 16:9, tal y como se verá en la pantalla del local.",
      "La de aniversario se cambia desde esa vista, con el botón \"Cambiar foto\". Un recuadro vacío sigue sirviendo para subirla directamente.",
      "La foto de boda también se puede ver en grande, pero sin cambiarla: esa la sube el colaborador.",
    ],
  },
  {
    version: "30.15",
    cambios: [
      "La pregunta antes de quitar una foto de aniversario es la mitad de ancha, se titula \"¿Quitar la foto?\" y va al grano.",
    ],
  },
  {
    version: "30.14",
    cambios: [
      "Los marcos de las fotos de Aniversarios pasan a ser finos, con un poco de aire entre el canto y la foto, como un paspartú.",
    ],
  },
  {
    version: "30.13",
    cambios: [
      "Los recuadros de foto de Aniversarios llevan un marco verde, como un cuadro, en vez de parecer casillas de formulario. El de boda vacío deja de ser gris y pasa a un verde suave.",
      "Los nombres del matrimonio van en la letra con serifa de los títulos de la app.",
    ],
  },
  {
    version: "30.12",
    cambios: [
      "Quitar una foto de aniversario ya no es inmediato: primero pregunta, con el nombre del matrimonio, y hay que confirmar.",
      "Las filas pasan a un dorado metálico, con brillo y canto, en vez del dorado plano que tiraba a mostaza.",
      "Y más separación entre filas, para que no se lean como un solo bloque.",
    ],
  },
  {
    version: "30.11",
    cambios: [
      "En Aniversarios, el fondo que hay detrás de las filas pasa de marfil al verde de la app: las filas doradas resaltan más.",
    ],
  },
  {
    version: "30.10",
    cambios: [
      "Las filas de Aniversarios pasan a fondo dorado (el de las letras de la cabecera) con el texto en el verde de la app.",
      "El rombo que separa las dos fotos es algo más grande y en champán, para que se vea sobre el dorado.",
    ],
  },
  {
    version: "30.9",
    cambios: [
      "Los recuadros de foto de Aniversarios pasan a 16:9, la forma de la pantalla del local: al subir una foto ya ves cómo va a quedar proyectada.",
      "Las fotos se guardan ahora a tamaño de pantalla (hasta 1920×1080). Antes se reducían a 1080 por el lado más largo, y una foto apaisada se quedaba en unos 1080×608, poco para proyectarla.",
      "Si alguna foto no está en 16:9, se ve entera con bandas a los lados en vez de recortarse: así se nota cuál falta por pasar.",
    ],
  },
  {
    version: "30.8",
    cambios: [
      "En Aniversarios, el recuadro donde se pincha para poner la foto tiene ahora relieve, como los botones: champán claro en degradado, contorno dorado, y se levanta al pasar por encima y se hunde al pulsar.",
      "El de la foto de boda se queda plano a propósito: esa la sube el colaborador y pinchar ahí no hace nada.",
    ],
  },
  {
    version: "30.7",
    cambios: [
      "Aniversarios pierde los cuatro recuadros de números de la cabecera. En su lugar, un círculo rojo en la esquina de \"Aniv.\" con las fotos de aniversario que faltan — el mismo aviso que llevan los colaboradores con invitados sin atender. Desaparece solo cuando están todas.",
    ],
  },
  {
    version: "30.6",
    cambios: [
      "La cabecera de columnas de Aniversarios es ya como la de la Lista de invitados: barra verde pegada arriba, filete dorado y una banda por columna (Matrimonio, Boda, Aniv.), para que se lea como parte de la tabla y no como un rótulo suelto.",
    ],
  },
  {
    version: "30.5",
    cambios: [
      "Aniversarios se parece ya a la Lista de invitados: los números viven en recuadritos en la cabecera (Matrimonios, Boda, Aniversario, Faltan) en vez de en una frase suelta.",
      "Y \"BODA\" y \"ANIV.\" se quedan clavados arriba al desplazar, así que con 49 filas no pierdes de vista cuál es cuál.",
      "Fuera la frase explicativa: sobraba.",
    ],
  },
  {
    version: "30.4",
    cambios: [
      "En Aniversarios, \"ANIV.\" no caía centrado sobre su recuadro: la columna era más ancha que la de \"BODA\" para dejar sitio a la papelera. Ahora la papelera va encima de la miniatura y las dos columnas miden exactamente lo mismo.",
      "Más aire entre las dos, y un rombo dorado pequeño en medio como separación.",
    ],
  },
  {
    version: "30.3",
    cambios: [
      "Los dos recuadros de foto de Aniversarios llevan ahora su título arriba, como dos columnas: \"Boda\" y \"Aniv.\". Antes eran dos cuadros iguales y no había forma de saber cuál era cuál.",
      "Y van más separados entre sí, para que se lean como dos columnas y no como dos cuadros pegados.",
    ],
  },
  {
    version: "30.2",
    cambios: [
      "En Aniversarios, cada fila enseña los dos nombres del matrimonio y no solo el del cabeza de familia: \"Ruiz — Benito y Meritxell\".",
    ],
  },
  {
    version: "30.1",
    cambios: [
      "El mapa del sitio pasa de fondo verde oscuro a fondo champán, el mismo de las ventanas de la app. Cada sección es ahora una pastilla blanca con su contorno, así que se leen como botones y no como renglones de una lista.",
    ],
  },
  {
    version: "30",
    cambios: [
      "Nueva sección \"Aniversarios\", la primera de \"Abrir sección…\": una fila por matrimonio, con su año de boda y los años que cumplen, para ir cargando las dos fotos de cada pareja.",
      "Arriba te dice por dónde vas: \"31 de 48 hechas\".",
      "La foto de boda la sigue subiendo el colaborador en su formulario; la de aniversario la subes tú desde aquí.",
      "Las fotos ya no se guardan dentro de la base de datos, sino en un almacén cerrado: se reducen a 1080 al subirlas y solo las ve quien haya entrado en la app. Con unas 100 fotos por delante, guardarlas dentro habría hecho que la app se las descargara todas cada vez que se abre.",
    ],
  },
  {
    version: "29.1",
    cambios: [
      "El mapa ya no se abre en una pestaña del navegador, sino dentro de la app: tiene su X, se cierra con Escape y tocando fuera. En el móvil, una pestaña nueva no tiene botón de volver — no había forma clara de salir.",
      "Toca la imagen para ampliarla y leer los nombres; tócala otra vez para volver a verla entera.",
      "Y dos botones: Imprimir y Descargar. Para enviarlo, se descarga y se manda como una foto más.",
    ],
  },
  {
    version: "29",
    cambios: [
      "Nuevo \"Mapa del sitio\" dentro de \"Mi cuenta\": la imagen con todas las secciones de la app, para consultar dónde está cada cosa sin salir a buscarla fuera.",
      "Va ahí y no en \"Abrir sección…\" porque no es algo de la boda: es para moverse por la app y para conocerla.",
      "Se abre en una pestaña aparte, no en una ventana pequeña — así se puede ampliar con los dedos y leerlo de verdad.",
      "Y hay un permiso nuevo para dárselo a un colaborador: en Permisos aparece \"Ver el mapa del sitio\". Sin marcar, el colaborador no ve el enlace.",
    ],
  },
  {
    version: "28.1",
    cambios: [
      "La X de quitar mesa también se hunde al pulsarla, y es más grande: a 18 píxeles era difícil de acertar con el dedo.",
    ],
  },
  {
    version: "28",
    cambios: [
      "Los botones de Mesas (\"Añadir mesa\", \"Auto-asignar\" y el de avisos) ya responden al tacto: se levantan al pasar por encima y se hunden al pulsarlos.",
      "No es un adorno. Con casi veinte mesas, la nueva aparece al final de la fila, fuera de la vista, y no había forma de saber si el clic había entrado o no.",
      "Es el mismo relieve que ya usaban los demás botones de la app, definido en un solo sitio; en esta pantalla simplemente faltaba.",
    ],
  },
  {
    version: "27.15",
    cambios: [
      "Tercer intento, y este sí ataca la causa: el recuadro de una novedad solo existe cuando despliegas la tarjeta, y al desplegarla no cambia el texto — así que la medición del alto nunca llegaba a ejecutarse. Medía bien, pero en un momento que no ocurría.",
      "Por eso en los textos de email sí funcionaba: allí la sección entera se desmonta y se vuelve a montar.",
      "Y vuelve la esquina para estirar el recuadro a mano. Se había quitado por innecesaria y dejó al usuario atrapado con dos líneas cuando la medición falló.",
    ],
  },
  {
    version: "27.14",
    cambios: [
      "Segundo intento con el recuadro de las novedades en el móvil: el arreglo anterior funcionó en los textos de email pero no ahí.",
      "El motivo: Novedades se abre en una ventana aparte, y a esa ventana los estilos se le copian a mano y llegan un instante después. La medida se hacía antes, sobre un recuadro todavía sin estilo, y como el texto no cambiaba nadie volvía a medir.",
      "Ahora se mide también cuando el recuadro cambia de ancho, que es justo lo que pasa cuando los estilos por fin llegan.",
    ],
  },
  {
    version: "27.13",
    cambios: [
      "La duración de cada bloque del cronograma se elige de una lista de cinco en cinco minutos, como ya se elegía la hora de inicio. Antes había que teclear el número a mano, que en el móvil es un teclado y una errata esperando.",
      "Las duraciones largas se leen en horas: \"2 h 15 min\" en vez de \"135\".",
      "Si algún bloque tuviera una duración que no cae en los cincos, se sigue viendo tal cual — no se le cambia el valor a nadie por detrás.",
    ],
  },
  {
    version: "27.12",
    cambios: [
      "Al editar una novedad desde el móvil solo se veían tres líneas y no había forma de estirar el recuadro. Ahora se abre ya con el alto del texto que haya escrito, y crece según escribes.",
      "En el Mac no se notaba porque ahí se podía arrastrar la esquina; en el móvil esa esquina no existe.",
      "Lo mismo en los textos de los emails, que tenían el mismo recuadro de tres líneas.",
    ],
  },
  {
    version: "27.11",
    cambios: [
      "Armonía visual en la ventana de música: el panel de Reproducción acaba justo donde acaba la segunda fila de bloques, y el de Volumen donde acaba la última. Antes quedaban descuadrados por unos píxeles.",
      "El alto de un bloque depende de lo ancha que esté la ventana, así que no se puede dejar escrito: se mide en vivo y se recalcula al cambiar el tamaño.",
      "Y una raya fina, con margen a los lados, separa los tres mandos de la sección \"Pistas por bloque\", con aire entre las dos.",
    ],
  },
  {
    version: "27.10",
    cambios: [
      "Detalles del control de la cortinilla: el texto centrado en vez de pegado a la izquierda, y la raya de separación con más aire a ambos lados.",
    ],
  },
  {
    version: "27.9",
    cambios: [
      "El control de la cortinilla, colocado como el resto de la app: una raya fina lo separa del volumen, el texto va en su propia línea, y los − / + y la cifra quedan en la misma vertical que los del volumen de arriba.",
    ],
  },
  {
    version: "27.8",
    cambios: [
      "La música se aparta más durante la cortinilla: en el punto medio pasa del 26% al 14%. La cortinilla ya estaba al máximo posible, así que la única forma de que destaque más era bajar la música, no subirla a ella.",
    ],
  },
  {
    version: "27.7",
    cambios: [
      "Control nuevo para la cortinilla: cuánto destaca sobre la música, en puntos. Sale en el reproductor, debajo del volumen, y al tocarlo suena al momento para poder afinarlo de oído sin cambiar de bloque.",
      "No es un volumen aparte, es un realce: si bajas la música, la cortinilla baja con ella; pero puede sonar por encima, que es lo que hacía falta para distinguirla del fondo.",
      "El ajuste se guarda en el evento, no en el navegador, para poder consultarlo desde fuera al afinarlo.",
    ],
  },
  {
    version: "27.6",
    cambios: [
      "La transición ahora suena como tres personas hablando: la que está, un moderador que da paso, y la que entra.",
      "La que suena NO se calla al entrar la cortinilla: va bajando poco a poco. En el punto medio las dos pistas se apartan (26%) y la cortinilla se queda sola — ese es su momento, y por eso ahora se la oye.",
      "La entrada es la salida del revés: la nueva empieza a subir mientras la anterior aún está bajando, así que nunca hay un segundo de silencio.",
      "Sin cortinilla configurada no se aparta nadie: se cruzan a igual potencia, porque ahí no habría quien llenara el hueco.",
    ],
  },
  {
    version: "27.5",
    cambios: [
      "Arreglado el parpadeo de la ventana de música cada pocos segundos, en el Mac y en el móvil. La intuición del usuario era exacta: el sistema que reconstruye la conexión no paraba al conectarse.",
      "Lo que pasaba: al arrancar, el vigilante mira a los 2 segundos, cuando la conexión aún no ha terminado de establecerse, y programa una reconexión para 4 segundos después. Cuando esa reconexión saltaba, tiraba una conexión que ya funcionaba perfectamente. Al levantar la nueva había otro instante \"sin conectar\", y se programaba otra. Bucle sin fin.",
      "Ahora la reconexión vuelve a mirar antes de actuar, y el vigilante cancela la que hubiera en cola en cuanto confirma que hay conexión.",
      "Era solo visual — la música nunca se cortaba — pero tiraba y levantaba la conexión cada pocos segundos sin ninguna necesidad.",
    ],
  },
  {
    version: "27.4",
    cambios: [
      "La cortinilla se oía muy bajita. Era el mismo fallo que la transición, en otro sitio: el código quería bajarla \"un punto\" pero aplicaba el recorte antes de la curva del oído, y acababa sonando a un 61% en vez de a un 95%.",
      "Ahora suena al mismo volumen que la música. Y lo necesita: desde que el cruce mantiene la energía constante, durante la transición hay dos pistas sonando a plena potencia debajo de ella.",
    ],
  },
  {
    version: "27.3",
    cambios: [
      "Arreglada la transición entre bloques musicales. Las dos quejas de siempre — que sonaba brusca y que la anterior se cortaba antes de tiempo — eran el mismo fallo.",
      "El cruce usaba la misma curva que el mando de volumen, y esa curva ahí hace estragos: a mitad de camino las dos pistas quedaban al 12%, con un agujero de silencio en medio. La que salía se esfumaba en el primer cuarto y la que entraba aparecía de golpe al final.",
      "Ahora las dos van al 71% en el punto medio y la energía se mantiene constante de principio a fin. El cambio se oye continuo, sin hueco y sin salto.",
    ],
  },
  {
    version: "27.2",
    cambios: [
      "Arreglado en el tablón: a los invitados con la letra del móvil aumentada se les cortaba el título de cada apartado.",
      "La etiqueta FAQ / NOVEDADES se va a la derecha, donde estaba la fecha, y la fecha baja dentro del apartado al abrirlo. Así el título se queda con la línea entera y puede ocupar dos si hace falta.",
    ],
  },
  {
    version: "27.1",
    cambios: [
      "La imagen del cronograma pasa a tres bloques por fila. Antes la primera fila metía cuatro y el texto se quedaba estrecho.",
      "Se aplica siempre, tenga los bloques que tenga: desaparece el reparto fijo 4-3-2 que venía de cuando eran nueve y no se podían cambiar.",
    ],
  },
  {
    version: "27",
    cambios: [
      "El cronograma ya se monta entero desde la app: puedes añadir bloques y quitarlos. Hasta ahora eran nueve fijos y cambiarlos exigía tocar el código.",
      "El bloque nuevo entra DETRÁS del que estés viendo, no al final: al montar un cronograma se piensa \"después de la cena va esto\".",
      "Y vuelve a poder renombrarse un bloque. Se había quitado en agosto para ahorrar espacio, pero sin eso un bloque nuevo se quedaría llamándose \"Bloque nuevo\" para siempre.",
      "Quitar pide confirmación dentro de la propia ventana y avisa de que se pierde también quién lo atendía. Siempre queda al menos un bloque.",
      "La imagen que se imprime y la que ven los invitados se ajustan solas al número de bloques que haya.",
    ],
  },
  {
    version: "26.2",
    cambios: [
      "\"Sin revisar\" pasa a llamarse \"Sin rol\" en la columna Rol: dice mejor lo que falta. Cambiado en los tres sitios donde salía — el filtro, el contador de al lado y la ayuda de la columna — para que no digan cosas distintas.",
    ],
  },
  {
    version: "26.1",
    cambios: [
      "Ya no se puede asignar colaborador a alguien que no tenga rol familiar. Si lo intentas, sale un aviso rojo explicando por qué y no se asigna.",
      "El motivo: desde la versión anterior el formulario depende del rol. Un matrimonio asignado sin rol se quedaría sin poder dar su año ni su foto de boda, y nadie se enteraría.",
      "Funciona en los dos sitios donde se asigna: la Lista de invitados y las tarjetas de Datos Colab.",
      "Quitar la asignación nunca se bloquea: deshacer siempre tiene que poder hacerse.",
      "Y en Revisión hay un aviso nuevo, \"Asignados a un colaborador sin rol familiar\", para encontrar los que ya estuvieran así de antes — a esos el guardián no llega.",
    ],
  },
  {
    version: "26",
    cambios: [
      "El formulario de cada invitado se adapta a quién es. Ya no se le pide a todo el mundo lo mismo.",
      "Año de boda y foto de boda: solo a quien viene con su pareja (rol O o A). A un hijo, a un padre sin cónyuge o a alguien suelto ya no se le piden — en su lugar aparece \"No aplica\" con el motivo, para que no parezca que falta algo.",
      "Email: en cuanto se escribe el año de nacimiento, si esa persona es menor el día del evento, el campo se atenúa. Solo recogemos email de mayores de edad.",
      "Y el contador de \"datos N de M\" cuenta ahora solo lo que de verdad se le pide a esa persona. Antes un hijo se quedaba en \"5 de 7\" para siempre y parecía que faltaba algo.",
      "Sin año de nacimiento el email NO se bloquea: si no, el colaborador se lo encontraría cerrado justo antes de poder escribir la edad.",
    ],
  },
  {
    version: "25.2",
    cambios: [
      "El aviso del tablón, dos puntos más grande todavía (de 16 a 18).",
    ],
  },
  {
    version: "25.1",
    cambios: [
      "El aviso del tablón, más directo y con la letra más grande: \"NO COMPARTAS ESTE ENLACE\" en negrita arriba, y debajo la explicación.",
      "Y ahora se ve también ANTES de entrar, en la pantalla de la pregunta — que es justo el momento en que alguien podría estar a punto de reenviarlo.",
      "El aviso está escrito una sola vez aunque aparezca en dos sitios: cambiar el texto en el futuro no puede dejar una de las dos pantallas con la versión vieja.",
    ],
  },
  {
    version: "25",
    cambios: [
      "Banner rojo a lo ancho en el tablón, lo primero que se ve: \"Este enlace es exclusivo para ti como invitado confirmado. No lo compartas con nadie, ya que todos los invitados confirmados tienen acceso a él.\"",
      "Sustituye al aviso gris discreto que había al lado de \"Volver\". Con el enlace repartiéndose a los confirmados, que alguien lo reenvíe sin pensar deja de ser una posibilidad remota.",
    ],
  },
  {
    version: "24.5",
    cambios: [
      "La copia de seguridad ya guarda TODO. Antes guardaba cinco de las doce tablas: se dejaba fuera el tablón, las cuentas, el orden de las familias y el historial de avisos.",
      "Eso afectaba a los cuatro avisos de \"he guardado una copia\" que salen antes de borrar: Borrado total, desactivar Modo pruebas y los dos reinicios. Los cuatro decían la verdad a medias; ahora la dicen entera.",
      "Por qué pasaba: la copia pedía los datos uno a uno, y esa lista estaba escrita a mano en los cinco sitios que la usan. Añadir una tabla obligaba a tocar seis archivos, así que nadie lo hacía nunca. Ahora recibe todo de golpe y guarda lo que encuentre.",
      "A partir de ahora, cualquier tabla nueva entra sola en la copia. Hay un test que se pone rojo si alguien vuelve a escribir la lista a mano.",
      "Y guarda los identificadores y los permisos, que antes se perdían. El secreto del tablón se queda fuera a propósito: no debe viajar en un archivo descargado.",
    ],
  },
  {
    version: "24.4",
    cambios: [
      "Quitado el botón \"Restaurar todo\" de Copia de seguridad. Era una trampa: parecía una red de seguridad y no lo era.",
      "Lo que guardaba esa copia son 5 de las 12 tablas. Se dejaba fuera el tablón, las cuentas, el orden de las familias y los avisos enviados. Y de cada colaborador solo el nombre y el correo — ni su cuenta de acceso ni sus permisos: restaurarla habría dejado a los doce colaboradores sin poder entrar.",
      "Venía de la época en que la app vivía dentro de un chat y republicar borraba todo; entonces era la única forma de recuperar. Hoy hay base de datos de verdad y un volcado completo cada día.",
      "El botón de exportar se queda: sigue sirviendo como foto de mano antes de tocar algo.",
    ],
  },
  {
    version: "24.2",
    cambios: [
      "Retirado el último enlace con contraseña dentro. Los enlaces del tipo \"...?rol=XXXX\" ya no dan acceso a nadie. El de colaborador se había retirado en agosto; el del anfitrión seguía vivo \"como plan B\", y ese era justo el que abría toda la app.",
      "El motivo: una contraseña metida en una dirección web se queda en el historial del navegador, en cualquier captura de pantalla y en cualquier correo que se reenvíe. Con login real, CAPTCHA y recuperación por email ya montados, ese plan B costaba más de lo que daba.",
      "Quien pulse un enlace viejo no se queda mirando una pantalla rara: se le explica que se retiró por seguridad y se le lleva al inicio de sesión.",
      "Y un comando nuevo para el mantenimiento, \"npm run auditar\": se pone en la piel de un desconocido y comprueba 18 cosas contra la base de datos real — que las tablas públicas se leen pero no se escriben, y que las cerradas no se leen siquiera. No modifica nada.",
    ],
  },
  {
    version: "24",
    cambios: [
      "Agujero de seguridad real, encontrado y cerrado. Cuatro tablas (datos del evento, mesas, fotos familiares y orden de las familias) estaban abiertas a ESCRITURA para cualquiera de internet, sin contraseña ninguna. Comprobado en vivo contra la web real: un cambio anónimo era aceptado por el servidor.",
      "Lo grave: los textos de los emails automáticos viven en la tabla del evento. Reescribirlos desde fuera equivalía a decidir el contenido de los correos que la propia app envía, con el remitente legítimo del anfitrión, a todos los invitados.",
      "Por qué pasó: cuando se abrieron, esas tablas solo tenían las mesas y poco más — \"datos sin sensibilidad real\", y era cierto entonces. Después se le fueron añadiendo trece columnas al evento (plantillas de email, email del anfitrión, cronograma, cierre de llegadas) sin revisar esa decisión.",
      "Ahora se pueden LEER (el tablón público las necesita) pero solo se pueden escribir a través de funciones que comprueban quién eres — el mismo cierre que ya tenían la lista de invitados y la de colaboradores desde el principio.",
      "Un colaborador con permiso para editar los datos del evento solo puede tocar los campos de SU ventana. Antes ese permiso le habría dejado también abrir el control de llegadas o activar el Modo Pruebas.",
      "De paso, guardar las mesas dejó de poder quedarse a medias: era un borrado y un guardado por separado, ahora es una sola operación que o entra entera o no entra.",
    ],
  },
  {
    version: "23",
    cambios: [
      "Candado del control de llegadas, en Datos de colaboradores: un botón \"Llegadas: abiertas / cerradas\" en la misma línea que \"Añadir colaborador\". Con el marcado cerrado, ningún colaborador puede marcar a nadie — así no se ensucia el recuento marcando gente semanas antes para probar. Nace cerrado.",
      "Y no se puede marcar como llegada a quien le falten datos obligatorios o no haya pagado: marcarlo lo sacaría de las listas de pendientes justo el día en que hay que resolverlo. El check aparece atenuado y, al tocarlo, dice el motivo exacto.",
      "Las dos comprobaciones están EN EL SERVIDOR, no solo en la pantalla. Desmarcar nunca se bloquea: un error hay que poder deshacerlo, incluso con el marcado ya cerrado.",
      "Si el marcado está cerrado, el propio marcador de llegadas lo avisa — para que no parezca que simplemente no ha llegado nadie.",
      "EL DÍA DEL EVENTO la app se refresca cada 8 segundos en vez de cada minuto. El canal en vivo es lo que da la respuesta instantánea, pero no puede ser lo único de lo que dependa el recuento de llegadas: un WebSocket se cae, el navegador congela la pestaña que queda por detrás y el wifi de un local hace lo que quiere. Así, aunque el canal muera del todo, lo peor que pasa es esperar ocho segundos. El resto del año se queda en un minuto.",
      "Y la causa de que aun así no llegara al otro dispositivo: la conexión en vivo vive en la pestaña principal del navegador, y esa pestaña se congela cuando queda por detrás — por ejemplo mientras miras la Lista de invitados en su ventana aparte. Congelada, no llega ningún aviso y solo queda el refresco de cada minuto. Es exactamente lo que le pasaba al mando de la música. Ahora se reconecta al volver al frente, al recuperar la red, y sola cada dos segundos si se ha caído.",
      "El marcador de llegadas lleva un puntito de estado: verde si el canal en vivo está enganchado (las llegadas aparecen al instante) y rojo si no (tardarán hasta un minuto, por el refresco normal). Sin ese indicador no hay forma de distinguir \"no llega el aviso\" de \"el canal no está conectado\".",
      "Corregido el caso en que emisor y receptor son la misma sesión del navegador — el anfitrión previsualizando el formulario de un colaborador, o la Lista de invitados en su ventana aparte, que comparte cliente con la pestaña principal. Ahí el aviso no llegaba.",
      "Las llegadas se ven al instante, sin esperar. Toda la app se entera de los cambios preguntando cada minuto, y aquí eso se notaba demasiado: marcabas a alguien en el móvil y el recuento tardaba casi un minuto en moverse. Ahora usa el mismo canal en vivo que el mando de la música, así que el número cambia en el momento — y si un aviso se pierde, el refresco de siempre lo corrige.",
      "Control de llegada el día del evento. Cada colaborador ve un check redondo al final de la fila de cada uno de sus invitados, sin desplegar el formulario: lo pulsa según van llegando, con una confirmación por medio (\"¿Confirmas que Fulano ya está aquí?\") — las filas van juntas y un dedo puede marcar al de al lado.",
      "El nombre del invitado se corre un poco a la izquierda para dejarle sitio al check en el extremo derecho.",
      "Marcador de llegada en la cabecera de la Lista de invitados: recuadro propio con dos números grandes, YA ESTÁN y FALTAN, para verlo de un vistazo desde lejos mientras entra la gente. Aparece solo el día del evento (o antes, si ya hay alguien marcado, para poder probarlo).",
      "En la Lista de invitados aparece la columna \"Llegó\" con su filtro (Ya está / Falta, con sus cantidades) y, en cuanto llega el primero, el contador \"Ya están 12/130\" arriba junto al resto de cifras. Filtrando por \"Falta\" sale la lista de quién no ha aparecido.",
      "⚠️ Necesita ejecutar antes el bloque de SQL de la columna \"presente\".",
    ],
  },
  {
    version: "22.5",
    cambios: [
      "\"Texto emails\" deja de ser un botón de Configuración: las cuatro plantillas se mudan al final de Datos del evento, cada una en su propia sección plegada, con un vistazo de su contenido al lado del título. Así todo el texto editable de la app queda concentrado en un solo sitio.",
      "Con eso, el permiso \"Editar el texto de los emails\" desaparece: quien puede editar Datos del evento edita ya todo su contenido, textos incluidos. El permiso pasa a llamarse \"Editar los datos del evento (textos de email incluidos)\".",
      "⚠️ Si algún colaborador tenía concedido solo el permiso de textos, ahora se queda sin nada — hay que marcarle \"Editar los datos del evento\" en Permisos si se le quiere mantener el acceso.",
      "Configuración baja a nueve entradas.",
    ],
  },
  {
    version: "22.4",
    cambios: [
      "El filtro de Colaborador gana la opción \"Sin asignar\", para ver de un vistazo a quién todavía no le corresponde nadie.",
      "El filtro de Zona muestra ya cuántos invitados hay en cada una, igual que ya hacía el filtro de Rol.",
      "Y el de Colaborador también: cuántos invitados tiene asignados cada uno, de un vistazo, sin tener que filtrar uno a uno.",
      "Se retira la ventana \"Logística\": había dejado de aportar nada que no se viera ya en otro sitio de la app. Lo único que sí se seguía consultando — el resumen de qué colaborador tiene qué permiso — se muda a la propia ventana de Permisos, donde encaja de forma natural, plegado por defecto igual que estaba allí.",
      "Simplificado el menú \"Abrir sección…\": \"Fondo musical\" (dentro de Configuración) se retira como botón propio — solo servía para tocar un ajuste del tablón público — y su gestor de pistas pasa a ser una fila plegable más en el pie de Novedades, junto al WhatsApp y la pregunta de acceso, que son ajustes del mismo tablón.",
      "Y tres botones más de Configuración desaparecen del menú: Precios, Email anfitrión y URL web pasan a ser secciones plegadas dentro de Datos del evento, que es lo que son — datos del evento. Configuración baja de diez entradas a seis.",
      "Datos del evento gana además su propia sección plegada para las dos imágenes (portada y WhatsApp), que eran lo que más espacio ocupaba nada más abrirla. Cada sección plegada muestra su valor actual al lado del título, así que no hay que abrirlas para saber cómo están.",
      "El Plano de mesas deja de ser una ventana aparte y pasa a ser una sección plegada dentro de Mesas: es la misma información desde otra perspectiva — el plano no tiene datos propios, solo coloca en el espacio las mesas que se crean ahí (de hecho ya avisaba de \"créalas primero en Mesas\").",
      "Permisos, Backup, Progreso y Versiones bajan al segundo nivel, dentro de Configuración. El menú principal pasa de catorce entradas a nueve: solo lo que se usa a diario.",
      "Cada tarjeta de colaborador nace plegada: fuera quedan el nombre, cuántos lleva asignados y sus iconos de acción; el resto (email, avisar, invitados asignados) se despliega al tocar el nombre. Con doce colaboradores, doce tarjetas abiertas eran una ventana interminable. Si alguno tiene gente sin avisar, se ve desde fuera en rojo, sin abrir la tarjeta.",
      "En la tarjeta de cada colaborador se quita el aviso viejo de \"pendientes de avisar — avisa desde la ventana Avisos\": remitía a una ventana que ya no existe y decía lo mismo que la línea de al lado, la que ahora trae el botón para avisar. Y \"Añadir colaborador\" pasa a estar plegado, que se usa unas pocas veces y ocupaba media ventana.",
      "Desaparece la ventana \"Avisos\", que en realidad eran tres cosas de sitios distintos. \"Avisar ahora\" baja a la tarjeta de cada colaborador, junto a su email y sus pendientes — que es donde ya estás mirando cuando decides avisarle, y donde esa cuenta ya se calculaba. El historial de emails enviados se queda como sección plegada al final de Datos de colaboradores. Y su bloque de invitaciones se descarta: repetía la lista que la ventana Invitaciones ya tenía; solo se conservan sus tres cifras (Pendientes / Enviadas / Sin email), que allí faltaban.",
      "Reinicios: todas las opciones pasan a estar dentro de desplegables, ninguna suelta. Antes eran seis botones rojos a la vista de golpe más un séptimo al pie — en la ventana más peligrosa de la app. Ahora se elige qué reiniciar, luego a quién, y hay un único botón de acción.",
    ],
  },
  {
    version: "22.3",
    cambios: [
      "La cabecera con los filtros queda inmóvil de verdad al bajar por la lista: se ve siempre en qué columna estás trabajando. Estaba puesta como pegajosa desde la versión anterior, pero quien desplazaba era el cuerpo de la ventana, no la tabla, así que se iba hacia arriba con las filas. Ahora desplaza la tabla y la cabecera se queda.",
      "Imprimir deja de gastar el doble de papel. Salían cinco páginas y media en blanco antes de empezar: la lista de detrás se volvía invisible, pero seguía OCUPANDO su sitio — y 140 filas ocupan eso. Ahora desaparece de la maquetación mientras se imprime, así que el papel empieza donde tiene que empezar.",
    ],
  },
  {
    version: "22.2",
    cambios: [
      "La lista pasa a ser UNA SOLA PIEZA. Hasta ahora los encabezados y los filtros vivían en la barra verde de la ventana y las filas en la caja de abajo: dos sitios distintos que se hacían coincidir midiendo en píxeles el ancho de cada columna y copiándoselo al otro. Ahora comparten el mismo contenedor y la misma rejilla: cuadran porque son lo mismo, no porque alguien los mida.",
      "Los encabezados y filtros se quedan pegados arriba al desplazar la lista, con el mismo aspecto verde de siempre.",
      "Desaparecen 45 líneas de medición (con sus vigilantes, sus temporizadores de seguridad y su validación de \"¿es creíble esta medida?\") y la sincronización manual del desplazamiento lateral. Con ellas desaparece la causa de los cuatro fallos de estos días: cabecera fuera del marco, una sola columna, dos columnas gigantes y filtros recortados.",
      "La idea fue del usuario: \"en realidad la lista debería ser todo una sola pieza\".",
    ],
  },
  {
    version: "22.1",
    cambios: [
      "Arreglado el botón Acciones, que dejó de responder en la ventana independiente: su menú se dibujaba en la pestaña principal en vez de en la ventana nueva, así que se abría detrás, invisible. Ahora cualquier menú de la app deduce en qué ventana vive a partir del propio botón que lo abre, sin que haya que decírselo — vale para esta ventana y para las que vengan.",
      "La lista llena ya la ventana entera: tenía un tope de media pantalla que dejaba un tercio vacío debajo.",
      "Segunda vuelta del mismo fallo: se llegaban a ver dos columnas gigantes en vez de once. Cada celda lleva \"display: flex\" en su propio estilo, así que mientras no hay rejilla cada una ocupa el ancho ENTERO de la ventana — y esas medidas parecían buenas (once, ninguna aplastada). Ahora una medida solo vale si la fila ya es una rejilla de verdad y si las once columnas, sumadas, caben dentro de ella.",
      "Arreglada la lista en su ventana aparte, que se veía con una sola columna ocupándolo todo. La tabla mide el ancho de cada columna al abrirse, y en la ventana nueva esa medida se tomaba ANTES de que llegaran los estilos: medía una fila que todavía no era una rejilla y se quedaba con esa medida rota para siempre (el ancho total no cambiaba después, así que nada la corregía).",
      "Ahora se vuelve a medir cuando la ventana termina de cargar, cuando están listas las fuentes y en cuanto la fila cambia de tamaño. Y sobre todo: una medida solo se aplica si es creíble — tantas columnas como hay y ninguna aplastada. Si no lo es, se descarta y la tabla se queda con su reparto normal, que se ve bien.",
    ],
  },
  {
    version: "22",
    cambios: [
      "La Lista de invitados sale del navegador: se abre en su propia ventana del sistema, como Novedades, Logística y Música. Se puede llevar a otra pantalla y hacerla tan grande como haga falta — es la ventana que más se mira y la que más columnas tiene.",
      "Dentro de esa ventana no hay marco flotante ni segunda X: el marco, el tamaño y el cierre los pone el sistema operativo. Todo lo demás (título, cifras, cabecera y filtros) se ve exactamente igual.",
      "Los dos avisos de mesa (invitado sin confirmar, mesa completa) dejan de ser diálogos del navegador y pasan a ser un aviso dentro de la propia ventana: un diálogo nativo desde una ventana emergente sale en la pestaña equivocada y encima bloquea.",
      "Imprimir sigue funcionando desde ahí: entre el papel y la lista había tres contenedores de altura fija que confinaban la impresión a una sola página — el mismo fallo que costó dos rondas en agosto. Quedan neutralizados los tres.",
      "En el móvil no cambia nada: allí sigue abriéndose dentro de la página, porque una ventana aparte es otra pestaña y Safari las bloquea de fábrica.",
    ],
  },
  {
    version: "21.12",
    cambios: [
      "La Lista de invitados abre ya lo bastante ancha para ver las once columnas con sus filtros de un vistazo, sin desplazar nada. Se había quedado estrecha al pasar de nueve a once columnas.",
      "Y si la ventana se estrecha (pantalla pequeña o redimensionada a mano), la cabecera y los filtros dejan de salirse por fuera del marco: se recortan dentro y se desplazan a la vez que la tabla, cuadrando siempre columna a columna. Eso era lo que daba impresión de estar sin terminar.",
    ],
  },
  {
    version: "21.11",
    cambios: [
      "La Revisión avisa de los menores sentados sin ningún adulto DE SU FAMILIA en su mesa. Es la comprobación que más se notará cuando los colaboradores empiecen a rellenar las edades de verdad, y solo se puede hacer cruzando tres cosas a la vez: la edad, la mesa y la familia.",
      "Un adulto de otra familia en esa mesa no vale: el aviso es \"no tiene a los suyos al lado\", no \"está rodeado de adultos\".",
      "Usa 18 años, no los tramos de precio del evento: esos dicen quién paga y cuánto, que es otra cosa — un chaval de 12 paga como adulto y sigue sin poder quedarse solo en una mesa de desconocidos.",
      "A quien todavía no ha dado su año de nacimiento se le cuenta como adulto si lleva papel de adulto (O, A, P o S), para que el aviso no se dispare con cada hueco mientras se recogen los datos.",
    ],
  },
  {
    version: "21.10",
    cambios: [
      "La Revisión deja de repetir lo que la lista ya enseña columna a columna: fuera los datos incompletos, quién no ha pagado, quién no tiene mesa y quién está sin revisar. Todo eso son columnas con su filtro y su cifra arriba.",
      "El informe se queda solo con lo que obliga a cruzar filas entre sí — lo que ninguna columna puede enseñar por sí sola: hijos sin adulto, P sin hijos, S acompañada, dos cónyuges del mismo tipo en un grupo, gente sin familia y matrimonios sin año de boda.",
      "Y lo único que faltaba para poder mirarlo en la lista se ha añadido allí: el filtro de Mesa gana la opción \"Sin mesa\".",
    ],
  },
  {
    version: "21.9",
    cambios: [
      "La Revisión deja de ocupar sitio arriba de la lista: se abre desde Acciones → Revisión. Si hay algo mal, la propia entrada del menú lo dice con su número en rojo — un informe escondido que no avisa es un informe que nadie mira.",
      "El filtro de Rol ya no repite el total en \"Todos\" (ese número ya está arriba, en Previstos).",
      "Corregido \"Mat.\": ponía 96, que son los cónyuges (48 + 48), no los matrimonios. Ahora pone 48, que es lo que hay.",
    ],
  },
  {
    version: "21.8",
    cambios: [
      "Informe de revisión en la Lista de invitados, plegado arriba del todo: cuando todo cuadra es una línea que lo dice, y cuando no, señala qué falla. Solo lee — no toca ni cambia nada.",
      "Busca lo que la lista no puede ver mirando una fila sola, porque hay que cruzar familias enteras: hijos sin ningún adulto en su grupo, una P que viene sin hijos (sería S), una S metida en un grupo con más gente, dos esposos o dos esposas bajo el mismo apellido (falta numerar la familia), gente sin grupo familiar, y cónyuges marcados sin su pareja.",
      "Separa lo que está MAL de lo que solo está PENDIENTE (sin revisar, sin mesa, datos incompletos, sin pagar, matrimonios sin año de boda), para que el aviso no canse y se acabe ignorando.",
      "Cada hallazgo trae los nombres: al tocar uno, se busca en la lista de abajo. El informe señala; la lista sigue siendo donde se corrige.",
      "El filtro de Rol enseña ahora cuántos hay de cada uno: O (48), A (48), H (22)… y \"Mostrando 12/138\" aparece arriba en cuanto hay algún filtro puesto.",
    ],
  },
  {
    version: "21.7",
    cambios: [
      "Todas las filas de la Lista de invitados tienen ya la MISMA altura y una sola línea de texto. Un nombre largo deja de partirse en dos líneas: la hoja es más ancha (con desplazamiento lateral) y, si aun así no cabe, se recorta con puntos suspensivos — pero la fila no crece.",
      "Queda como norma de la app, escrita en el propio proyecto: cualquier tabla nueva nace así.",
    ],
  },
  {
    version: "21.6",
    cambios: [
      "Dos letras más, y la razón es la mesa, no el recuento: P = padre o madre que viene SIN su cónyuge (madre soltera, o el cónyuge se puso malo y el resto de la familia sí viene) — no forma matrimonio, pero hay que sentarlo con sus hijos. S = suelto de verdad: no hay a quién vincularlo, cabe en cualquier hueco que quede libre.",
      "El guion deja de significar dos cosas a la vez. Antes era \"unidad suelta\" Y \"todavía no lo he mirado\"; ahora significa solo SIN REVISAR, y quien está revisado y no encaja en ninguna familia lleva su S.",
      "Con eso aparece el contador \"Sin revisar\", que dice cuánto queda por repasar de los ~140 invitados y desaparece al llegar a cero. El filtro pasa a: Todos, Mat., O, A, H, P, S y Sin revisar.",
      "La columna pasa a llamarse \"Rol\", que ya no cabía como O/A/H.",
    ],
  },
  {
    version: "21.5",
    cambios: [
      "En el filtro O/A/H, \"En familia\" pasa a llamarse \"Mat.\" y enseña exactamente eso: los dos cónyuges, sin los hijos.",
      "Fuera la ventana Matrimonios: mostraba lo que la Lista de invitados ya enseña (nombres, zona, confirmados, el contador y el aviso de sin pareja) y encima no dejaba editar, cuando la raíz de todo es la propia lista. Dos sitios para lo mismo.",
      "Lo único que solo estaba allí se muda a la lista: columna \"Boda\" con el año y los años que cumplen el día del evento (\"2001 · 25\"), con su filtro (Con año / Sin año) y ordenable.",
      "Con eso, filtrar por O da una fila por pareja: la lista de las 70 parejas, filtrable e imprimible, en el sitio donde ya se trabaja. La columna sale también al imprimir.",
    ],
  },
  {
    version: "21.4",
    cambios: [
      "La marca de la familia gana la H de hijo: O esposo, A esposa, H hijo. Y dejarla en blanco pasa a significar algo — unidad suelta: alguien soltero, o el único miembro de un matrimonio que asiste (a esos no se les marca).",
      "El filtro de esa columna se adapta: Todos, En familia, O, A, H y Sueltos.",
      "El campo se llamaba \"cónyuge\" y con la H pasaba a mentir (un hijo no es un cónyuge), así que se ha renombrado entero a \"papel en la familia\". Una copia de seguridad hecha antes de hoy se restaura igual, sin perder lo ya marcado.",
      "⚠️ Necesita ejecutar antes el bloque de SQL del renombrado.",
    ],
  },
  {
    version: "21.3",
    cambios: [
      "El aviso de \"marca sin pareja\" salta también en la propia Lista de invitados, que es donde se marca: la letra sale en rojo con un \"!\" y, arriba, aparece la cifra \"Sin pareja\" (solo mientras haya algo que corregir).",
      "Regla del evento: los matrimonios vienen siempre los dos, así que si solo asiste uno de los cónyuges NO se le marca. Con esa regla, una marca suelta deja de ser un caso válido y pasa a ser un despiste que hay que cazar.",
      "La ventana Matrimonios lo señala: cifra \"Sin pareja\" arriba y, al pie, los nombres concretos de quienes están marcados sin su cónyuge — para ir a la lista y arreglarlo. Antes se ignoraban en silencio y esa pareja simplemente no aparecía.",
    ],
  },
  {
    version: "21.2",
    cambios: [
      "Texto de la ventana Matrimonios reducido a lo imprescindible: \"O (esposo), A (esposa). El aniversario que cumplen en el año del evento.\"",
      "La ventana Matrimonios se viste igual que la Lista de invitados: cabecera verde con la letra dorada, recuadro tenue alternando por columna y filas cebra. Gana además una columna Confirm., para ver de un vistazo si vienen los dos.",
      "Si a una pareja le falta el año de boda, la columna Aniversario se queda vacía sin más: que el dato no está ya se ve en la columna de al lado. El aviso rojo que había se convierte en una cifra más de la cabecera (\"Sin año de boda\"), junto al total de matrimonios.",
    ],
  },
  {
    version: "21.1",
    cambios: [
      "La columna O/A gana su filtro, como el resto: Todos, Cónyuges (los marcados con cualquiera de las dos), O, A y Sin marcar — este último para repasar de un vistazo a quién falta por marcar.",
      "En la columna O/A ya se ve la letra: la flecha del desplegable se comía el ancho entero de una columna estrecha a propósito. Se quita la flecha (sigue abriéndose igual al tocarlo) y la letra queda centrada, en dorado, sobre un recuadro suave que indica que se puede tocar.",
    ],
  },
  {
    version: "21",
    cambios: [
      "Matrimonios. La Lista de invitados gana una columna O/A: se marca a cada cónyuge con O (esposO) o A (esposA), y un esposo + una esposa de la misma familia forman un matrimonio. Arriba, junto a Previstos y Confirmados, sale el total de matrimonios.",
      "Ventana nueva \"Matrimonios\" (en Abrir sección…): cada pareja con su familia, sus dos nombres, su zona, el año de boda y los años que cumplen EL DÍA DEL EVENTO — el número que va en el sello de cada foto. Avisa de a cuántas parejas les falta el año de boda.",
      "El año de boda ya existía y lo rellena el colaborador en su formulario, así que no hay nada nuevo que pedirle a nadie.",
      "⚠️ Necesita ejecutar antes el bloque de SQL de la columna \"conyuge\".",
    ],
  },
  {
    version: "20.28.1",
    cambios: [
      "La cortinilla sigue ahora al volumen general. Antes se quedaba con el volumen que hubiera en el primer clic de la noche: bajar la música al 30% la dejaba atronando al 70, y silenciar no la callaba. Suena un punto por debajo de la música, porque va encima de dos pistas a la vez.",
    ],
  },
  {
    version: "20.28",
    cambios: [
      "La cortinilla ya hace su trabajo: al cambiar de bloque, el anterior NO se corta en seco. Las dos pistas se solapan — la que sale se va apagando mientras la que entra sube — y la cortinilla suena por encima de las dos. Se acabó el silencio incómodo en cada transición.",
      "El cruce dura lo que dure la cortinilla (entre segundo y medio y seis segundos), para que quepa entera dentro del solape.",
      "Si tocas el volumen o silencias en mitad de un cruce, el cruce lo respeta en vez de pelearse contigo. Y si pulsas pausa, el que salía se calla ya.",
      "Sigue sin reiniciarse nada: el bloque que dejas se queda anotado en el segundo en que lo dejaste, no en el que acaba el cruce.",
    ],
  },
  {
    version: "20.27",
    cambios: [
      "Arreglado el ordenador quedándose clavado en \"el canal del mando no conecta\" mientras el móvil iba fino. La reconexión no reconectaba nada: volvía a suscribir el MISMO canal, y esa llamada no hace absolutamente nada si el canal no está cerrado del todo. Ahora se tira el canal roto y se levanta uno nuevo.",
      "Además se reconecta al volver a primer plano o al recuperar la red. Esa era la causa de fondo: la conexión vive en la pestaña principal, y el navegador la congela cuando queda por detrás de la ventana de música — por eso le pasaba al ordenador y no al móvil, que estaba siempre en primer plano.",
      "Si el canal sigue mudo más de doce segundos, se levanta uno nuevo por su cuenta, sin esperar a que nadie avise.",
      "El aviso muestra ahora el motivo exacto que da el navegador, para no tener que diagnosticar a ciegas.",
    ],
  },
  {
    version: "20.26",
    cambios: [
      "Cada bloque recuerda dónde se quedó. Si estás en Recepción y saltas a Cóctel, Recepción no vuelve a empezar cuando la retomes: sigue exactamente donde la interrumpiste, con su cortinilla de entrada igual.",
      "Los bloques dejados a medias se marcan con el puntito dorado rodeado de un halo (arriba a la derecha del botón), y al mirarlos se lee \"pausado en 4:12\" en vez de \"sin sonar\". Una pista que termina sola no deja marca: la próxima vez arranca desde el principio.",
      "El móvil ve esas marcas igual que el ordenador — viajan con el resto del estado.",
      "Corregido: el ordenador había perdido su ventana independiente si el navegador no estaba a pantalla completa. Se decidía por el ancho de la ventana, y ahora se decide por el aparato (táctil o no), que es lo que se quería desde el principio: ventana aparte en el Mac, pantalla completa dentro de la página solo en móvil o tablet.",
    ],
  },
  {
    version: "20.25",
    cambios: [
      "En el móvil, Música del evento ya no intenta abrirse como ventana aparte: se abre a pantalla completa dentro de la propia página. Pulsar \"Música\" en el móvil no hacía absolutamente nada — sin aviso ni error — porque Safari en iOS trae activado de fábrica el bloqueo de ventanas emergentes. El mando a distancia vive en el móvil, así que no puede depender de un permiso del navegador.",
      "En el ordenador sigue abriéndose en su ventana aparte, como hasta ahora; si el navegador la bloqueara, cae también en la pantalla completa dentro de la página en vez de quedarse en nada.",
    ],
  },
  {
    version: "20.24",
    cambios: [
      "La ventana de música ya no se cae entera si el canal del mando no puede abrirse. Al suscribirse, Supabase puede lanzar un error de verdad (por ejemplo si el navegador no consigue abrir la conexión), y ese error subía hasta React y tumbaba la ventana — cuando lo cierto es que la música no depende de eso: suena desde el archivo guardado en el ordenador. Ahora un fallo del canal se queda en un aviso y la ventana funciona igual.",
      "Ningún envío ni aviso del mando puede ya tumbar la ventana: todas las llamadas al canal están protegidas.",
      "Cuando algo falla dentro de una ventana emergente, el aviso muestra el MENSAJE del error (antes solo se podía leer en la consola del navegador — imposible desde un móvil) y los botones son los que sirven ahí: Reintentar, Restablecer el aspecto y Cerrar la ventana. \"Recargar\" se ha quitado en ese caso: una ventana emergente se abre sin dirección, así que recargarla la dejaba en blanco de verdad.",
    ],
  },
  {
    version: "20.23",
    cambios: [
      "Arreglada la ventana en blanco al volver a abrir Música del evento con una imagen de fondo puesta. La foto se estaba pintando por separado en cada pieza (el chasis, cada panel y cada una de las teclas): el navegador tenía que decodificar la misma imagen quince veces antes de mostrar nada, y con un PNG pesado se atragantaba. Ahora se pinta UNA vez en el chasis y las piezas son translúcidas — se ve igual, y arranca al instante.",
      "La ventana ya no espera a la foto para abrirse: aparece con su acabado y la imagen entra cuando está descargada. Si no llega a cargar, la ventana funciona igual y lo dice.",
      "Si la imagen que hay subida pesa de más, sale un aviso con su tamaño real y un botón Optimizar que la reduce sin tener que buscar el archivo original.",
      "Música del evento tiene ahora su propia red de seguridad: si algo falla dentro de esa ventana ya no se queda en blanco sin explicación — muestra el aviso, un botón para recargarla (esa ventana, no la principal) y otro para devolver el aspecto a como venía de fábrica.",
    ],
  },
  {
    version: "20.22",
    cambios: [
      "El icono de wifi cambia de significado: antes decía si ESTE navegador había enganchado con el servidor, cosa que pasa aunque estés solo — por eso el ordenador se declaraba conectado sin haber abierto siquiera el mando. Ahora dice si está el OTRO aparato, que es lo que importa: tachado (sin canal), tenue (canal listo, falta el otro) o dorado (los dos enlazados).",
      "Con el canal listo pero sin el otro aparato, sale un aviso tranquilo que dice qué falta por hacer, en vez de una alarma roja.",
      "Subir un fondo ya no se puede quedar colgado: la imagen se reduce a 1920px ANTES de subirla (una captura o una foto del carrete puede pesar 20 MB, y eso era lo que colgaba la ventana), la subida se rinde sola a los 45 segundos con un mensaje claro, y mientras tanto hay un botón \"Dejarlo\" para recuperar el control.",
      "Elegir dos veces seguidas el mismo archivo ya funciona (antes el segundo intento no hacía nada y parecía otro cuelgue).",
    ],
  },
  {
    version: "20.21",
    cambios: [
      "La imagen de fondo pasa a guardarse en la nube, no en el navegador: por eso la que se subía en el Mac no aparecía en el móvil (lo que se guarda en un aparato no existe para el otro). Ahora se sube una vez y se ve en los dos. ⚠️ Necesita ejecutar antes el bloque de SQL del almacén 'musica-fondo'.",
      "La imagen viste la ventana ENTERA — fondo, paneles y teclas —, no solo el fondo. Y deja de combinarse con un acabado por debajo: si pones tu imagen, manda ella.",
      "Con la imagen puesta aparecen dos botones, Imagen oscura / Imagen clara, que es lo único que hay que decidir: de eso depende que el texto y los mandos vayan en claro o en oscuro por encima.",
      "La casilla de la imagen muestra el NOMBRE que le pusiste al archivo, en vez de un genérico \"Mi imagen\".",
    ],
  },
  {
    version: "20.20",
    cambios: [
      "Arreglada la imagen de fondo propia: subirla parecía no hacer nada. Eran dos cosas a la vez — el velo que se le ponía encima era tan opaco (85%) que tapaba la foto casi por completo, y además no aparecía por ningún sitio para poder elegirla.",
      "Ahora la imagen es una casilla MÁS del catálogo de acabados, con su miniatura de verdad: se toca para ponerla y se vuelve a tocar para quitarla, como los otros cuatro. Al subir una se pone sola.",
      "El velo es mucho más liviano y se abre por el centro: carga arriba y abajo, donde están la cabecera y los mandos, y deja ver la foto en medio. Con foto puesta, los paneles pasan a ser opacos para que los mandos no cambien de color según la zona de la imagen que les toque debajo.",
    ],
  },
  {
    version: "20.19",
    cambios: [
      "El volumen queda en DOS filas, no en tres: arriba la barra con el botón de silenciar pegado a su izquierda, y debajo los dos botones grandes de Bajar y Subir con el porcentaje en medio, como el visor de un equipo.",
      "Esa sección tiene ahora exactamente la misma altura que el reproductor, así que los dos paneles quedan a la par tanto en horizontal como en vertical.",
    ],
  },
  {
    version: "20.18",
    cambios: [
      "Arreglado de verdad el wifi tachado: el mando podía estar gobernando el ordenador y la ventana seguía diciendo \"conectando\" en los dos aparatos. El aviso de Supabase en el que se apoyaba llega UNA sola vez y podía no llegar nunca; ahora, cada 2 segundos, se mira la realidad — si el canal está unido o si acaba de llegar un mensaje del otro aparato, está conectado, y punto.",
      "Si el canal se cae, el reintento vuelve a registrar el aviso de errores (antes se reconectaba mudo y ya no informaba de nada más).",
      "Retirado el acabado \"Acero pulido\": dibujado con CSS no parecía acero, solo rayas verticales. Un metal convincente pide una foto de metal, y para eso ya está la opción de poner una imagen de fondo propia.",
    ],
  },
  {
    version: "20.17",
    cambios: [
      "Mucho más contraste entre el chasis y los mandos, en los cinco acabados: los paneles dejan de ser un velo translúcido sobre el fondo (sobre champán eran casi el mismo color) y pasan a tener color y borde propios, y las teclas ganan canto marcado.",
      "Acabado nuevo: Acero pulido — metal cepillado de verdad, con microlíneas y reflejo curvo, manteniendo el latón de los mandos para no perder el aire de la fiesta.",
      "El volumen pasa de una fila apretada a tres: silenciar arriba, la barra con el porcentaje en grande en el medio, y abajo dos botones anchos de Bajar y Subir (que siguen repitiendo si se mantienen pulsados).",
      "El latido del bloque que suena cambia de color según el acabado: el dorado claro se perdía por completo sobre champán o acero.",
    ],
  },
  {
    version: "20.16",
    cambios: [
      "Música del evento se puede personalizar: botón de paleta en la cabecera con cuatro acabados (Verde anodizado, Champán, Grafito y Marfil). Cada uno cambia la paleta ENTERA, no solo el fondo — sobre champán o marfil, el texto y los mandos se oscurecen solos para seguir leyéndose.",
      "También se puede poner una imagen propia de fondo, que se guarda dentro del navegador. Va bajo un velo del acabado elegido, para que ninguna foto deje media pantalla ilegible.",
      "Los paneles (bloques, reproducción, volumen y pistas) se pueden colocar en el orden que se quiera, con \"Mover paneles\": arrastrando en el ordenador o con las flechas (el único camino en el móvil, donde el arrastre del navegador no existe).",
      "En el ordenador se elige además entre colocarlos en horizontal (la ventana abierta del todo en el MacBook: los cuatro paneles en fila) o en vertical (una sola columna estrecha a un lado de la pantalla).",
      "El icono de wifi tachado ya explica QUÉ pasa: si el canal del mando no conecta, aparece un aviso que dice el motivo y aclara que la música no se ve afectada — suena desde el archivo guardado en el ordenador, sin pasar por internet. Lo que no funciona hasta que conecte es el mando del móvil.",
      "Si el canal se cae, ahora se reintenta solo cada 4 segundos, en vez de quedarse muerto el resto de la noche.",
    ],
  },
  {
    version: "20.15",
    cambios: [
      "Música del evento estrena acabado metálico, con la idea de un equipo de audio real: aluminio anodizado verde con mandos de latón. Mantiene los colores de la fiesta — el verde deja de parecer pintura plana y pasa a parecer metal teñido.",
      "Los 9 bloques y las teclas de salto y volumen son ahora piezas con bisel: filo de luz arriba, filo oscuro abajo y sombra proyectada.",
      "La barra de progreso pasa a estar HUNDIDA en el chasis, como el visor de un equipo, en vez de pintada por encima.",
      "El botón de play es un mando de latón torneado, con el reflejo arriba a la izquierda y aro fino en el canto.",
    ],
  },
  {
    version: "20.14",
    cambios: [
      "Los 9 bloques dejan de ser cuadrados y pasan a rectángulos, quitándoles solo un poco de altura. Ganan relieve de verdad (también los no seleccionados, que antes iban planos y parecían recuadros pintados en vez de botones) y algo más de separación entre ellos.",
    ],
  },
  {
    version: "20.13",
    cambios: [
      "Música del evento, más compacta: en el móvil ya no hace falta hacer scroll para llegar al volumen ni al play — todo lo que se toca en directo cabe en una pantalla.",
      "El reloj y el estado (en hora / con retraso) se meten en la cabecera, donde no roban altura. El volumen pasa de tres filas a una sola: silencio, barra, porcentaje y los botones − y +.",
      "En el reproductor, el nombre del bloque y los tiempos comparten línea, y el ajuste de salto sube junto a los botones en vez de ocupar una fila para él solo.",
      "En el ordenador, la lista de pistas por bloque nace plegada (con un contador del tipo 3/9): se usa una vez antes de la boda, no en directo.",
    ],
  },
  {
    version: "20.12",
    cambios: [
      "Repaso a fondo del acabado de Música del evento: ahora solo el botón de play va en dorado macizo. El bloque seleccionado y la barra de «sonando ahora» pasan a un tratamiento más discreto — antes había tres cosas doradas compitiendo y ninguna destacaba de verdad.",
      "Las tarjetas ganan relieve (filo de luz arriba y sombra suave debajo, como el resto de la app) en vez de ser rectángulos planos, y todas comparten el mismo redondeo.",
      "Tipografía con escala real: rótulos pequeños en versalitas, nombres de bloque en peso medio en vez de negrita máxima, y las cifras alineadas para que no bailen al cambiar.",
      "El reloj deja de ser una caja con una frase suelta debajo y pasa a explicarse solo, con la hora a un lado y el estado al otro.",
    ],
  },
  {
    version: "20.11",
    cambios: [
      "Música del evento se queda con un solo botón de cerrar: se quita el que puse en la cabecera, porque la ventana ya trae el suyo del sistema operativo (y ese no se puede quitar desde una página web).",
      "El aviso no se pierde: ahora el navegador pregunta al cerrar la ventana del ordenador si hay música puesta. Cerrar el mando no pregunta nada — la música sigue sonando igual.",
    ],
  },
  {
    version: "20.10",
    cambios: [
      'Música del evento, más minimalista: las tarjetas pierden los contornos (sobre el fondo oscuro ya se distinguen solas), el nombre del archivo pasa a segundo plano y las flechas de salto se quedan limpias.',
      'Las opciones de salto (10s / 30s / 1min) dejan de ocupar sitio siempre: ahora hay un chip discreto que dice cuánto salta, y al tocarlo aparecen las tres. Eliges y se vuelven a esconder.',
    ],
  },
  {
    version: "20.9",
    cambios: [
      "Música del evento estrena look: fondo verde profundo con dorado, en vez del verde claro pálido de antes. Es la única pantalla que se usa a oscuras y de un vistazo rápido, así que ahora el bloque seleccionado va en dorado macizo y el botón de play también — resaltan muchísimo más.",
      "Mismo aspecto en el ordenador y en el móvil: lo único que sigue cambiando entre los dos son los tamaños y el reparto en columnas, no los colores.",
    ],
  },
  {
    version: "20.8",
    cambios: [
      'La barra de "Sonando ahora" (debajo de los 9 bloques) pasa a ser protagonista cuando miras otro bloque: fondo verde oscuro con letra dorada, el nombre en grande, ecualizador al doble, el mismo latido que el bloque, y el "Ir" como botón dorado de verdad.',
    ],
  },
  {
    version: "20.7",
    cambios: [
      "El mando pasa a fondo verde esmeralda claro: sobre el crema de antes, los botones blancos apenas se distinguían. El ordenador se queda con el crema del resto de la app.",
      "Botón de cerrar en la cabecera de la ventana, con aviso antes de cerrar de verdad — y el aviso dice qué se pierde en cada caso: cerrar el ordenador para la música, cerrar el mando solo te deja sin control.",
    ],
  },
  {
    version: "20.6",
    cambios: [
      "Los botones de volumen − y + ahora repiten al mantenerlos pulsados: un toque suelto da un paso, y si lo dejas apretado sigue subiendo o bajando solo, paso a paso. Antes había que dar un toque por cada 2%.",
    ],
  },
  {
    version: "20.5",
    cambios: [
      "El bloque que está sonando ahora late despacio con un halo dorado, para distinguirlo de un vistazo aunque estés mirando otro. Antes solo lo marcaba un ecualizador diminuto en una esquina que apenas se veía.",
      "El ecualizador pasa a estar debajo del nombre del bloque, centrado y al doble de tamaño.",
      'Corregido: al pulsar "Ir" en la barra de «Sonando ahora», la vista volvía sola al bloque anterior al segundo. Ahora se queda donde le dices.',
    ],
  },
  {
    version: "20.4",
    cambios: [
      "Las pistas y la cortinilla ya no se pierden al recargar: quedan guardadas dentro del navegador del ordenador que suena. Se eligen una vez y siguen ahí aunque cierres el navegador o reinicies el Mac.",
      "Como no se descargan de internet, la noche del evento la música no depende del wifi del local.",
      "Corregido: el mando no veía las pistas cargadas en el ordenador. El Mac ahora repite su estado cada 3 segundos y el mando lo pide nada más conectarse, así que ya da igual en qué orden se abran las dos ventanas.",
      "Si el mando todavía no ha recibido nada del ordenador, lo dice claramente en vez de mostrar una pantalla vacía que parece rota.",
    ],
  },
  {
    version: "20.3",
    cambios: [
      "Corregido: las ventanas emergentes (Música, Novedades, Logística, Cronograma) se veían diminutas al abrirlas desde el móvil, como si fueran la versión de escritorio. Les faltaba la etiqueta que le dice al teléfono que la página es para su pantalla.",
      "Mirar un bloque ya no corta la música: ahora \"el bloque que miras\" y \"el bloque que suena\" son cosas distintas. Puedes repasar los demás bloques con la música puesta, y volver al que sonaba sin que empiece desde cero.",
      "El bloque que está sonando se marca con un ecualizador animado, y si estás mirando otro aparece una barra que recuerda qué suena, con un toque para volver a él.",
    ],
  },
  {
    version: "20.2",
    cambios: [
      "Música del evento ahora tiene DOS formatos según el papel de cada aparato, en vez de uno solo para todo: el móvil (mando) va en una columna y con todo grande para el pulgar; el Mac (reproductor) pasa a puesto de control en dos columnas, más denso y con la lista completa de pistas a la vista para cargarlas de una sentada.",
      "La pantalla de elegir aparato es común a los dos: solo dos botones grandes, se acierta igual con el ratón que con el dedo.",
      "La gestión de archivos desaparece del móvil — las pistas se cargan en el ordenador que suena, que es donde tiene sentido.",
    ],
  },
  {
    version: "20.1",
    cambios: [
      'Música del evento, rehecha a tamaño de uso real: la primera versión salió con medidas de escritorio (letra diminuta, botones de volumen del tamaño de una letra). Ahora nada que se toque baja de 44px y ningún texto baja de 13px -- pensada para usarse de pie, en penumbra y con una sola mano.',
      "Los saltos (10s/30s/1min) pasan a estar siempre a la vista, en vez de escondidos tras un enlace minúsculo. Botones de volumen −/+ grandes y a lo ancho.",
    ],
  },
  {
    version: "20",
    cambios: [
      'Nueva ventana "Música del evento" (menú principal, junto a Novedades y Logística): una pista por cada bloque del cronograma, con los 9 botones, el reloj de estado y el reproductor.',
      "Mando a distancia desde el móvil: el Mac se declara como el aparato que suena (ese primer clic desbloquea el audio del navegador) y desde cualquier otro dispositivo se controla play/pausa, cambio de bloque, saltos y volumen sin acercarse al Mac.",
      "Control de volumen con pasos cortos y curva ajustada al oído, para que no haya subidas bruscas. Con botón de silencio rápido y cortinilla de transición entre bloques.",
      "PASO 1 de 4: falta probar el mando en vivo (Mac + móvil), guardar las pistas dentro del navegador y poder delegar el mando en un colaborador.",
    ],
  },
  {
    version: "19.4",
    cambios: [
      'Al crear una entrada nueva en Novedades, ahora nace como borrador (sin "Publicada" marcada) y con la etiqueta "NOVEDADES" ya puesta -- antes nacía publicada y como FAQ.',
    ],
  },
  {
    version: "19.3",
    cambios: [
      "Corregido de verdad (el intento anterior, v19.2, no bastó): imprimir la Lista de invitados solo sacaba una página (hasta donde cupiera), no la lista entera -- el modal que la contiene ya no se imprime con su recorte de pantalla, así que ahora pagina en tantas hojas como haga falta.",
    ],
  },
  {
    version: "19.2",
    cambios: [
      "Corregido: imprimir la Lista de invitados solo sacaba lo que se veía en pantalla en ese momento, no la lista entera -- la zona de impresión no escapaba del scroll de la ventana.",
    ],
  },
  {
    version: "19.1",
    cambios: [
      '"Cerrar sesión" y "Novedades", dentro de Mi cuenta, cambian del verde plano de antes al mismo estilo que el resto de botones de la app (degradado + contorno dorado), y de un ancho estirado a su ancho justo -- filosofía de la app: todo lo más compacto posible.',
    ],
  },
  {
    version: "19",
    cambios: [
      'La cabecera de la Portada queda con un único botón visible ("Mi cuenta") -- "Cerrar sesión" y el enlace a "Novedades" ahora viven dentro de ese mismo modal, como dos botones del mismo ancho exacto, en vez de ir apilados aparte.',
    ],
  },
  {
    version: "18.3",
    cambios: [
      "El contorno dorado de los botones baja de intensidad (más suave) para que resalten más el icono y la letra de dentro.",
    ],
  },
  {
    version: "18.2",
    cambios: [
      'Contorno dorado (igual que la letra) en "Cerrar sesión", "Abrir sección…" y cada fila de los menús desplegables -- antes era blanco translúcido.',
    ],
  },
  {
    version: "18.1",
    cambios: [
      "Aviso fijo en la pantalla de acceso al tablón: el apellido tiene que ser el familiar de la invitación, no cualquier otro apellido que la persona pueda tener.",
    ],
  },
  {
    version: "18",
    cambios: [
      'Botón "Deshacer" (vuelve a como estaba antes de tu último cambio, sin necesidad de guardar) en el cuerpo de cada novedad y en las plantillas de email.',
      'Historial de guardado en esos mismos dos textos: "Ver versiones anteriores" guarda las últimas 10 versiones de cada uno y deja restaurar cualquiera.',
      "Las plantillas de email ahora guardan al salir del campo, no en cada pulsación (necesario para que Deshacer y el historial tengan sentido).",
    ],
  },
  {
    version: "17",
    cambios: [
      'El acceso al tablón público deja de depender de una pregunta de sí/no compartida: ahora pide "Nombre y apellido tal como en tu invitación" y se comprueba contra los invitados confirmados de verdad (sin tildes ni mayúsculas, coma opcional).',
      "El propio anfitrión (información pública, cualquiera sabe que se casa) puede excluirse -- y excluir a quien haga falta -- de servir como respuesta válida, desde Lista de invitados.",
      "Si el mismo nombre entra desde varios dispositivos distintos, aparece como aviso en Novedades y en Logística -- nunca bloquea a nadie automáticamente.",
    ],
  },
  {
    version: "16.3",
    cambios: [
      "Cronograma pasa a ser una ventana de verdad del sistema operativo (como Novedades y Logística), independiente del navegador -- se abre desde Configuración → Cronograma.",
    ],
  },
  {
    version: "16.2",
    cambios: [
      '"Quién lo atiende" (Cronograma) ya se pliega por defecto -- primero eliges Interno (colaboradores/invitados con rol) o Externo, y si es Externo, si es "del local" o "contratado" (para bloques como la Cena, que cubre el propio restaurante, o el Baile, con un DJ contratado).',
    ],
  },
  {
    version: "16.1",
    cambios: [
      "Configuración → Cronograma, mucho más compacta: sin el párrafo explicativo de arriba, el nombre de cada bloque ya no sale duplicado (antes se veía una vez en el desplegable y otra vez en un campo para renombrar) y los minutos van justo al lado del desplegable, en la misma línea. La imagen queda mucho más arriba.",
    ],
  },
  {
    version: "16",
    cambios: [
      'Quien tiene permiso de "editar el texto de Novedades" ya puede marcar también "Publicada (visible en el tablón)" -- editar el texto lleva implícita la opción de publicarlo o no.',
      "El pie de la ventana Novedades (pregunta de acceso, enlace de WhatsApp, ocultar fecha) pasa a ser exclusivo del administrador -- ni siquiera se muestra a quien solo edita texto -- y queda plegado por defecto.",
    ],
  },
  {
    version: "15.1",
    cambios: [
      'Etiquetas en negrita ("Barrios:", "Mesa:", "Colab.:") en la invitación, con el resto del texto en letra normal -- "Mesa" gana también los dos puntos que le faltaban. El bloque entero se corre un poco más a la izquierda, y la hora sube ligeramente.',
    ],
  },
  {
    version: "15",
    cambios: [
      "Nueva casilla en Novedades: ocultar la fecha del evento en el tablón público, con carácter temporal -- no afecta a la portada, Datos evento ni a la invitación.",
      "La invitación usa ya la misma letra (sin negrita) en las 3 líneas de familia/mesa/colaborador y en fecha/hora/lugar -- antes eran distintas entre los dos recuadros.",
    ],
  },
  {
    version: "14",
    cambios: [
      'Ventana Invitaciones gana 3 casillas ("Imprimir: Fecha / Hora / Lugar") para poder quitar cualquiera de las tres de la imagen de invitación sin tener que vaciar esos datos en Configuración -- las 3 activas por defecto, la invitación se sigue viendo igual que siempre hasta que desmarques alguna.',
    ],
  },
  {
    version: "13.5",
    cambios: [
      "Ajustes finos de fecha/hora/lugar en la invitación: letra normal (menos gruesa), el bloque de texto un poco más a la izquierda, y el nombre del lugar + dirección subidos 20px.",
    ],
  },
  {
    version: "13.4",
    cambios: [
      "Fecha/hora/lugar en la invitación: se quita el fondo que tapaba el texto de ejemplo (a la espera de una plantilla nueva sin ese texto quemado) y se dejan los iconos originales de la plantilla tal cual, sin sustituirlos.",
    ],
  },
  {
    version: "13.3",
    cambios: [
      "Quitado el fondo sombreado detrás de las 3 líneas de familia/mesa/colaborador en la invitación -- sobresalía de las esquinas redondeadas del propio recuadro (que ya tiene su fondo crema). Ahora el texto va directamente sobre ese fondo.",
    ],
  },
  {
    version: "13.2",
    cambios: [
      "Las 3 líneas de la invitación (familia, mesa, colaborador) usan ya la misma letra y el mismo tamaño, con lo que el espacio entre ellas queda igualado solo. El conjunto sube ligeramente para encajar mejor en el recuadro.",
    ],
  },
  {
    version: "13.1",
    cambios: [
      'Arreglada la línea de colaborador en la invitación (se salía del recuadro): ahora usa la misma letra que la línea 1, dice "Colab." en vez de "Colaborador", y siempre cabe en una sola línea (se encoge un poco si hace falta, nunca salta a una segunda línea).',
    ],
  },
  {
    version: "13",
    cambios: [
      'Nueva línea en la imagen de invitación: "Colaborador: [nombre]", justo debajo de la mesa -- así el invitado sabe de antemano quién es la primera cara amiga que verá al llegar a Recepción.',
    ],
  },
  {
    version: "12",
    cambios: [
      "Cronograma: el bloque de Recepción ya no se asigna a mano -- lo cubren automáticamente los colaboradores que tienen invitados confirmados a su cargo. En el resto de bloques, ya se puede asignar también a invitados con rol de trabajo, no solo a colaboradores.",
      "Nuevo: marcar quién es el \"responsable\" de un rol de trabajo (una estrella junto al rol, en el mismo panel de Lista de invitados) -- uno solo por rol, el mismo para todo el evento sea cual sea el bloque.",
    ],
  },
  {
    version: "11",
    cambios: [
      'Nueva figura "rol de trabajo" en la Lista de invitados (icono de etiqueta, junto al de borrar): marca a un invitado como acomodador, fotografía o cualquier otro rol que actúe EL DÍA del evento -- sin darle ningún acceso a la app, es solo una etiqueta para poder asignarlo luego a un bloque del cronograma. Catálogo abierto: escribes el nombre del rol la primera vez, no hace falta tocar código para añadir uno nuevo.',
    ],
  },
  {
    version: "10.5",
    cambios: [
      "Cronograma: cada bloque ya deja elegir qué colaboradores lo atienden (pueden ser varios a la vez) y marcarlo como \"ya lo he supervisado\". Logística resume cuántos bloques están supervisados y avisa si alguno se ha quedado sin nadie asignado.",
    ],
  },
  {
    version: "10.4",
    cambios: [
      "Cronograma: cada bloque ya no se edita con una hora exacta -- se le dan los minutos que dura, y la hora de inicio de ese bloque (y de todos los que van después) se calcula sola a partir de la hora de inicio del cronograma. Cambiar la duración de un bloque desplaza automáticamente todos los siguientes, sin tocarlos a mano.",
    ],
  },
  {
    version: "10.3",
    cambios: [
      "Configuración → Cronograma, mucho más compacta: en vez de ver los 9 bloques a la vez, se elige uno con un desplegable (mismo criterio que Permisos) y solo se edita ese. La hora pasa a ser un único desplegable con todos los horarios en pasos de 5 minutos, en vez de dos relojes separados.",
    ],
  },
  {
    version: "10.2",
    cambios: [
      "Arreglado de raíz el menú de Safari sobre las horas del cronograma (\"Crear evento\", \"Abrir calendario\"...): el campo de hora ya no es un <input> de tipo fecha (que Safari trataba como tal, sin la etiqueta que se probó antes) -- ahora son dos desplegables normales (hora / minutos de 5 en 5), que Safari nunca confunde con una fecha.",
    ],
  },
  {
    version: "10.1",
    cambios: [
      "Quitada la opción \"Visible para invitados\" del cronograma -- a petición del usuario: es una herramienta de trabajo para quien organiza el evento, nunca para el invitado que solo viene a disfrutarlo. Solo queda \"Visible para colaboradores\".",
    ],
  },
  {
    version: "10",
    cambios: [
      'Cronograma reconstruido de cero: ya no se sube una imagen a mano -- se editan los 9 bloques (hora en pasos de 5 minutos + texto) desde Configuración → Cronograma, y la app dibuja sola la imagen: el ancho de cada bloque representa cuánto dura de verdad ese tramo, con la hora marcando el inicio en la esquina superior izquierda. La misma imagen se ve, siempre al día, en Logística, en el tablón público y en la vista de colaborador.',
      "Botón para imprimir el cronograma, para poder entregarlo en papel a los colaboradores.",
    ],
  },
  {
    version: "9.6",
    cambios: [
      "Textos email (Configuración) gana los mismos botones de negrita/cursiva/subrayado que ya tenía Novedades, en cada una de las 4 plantillas -- ya no hace falta escribir <b>/<i>/<u> a mano ahí tampoco.",
    ],
  },
  {
    version: "9.5",
    cambios: [
      "El colaborador ve ahora un banner rojo fijo arriba de su vista mientras tenga cualquier permiso de edición concedido (\"Tienes permisos de edición: ...\") -- antes no había ningún aviso, ni email ni dentro de la app, así que solo se enteraba si encontraba el botón nuevo por casualidad.",
    ],
  },
  {
    version: "9.4",
    cambios: [
      "Arreglado: al reemplazar la imagen del cronograma, seguía viéndose la anterior (en el tablón público, en la vista de colaborador y en Logística) -- el navegador la tenía cacheada porque el nombre de archivo no cambia nunca. Ahora cada visita fuerza a pedirla de nuevo.",
    ],
  },
  {
    version: "9.3",
    cambios: [
      "La sección Cronograma de Logística nace desplegada por defecto (a diferencia de las demás): la imagen se ve de un vistazo nada más abrir la ventana, sin tener que desplegarla.",
    ],
  },
  {
    version: "9.2",
    cambios: [
      "La sección Cronograma de Logística ya enseña la propia imagen (para ti, siempre que esté subida) además del texto de estado -- antes había que ir a Configuración para verla.",
    ],
  },
  {
    version: "9.1",
    cambios: [
      "Logística pasa a ser una ventana de verdad del sistema operativo (como Novedades), con sus secciones (Cronograma, Tablón/FAQ, Música ambiental, Colaboradores, Permisos) plegables y plegadas por defecto -- deja de parecerse a Progreso.",
      "La sección de música se etiqueta \"Música ambiental (tablón público)\" y aclara que no es la canción que pide cada invitado para el convite (esa sigue en Progreso) -- para no confundir las dos cosas distintas que comparten la palabra \"música\".",
    ],
  },
  {
    version: "9",
    cambios: [
      'Nueva ventana "Logística": panel de solo lectura con el estado general del evento de un vistazo -- cuenta atrás, confirmados/pagados, si el cronograma está subido y a quién es visible, cuántas entradas del tablón/FAQ están publicadas, si hay música ambiental subida, qué colaboradores han terminado lo suyo, y qué permisos tiene concedido cada uno. No añade datos nuevos ni edición -- reúne en un sitio lo que antes había que ir a mirar ventana por ventana.',
    ],
  },
  {
    version: "8.1",
    cambios: [
      "Cronograma: oculto por defecto. Dos casillas nuevas en Configuración → Cronograma deciden si se enseña a colaboradores y/o a invitados (tablón público) — antes de marcarlas, nadie más que tú lo ve.",
      "Ventana Permisos, segundo ajuste: en vez de un desplegable por colaborador, ahora se elige a la persona con un <select> y sus permisos quedan siempre visibles debajo, sin nada más que abrir.",
    ],
  },
  {
    version: "8",
    cambios: [
      'Nueva sección "Cronograma" en Configuración: sube (y puede reemplazar cuando quieras) una imagen con el cronograma o la logística del día, que se ve en su propio bloque dentro del tablón público (FAQ).',
      "Ventana Permisos rediseñada: una sola columna con el checkbox a la derecha (alcance cómodo del pulgar), y cada colaborador plegado por defecto en su propio desplegable — la ventana ocupa mucho menos sitio, sobre todo en móvil.",
    ],
  },
  {
    version: "7",
    cambios: [
      "Tres permisos nuevos en la ventana Permisos: editar el texto de los emails, editar los datos del evento, y enviar invitaciones — este último solo deja ver y mandar a familias ya confirmadas y con todos los pagos hechos, y pide confirmar aparte que el dinero ya está en tu poder antes de cada envío.",
    ],
  },
  {
    version: "6.9",
    cambios: [
      'Nueva ventana "Permisos": puedes darle a un colaborador concreto acceso a editar el texto de las novedades/FAQ existentes, sin darle acceso a nada más — crear, borrar, publicar, marcar NOVEDADES/FAQ, el enlace del tablón y la configuración de WhatsApp/pregunta de acceso quedan bloqueados para él. Pensada para ir sumando más permisos de este tipo en el futuro.',
    ],
  },
  {
    version: "6.8",
    cambios: [
      'El apartado público pasa a llamarse "FAQ" (antes "Novedades") — cada entrada lleva una etiqueta automática, "FAQ" o "NOVEDADES", según la marques en el editor. Pensado para que la mayoría (preguntas frecuentes) convivan con los avisos de cambios de verdad, sin mezclarlos visualmente ni tener que escribir la etiqueta a mano.',
    ],
  },
  {
    version: "6.7",
    cambios: [
      'Capa extra de protección en el tablón público: una pregunta con respuesta (configurable en Novedades, opcional) que hay que responder antes de ver nada — aunque el enlace se reenvíe fuera del grupo, sin la respuesta correcta no se ve ni la fecha del evento. Cada dispositivo la recuerda tras la primera vez, no hace falta responderla cada visita.',
    ],
  },
  {
    version: "6.6",
    cambios: [
      "Arreglado de raíz: subir la imagen para WhatsApp o una pista de música ambiental nunca llegaba a funcionar (los dos buckets llevaban vacíos desde que se crearon) — un permiso mal puesto en la base de datos rechazaba la subida en silencio hasta este cambio.",
    ],
  },
  {
    version: "6.5",
    cambios: [
      "Ventana Novedades rediseñada: sin texto explicativo, con \"Nueva novedad\" y \"Copiar enlace\" en la propia cabecera, y el enlace del grupo de WhatsApp en el pie — más limpia, más rápida de usar.",
      "Novedades se abre ahora en una ventana de verdad, aparte del navegador — se puede agrandar o llevar a otro monitor sin las limitaciones de las demás ventanas de la app.",
      "Reordenados los botones de la portada: Cerrar sesión, Novedades y Mi cuenta, de arriba a abajo.",
      "Arreglado: los botones de la cabecera de Novedades (Enlace/Nueva) no respondían al pulsarlos.",
      "Cada novedad se puede plegar/desplegar por separado (como ya pasaba en el tablón público) — con varias escritas, ya no hace falta ver todo el texto de golpe para encontrar la que buscas.",
      "Solo una novedad abierta a la vez, en Novedades y en el tablón público — al desplegar una se pliegan las demás solas.",
      "El botón 'Enlace' de Novedades ahora copia el enlace del tablón Y abre el grupo de WhatsApp en el mismo clic — solo falta pegarlo y darle a enviar (ninguna web puede hacer eso último por ti, WhatsApp no lo permite).",
    ],
  },
  {
    version: "6.4",
    cambios: [
      'Botón "Novedades" en la portada, tanto para el anfitrión como para cada colaborador — abre el tablón público en un clic y se puede volver atrás sin perder la sesión.',
      "El tablón público avisa ahora, con un candado, de que el enlace es privado y no debe compartirse fuera del grupo.",
      "Música ambiental de fondo en el tablón público — se sube desde Configuración → Fondo musical (varias pistas suenan una detrás de otra); un botón flotante la activa (los navegadores no dejan sonar nada solo, hace falta ese primer clic).",
      'Ventana Novedades: negrita/cursiva/subrayado con botones al escribir, sin tener que teclear etiquetas a mano, y un enlace directo al grupo de WhatsApp para avisar "hay novedades nuevas" sin dejar que 140 personas puedan escribirte directamente a ti.',
      "Al pegar cualquier enlace de esta web en WhatsApp o Facebook, ahora aparece una miniatura con imagen (antes solo se veía el texto del enlace, sin foto) — la imagen se sube desde Configuración → Datos del evento.",
      "Ventana Novedades: Tab para sangrar y un botón de viñetas al escribir, y los saltos de línea normales (Enter) ya se ven de verdad en el tablón público — antes se perdían si no se añadía un salto a mano.",
    ],
  },
  {
    version: "6.3",
    cambios: [
      'Nueva sección "Novedades": un tablón de anuncios público y de solo lectura, con un único enlace que se comparte una vez (por ejemplo en el grupo de WhatsApp de confirmados) — nadie sin el enlace lo encuentra, y quien lo tenga ve fecha/hora/lugar del evento fijos arriba y las novedades debajo, plegadas por secciones para que no se lea como un bloque grande de texto.',
      "Pensado para ir creciendo con el número de confirmados sin repartir enlaces nuevos: es el mismo enlace para todo el grupo, no uno por persona.",
    ],
  },
  {
    version: "6.2",
    cambios: [
      "Si un colaborador cambia su email de acceso, ahora también actualiza el email al que le llegan sus avisos automáticos, sin ningún paso manual — con un aviso claro para el anfitrión en Colaboradores, para no perder de vista el cambio.",
      "Comprobación de seguridad (CAPTCHA) en los tres formularios de entrada (entrar, crear cuenta, recuperar contraseña) — frena a un script automatizado probando contraseñas al azar, algo que no venía cubierto de fábrica.",
    ],
  },
  {
    version: "6.1",
    cambios: [
      "Login real (email + contraseña) para el anfitrión y para cada colaborador, en paralelo al enlace mágico de siempre — nadie tuvo que cambiar cómo entraba hasta que quiso.",
      'Cada colaborador crea su propia cuenta desde "Crear cuenta" usando el email con el que ya estaba dado de alta — se enlaza sola con su ficha, sin ningún paso manual de por medio. Si más adelante cambia de email, basta con actualizarlo en Colaboradores y volver a crear cuenta con el nuevo: se re-enlaza sola otra vez.',
      "El enlace-token antiguo deja de funcionar para colaboradores (ahora hace falta el login de verdad); el del anfitrión se mantiene como plan B, sin cambios.",
      'Enlace de colaborador viejo abierto sin haber iniciado sesión: pantalla clara de "No tienes acceso" con enlace a iniciar sesión, en vez de una vista técnica confusa que parecía un fallo de la app.',
      'Corrige que la previsualización "Formularios" del anfitrión llevaba rota desde la retirada del enlace-token: ahora reutiliza los datos que el anfitrión ya tiene cargados en vez de intentar una recarga que exigía sesión real de esa otra persona.',
      "Fallo de seguridad encontrado y cerrado en pruebas en vivo: la función que resuelve el rol al iniciar sesión concedía permiso de ejecución a cualquiera por defecto (aunque sin sesión no llegaba a devolver ningún dato real) — corregido revocando ese permiso explícitamente.",
      "Aviso inmediato si un email no parece válido (falta la arroba, el punto...) en Colaboradores, en tu email de anfitrión y al entrar o crear cuenta — antes solo se notaba cuando dejaba de llegar un aviso, sin saber por qué.",
      "Nuevo botón \"Mi cuenta\" (junto a \"Cerrar sesión\"): tanto el anfitrión como cualquier colaborador con sesión iniciada pueden cambiar su propia contraseña o su email de acceso sin tener que cerrar sesión ni pasar por \"He olvidado mi contraseña\".",
      "Si un colaborador cambia su email de acceso desde \"Mi cuenta\", en cuanto lo confirma también pasa a ser el email al que le llegan sus avisos automáticos — antes se quedaban separados sin avisar a nadie del cambio; ahora el anfitrión ve un aviso claro en Colaboradores hasta que lo confirma.",
    ],
  },
  {
    version: "6.0",
    cambios: [
      'Mesas: ahora se dibujan redondas con sillas alrededor (su número sigue a la capacidad), la cantidad de mesas es libre (añadir/quitar, sin el límite fijo de 15), y "Vaciar mesa" desasigna a todos sus invitados de golpe sin borrar a nadie.',
      "Plano de mesas: nueva sección con un lienzo donde cada mesa se arrastra a la posición que quieras (se guarda sola), con botón de impresión preparado para papel A2.",
      "Estado de cuentas: nueva sección con lo recaudado y pendiente de cobro calculados solos a partir de los pagos de invitados, más una lista editable de gastos (incluye también los costes de la propia app, como el dominio o la suscripción) y el balance resultante.",
      'Navegación: las secciones (Mesas, Configuración, Avisos...) dejan de estar apiladas en una página larga y pasan a abrirse como ventanas flotantes movibles y redimensionables, accesibles desde un único desplegable ordenado alfabéticamente. El cambio entre Anfitrión y colaboradores se redujo a una sola barra táctil, pensada para el pulgar en móvil.',
      "Portada: el botón para cambiar la imagen (poco visible sobre algunas fotos) se quita de encima de la portada; ahora se edita desde Configuración, junto con el resto de datos del evento.",
      "Imágenes: la imagen de portada y la de la plantilla de invitación se suben ahora como archivo desde el dispositivo, en vez de pegar una URL — igual que ya funcionaba la foto de boda.",
      "Email del colaborador: se edita en un solo sitio (Colaboradores); se quita el duplicado de Configuración, y en el formulario de datos del invitado aparece ensombrecido (solo lectura) cuando ese invitado es también un colaborador.",
      "Configuración: la ventana pasa a ser solo un desplegable \"SECCIÓN\" — cada parte (Precios, URL web, Email anfitrión, Texto emails, Reinicios, Borrado total...) se abre en su propia ventana independiente, igual que Mesas o Avisos.",
      "Ventanas: cualquiera pasa a primer plano en cuanto se toca, en vez de quedarse algunas ancladas por encima de las demás.",
      "Solidez: BORRAR TODO descarga ahora la misma copia de seguridad automática que ya tenían los reinicios. Y si guardar algo falla (sin conexión, fallo del servidor), la pantalla deja de mostrar el cambio como si se hubiera guardado — se deshace solo en vez de mentir hasta que recargues. Además, si algo revienta al pintar la pantalla, ahora se ve un aviso con botón de recargar en vez de quedarse todo en blanco sin explicación.",
      "Emails, tras la primera prueba real: la tentativa ya no bloquea avisar al anfitrión ni aparece nombrada en el email al colaborador (evita preguntas antes de tiempo); \"He terminado mi trabajo\" se movió a la derecha; y en Colaboradores hay un botón \"Probar\" para confirmar al momento que un email está bien escrito, en vez de descubrirlo días después.",
      "Corrige que los modales de confirmación (REINICIAR, \"¿has terminado?\"...) podían abrirse ocultos detrás de una ventana ya abierta un rato, por quedarse con un z-index fijo mientras las ventanas ya lo tenían dinámico.",
      "Avisos: panel con el total pendiente de datos (solo confirmados) e invitaciones, y el historial de emails enviados ahora se filtra por 3 tipos (Asignados, Datos, Invitación) y se ordena por Fecha, Tipo o Email.",
      "Corrige que BORRAR TODO y los reinicios no llegaban a aplicarse desde el móvil: la descarga automática de la copia de seguridad se disparaba antes de la acción real, y en algunos navegadores móviles eso podía interrumpirla antes de completarse. Ahora la copia se descarga después de que la acción ya haya terminado.",
      "Se probó y se revirtió: confirmar en el momento si Resend acepta un envío. Esperar esa respuesta dentro de la misma función podía agotar el tiempo máximo de una consulta y cancelar el envío entero, no solo la confirmación — enviar_email vuelve a ser \"disparar y no esperar\", que es lo fiable.",
      "Solidez de fondo: avisoPendiente e invitacionEnviada dejan de fijarse a mano en cada función y se recalculan solos según el estado real. Además, cada sesión (la tuya, la de cada colaborador) vuelve a pedir los datos sola cada minuto, para no quedarse con una copia vieja si otra persona cambia algo mientras tanto.",
      "Emails: la confirmación ✓/✗/? vuelve al historial de Avisos, esta vez bien separada del envío — enviar_email() solo guarda dónde mirar la respuesta más tarde, y una comprobación aparte (que nunca espera ni puede bloquear nada) la va resolviendo sola con el refresco de cada minuto.",
      "Solidez de fondo: App.jsx (6.262 líneas) se reparte en ficheros por tipo (lib/, components/, vistas/) — mismo comportamiento, más fácil de mantener. Ahora en marcha: dividir también el interior de VistaAnfitrion, ventana a ventana.",
      "Solidez de fondo: terminado el reparto del interior de VistaAnfitrion — cada ventana (Mesas, Avisos, Configuración...) vive ya en su propio fichero.",
      "Lista de invitados pasa a ser una ventana flotante más (movible, cerrable, accesible desde el desplegable de arriba), igual que el resto — antes era la única sección fija en la página. Sus filtros y la cabecera de columnas se quedan fijos arriba al hacer scroll por la lista, para no perderlos de vista con listas largas.",
      "Corrige que cerrar la ventana de Lista de invitados podía dejar la pantalla en un bucle de renderizado (la ventana se abría y cerraba sola sin parar) por un efecto que se reiniciaba con cada cierre en vez de una sola vez.",
      "Invitación: fecha/hora/lugar y familia/mesa recalibradas sobre la plantilla real (coordenadas exactas, sombreado ajustado a cada línea de texto en vez de al recuadro entero), con los mismos iconos de calendario/reloj/ubicación que usa la propia app en vez de los que traía la plantilla.",
      "Portada: los 3 recuadros de estadísticas (Lista global, Tentativa, Confirmados) sobresalían del ancho de la imagen en pantallas anchas — ahora comparten el mismo ancho máximo y quedan pegados a la franja verde de debajo.",
      "Progreso de recopilación: cada colaborador pasa a ser un solo recuadro compacto (antes 3 barras sueltas), y las barras generales (datos, cobro, canciones) se juntan en un recuadro verde/dorado único con formato icono+barra+porcentaje en una línea.",
      "Corrige que arrastrar una ventana flotante tocando su cuerpo (no la cabecera) podía mover lo que hay detrás en móvil, por un encadenamiento de scroll del navegador.",
      "Limpieza de fondo: unos 80 imports y variables sin usar (sobras del reparto de App.jsx en ventanas separadas) detectados y eliminados.",
    ],
  },
];

export function VentanaVersiones({ onCerrar }) {
  return (
    <VentanaFlotante clave="versiones" titulo="Versiones" onCerrar={onCerrar}>
      <div className="space-y-3">
        {HISTORIAL_VERSIONES.map((v) => (
          <div
            key={v.version}
            className="flex items-start gap-3 p-4 rounded"
            style={{ background: C.paperDark, border: `1px solid ${C.line}` }}
          >
            <Stamp color={v.version === VERSION_APP ? C.ink : C.charcoal}>
              v{v.version}
            </Stamp>
            <div className="space-y-2">
              {(Array.isArray(v.cambios) ? v.cambios : [v.cambios]).map((parrafo, i) => (
                <p key={i} className="text-sm" style={{ color: C.charcoal }}>
                  {parrafo}
                </p>
              ))}
            </div>
          </div>
        ))}
      </div>
      {RESUMEN_VERSIONES_ANTERIORES.length > 0 && (
        <div className="mt-4 pt-3" style={{ borderTop: `1px solid ${C.line}` }}>
          <p className="text-xs mb-2" style={{ color: C.charcoal, opacity: OP.secundario }}>
            Versiones anteriores completas (resumidas):
          </p>
          <div className="space-y-2">
            {RESUMEN_VERSIONES_ANTERIORES.map((v) => (
              <div
                key={v.version}
                className="flex items-start gap-3 p-2 rounded"
                style={{ background: C.paperDark, opacity: OP.secundario }}
              >
                <Stamp color={C.charcoal}>v{v.version}</Stamp>
                <p className="text-xs" style={{ color: C.charcoal }}>
                  {v.cambios}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </VentanaFlotante>
  );
}
