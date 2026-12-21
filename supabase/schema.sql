-- ============================================================
-- BASE DE DATOS DE LA APLICACIÓN DE LA BODA
-- ============================================================
-- Reescrito el 16 de septiembre de 2026 a partir de la copia de
-- seguridad nocturna de la base real (pg_dump del 2026-09-16).
--
-- QUÉ ES ESTE ARCHIVO
-- El plano de la base de datos. Ejecutándolo de arriba abajo en un
-- proyecto de Supabase vacío se reconstruye la aplicación entera:
-- tablas, funciones, avisos automáticos, permisos y carpetas de
-- archivos. No trae ningún dato: ni invitados, ni fotos, ni claves.
--
-- CÓMO ESTÁ ORDENADO
--   1. Extensiones
--   2. Tablas
--   3. Claves primarias, únicas y foráneas
--   4. Funciones (ayudantes, anfitrión, colaboradores, tablón)
--   5. Avisos automáticos (triggers)
--   6. Permisos de lectura y escritura (RLS)
--   7. Carpetas de archivos (Storage)
--   8. Filas iniciales
--
-- LA REGLA DE ORO
-- Cada tabla y cada función aparecen UNA SOLA VEZ. La versión
-- anterior de este archivo era un diario: se iba apuntando cada
-- cambio al final, y había funciones repetidas hasta cinco veces.
-- Funcionaba (mandaba la última), pero al ir a tocar algo era fácil
-- copiar la copia vieja. Si hay que cambiar una función, se cambia
-- aquí, en su sitio, y no se añade nada al final.
--
-- SI CAMBIAS LOS PARÁMETROS DE UNA FUNCIÓN
-- Hay que borrar antes la versión antigua con su firma completa
-- (drop function if exists nombre(tipos...)). Si no, conviven las
-- dos y PostgreSQL responde «function is not unique». Esto ya rompió
-- el botón «Avisar ahora» una vez.
--
-- POR QUÉ HAY «where true» POR TODAS PARTES
-- Supabase obliga a poner una condición en cada update y cada delete,
-- para que nadie se lleve una tabla entera por delante sin querer.


-- ============================================================
-- 1. EXTENSIONES
-- ============================================================
-- pg_net: permite que la base de datos llame por su cuenta a la API
-- de Resend para mandar los emails.
-- unaccent: quita los acentos, para poder comparar nombres escritos
-- de cualquier manera en el control del tablón.

-- Varias funciones usan otras que van más abajo: sin esto, este archivo se
-- para a medias en una base vacía (visto al montar el Mac del modo local).
set check_function_bodies = off;

create extension if not exists pg_net with schema public;
create extension if not exists unaccent with schema public;
-- pg_cron (v111.2): el reloj de la base de datos; manda solas las tandas
-- del email del álbum (album_enviar_cola). Gratis en el plan de Supabase.
create extension if not exists pg_cron with schema pg_catalog;
grant usage on schema cron to postgres;
grant all privileges on all tables in schema cron to postgres;


-- ============================================================
-- 2. TABLAS
-- ============================================================

-- Los datos de la boda: nombre, fecha, lugar, precios, imágenes y
-- plantillas de email. Una sola fila, con id = true.
CREATE TABLE public.evento (
    id boolean DEFAULT true NOT NULL,
    nombre text DEFAULT ''::text NOT NULL,
    fecha text DEFAULT ''::text NOT NULL,
    hora text DEFAULT ''::text NOT NULL,
    precio text DEFAULT ''::text NOT NULL,
    imagen text DEFAULT '/cabecera-defecto.jpg'::text NOT NULL,
    "imagenInvitacion" text DEFAULT '/invitacion-defecto.jpg'::text NOT NULL,
    lugar text DEFAULT ''::text NOT NULL,
    direccion text DEFAULT ''::text NOT NULL,
    -- El enlace de «Compartir» de Google Maps del lugar (v48). Vacío = el
    -- correo de la invitación sale sin el botón "Ubicación del evento".
    "enlaceMapa" text DEFAULT ''::text NOT NULL,
    "precioAdulto" text DEFAULT ''::text NOT NULL,
    "precioNino" text DEFAULT ''::text NOT NULL,
    "edadNinoDesde" text DEFAULT '2'::text NOT NULL,
    "edadNinoHasta" text DEFAULT '12'::text NOT NULL,
    "urlPublica" text DEFAULT ''::text NOT NULL,
    "ocultarTituloEnImagen" boolean DEFAULT true NOT NULL,
    "emailAnfitrion" text DEFAULT ''::text NOT NULL,
    "plantillaAsignacion" text DEFAULT 'Hola,<br><br>Se te ha asignado <b>{invitado}</b> como invitado.<br>Entra en tu enlace cuando puedas para completar sus datos.'::text NOT NULL,
    "plantillaDatosCompletados" text DEFAULT 'Hola,<br><br><b>{colaborador}</b> ha completado los datos de <b>{invitado}</b>.'::text NOT NULL,
    "plantillaPagoRegistrado" text DEFAULT 'Hola,<br><br><b>{colaborador}</b> ha marcado como pagado a <b>{invitado}</b>.'::text NOT NULL,
    "plantillaInvitacionFamilia" text DEFAULT 'Hola,<br><br>Aquí tienes tu invitación. ¡Os esperamos con muchas ganas!'::text NOT NULL,
    "modoPruebasActivo" boolean DEFAULT false NOT NULL,
    -- "Todavía no hay fecha confirmada" (2026-09-21): la fecha de
    -- arriba se guarda igual (el año hace falta para los aniversarios),
    -- pero la portada y el tablón leen "No hay fecha confirmada".
    "fechaSinConfirmar" boolean DEFAULT false,
    -- La nota de privacidad del tablón (2026-09-21). Vacío = se usa el
    -- texto por defecto de src/constants.js. La edita el anfitrión o un
    -- colaborador con el permiso "datos_evento_editar".
    "notaPrivacidad" text,
    -- Los mensajes de WhatsApp a los invitados, uno por caso (v82.4). Vacíos
    -- = los de src/lib/mensajesWhatsapp.js. Solo los guarda el anfitrión.
    "plantillaWhatsappDatos" text,
    "plantillaWhatsappMusica" text,
    "plantillaWhatsappPagos" text,
    -- Su enlace personal al tablón (v85.2). Lleva {enlace} donde va el enlace.
    "plantillaWhatsappEnlace" text,
    -- El «Aviso de pago» del anfitrión a quien no ha pagado (v89.1). Vacío =
    -- el de src/lib/avisoPago.js. Solo para él: evento_publico lo quita.
    "plantillaWhatsappAvisoPago" text,
    -- El «Recordatorio del tablón» del anfitrión (v105): su enlace personal,
    -- una última vez, a quien aún no ha entrado. Vacío = el de
    -- src/lib/recordatorioTablon.js. Solo para él: evento_publico lo quita.
    "plantillaWhatsappRecordatorioTablon" text,
    "enlaceGrupoWhatsapp" text DEFAULT ''::text NOT NULL,
    "cronogramaBloques" jsonb DEFAULT '[{"texto": "Recepción", "duracionMin": 15}, {"texto": "Cóctel", "duracionMin": 30}, {"texto": "Foto 1", "duracionMin": 15}, {"texto": "Mesas", "duracionMin": 15}, {"texto": "Cena", "duracionMin": 90}, {"texto": "Foto 2", "duracionMin": 15}, {"texto": "Postre", "duracionMin": 15}, {"texto": "Baile", "duracionMin": 135}, {"texto": "Final", "duracionMin": 15}]'::jsonb NOT NULL,
    "cronogramaHoraFin" text DEFAULT '23:45'::text NOT NULL,
    "cronogramaHoraInicio" text DEFAULT '18:00'::text NOT NULL,
    -- «Tiempo real» del Cronograma (v109): la hora a la que empieza DE VERDAD
    -- cada paso, { "<id del paso>": hora ISO } (lib/tiemposReales.js). Solo
    -- la escribe marcar_tiempo_real, paso a paso. Sin «not null» (1.7.7).
    "cronogramaReales" jsonb,
    "rolesTrabajoResponsables" jsonb DEFAULT '{}'::jsonb NOT NULL,
    "imprimirFecha" boolean DEFAULT true NOT NULL,
    "imprimirHora" boolean DEFAULT true NOT NULL,
    "imprimirLugar" boolean DEFAULT true NOT NULL,
    "tablonOcultarFecha" boolean DEFAULT false NOT NULL,
    "asistenciaAbierta" boolean DEFAULT false NOT NULL,
    -- La recogida de fotos de la fiesta, abierta (v67, «Día del evento»).
    "fotosFiestaAbierta" boolean DEFAULT false,
    -- Hasta qué día (v104, él: «un par de días después del evento»),
    -- «2026-12-13»; vacío = hasta cerrarla a mano. Vale también para las
    -- opiniones. Lo decide fotos_fiesta_abiertas().
    "fotosFiestaHasta" text,
    -- El álbum de la fiesta, abierto (v111, él: «lo abriré para descargar
    -- días después»): con él, quien tiene email ve en su tablón las fotos
    -- elegidas (fotos_fiesta."elegida"). Sin «not null» (1.7.7).
    "albumAbierto" boolean,
    -- El texto del email del álbum (v111.1, editable en Plantillas de email).
    -- Vacío, el de lib/albumFiesta.js (PLANTILLA_ALBUM). Sin «not null».
    "plantillaAlbum" text,
    -- El del email de opinión y fotos (v124), igual: vacío, el de
    -- lib/emailOpinion.js (PLANTILLA_OPINION). Sin «not null».
    "plantillaOpinion" text,
    -- El del email de aniversario (v131.2), igual: vacío, el de
    -- lib/emailAniversario.js (PLANTILLA_ANIVERSARIO). Sin «not null».
    "plantillaAniversario" text,
    -- «Tu opinión del evento» (v104): sus preguntas, [{ id, texto, tipo:
    -- "estrellas" | "sino" }] (vacío = las de lib/encuesta.js), y el recuadro
    -- que él publica en el tablón al cerrar ({ participan, de, porcentaje,
    -- media }). Públicas: el tablón las necesita y no dicen nada de nadie.
    "encuestaPreguntas" jsonb,
    "encuestaResultado" jsonb,
    -- Cuánto suena la cortinilla por encima de la música, en puntos.
    -- La app la guarda desde la ventana de Música del evento.
    "cortinillaRealce" integer DEFAULT 15 NOT NULL,
    -- «De dónde venimos» (v73): la noticia automática del tablón con las
    -- zonas de los confirmados. Publicada o no, y su título. Viven aquí y
    -- no en `novedades`: reponer una foto del Deshacer anterior a ella la
    -- habría borrado sin manera de recuperarla.
    "zonasTablon" boolean DEFAULT false,
    "zonasTablonTitulo" text,
    "zonaDjVisible" boolean DEFAULT false,
    -- «Memorias» de Acomodación (v75): Acomodación 1, 2 y 3, cada una una
    -- foto de las mesas y de la mesa de cada invitado ({ numero,
    -- guardadaEl, mesas, asientos }). Solo el anfitrión: no sale en
    -- evento_publico().
    "acomodaciones" jsonb DEFAULT '[]'::jsonb NOT NULL,
    -- La lista de conceptos de los gastos (v76): [{ nombre, precio }], con
    -- precio si es fijo (las suscripciones). Solo el anfitrión.
    "conceptosGastos" jsonb DEFAULT '[]'::jsonb NOT NULL,
    -- Lo que Deezer dice de cada canción pedida (v80): { [clave]: { titulo,
    -- artista, duracion } | { noEncontrada } }, ver lib/repasoCanciones.js.
    -- Solo el anfitrión. Sin «not null»: una foto del Deshacer de antes la
    -- trae vacía.
    "catalogoCanciones" jsonb DEFAULT '{}'::jsonb,
    "cancionesFueraDj" jsonb DEFAULT '[]'::jsonb,
    -- «A pagar» de Contabilidad (v88): lo que cobra el local por persona
    -- (partidas con precio de adulto y de niño), lo demás del local y lo del
    -- DJ, ver lib/aPagar.js. Solo el anfitrión.
    "aPagar" jsonb,
    -- El tablón, solo con el enlace personal (v88.6, él): el general solo
    -- dice «Pídele a tu colaborador el acceso al tablón.» Lo comprueba
    -- tablon_respuesta_vale. Público: la puerta lo necesita.
    "tablonSoloPersonal" boolean DEFAULT false,
    -- «Acomodación terminada» (v90.7, él): hasta marcarla en Acomodación no
    -- se envía ninguna invitación (lib/invitados.js,
    -- envioInvitacionesBloqueado). Público: el colaborador con permiso de
    -- enviar también la necesita.
    "acomodacionTerminada" boolean DEFAULT false,
    -- «Canciones cerradas» (v92.1, él): mientras diga «No», cada invitado
    -- cambia sus canciones en el tablón con su enlace personal
    -- (tablon_guardar_canciones); con «Sí», ya solo se ven. Público: el
    -- tablón lo necesita para enseñarlas cerradas.
    "cancionesCerradas" boolean DEFAULT false,
    -- El dibujo del local, de fondo en el Plano de mesas (v94): su dirección
    -- en el cajón `imagenes-evento`. Vacío = sin dibujo. Público: el cajón ya
    -- lo es y el nombre es fijo (lib/imagenesEvento.js).
    "planoLocal" text,
    -- El tamaño de las mesas en ese plano, en % (v94.1, lib/planoMesas.js).
    -- Vacío = 100 %. Sale igual en el papel.
    "tamanoMesasPlano" integer,
    -- «Mesas del local» (v101.2, él): cuántas mesas tiene el local de cada
    -- tamaño, [{ sitios, cuantas }], el máximo de Acomodación (ver
    -- lib/mesasLocal.js). Vacío = sin límites. Público: no es nada personal.
    "mesasLocal" jsonb,
    -- Los botones de Multimedia → Vídeo (v120, lib/botonesVideo.js): su
    -- nombre y su orden, [{ clave, titulo }], los mismos en todos los
    -- dispositivos. Vacío = los de fábrica. Público: no es nada personal.
    -- Sin «not null» (1.7.7).
    "botonesVideo" jsonb,
    -- La pantalla principal de Multimedia (v125.2, él): una para toda la
    -- noche, el ordenador más potente, el ÚNICO que suena
    -- (lib/programacion.js). Vacío = la 1. Público: no es nada personal.
    "pantallaPrincipal" integer,
    CONSTRAINT evento_id_check CHECK (id)
);

-- La lista de invitados. Es la raíz de la aplicación: todo lo demás
-- cuelga de aquí.
CREATE TABLE public.invitados (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    nombre text DEFAULT ''::text NOT NULL,
    apellido text DEFAULT ''::text NOT NULL,
    zona text DEFAULT ''::text NOT NULL,
    confirmado boolean DEFAULT false NOT NULL,
    "colaboradorId" uuid,
    "grupoFamiliar" text DEFAULT ''::text NOT NULL,
    mesa integer,
    "anioNacimiento" text DEFAULT ''::text NOT NULL,
    "anioBoda" text DEFAULT ''::text NOT NULL,
    email text DEFAULT ''::text NOT NULL,
    cancion text DEFAULT ''::text NOT NULL,
    alergias text DEFAULT ''::text NOT NULL,
    observaciones text DEFAULT ''::text NOT NULL,
    pagado boolean DEFAULT false NOT NULL,
    "avisoPendiente" boolean DEFAULT false NOT NULL,
    "rolesTrabajo" jsonb DEFAULT '[]'::jsonb NOT NULL,
    "excluidoTablon" boolean DEFAULT false NOT NULL,
    "rolFamiliar" text DEFAULT ''::text NOT NULL,
    presente boolean DEFAULT false NOT NULL,
    -- Avisos de la Revisión dados por buenos A PROPÓSITO para esta persona
    -- (claves de lib/revisionInvitados.js), p. ej. ["sueltoConFamilia"]
    -- para la madre que se sienta con su hija (2026-09-19).
    -- SIN "not null" a propósito: una foto de Deshacer o del Modo Pruebas
    -- guardada antes de existir la columna la trae vacía, y con "not null"
    -- reponerla fallaría. La app trata el vacío como "ninguna".
    "excepcionesRevision" jsonb DEFAULT '[]'::jsonb,
    -- La casilla "Sí" de la canción nace MARCADA (2026-09-19): su "no" hay
    -- que guardarlo, o una canción vacía sería "falta ponerla". Sin "not
    -- null", por lo mismo que "excepcionesRevision".
    "sinCancion" boolean DEFAULT false,
    -- Igual para el email (2026-09-19): casilla "Sí" marcada por defecto;
    -- aquí se guarda su "no". Quien viene solo (suelto) no puede decir que
    -- no: eso lo impone la app.
    "sinEmail" boolean DEFAULT false,
    -- Autorización EXPRESA del invitado a conservar sus datos después del
    -- evento (2026-09-21). Lo promete la nota de privacidad del tablón, y
    -- el "Borrado total" la respeta. Sin marcar = se borra.
    -- Nullable a propósito, como el resto de columnas nuevas: una foto de
    -- Deshacer anterior a esta columna tiene que poder restaurarse.
    "conservarDatos" boolean DEFAULT false,
    -- Cobro por familias, paso 2 (v61). Quien no paga con su familia: o «No
    -- asiste» (contestó que no viene: sale de confirmados y de su mesa), o
    -- pago pendiente hasta una fecha, con como mucho 3 plazos de una semana
    -- (él). Sin "not null", como las demás columnas nuevas.
    "noAsiste" boolean DEFAULT false,
    "pagoPendienteHasta" date,
    "plazosPago" integer DEFAULT 0,
    -- A qué colaborador se le avisó de este invitado (v73.5, él: «antes de
    -- avisar a los nuevos, comprobar que no lo son»). Es «nuevo» para su
    -- colaborador solo si no es este: cambiar sus datos ya no lo vuelve
    -- nuevo; pasarlo a otro colaborador, sí. Sin "not null".
    "avisadoA" uuid,
    -- Su teléfono (v78, él): para que su colaborador le llame o le escriba
    -- por WhatsApp. Opcional, desde los 15 años (16 hasta la v98), como el email. Se guarda
    -- limpio, con el prefijo (+34612345678). Lo ven el anfitrión y el
    -- colaborador de este invitado. Sin "not null".
    "telefono" text DEFAULT ''::text,
    -- La clave de su enlace PERSONAL al tablón (v85.2, él): ?tablon=…&yo=<esta>.
    -- Abre el tablón sabiendo quién es, y la puerta solo pide el año. La pone
    -- la base, distinta para cada uno: al crear la columna, a cada ficha que
    -- ya había (sin tocar ninguna: no salta ningún aviso), y luego a cada
    -- nueva (trg_clave_tablon, también si una foto de Deshacer la trae
    -- vacía). Nadie la escribe desde la app. Sin "not null".
    "claveTablon" text DEFAULT substr(replace((gen_random_uuid())::text, '-'::text, ''::text), 1, 16),
    -- Cuándo le abrió el anfitrión el WhatsApp del «Aviso de pago» (v89.1,
    -- él): la ventana dice «Avisado 17 nov». Es de cada persona, no de la
    -- familia (el aviso va a cada una). Sin "not null".
    "avisoPagoEn" timestamp with time zone,
    -- Cuándo le abrió el anfitrión el WhatsApp del «Recordatorio del
    -- tablón» (v105, él: «que desde ahí el anfitrión pueda enviarlo una
    -- última vez»): su fila dice «✓ 30 nov». De cada persona. Sin "not null".
    "enlaceTablonEn" timestamp with time zone,
    -- «Lo invita el evento» (v103, él: «su importe lo invita el evento… debe
    -- de salir el sello pagado porque sí está pagado pero no por ellos»). Lo
    -- marca el anfitrión en la Lista; la base lo deja pagado lo guarde quien
    -- lo guarde (trg_pago_y_asistencia). No entra dinero por ellos: en la
    -- Contabilidad no están en «Entra» y el local lleva su propio apunte.
    -- El DJ también (v103.2, él: «todos los que son invitados por el evento
    -- registrados igual»): antes iba a 0 € por su zona. Sin "not null".
    "invitaEvento" boolean,
    -- «Sin sitio propio» (v110.9, él: la familia que llega tarde cena en los
    -- sitios de los anfitriones mientras bailan): sentados en esa mesa sin
    -- ocupar sitio. Se marca en Acomodación, a toda la familia. Sin "not null".
    "sinSitioPropio" boolean,
    -- «Baja de última hora» (v123, él: «5 no fueron en el último minuto… ese
    -- dinero no se va a devolver… no pueden contar como que asistieron»). Va
    -- con «No asiste»: no va, sin mesa ni tablón ni acreditación. Con
    -- «Pagado», su dinero sigue en «Entra» y el local cuenta su cubierto
    -- (lib/invitados.js, esBajaUltimaHora). La marca el anfitrión en la
    -- Lista; sin «No asiste» no hay baja (trg_pago_y_asistencia). Sin "not
    -- null".
    "bajaUltimaHora" boolean
);

-- Quién ayuda a recoger datos y qué permisos tiene cada uno.
CREATE TABLE public.colaboradores (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    nombre text DEFAULT ''::text NOT NULL,
    "invitadoId" uuid,
    email text DEFAULT ''::text NOT NULL,
    "authUserId" uuid,
    "emailSincronizadoEn" timestamp with time zone,
    permisos jsonb DEFAULT '[]'::jsonb NOT NULL,
    -- Sus entregas de dinero al anfitrión (v87, él: «varias rondas de
    -- recogida»), una por acuse: [{id, fecha, importe, propina, invitados:
    -- [ids]}]. Lo que falta por entregar se calcula (lib/entregas.js). Sin
    -- "not null" (1.7, regla 7): una foto anterior la trae vacía.
    entregas jsonb DEFAULT '[]'::jsonb
);

-- Las mesas del banquete y su posición en el plano.
CREATE TABLE public.mesas (
    numero integer NOT NULL,
    capacidad integer DEFAULT 10 NOT NULL,
    "posX" numeric,
    "posY" numeric,
    -- «Bloqueada» (él, v101): nadie sale de ella (ni con «Vaciar mesas») y
    -- no se quita; sus huecos libres sí se llenan. Sin "not null" (1.7,
    -- regla 7): una foto anterior la trae vacía.
    "bloqueada" boolean DEFAULT false,
    -- «Orden para sentar» (él, v111.7): el turno de la mesa en la lista para
    -- acomodadores «Por mesas» (lib/ordenSentar.js). Vacío = sin turno; sin
    -- "not null" (1.7, regla 7).
    "turnoSentar" integer,
    CONSTRAINT mesas_capacidad_check CHECK ((capacidad >= 0)),
    -- Antes había un tope de 15 mesas. Se quitó en la app hace tiempo,
    -- pero el tope seguía puesto en la base: la mesa 16 habría dado error.
    CONSTRAINT mesas_numero_check CHECK ((numero >= 1))
);

-- Orden de los invitados dentro de cada familia y si ya se les mandó
-- la invitación.
CREATE TABLE public.orden_familias (
    "grupoFamiliar" text NOT NULL,
    orden text[] DEFAULT '{}'::text[] NOT NULL,
    "invitacionEnviada" boolean DEFAULT false NOT NULL,
    "invitacionEnviadaEn" timestamp with time zone,
    -- «Van juntos» (él, v101.1): las familias con el mismo código se sientan
    -- juntas en Acomodación, sin ser una familia (invitación, pago y fotos,
    -- de cada una). Vive aquí, por familia, para que trg_mudar_datos_familia
    -- se lo lleve si cambia el código. Sin "not null" (1.7, regla 7).
    "vanJuntos" text
);

-- Una foto por familia, guardada como texto (base64).
CREATE TABLE public.fotos_familiares (
    "grupoFamiliar" text NOT NULL,
    -- Las dos guardan la RUTA del archivo dentro del cubo
    -- "fotos-matrimonios", nunca la foto: son ~100 y metidas aquí se
    -- descargarían enteras cada vez que se abre la app.
    -- ⚠️ "url" todavía puede traer un data: URI en base64 de antes del
    -- cambio del 2026-09-17; el formulario del colaborador sigue
    -- guardándola así hasta que se migre esa mitad.
    url text DEFAULT ''::text NOT NULL,
    "urlAniversario" text DEFAULT ''::text NOT NULL,
    -- La de boda ya montada en la plantilla (2026-09-17). "url" es la
    -- ORIGINAL del colaborador y no se toca: si un montaje sale mal, se
    -- rehace desde ella. Solo la escribe el anfitrión.
    "urlBodaFinal" text DEFAULT ''::text NOT NULL,
    -- El colaborador marca que este matrimonio NO tiene foto de boda
    -- (2026-09-19): la foto deja de contar como pendiente y el encargo no
    -- la espera. Sin "not null" a propósito, como "excepcionesRevision":
    -- una foto de Deshacer anterior a la columna la trae vacía.
    "sinFotoBoda" boolean DEFAULT false
);

-- El tablón de novedades que ven los invitados.
CREATE TABLE public.novedades (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    titulo text DEFAULT ''::text NOT NULL,
    cuerpo text DEFAULT ''::text NOT NULL,
    publicada boolean DEFAULT true NOT NULL,
    "creadaEn" timestamp with time zone DEFAULT now() NOT NULL,
    "esNovedad" boolean DEFAULT false NOT NULL,
    -- v107, él: «al tocar … programa del evento, que se abra directamente
    -- la imagen completa en la pantalla». La dirección de la imagen en el
    -- cajón `imagenes-evento` (lib/novedadImagen.js); vacía = de texto.
    "imagen" text
);

-- Los gastos del evento.
-- Desde la v76, una hoja de cálculo (él): Fecha · Concepto · Importe.
-- `fecha`, la del gasto (se elige en un calendario; puede ser de otro día).
-- `creadoEn`, cuándo se apuntó: da el orden, lo último arriba. Puede ir
-- vacío a propósito: una foto del Deshacer de antes de la v76 no lo trae, y
-- reponerla no debe fallar. `categoria` y `pagado` ya no se usan (el
-- concepto sustituye a la categoría; todo lo apuntado está pagado): se
-- quedan para no perder nada de lo ya escrito.
CREATE TABLE public.gastos (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    concepto text DEFAULT ''::text NOT NULL,
    categoria text DEFAULT ''::text NOT NULL,
    importe text DEFAULT ''::text NOT NULL,
    pagado boolean DEFAULT false NOT NULL,
    fecha date,
    "creadoEn" timestamp with time zone DEFAULT now()
);

-- Registro de cada email enviado: a quién, cuándo y si salió bien.
CREATE TABLE public.avisos_enviados (
    id bigint NOT NULL,
    destinatario text NOT NULL,
    asunto text NOT NULL,
    "creadoEn" timestamp with time zone DEFAULT now() NOT NULL,
    tipo text DEFAULT 'asignados'::text NOT NULL,
    exito boolean,
    "requestId" bigint,
    -- ¿Llegó? (v110, él: «quiero una comprobación de que el email llegó»):
    -- el id del envío en Resend y su último evento (delivered, bounced…),
    -- que apunta anfitrion_actualizar_estado_avisos. Sin "not null" (1.7,
    -- regla 7).
    "resendId" text,
    entrega text
);

ALTER TABLE public.avisos_enviados ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.avisos_enviados_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);

-- Copia del texto anterior cada vez que se guarda una novedad o una
-- plantilla de email. Es lo que permite deshacer.
CREATE TABLE public.historial_texto (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    origen text NOT NULL,
    "refId" uuid,
    campo text NOT NULL,
    "valorAnterior" text NOT NULL,
    "guardadoEn" timestamp with time zone DEFAULT now() NOT NULL
);

-- Las cuentas de acceso que mandan (los novios).
CREATE TABLE public.anfitriones (
    "authUserId" uuid NOT NULL
);

-- La llave maestra del anfitrión. Una sola fila.
CREATE TABLE public.anfitrion_secreto (
    id boolean DEFAULT true NOT NULL,
    token uuid DEFAULT gen_random_uuid() NOT NULL,
    CONSTRAINT anfitrion_secreto_id_check CHECK (id)
);

-- Claves de servicios externos (Resend). Una sola fila.
-- Nunca sale en las copias de seguridad.
CREATE TABLE public.config_secretos (
    id boolean DEFAULT true NOT NULL,
    "resendApiKey" text DEFAULT ''::text NOT NULL,
    "emailRemitente" text DEFAULT 'onboarding@resend.dev'::text NOT NULL,
    "emailRemitenteFamilia" text DEFAULT 'onboarding@resend.dev'::text NOT NULL,
    CONSTRAINT config_secretos_id_check CHECK (id)
);

-- La llave del tablón público y la pregunta de control. Una sola fila.
CREATE TABLE public.tablon_secreto (
    id boolean DEFAULT true NOT NULL,
    token uuid DEFAULT gen_random_uuid() NOT NULL,
    pregunta text DEFAULT ''::text NOT NULL,
    "respuestaCorrecta" text DEFAULT ''::text NOT NULL,
    CONSTRAINT tablon_secreto_id_check CHECK (id)
);

-- El enlace de «Canciones para bailar» para el DJ (él, v81): solo él, con
-- el enlace (lleva `token`) y una clave de 5 letras y números que el
-- anfitrión le da por teléfono. Una sola fila; sin ella, no se comparte. Ve
-- las canciones y la edad de quien las pidió, nunca nombres. Nadie lee la
-- tabla: el anfitrión, con su llave (anfitrion_dj*); el DJ, con
-- dj_canciones. Fuera del Deshacer, como tablon_secreto: lleva la llave.
CREATE TABLE IF NOT EXISTS public.dj_secreto (
    id boolean DEFAULT true NOT NULL PRIMARY KEY,
    token uuid DEFAULT gen_random_uuid() NOT NULL,
    clave text NOT NULL,
    nombre text DEFAULT ''::text NOT NULL,
    fallos integer DEFAULT 0 NOT NULL,
    "ultimoAcceso" timestamp with time zone,
    CONSTRAINT dj_secreto_id_check CHECK (id)
);
ALTER TABLE public.dj_secreto ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.dj_secreto FROM anon, authenticated;

-- El código del QR de cada familia, el que va en su invitación (él, v83.2).
-- Secreto: el QR lo lleva cualquiera, pero sin una cuenta con permiso no da
-- nada. Fuera de la foto del Deshacer: no son datos del evento.
CREATE TABLE IF NOT EXISTS public.qr_familias (
    "grupoFamiliar" text PRIMARY KEY,
    codigo text NOT NULL UNIQUE
);
ALTER TABLE public.qr_familias ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.qr_familias FROM anon, authenticated;

-- El código secreto del QR de cada mesa, el de su tarjeta (él, v93): el QR
-- lleva el número y este código, y confirma el móvil para subir fotos sin
-- preguntar nada (tablon_verificar_foto). El número solo no basta: se ve en
-- la tarjeta y cualquiera podría escribirlo. Va por NÚMERO, sin atarse a
-- `mesas`: una mesa que se quita y se vuelve a crear conserva el suyo.
-- Cerrado como qr_familias y fuera de la foto del Deshacer.
CREATE TABLE IF NOT EXISTS public.qr_mesas (
    numero integer PRIMARY KEY,
    codigo text NOT NULL UNIQUE
);
ALTER TABLE public.qr_mesas ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.qr_mesas FROM anon, authenticated;

-- El pase del álbum (v111): lo da tablon_album a quien entra con su enlace
-- personal y tiene email; con él en la cabecera «x-album», el almacén deja
-- pedir los enlaces de las fotos elegidas (album_pase_vale). Sin pase, el
-- cajón sigue cerrado: ni listando se ven. Técnica: fuera del Deshacer.
CREATE TABLE IF NOT EXISTS public.album_pases (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    "invitadoId" uuid,
    caduca timestamp with time zone DEFAULT (now() + interval '2 hours') NOT NULL
);
ALTER TABLE public.album_pases ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.album_pases FROM anon, authenticated;

-- La lista de espera de los emails en tandas (v111.2, el del álbum; v124,
-- también el de opinión y fotos, por eso `tipo`): como mucho 60 al día y
-- sin partir familias (las tandas las hace la app); la primera sale al
-- pulsar «Enviar» y las demás, una por día a las 10:00, solas
-- (emails_enviar_cola). `tanda`: 1 = mañana, 2 = pasado… Técnica: fuera del
-- Deshacer.
CREATE TABLE IF NOT EXISTS public.album_cola (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    tipo text DEFAULT 'album'::text NOT NULL,
    email text NOT NULL,
    asunto text NOT NULL,
    html text NOT NULL,
    tanda integer NOT NULL,
    "enviarDesde" timestamp with time zone NOT NULL,
    "enviadoEn" timestamp with time zone
);
ALTER TABLE public.album_cola ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.album_cola FROM anon, authenticated;

-- La consulta a Resend en camino (v110): pg_net solo manda la petición al
-- terminar la transacción, así que la respuesta se recoge en la llamada
-- siguiente (anfitrion_actualizar_estado_avisos). Una sola fila. `despuesDe`,
-- por dónde sigue la lista de envíos (la página siguiente); `falloLlave`, si
-- Resend dijo que la llave no deja consultar (solo enviar); `inicioRonda`,
-- cuándo empezó la vuelta por todas sus páginas. Técnica: fuera de la foto
-- del Deshacer, y cerrada.
CREATE TABLE IF NOT EXISTS public.consulta_entregas (
    id boolean DEFAULT true NOT NULL PRIMARY KEY,
    "requestId" bigint,
    "pedidaEn" timestamp with time zone,
    "despuesDe" text,
    "falloLlave" boolean,
    "inicioRonda" timestamp with time zone,
    CONSTRAINT consulta_entregas_id_check CHECK (id)
);
ALTER TABLE public.consulta_entregas ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.consulta_entregas FROM anon, authenticated;

-- Quién ha entrado al tablón y desde qué dispositivo, para detectar
-- accesos raros.
CREATE TABLE public.tablon_accesos (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    "nombreNormalizado" text NOT NULL,
    "dispositivoId" text NOT NULL,
    "creadoEn" timestamp with time zone DEFAULT now() NOT NULL,
    "actualizadoEn" timestamp with time zone DEFAULT now() NOT NULL
);

-- Fotos de la fiesta (él, v67-68): las suben los invitados desde el
-- tablón, 2 por persona de 16 años o más, y solo las ve el anfitrión.
-- `familia` (la clave, como claveFamilia) es la carpeta del ZIP.
-- `subida`: el archivo ya está en el cajón; hasta entonces es una reserva
-- que caduca en 15 minutos. `quitada`: su autor la quitó para cambiarla.
-- `dispositivoId`: el móvil que la subió, el único que puede quitarla (un
-- impostor con su nombre no le borra nada). Es historia real, como
-- tablon_accesos: fuera del Deshacer.
CREATE TABLE public.fotos_fiesta (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    "familia" text NOT NULL,
    "invitadoId" uuid,
    "quien" text NOT NULL,
    "ruta" text NOT NULL,
    "subida" boolean DEFAULT false NOT NULL,
    "quitada" boolean DEFAULT false NOT NULL,
    "elegida" boolean DEFAULT false NOT NULL,
    "creadaEn" timestamp with time zone DEFAULT now() NOT NULL,
    "dispositivoId" text,
    -- La foto de familia (v85.5, él): una por familia, la marca quien la
    -- subió (tablon_marcar_foto_familia). Las demás son personales. Sin
    -- "not null".
    "deFamilia" boolean DEFAULT false,
    -- Solo las que añade el anfitrión al álbum (v127): el nombre y el peso
    -- del archivo en su ordenador, para no añadirla dos veces. Vacío, la
    -- subió un invitado.
    "archivo" text,
    -- En qué apartado del álbum sale (v127.3): vacío, el de "deFamilia"; si
    -- el anfitrión la cambió al revisarlo, el suyo. Aparte de "deFamilia",
    -- que da nombre a la foto en el ZIP y sale en el tablón de su familia.
    "albumFamilia" boolean
);

-- Confirmar que es quien dice para subir fotos (él, v68.1: «está claro
-- que una no es quien dice ser»): una vez por móvil, su año de nacimiento
-- y su número de mesa (desde la v93, el del QR de su tarjeta), cotejados
-- con su ficha (tablon_verificar_foto).
-- Con un `acierto`, ese móvil queda recordado para ese invitado; 5 fallos
-- en 15 minutos con el mismo nombre bloquean un rato. Historia real:
-- fuera del Deshacer.
CREATE TABLE public.fotos_fiesta_intentos (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    "invitadoId" uuid NOT NULL,
    "dispositivoId" text NOT NULL,
    "acierto" boolean NOT NULL,
    "creadoEn" timestamp with time zone DEFAULT now() NOT NULL
);

-- «Tu opinión del evento» (v104), ANÓNIMA (él: «no quiero de ninguna forma
-- poder ver esos nombres»): cada opinión SIN su autor ni su hora. Solo la
-- cambia el móvil que tiene su clave (`claveMovil`, guardada cifrada).
-- `opinaron`, aparte y sin unirla a ninguna opinión: una marca por persona
-- (marca_opinion) para que nadie opine dos veces. Nunca añadir el autor ni
-- la hora. Historia real: fuera del Deshacer.
-- `prueba` (v104.1, él: «probar si funciona y luego poder borrarlo»): lo
-- dado con el Modo Pruebas puesto; se borra al salir de él
-- (anfitrion_desactivar_modo_pruebas). Las de verdad no se tocan nunca.
CREATE TABLE IF NOT EXISTS public.opiniones (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    "claveMovil" text NOT NULL UNIQUE,
    respuestas jsonb DEFAULT '{}'::jsonb NOT NULL,
    comentario text DEFAULT ''::text NOT NULL,
    prueba boolean DEFAULT false
);
ALTER TABLE public.opiniones ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.opiniones FROM anon, authenticated;

CREATE TABLE IF NOT EXISTS public.opinaron (
    marca text PRIMARY KEY,
    prueba boolean DEFAULT false
);
ALTER TABLE public.opinaron ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.opinaron FROM anon, authenticated;

-- Foto de los datos antes de la última acción destructiva (reinicio o
-- borrado), para el botón "Deshacer". Una sola fila: se guarda la última.
-- Separada de modo_pruebas_snapshot a propósito, para que salir del modo
-- pruebas no pise el deshacer de un reinicio ni al revés (2026-09-17).
CREATE TABLE public.deshacer_snapshot (
    id boolean DEFAULT true NOT NULL,
    datos jsonb NOT NULL,
    accion text DEFAULT ''::text NOT NULL,
    "creadoEn" timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT deshacer_snapshot_id_check CHECK (id)
);

-- Foto de los datos antes de activar el modo pruebas, para poder
-- volver atrás.
-- Qué SQL se ha ejecutado de verdad en ESTA base (2026-09-23).
--
-- `schema.sql` dice cómo DEBERÍA ser la base; su historial en git dice
-- qué cambió y cuándo. Lo que no dice ninguno de los dos es si el
-- usuario llegó a ejecutar cada bloque: eso no es un dato del código,
-- es un dato de su Supabase. Dos veces se dio por subido algo que no lo
-- estaba (`sinCancion`/`sinEmail` el 20 de septiembre, `conservarDatos`
-- el 21) y hubo que pedírselo a él.
--
-- De lectura pública a propósito: así se puede comprobar desde fuera con
-- la clave anon, sin molestarle. Solo contiene nombres de migración y
-- fechas; ningún dato de nadie.
--
-- ⚠️ Cada bloque de SQL que se le pase termina apuntándose aquí:
--   insert into migraciones_aplicadas ("nombre") values ('v39.2-conservar-datos')
--     on conflict ("nombre") do nothing;
CREATE TABLE public.migraciones_aplicadas (
    "nombre" text NOT NULL,
    "aplicadaEn" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.modo_pruebas_snapshot (
    id boolean DEFAULT true NOT NULL,
    datos jsonb NOT NULL,
    "creadoEn" timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT modo_pruebas_snapshot_id_check CHECK (id)
);



-- >>> MODO LOCAL: tablas
-- «Modo local» (él, 2026-12): un evento sin Internet, con esta misma base
-- corriendo en un Mac del local, y la vuelta después (local/LEEME.md). Aquí,
-- en la nube, solo vive la llave y lo que va subiendo. Una sola fila.
-- `llave`: la huella, nunca la llave (la tiene el Mac). `activo`: la nube
-- está cerrada para lo que lleva el Mac (modo_local_campos), para que nadie
-- cambie lo mismo en los dos sitios. Fuera del Deshacer: es técnica.
CREATE TABLE IF NOT EXISTS public.modo_local (
    id boolean DEFAULT true NOT NULL PRIMARY KEY,
    sesion uuid NOT NULL,
    llave text NOT NULL,
    caduca timestamp with time zone NOT NULL,
    activo boolean DEFAULT false NOT NULL,
    "creadaEn" timestamp with time zone DEFAULT now() NOT NULL,
    "preparadoEn" timestamp with time zone,
    "activadoEn" timestamp with time zone,
    "terminadoEn" timestamp with time zone,
    CONSTRAINT modo_local_id_check CHECK (id)
);
ALTER TABLE public.modo_local ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.modo_local FROM anon, authenticated;

-- Cada cambio hecho en el Mac, tal como llegó: es el registro de la vuelta
-- y lo que impide repetir (el mismo `id` no se aplica dos veces).
-- `resultado`: aplicada | igual (la nube ya lo tenía) | conflicto (la nube
-- tenía otra cosa: no se toca, y se guardan las dos) | error. `nube`, lo que
-- había aquí en ese momento. `resolucion`: mac | nube (lo decidió él) | sola.
CREATE TABLE IF NOT EXISTS public.modo_local_operaciones (
    id uuid PRIMARY KEY,
    sesion uuid NOT NULL,
    orden bigint NOT NULL,
    tabla text NOT NULL,
    fila text NOT NULL,
    antes jsonb,
    despues jsonb NOT NULL,
    "hechaEn" timestamp with time zone,
    "recibidaEn" timestamp with time zone DEFAULT now() NOT NULL,
    resultado text NOT NULL,
    nube jsonb,
    detalle text,
    "resueltaEn" timestamp with time zone,
    resolucion text
);
CREATE INDEX IF NOT EXISTS modo_local_operaciones_fila ON public.modo_local_operaciones (sesion, tabla, fila, orden);
ALTER TABLE public.modo_local_operaciones ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.modo_local_operaciones FROM anon, authenticated;
-- <<< MODO LOCAL: tablas


-- ============================================================
-- 3. CLAVES PRIMARIAS, ÚNICAS Y FORÁNEAS
-- ============================================================
-- Las claves primarias dicen qué identifica a cada fila. Las
-- foráneas atan unas tablas con otras: si borras una mesa, los
-- invitados que estaban en ella se quedan sin mesa, no se borran.

ALTER TABLE ONLY public.anfitrion_secreto
    ADD CONSTRAINT anfitrion_secreto_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.anfitriones
    ADD CONSTRAINT anfitriones_pkey PRIMARY KEY ("authUserId");

ALTER TABLE ONLY public.avisos_enviados
    ADD CONSTRAINT avisos_enviados_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.colaboradores
    ADD CONSTRAINT colaboradores_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.config_secretos
    ADD CONSTRAINT config_secretos_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.evento
    ADD CONSTRAINT evento_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.fotos_familiares
    ADD CONSTRAINT fotos_familiares_pkey PRIMARY KEY ("grupoFamiliar");

ALTER TABLE ONLY public.gastos
    ADD CONSTRAINT gastos_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.historial_texto
    ADD CONSTRAINT historial_texto_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.invitados
    ADD CONSTRAINT invitados_clave_tablon_key UNIQUE ("claveTablon");

ALTER TABLE ONLY public.invitados
    ADD CONSTRAINT invitados_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.mesas
    ADD CONSTRAINT mesas_pkey PRIMARY KEY (numero);

ALTER TABLE ONLY public.deshacer_snapshot
    ADD CONSTRAINT deshacer_snapshot_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.migraciones_aplicadas
    ADD CONSTRAINT migraciones_aplicadas_pkey PRIMARY KEY ("nombre");

ALTER TABLE ONLY public.modo_pruebas_snapshot
    ADD CONSTRAINT modo_pruebas_snapshot_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.novedades
    ADD CONSTRAINT novedades_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.orden_familias
    ADD CONSTRAINT orden_familias_pkey PRIMARY KEY ("grupoFamiliar");

ALTER TABLE ONLY public.tablon_accesos
    ADD CONSTRAINT "tablon_accesos_nombreNormalizado_dispositivoId_key" UNIQUE ("nombreNormalizado", "dispositivoId");

ALTER TABLE ONLY public.tablon_accesos
    ADD CONSTRAINT tablon_accesos_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.fotos_fiesta
    ADD CONSTRAINT fotos_fiesta_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.fotos_fiesta_intentos
    ADD CONSTRAINT fotos_fiesta_intentos_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.tablon_secreto
    ADD CONSTRAINT tablon_secreto_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.anfitriones
    ADD CONSTRAINT "anfitriones_authUserId_fkey" FOREIGN KEY ("authUserId") REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.colaboradores
    ADD CONSTRAINT "colaboradores_authUserId_fkey" FOREIGN KEY ("authUserId") REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE ONLY public.colaboradores
    ADD CONSTRAINT "colaboradores_invitadoId_fkey" FOREIGN KEY ("invitadoId") REFERENCES public.invitados(id) ON DELETE SET NULL;

ALTER TABLE ONLY public.invitados
    ADD CONSTRAINT invitados_colaborador_fk FOREIGN KEY ("colaboradorId") REFERENCES public.colaboradores(id) ON DELETE SET NULL;

ALTER TABLE ONLY public.invitados
    ADD CONSTRAINT invitados_mesa_fk FOREIGN KEY (mesa) REFERENCES public.mesas(numero) ON DELETE SET NULL;



-- ============================================================
-- 4. FUNCIONES
-- ============================================================
-- Todas son SECURITY DEFINER: se ejecutan con permisos elevados y
-- comprueban ellas mismas quién llama. Es lo que permite que las
-- tablas estén cerradas a cal y canto (sección 6) y la aplicación
-- siga funcionando: nadie toca una tabla directamente, todo pasa
-- por aquí.


-- ------------------------------------------------------------
-- Ayudantes: quién eres y qué puedes hacer
-- ------------------------------------------------------------

-- ¿La cuenta conectada es de un anfitrión (los novios)?
CREATE FUNCTION public.es_anfitrion() RETURNS boolean
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select exists (select 1 from anfitriones a where a."authUserId" = auth.uid());
$$;

-- ¿El conectado es uno de los colaboradores? (v63.2) Para las políticas,
-- que no pueden mirar `colaboradores` directamente (está cerrada).
CREATE FUNCTION public.es_colaborador() RETURNS boolean
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select exists (select 1 from colaboradores c where c."authUserId" = auth.uid());
$$;

-- Quién puede usar cada canal en vivo (v55). Los canales son privados: sin
-- sesión no se entra, y con sesión solo quien le toca. Un canal nuevo que
-- no esté aquí no conecta: se añade su nombre (lo vigila schema.test.js).
CREATE FUNCTION public.puede_usar_canal(p_canal text) RETURNS boolean
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select case p_canal
    -- El del micro y la música: el anfitrión y quien tenga Multimedia
    -- entera (v57.2).
    when 'musica-evento' then es_anfitrion() or colaborador_tiene_permiso('multimedia')
    -- El del mando y las pantallas (v58): los mismos y quien lleve alguno
    -- de sus tiempos o sorpresas (v126.2: el capitán de acomodadores).
    when 'video-evento' then es_anfitrion() or colaborador_tiene_permiso('multimedia')
      or colaborador_tiene_permiso_de('multimedia:')
    -- Las llegadas del día: el anfitrión y los colaboradores.
    when 'asistencia-evento' then es_anfitrion()
      or exists (select 1 from colaboradores c where c."authUserId" = auth.uid())
    -- El timbre del tablón (v105): avisan el anfitrión y los colaboradores
    -- al guardar. Oír, cualquiera (canal_tablon_oir, abajo).
    when 'tablon-cambios' then es_anfitrion()
      or exists (select 1 from colaboradores c where c."authUserId" = auth.uid())
    else false
  end;
$$;
REVOKE EXECUTE ON FUNCTION public.puede_usar_canal(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.puede_usar_canal(text) TO authenticated;

-- Devuelve el papel de quien está conectado: anfitrión, colaborador o nadie.
CREATE FUNCTION public.mi_rol() RETURNS TABLE(rol text, token uuid)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  -- Una cuenta que ya existía antes que su ficha de colaborador (de otra
  -- prueba, o dada de alta después) se une aquí, al entrar, por su correo
  -- CONFIRMADO (v53.4). Antes solo se unía al crear la cuenta, y si la
  -- ficha llegaba después se quedaba "sin acceso" para siempre.
  -- Va ANTES de mirar si es el anfitrión (v58.8): el anfitrión que también
  -- es colaborador es UNA persona con dos papeles (norma 16), y su ficha de
  -- colaborador lleva su llave como la de cualquiera. Antes se quedaba sin
  -- ella y la app tenía que reconocerle por el correo en cada sitio.
  update colaboradores c
  set "authUserId" = auth.uid()
  where c."authUserId" is null
    and lower(c."email") = (
      select lower(u.email) from auth.users u
      where u.id = auth.uid() and u.email_confirmed_at is not null
    );

  if exists (select 1 from anfitriones a where a."authUserId" = auth.uid()) then
    return query select 'anfitrion'::text, s."token" from anfitrion_secreto s limit 1;
    return;
  end if;

  return query
    select 'colaborador'::text, c."id"
    from colaboradores c
    where c."authUserId" = auth.uid()
    limit 1;
end;
$$;

-- Quita acentos, mayúsculas y espacios sobrantes para poder comparar nombres.
CREATE FUNCTION public.normalizar_nombre_tablon(p_texto text) RETURNS text
    LANGUAGE sql IMMUTABLE
    SET search_path TO 'public', 'extensions', 'pg_temp'
    AS $$
  select trim(lower(unaccent(regexp_replace(coalesce(p_texto, ''), '[,\s]+', ' ', 'g'))));
$$;

-- ¿La llave que trae el navegador es la del anfitrión?
CREATE FUNCTION public.anfitrion_verificar_token(p_token uuid) RETURNS boolean
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$ select p_token = (select "token" from anfitrion_secreto limit 1); $$;

-- ¿La llave que trae el navegador es la del tablón?
CREATE FUNCTION public.tablon_verificar_token(p_token uuid) RETURNS boolean
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$ select p_token = (select "token" from tablon_secreto limit 1); $$;

-- «Compartir con el DJ» (v81), lo que ve el anfitrión: null si no se comparte.
CREATE OR REPLACE FUNCTION public.anfitrion_dj(p_token uuid) RETURNS jsonb
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select jsonb_build_object('token', d.token, 'clave', d.clave, 'nombre', d.nombre, 'fallos', d.fallos, 'ultimoAcceso', d."ultimoAcceso")
  from dj_secreto d
  where p_token = (select "token" from anfitrion_secreto limit 1);
$$;

-- Compartir, o cambiar enlace y clave: los de antes dejan de valer. La
-- clave, 5 de entre letras y números que no se confunden por teléfono (sin
-- 0, O, 1, I ni L), sacados al azar de un uuid nuevo.
CREATE OR REPLACE FUNCTION public.anfitrion_dj_compartir(p_token uuid, p_nombre text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_letras constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  v_azar bytea := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
  v_clave text := '';
begin
  if p_token is distinct from (select "token" from anfitrion_secreto limit 1) then
    raise exception 'No autorizado';
  end if;
  for i in 0..4 loop
    v_clave := v_clave || substr(v_letras, get_byte(v_azar, i) % length(v_letras) + 1, 1);
  end loop;
  insert into dj_secreto (id, token, clave, nombre, fallos, "ultimoAcceso")
  values (true, gen_random_uuid(), v_clave, trim(coalesce(p_nombre, '')), 0, null)
  on conflict (id) do update
    set token = excluded.token, clave = excluded.clave, nombre = excluded.nombre, fallos = 0, "ultimoAcceso" = null;
  return anfitrion_dj(p_token);
end;
$$;

-- Dejar de compartir: el enlace deja de valer.
CREATE OR REPLACE FUNCTION public.anfitrion_dj_dejar(p_token uuid) RETURNS void
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  delete from dj_secreto d where d.id and p_token = (select "token" from anfitrion_secreto limit 1);
$$;

-- La página del DJ (?dj=…, v81): con su enlace y su clave (dan igual las
-- mayúsculas), las canciones pedidas con la edad de quien las pidió (nunca
-- nombres) y lo que Deezer dice de cada una. Tras 10 claves equivocadas se
-- bloquea hasta que el anfitrión cree un enlace nuevo. Cada vez que mira se
-- apunta la hora: el anfitrión ve cuándo entró por última vez.
CREATE OR REPLACE FUNCTION public.dj_canciones(p_token uuid, p_clave text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_clave text := (select d.clave from dj_secreto d where d.token = p_token);
begin
  if v_clave is null then
    return jsonb_build_object('error', 'enlace');
  end if;
  if (select d.fallos from dj_secreto d where d.token = p_token) >= 10 then
    return jsonb_build_object('error', 'bloqueado');
  end if;
  if upper(trim(coalesce(p_clave, ''))) <> v_clave then
    update dj_secreto set fallos = fallos + 1 where token = p_token;
    return jsonb_build_object('error', 'clave');
  end if;
  update dj_secreto set fallos = 0, "ultimoAcceso" = now() where token = p_token;
  return jsonb_build_object(
    'nombre', (select d.nombre from dj_secreto d where d.token = p_token),
    'evento', (select e."nombre" from evento e limit 1),
    'fecha', (select e."fecha" from evento e limit 1),
    'catalogo', coalesce((select e."catalogoCanciones" from evento e limit 1), '{}'::jsonb),
    'fuera', coalesce((select e."cancionesFueraDj" from evento e limit 1), '[]'::jsonb),
    'peticiones', coalesce(
      (select jsonb_agg(jsonb_build_object('cancion', i."cancion", 'edad', edad_en_evento(i."anioNacimiento")))
       from invitados i where coalesce(i."cancion", '') <> ''),
      '[]'::jsonb)
  );
end;
$$;

-- ¿Puede el DJ escuchar las muestras? (v81.1, api/canciones.js) Con su
-- enlace y su clave; los fallos cuentan igual que al entrar.
CREATE OR REPLACE FUNCTION public.dj_puede(p_token uuid, p_clave text) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_clave text := (select d.clave from dj_secreto d where d.token = p_token);
begin
  if v_clave is null or (select d.fallos from dj_secreto d where d.token = p_token) >= 10 then
    return false;
  end if;
  if upper(trim(coalesce(p_clave, ''))) <> v_clave then
    update dj_secreto set fallos = fallos + 1 where token = p_token;
    return false;
  end if;
  return true;
end;
$$;

-- «Canciones para bailar» en la cuenta del DJ (v91.5, él): lo mismo que
-- dj_canciones, sin enlace ni clave, para el colaborador con el permiso
-- «canciones_dj». Nunca nombres. Solo con sesión (el revoke de abajo).
CREATE OR REPLACE FUNCTION public.colaborador_canciones_dj() RETURNS jsonb
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if not colaborador_tiene_permiso('canciones_dj') then
    return jsonb_build_object('error', 'permiso');
  end if;
  return jsonb_build_object(
    'nombre', (select c."nombre" from colaboradores c where c."authUserId" = auth.uid() limit 1),
    'evento', (select e."nombre" from evento e limit 1),
    'fecha', (select e."fecha" from evento e limit 1),
    'catalogo', coalesce((select e."catalogoCanciones" from evento e limit 1), '{}'::jsonb),
    'fuera', coalesce((select e."cancionesFueraDj" from evento e limit 1), '[]'::jsonb),
    'peticiones', coalesce(
      (select jsonb_agg(jsonb_build_object('cancion', i."cancion", 'edad', edad_en_evento(i."anioNacimiento")))
       from invitados i where coalesce(i."cancion", '') <> ''),
      '[]'::jsonb)
  );
end;
$$;
REVOKE EXECUTE ON FUNCTION public.colaborador_canciones_dj() FROM PUBLIC, anon;

-- La Contabilidad para repasarla (v95, él: «es para repasar lo que se me
-- escape a mí, no necesita nombres de personas»), para el colaborador con
-- el permiso «contabilidad_ver». Solo cifras: los invitados SIN nombre ni
-- contacto, con lo justo para las cuentas (edad, confirmado, pagado, si es
-- el DJ —la zona no sale—, si lo invita el evento —v103—, si es baja de
-- última hora —v123— y su colaborador). Los colaboradores, con su
-- nombre y sus entregas. Solo con sesión (el revoke de abajo).
CREATE OR REPLACE FUNCTION public.colaborador_contabilidad() RETURNS jsonb
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if not colaborador_tiene_permiso('contabilidad_ver') then
    return jsonb_build_object('error', 'permiso');
  end if;
  return jsonb_build_object(
    'evento', (select jsonb_build_object(
        'fecha', e."fecha", 'precioAdulto', e."precioAdulto", 'precioNino', e."precioNino",
        'edadNinoDesde', e."edadNinoDesde", 'edadNinoHasta', e."edadNinoHasta",
        'aPagar', e."aPagar", 'conceptosGastos', e."conceptosGastos")
      from evento e limit 1),
    'invitados', coalesce((select jsonb_agg(jsonb_build_object(
        'id', i."id", 'colaboradorId', i."colaboradorId", 'confirmado', i."confirmado",
        'noAsiste', i."noAsiste", 'pagado', i."pagado", 'anioNacimiento', i."anioNacimiento",
        'invitaEvento', i."invitaEvento", 'bajaUltimaHora', i."bajaUltimaHora",
        'zona', case when upper(trim(i."zona")) = 'DJ' then 'DJ' else '' end))
      from invitados i), '[]'::jsonb),
    'colaboradores', coalesce((select jsonb_agg(jsonb_build_object(
        'id', c."id", 'nombre', c."nombre", 'invitadoId', c."invitadoId", 'entregas', c."entregas"))
      from colaboradores c), '[]'::jsonb),
    'gastos', coalesce((select jsonb_agg(jsonb_build_object(
        'id', g."id", 'concepto', g."concepto", 'categoria', g."categoria",
        'importe', g."importe", 'pagado', g."pagado", 'fecha', g."fecha"))
      from gastos g), '[]'::jsonb)
  );
end;
$$;
REVOKE EXECUTE ON FUNCTION public.colaborador_contabilidad() FROM PUBLIC, anon;

-- ¿Está activo el Modo Pruebas? Una sola definición (v49): mientras lo
-- está, ningún colaborador puede escribir nada (las tres funciones de
-- abajo) y los correos van solo al anfitrión (enviar_email). Salvo los que
-- él elige para probar con él (v111.6, permiso 'entrar_en_pruebas'): lo
-- que hagan se deshace igual al restaurar.
CREATE FUNCTION public.modo_pruebas_activo() RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select coalesce((select "modoPruebasActivo" from evento limit 1), false);
$$;

-- ¿El colaborador conectado tiene este permiso concreto?
CREATE FUNCTION public.colaborador_tiene_permiso(p_clave text) RETURNS boolean
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select exists (
    select 1 from colaboradores c
    where c."authUserId" = auth.uid()
      and c."permisos" ? p_clave
      and (not modo_pruebas_activo() or c."permisos" ? 'entrar_en_pruebas')
  );
$$;

-- ¿Tiene alguna clave que empiece así? (v126.2) Los botones sueltos de
-- Multimedia se guardan uno a uno: «multimedia:tiempo:2»,
-- «multimedia:sorpresa:fotos1» (lib/permisoMultimedia.js).
CREATE FUNCTION public.colaborador_tiene_permiso_de(p_prefijo text) RETURNS boolean
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select exists (
    select 1 from colaboradores c
    cross join lateral jsonb_array_elements_text(
      case when jsonb_typeof(c."permisos") = 'array' then c."permisos" else '[]'::jsonb end
    ) as p(clave)
    where c."authUserId" = auth.uid()
      and starts_with(p.clave, p_prefijo)
      and (not modo_pruebas_activo() or c."permisos" ? 'entrar_en_pruebas')
  );
$$;
REVOKE EXECUTE ON FUNCTION public.colaborador_tiene_permiso_de(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.colaborador_tiene_permiso_de(text) TO authenticated;

-- ¿Este colaborador puede tocar datos ahora mismo?
CREATE FUNCTION public.colaborador_puede_actuar(p_colaborador_id uuid) RETURNS boolean
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select exists (
    select 1 from colaboradores c
    where c."id" = p_colaborador_id
      and c."authUserId" = auth.uid()
      and (not modo_pruebas_activo() or c."permisos" ? 'entrar_en_pruebas')
  );
$$;

-- ¿Este colaborador puede escribir en el tablón de novedades?
CREATE FUNCTION public.colaborador_puede_editar_novedades(p_colaborador_id uuid) RETURNS boolean
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select exists (
    select 1 from colaboradores c
    where c."id" = p_colaborador_id
      and c."authUserId" = auth.uid()
      and c."permisos" ? 'novedades_editar'
      and (not modo_pruebas_activo() or c."permisos" ? 'entrar_en_pruebas')
  );
$$;


-- ------------------------------------------------------------
-- Correo e historial
-- ------------------------------------------------------------

-- Hace la foto de las 9 tablas que contienen datos editables. Fuera quedan
-- a propósito el historial de textos y los accesos al tablón (son registros
-- de lo que pasó de verdad), las cuentas y las tablas de secretos.
-- ⚠️ Al crear una tabla nueva, preguntarse si tiene que entrar aquí: que
-- `novedades` se quedara fuera durante meses salió justo de no hacerlo.
CREATE FUNCTION public.foto_de_datos() RETURNS jsonb
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select jsonb_build_object(
    'evento', (select to_jsonb(e) from evento e limit 1),
    'colaboradores', (select coalesce(jsonb_agg(c), '[]'::jsonb) from colaboradores c),
    'invitados', (select coalesce(jsonb_agg(i), '[]'::jsonb) from invitados i),
    'mesas', (select coalesce(jsonb_agg(m), '[]'::jsonb) from mesas m),
    'gastos', (select coalesce(jsonb_agg(g), '[]'::jsonb) from gastos g),
    'ordenFamilias', (select coalesce(jsonb_agg(o), '[]'::jsonb) from orden_familias o),
    'fotosFamiliares', (select coalesce(jsonb_agg(f), '[]'::jsonb) from fotos_familiares f),
    'avisosEnviados', (select coalesce(jsonb_agg(a), '[]'::jsonb) from avisos_enviados a),
    'novedades', (select coalesce(jsonb_agg(n), '[]'::jsonb) from novedades n)
  );
$$;

-- Repone una foto: vacía esas mismas 9 tablas y las vuelve a llenar. Es el
-- ÚNICO sitio donde se repone, para que salir del modo pruebas y deshacer
-- un reinicio no puedan desincronizarse.
CREATE FUNCTION public.restaurar_foto(p_datos jsonb) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if p_datos is null then
    return;
  end if;

  -- Una foto se restaura TAL CUAL. Sin esto, el trigger que recalcula
  -- "avisoPendiente" lo reescribiría al insertar y la copia no sería
  -- fiel.
  perform set_config('eventos.recalculo_aviso_activo', 'off', true);

  delete from invitados where true;
  delete from colaboradores where true;
  delete from mesas where true;
  delete from gastos where true;
  delete from orden_familias where true;
  delete from fotos_familiares where true;
  delete from avisos_enviados where true;
  delete from novedades where true;
  delete from evento where true;

  -- ⚠️ Las MESAS van ANTES que los invitados: invitados."mesa" apunta a
  -- mesas."numero" (invitados_mesa_fk). Al revés, cualquier invitado con
  -- mesa asignada rompía la restauración entera -- y con ella el
  -- "Deshacer" y la salida del Modo Pruebas. No se notó durante meses
  -- porque hasta el 2026-09-19 nadie tenía mesa puesta (bug encontrado
  -- el 2026-09-20: el usuario no podía salir del Modo Pruebas).
  insert into mesas
  select * from jsonb_populate_recordset(null::mesas, coalesce(p_datos->'mesas', '[]'::jsonb));

  -- Los invitados entran SIN colaborador y se enganchan después: si no, la
  -- clave foránea fallaría porque los colaboradores aún no existen.
  insert into invitados
  select * from jsonb_populate_recordset(
    null::invitados,
    (select coalesce(jsonb_agg(elem - 'colaboradorId'), '[]'::jsonb)
     from jsonb_array_elements(coalesce(p_datos->'invitados', '[]'::jsonb)) elem)
  );

  -- Una ficha vuelve SIN cuenta si su cuenta ya no existe (se borra al
  -- eliminar al colaborador, v53.5): con ella, la clave foránea rechazaría
  -- la restauración entera. Al volver a crear la cuenta, se une sola.
  insert into colaboradores
  select * from jsonb_populate_recordset(
    null::colaboradores,
    (select coalesce(jsonb_agg(
       case
         when elem->>'authUserId' is null
           or exists (select 1 from auth.users u where u.id = (elem->>'authUserId')::uuid)
         then elem
         else elem - 'authUserId'
       end), '[]'::jsonb)
     from jsonb_array_elements(coalesce(p_datos->'colaboradores', '[]'::jsonb)) elem)
  );

  update invitados i set "colaboradorId" = (elem->>'colaboradorId')::uuid
  from jsonb_array_elements(coalesce(p_datos->'invitados', '[]'::jsonb)) elem
  where (elem->>'id')::uuid = i."id" and elem->>'colaboradorId' is not null;

  insert into gastos select * from jsonb_populate_recordset(null::gastos, coalesce(p_datos->'gastos', '[]'::jsonb));
  insert into orden_familias
  select * from jsonb_populate_recordset(null::orden_familias, coalesce(p_datos->'ordenFamilias', '[]'::jsonb));
  insert into fotos_familiares
  select * from jsonb_populate_recordset(null::fotos_familiares, coalesce(p_datos->'fotosFamiliares', '[]'::jsonb));
  insert into avisos_enviados overriding system value
  select * from jsonb_populate_recordset(null::avisos_enviados, coalesce(p_datos->'avisosEnviados', '[]'::jsonb));
  insert into novedades
  select * from jsonb_populate_recordset(null::novedades, coalesce(p_datos->'novedades', '[]'::jsonb));
  insert into evento select * from jsonb_populate_record(null::evento, p_datos->'evento');
end;
$$;

-- ⚠️ Las dos anteriores son ayudantes internos: Postgres concede EXECUTE a
-- PUBLIC en cualquier función nueva, y estas vacían tablas enteras.
REVOKE EXECUTE ON FUNCTION public.foto_de_datos() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.restaurar_foto(jsonb) FROM public, anon, authenticated;

-- Elimina colaboradores y sus cuentas de acceso. UNA sola pieza para los
-- dos caminos (v53.8): eliminarlo desde Colaboradores, o borrar su invitado
-- desde la Lista (un colaborador solo existe como invitado elegido de la
-- lista). Sus invitados asignados se quedan sin colaborador (la clave
-- foránea lo pone a nulo). Dos seguros: NUNCA la cuenta del anfitrión, y
-- nunca una que otra ficha siga usando. Ayudante interno: nadie de fuera
-- puede llamarla.
CREATE FUNCTION public.eliminar_colaboradores(p_ids uuid[]) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_cuentas uuid[];
begin
  with borrados as (
    delete from colaboradores c where c."id" = any(coalesce(p_ids, '{}'))
    returning c."authUserId"
  )
  select array_agg(distinct b."authUserId") into v_cuentas
  from borrados b
  where b."authUserId" is not null;

  delete from auth.users u
  where u.id = any(coalesce(v_cuentas, '{}'))
    and not exists (select 1 from anfitriones a where a."authUserId" = u.id)
    and not exists (select 1 from colaboradores c where c."authUserId" = u.id);
end;
$$;
REVOKE EXECUTE ON FUNCTION public.eliminar_colaboradores(uuid[]) FROM public, anon, authenticated;

-- Guarda la foto justo antes de una acción destructiva. `p_accion` es el
-- texto que verá el usuario en el botón ("Reinicio de pagos", etc.).
CREATE FUNCTION public.anfitrion_guardar_foto_deshacer(p_token uuid, p_accion text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if p_token is distinct from (select "token" from anfitrion_secreto limit 1) then
    return;
  end if;
  insert into deshacer_snapshot ("id", "datos", "accion", "creadoEn")
  values (true, foto_de_datos(), coalesce(p_accion, ''), now())
  on conflict ("id") do update set
    "datos" = excluded."datos", "accion" = excluded."accion", "creadoEn" = excluded."creadoEn";
end;
$$;

-- Qué hay guardado, para poder pintar el botón con su fecha. Devuelve
-- ninguna fila si no hay nada que deshacer.
CREATE FUNCTION public.anfitrion_foto_deshacer(p_token uuid) RETURNS TABLE(accion text, "creadoEn" timestamp with time zone)
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select d."accion", d."creadoEn"
  from deshacer_snapshot d
  where p_token = (select "token" from anfitrion_secreto limit 1);
$$;

-- Deshace la última acción destructiva y borra la foto: solo se puede
-- deshacer una vez, para que nadie repita un deshacer con datos viejos.
CREATE FUNCTION public.anfitrion_deshacer(p_token uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_datos jsonb;
begin
  if p_token is distinct from (select "token" from anfitrion_secreto limit 1) then
    return;
  end if;
  select "datos" into v_datos from deshacer_snapshot where "id" = true;
  if v_datos is null then
    return;
  end if;
  perform restaurar_foto(v_datos);
  delete from deshacer_snapshot where true;
end;
$$;

-- Manda un email a través de Resend y lo apunta en avisos_enviados.
CREATE FUNCTION public.enviar_email(p_para text, p_asunto text, p_html text, p_adjunto_nombre text DEFAULT NULL::text, p_adjunto_base64 text DEFAULT NULL::text, p_remitente text DEFAULT NULL::text, p_tipo text DEFAULT 'asignados'::text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'net', 'pg_temp'
    AS $$
declare
  v_id bigint;
  v_request_id bigint;
  v_para text := p_para;
  v_asunto text := p_asunto;
begin
  -- Modo Pruebas: todo correo va SOLO al anfitrión, y el asunto dice a
  -- quién habría ido. También el que no tiene destinatario: se prueba
  -- igual.
  if modo_pruebas_activo() then
    v_asunto := '[PRUEBA] para ' || coalesce(nullif(trim(p_para), ''), '(sin email)')
      || ' — ' || p_asunto;
    v_para := (select "emailAnfitrion" from evento limit 1);
  end if;

  if v_para is null or trim(v_para) = '' then
    return;
  end if;

  insert into avisos_enviados ("destinatario", "asunto", "tipo")
  values (v_para, v_asunto, p_tipo)
  returning "id" into v_id;

  v_request_id := net.http_post(
    url := 'https://api.resend.com/emails',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || (select "resendApiKey" from config_secretos limit 1),
      'Content-Type', 'application/json'
    ),
    body := jsonb_build_object(
      'from', coalesce(p_remitente, (select "emailRemitente" from config_secretos limit 1)),
      'to', v_para,
      'subject', v_asunto,
      'html', p_html
    ) || case
      when p_adjunto_base64 is not null and trim(p_adjunto_base64) <> '' then
        jsonb_build_object(
          'attachments',
          jsonb_build_array(jsonb_build_object(
            'filename', coalesce(nullif(p_adjunto_nombre, ''), 'invitacion.png'),
            'content', p_adjunto_base64
          ))
        )
      else '{}'::jsonb
    end
  );

  update avisos_enviados set "requestId" = v_request_id where "id" = v_id;
end;
$$;

-- Guarda el texto anterior antes de pisarlo, para poder deshacer.
CREATE FUNCTION public.registrar_historial_texto(p_origen text, p_ref_id uuid, p_campo text, p_valor_anterior text) RETURNS void
    LANGUAGE plpgsql
    AS $$
begin
  insert into historial_texto ("origen", "refId", "campo", "valorAnterior")
  values (p_origen, p_ref_id, p_campo, p_valor_anterior);

  delete from historial_texto
  where id in (
    select id from (
      select id, row_number() over (
        partition by origen, coalesce("refId", '00000000-0000-0000-0000-000000000000'::uuid), campo
        order by "guardadoEn" desc
      ) as rn
      from historial_texto
      where origen = p_origen
        and coalesce("refId", '00000000-0000-0000-0000-000000000000'::uuid) = coalesce(p_ref_id, '00000000-0000-0000-0000-000000000000'::uuid)
        and campo = p_campo
    ) t where rn > 10
  );
end;
$$;


-- ------------------------------------------------------------
-- Datos compartidos del evento
-- ------------------------------------------------------------

-- Los datos del evento que puede ver cualquiera (v63): portada, login y
-- tablón. Sin lo privado: el enlace del grupo de WhatsApp (el primer filtro
-- para llegar al tablón), el email del anfitrión, las memorias de
-- Acomodación (v75), los conceptos de los gastos (v76), el catálogo de
-- canciones (v80) y lo que cobran el local y el DJ (v88). Una columna nueva
-- sale aquí sola: si es privada, se quita también aquí.
CREATE FUNCTION public.evento_publico() RETURNS jsonb
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select to_jsonb(e) - 'enlaceGrupoWhatsapp' - 'emailAnfitrion' - 'acomodaciones' - 'conceptosGastos' - 'catalogoCanciones' - 'cancionesFueraDj' - 'aPagar' - 'plantillaWhatsappAvisoPago' - 'plantillaWhatsappRecordatorioTablon' from evento e limit 1;
$$;

-- El evento entero, para el anfitrión.
CREATE FUNCTION public.anfitrion_evento(p_token uuid) RETURNS jsonb
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if p_token is distinct from (select "token" from anfitrion_secreto limit 1) then
    return null;
  end if;
  return (select to_jsonb(e) from evento e limit 1);
end;
$$;

-- El enlace del grupo de WhatsApp, al colaborador que publica las
-- Novedades: lo necesita para abrir el grupo y pegarlas.
CREATE FUNCTION public.colaborador_enlace_whatsapp(p_colaborador_id uuid) RETURNS text
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if not colaborador_puede_actuar(p_colaborador_id) or not colaborador_tiene_permiso('novedades_editar') then
    return null;
  end if;
  return (select "enlaceGrupoWhatsapp" from evento limit 1);
end;
$$;
REVOKE EXECUTE ON FUNCTION public.colaborador_enlace_whatsapp(uuid) FROM PUBLIC, anon;

-- El equipo de colaboradores, en el panel de cada uno (v73.1, él: «si
-- quiere hacer alguna consulta, que sepa quiénes son todo el equipo»).
-- Nombre y zona de su ficha de la Lista (norma 8), y lo justo para
-- ordenarlo (familia y papel); nada de emails. Se lee en cada momento:
-- quien deja de ser colaborador desaparece y quien entra aparece. Solo a
-- un colaborador con su sesión.
CREATE FUNCTION public.colaborador_equipo(p_colaborador_id uuid) RETURNS TABLE(id uuid, apellido text, nombre text, "grupoFamiliar" text, "rolFamiliar" text, zona text, "esYo" boolean)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select
    c."id",
    coalesce(i."apellido", case when strpos(c."nombre", ',') > 0 then trim(split_part(c."nombre", ',', 1)) else '' end),
    coalesce(i."nombre", case when strpos(c."nombre", ',') > 0 then trim(substr(c."nombre", strpos(c."nombre", ',') + 1)) else trim(c."nombre") end),
    coalesce(i."grupoFamiliar", ''),
    coalesce(i."rolFamiliar", ''),
    coalesce(i."zona", ''),
    c."id" = p_colaborador_id
  from colaboradores c
  left join invitados i on i."id" = c."invitadoId"
  where exists (
    select 1 from colaboradores yo
    where yo."id" = p_colaborador_id and yo."authUserId" = auth.uid()
  );
$$;
REVOKE EXECUTE ON FUNCTION public.colaborador_equipo(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.colaborador_enlace_whatsapp(uuid) TO authenticated;

-- Los acomodadores, para el «Equipo» del colaborador (v106, él: «que esa
-- tabla la pueda filtrar por colaborador o por acomodador»): los
-- confirmados con una función que empieza por «acomodador» (como
-- esAcomodador, src/lib/invitados.js), con su zona. El capitán, el
-- responsable de ese papel (evento."rolesTrabajoResponsables"). Solo para
-- un colaborador con su sesión.
CREATE FUNCTION public.colaborador_acomodadores(p_colaborador_id uuid) RETURNS TABLE(id uuid, apellido text, nombre text, "grupoFamiliar" text, "rolFamiliar" text, zona text, "esCapitan" boolean, "esYo" boolean)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select
    i."id",
    coalesce(i."apellido", ''),
    coalesce(i."nombre", ''),
    coalesce(i."grupoFamiliar", ''),
    coalesce(i."rolFamiliar", ''),
    coalesce(i."zona", ''),
    exists (
      select 1 from evento e, jsonb_each_text(coalesce(e."rolesTrabajoResponsables", '{}'::jsonb)) r
      where r.key ~* '^\s*acomodador' and r.value = i."id"::text
    ),
    exists (
      select 1 from colaboradores yo
      where yo."id" = p_colaborador_id and yo."invitadoId" = i."id"
    )
  from invitados i
  where i."confirmado" and not coalesce(i."noAsiste", false)
    and exists (
      select 1 from jsonb_array_elements_text(coalesce(i."rolesTrabajo", '[]'::jsonb)) t
      where t ~* '^\s*acomodador'
    )
    and exists (
      select 1 from colaboradores yo
      where yo."id" = p_colaborador_id and yo."authUserId" = auth.uid()
    );
$$;
REVOKE EXECUTE ON FUNCTION public.colaborador_acomodadores(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.colaborador_acomodadores(uuid) TO authenticated;

-- Sus teléfonos (v112.7, él: «llamada directa… solo a los que tienen
-- permiso de llamada entre acomodadores»): los mismos acomodadores, solo
-- para el colaborador con el permiso «llamar_acomodadores» y su sesión.
-- Aparte de colaborador_acomodadores para no cambiar lo que devuelve.
CREATE FUNCTION public.colaborador_telefonos_acomodadores(p_colaborador_id uuid) RETURNS TABLE(id uuid, telefono text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select i."id", i."telefono"
  from invitados i
  where i."confirmado" and not coalesce(i."noAsiste", false)
    and coalesce(i."telefono", '') <> ''
    and exists (
      select 1 from jsonb_array_elements_text(coalesce(i."rolesTrabajo", '[]'::jsonb)) t
      where t ~* '^\s*acomodador'
    )
    and colaborador_tiene_permiso('llamar_acomodadores')
    and exists (
      select 1 from colaboradores yo
      where yo."id" = p_colaborador_id and yo."authUserId" = auth.uid()
    );
$$;
REVOKE EXECUTE ON FUNCTION public.colaborador_telefonos_acomodadores(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.colaborador_telefonos_acomodadores(uuid) TO authenticated;

-- ------------------------------------------------------------
-- Los avisos al móvil (él, v79)
-- ------------------------------------------------------------
-- Los móviles de los colaboradores que han activado los avisos, «como una
-- app instalada». Lo que guarda cada uno es la dirección a la que Apple o
-- Google entregan su aviso y sus dos claves: nada que sirva para leer su
-- móvil. Nadie lee la tabla: el colaborador apunta o quita SU móvil con su
-- sesión, y el «cartero» (api/avisos.js, en Vercel) pide la lista con la
-- llave del anfitrión. El email sigue siempre de respaldo.
-- "colaboradorId" vacío: un móvil del anfitrión (v79.3).
CREATE TABLE IF NOT EXISTS public.suscripciones_avisos (
    id uuid DEFAULT gen_random_uuid() NOT NULL PRIMARY KEY,
    "colaboradorId" uuid,
    endpoint text NOT NULL UNIQUE,
    p256dh text NOT NULL,
    auth text NOT NULL,
    "creadaEn" timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.suscripciones_avisos ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.suscripciones_avisos FROM anon, authenticated;

-- El colaborador apunta su móvil (si el móvil ya estaba, pasa a ser suyo).
CREATE OR REPLACE FUNCTION public.colaborador_guardar_suscripcion(p_colaborador_id uuid, p_endpoint text, p_p256dh text, p_auth text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if not exists (select 1 from colaboradores c where c."id" = p_colaborador_id and c."authUserId" = auth.uid()) then
    raise exception 'No autorizado';
  end if;
  insert into suscripciones_avisos ("colaboradorId", endpoint, p256dh, auth)
  values (p_colaborador_id, p_endpoint, p_p256dh, p_auth)
  on conflict (endpoint) do update
    set "colaboradorId" = excluded."colaboradorId", p256dh = excluded.p256dh, auth = excluded.auth;
end;
$$;
REVOKE EXECUTE ON FUNCTION public.colaborador_guardar_suscripcion(uuid, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.colaborador_guardar_suscripcion(uuid, text, text, text) TO authenticated;

-- El colaborador quita su móvil.
CREATE OR REPLACE FUNCTION public.colaborador_quitar_suscripcion(p_colaborador_id uuid, p_endpoint text) RETURNS void
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  delete from suscripciones_avisos s
  where s.endpoint = p_endpoint and s."colaboradorId" = p_colaborador_id
    and exists (select 1 from colaboradores c where c."id" = p_colaborador_id and c."authUserId" = auth.uid());
$$;
REVOKE EXECUTE ON FUNCTION public.colaborador_quitar_suscripcion(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.colaborador_quitar_suscripcion(uuid, text) TO authenticated;

-- El «cartero», con la llave del anfitrión: los móviles a los que avisar
-- (de esos colaboradores, o de todos con p_colaboradores nulo). Solo de
-- quien sigue siendo colaborador.
CREATE OR REPLACE FUNCTION public.anfitrion_suscripciones_avisos(p_token uuid, p_colaboradores uuid[]) RETURNS TABLE(id uuid, "colaboradorId" uuid, endpoint text, p256dh text, auth text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select s.id, s."colaboradorId", s.endpoint, s.p256dh, s.auth
  from suscripciones_avisos s
  join colaboradores c on c."id" = s."colaboradorId"
  where p_token = (select "token" from anfitrion_secreto limit 1)
    and (p_colaboradores is null or s."colaboradorId" = any(p_colaboradores));
$$;

-- El «cartero» borra un móvil que ya no los quiere (Apple o Google dicen 410).
CREATE OR REPLACE FUNCTION public.anfitrion_borrar_suscripcion(p_token uuid, p_id uuid) RETURNS void
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  delete from suscripciones_avisos s
  where s.id = p_id and p_token = (select "token" from anfitrion_secreto limit 1);
$$;

-- Para la ventana «Avisar al equipo»: quién tiene los avisos activos.
CREATE OR REPLACE FUNCTION public.anfitrion_colaboradores_con_avisos(p_token uuid) RETURNS TABLE("colaboradorId" uuid, moviles bigint)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select s."colaboradorId", count(*)
  from suscripciones_avisos s
  join colaboradores c on c."id" = s."colaboradorId"
  where p_token = (select "token" from anfitrion_secreto limit 1)
  group by s."colaboradorId";
$$;

-- El anfitrión apunta (o quita) un móvil suyo (v79.3): le llega lo que
-- pide su atención (avisar_anfitrion).
CREATE OR REPLACE FUNCTION public.anfitrion_guardar_suscripcion(p_token uuid, p_endpoint text, p_p256dh text, p_auth text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if p_token is distinct from (select "token" from anfitrion_secreto limit 1) then
    raise exception 'No autorizado';
  end if;
  insert into suscripciones_avisos ("colaboradorId", endpoint, p256dh, auth)
  values (null, p_endpoint, p_p256dh, p_auth)
  on conflict (endpoint) do update
    set "colaboradorId" = null, p256dh = excluded.p256dh, auth = excluded.auth;
end;
$$;

CREATE OR REPLACE FUNCTION public.anfitrion_quitar_suscripcion(p_token uuid, p_endpoint text) RETURNS void
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  delete from suscripciones_avisos s
  where s.endpoint = p_endpoint and s."colaboradorId" is null
    and p_token = (select "token" from anfitrion_secreto limit 1);
$$;

-- El «cartero», con la llave del anfitrión: los móviles del anfitrión.
CREATE OR REPLACE FUNCTION public.anfitrion_suscripciones_anfitrion(p_token uuid) RETURNS TABLE(id uuid, endpoint text, p256dh text, auth text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select s.id, s.endpoint, s.p256dh, s.auth
  from suscripciones_avisos s
  where s."colaboradorId" is null
    and p_token = (select "token" from anfitrion_secreto limit 1);
$$;

-- ¿Hay que avisar al anfitrión de lo que acaba de pasar? (v79.3) Solo si lo
-- ha hecho alguien del equipo y él tiene un móvil apuntado: sus propios
-- cambios, el Deshacer y el SQL que se pega en Supabase no avisan.
CREATE OR REPLACE FUNCTION public.avisa_al_anfitrion() RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select es_colaborador() and not es_anfitrion()
    and exists (select 1 from suscripciones_avisos s where s."colaboradorId" is null);
$$;
REVOKE EXECUTE ON FUNCTION public.avisa_al_anfitrion() FROM PUBLIC, anon, authenticated;

-- Un aviso al móvil del anfitrión (v79.3), con el nombre de quien lo hizo
-- al final. Lo reparte el «cartero» con su llave, como cuando él avisa al
-- equipo; la base lo envía al confirmarse el cambio. `p_tipo` agrupa: en el
-- móvil, el aviso nuevo sustituye al anterior del mismo tipo. ⚠️ Nunca
-- falla: un aviso que no sale no puede deshacer lo que guardó el colaborador.
CREATE OR REPLACE FUNCTION public.avisar_anfitrion(p_tipo text, p_titulo text, p_texto text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'net', 'pg_temp'
    AS $$
begin
  if not avisa_al_anfitrion() then
    return;
  end if;
  perform net.http_post(
    url := 'https://nexuspoint.rsvp/api/avisos',
    body := jsonb_build_object(
      'token', (select "token" from anfitrion_secreto limit 1),
      'para', 'anfitrion',
      'etiqueta', p_tipo,
      'titulo', p_titulo,
      'texto', p_texto || ' · ' || coalesce((select c."nombre" from colaboradores c where c."authUserId" = auth.uid() limit 1), '')
    ),
    timeout_milliseconds := 10000
  );
exception when others then
  return;
end;
$$;
REVOKE EXECUTE ON FUNCTION public.avisar_anfitrion(text, text, text) FROM PUBLIC, anon, authenticated;

-- Guarda los datos de la boda (nombre, fecha, lugar, precios, plantillas).
CREATE FUNCTION public.guardar_evento(p_token uuid, p_fila jsonb) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $_$
declare
  v_es_anfitrion boolean;
  v_claves text[];
  v_sets text;
  v_permitidas text[] := array[
    'nombre', 'fecha', 'hora', 'lugar', 'direccion', 'enlaceMapa', 'imagen',
    'ocultarTituloEnImagen', 'urlPublica',
    'precioAdulto', 'precioNino', 'edadNinoDesde', 'edadNinoHasta',
    'plantillaAsignacion', 'plantillaDatosCompletados',
    'plantillaPagoRegistrado', 'plantillaInvitacionFamilia', 'plantillaAlbum',
    'plantillaOpinion', 'plantillaAniversario', 'notaPrivacidad'
  ];
begin
  v_es_anfitrion := p_token is not null
    and p_token = (select "token" from anfitrion_secreto limit 1);

  if not v_es_anfitrion and not colaborador_tiene_permiso('datos_evento_editar') then
    raise exception 'No autorizado para editar los datos del evento';
  end if;

  select array_agg(a.attname::text) into v_claves
  from pg_attribute a
  where a.attrelid = 'public.evento'::regclass
    and a.attnum > 0
    and not a.attisdropped
    and a.attname <> 'id'
    and p_fila ? a.attname::text
    and (v_es_anfitrion or a.attname::text = any(v_permitidas));

  if v_claves is null then
    return;
  end if;

  select string_agg(
           format('%I = ($1->>%L)::%s', a.attname, a.attname,
                  format_type(a.atttypid, a.atttypmod)),
           ', ')
    into v_sets
  from pg_attribute a
  where a.attrelid = 'public.evento'::regclass
    and a.attnum > 0
    and not a.attisdropped
    and a.attname::text = any(v_claves);

  execute format('update evento set %s where "id" = true', v_sets) using p_fila;
end;
$_$;

-- «Tiempo real» del Cronograma (v109, él): marca (o quita, con la hora
-- vacía) la hora a la que empieza de verdad UN paso, la del móvil de quien
-- marca. Solo ese paso (norma 12): guardar_evento no la toca si no cambió.
-- Marca el anfitrión o un colaborador que lleve algún tiempo en Multimedia
-- (v126.2: tocar un tiempo es marcarlo; cuál le toca lo mira la app, que
-- marca también los saltados). En Modo Pruebas, lo marcado se va al salir
-- (se repone `evento`).
-- Con límites (v109.1, él: «¿no debería de tener límites establecidos para
-- que el registro sea confiable?»):
--   · solo el día del evento, hasta las 12 del día siguiente (hora de
--     Canarias), o en Modo Pruebas;
--   · en orden: se marca solo si `p_anterior` (la última marca que ve ese
--     móvil) sigue siendo la última de verdad, y nunca con una hora
--     anterior a ella; se quita solo la última;
--   · dos móviles a la vez: vale el primero (la fila se bloquea mientras).
-- Devuelve { reales, motivo }: motivo vacío si se guardó; si no
-- («ya_marcado», «orden», «antes»), `reales` trae lo que hay para ponerse
-- al día.
CREATE FUNCTION public.marcar_tiempo_real(p_paso text, p_hora timestamp with time zone, p_anterior text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_fecha text;
  v_ahora timestamp;
  v_reales jsonb;
  v_ultimo text;
  v_ultima timestamp with time zone;
begin
  if not es_anfitrion() and not colaborador_tiene_permiso('multimedia')
     and not colaborador_tiene_permiso_de('multimedia:tiempo:') then
    raise exception 'No autorizado para marcar tiempos reales';
  end if;
  if p_paso is null or length(p_paso) > 200 or not (p_paso = 'fin' or left(p_paso, 5) = 'paso:') then
    raise exception 'Paso no válido';
  end if;

  -- Una marca cada vez: dos móviles a la vez, el segundo espera y ve la
  -- del primero.
  perform 1 from evento where true for update;
  v_fecha := (select e."fecha" from evento e limit 1);
  v_reales := (select coalesce(e."cronogramaReales", '{}'::jsonb) from evento e limit 1);
  v_ahora := now() at time zone 'Atlantic/Canary';
  if not modo_pruebas_activo() and not (
       coalesce(v_fecha, '') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
       and v_ahora >= v_fecha::date
       and v_ahora < v_fecha::date + interval '1 day 12 hours') then
    raise exception 'Fuera del día del evento';
  end if;

  -- La última marca (la más tardía) y su hora.
  v_ultimo := (select r.key from jsonb_each_text(v_reales) r order by r.value::timestamp with time zone desc limit 1);
  v_ultima := (select max(r.value::timestamp with time zone) from jsonb_each_text(v_reales) r);

  if p_hora is null then
    if not (v_reales ? p_paso) then
      return jsonb_build_object('reales', v_reales, 'motivo', '');
    end if;
    if p_paso is distinct from v_ultimo then
      return jsonb_build_object('reales', v_reales, 'motivo', 'orden');
    end if;
    v_reales := v_reales - p_paso;
  else
    if v_reales ? p_paso then
      return jsonb_build_object('reales', v_reales, 'motivo', 'ya_marcado');
    end if;
    if p_anterior is distinct from v_ultimo then
      return jsonb_build_object('reales', v_reales, 'motivo', 'orden');
    end if;
    if v_ultima is not null and p_hora < v_ultima then
      return jsonb_build_object('reales', v_reales, 'motivo', 'antes');
    end if;
    v_reales := v_reales || jsonb_build_object(p_paso, p_hora);
  end if;

  update evento set "cronogramaReales" = v_reales where true;
  return jsonb_build_object('reales', v_reales, 'motivo', '');
end;
$$;

REVOKE EXECUTE ON FUNCTION public.marcar_tiempo_real(text, timestamp with time zone, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.marcar_tiempo_real(text, timestamp with time zone, text) TO authenticated;

-- Guarda las fotos de familia.
CREATE FUNCTION public.guardar_fotos_familiares(p_token uuid, p_filas jsonb) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_es_anfitrion boolean;
begin
  v_es_anfitrion := p_token is not distinct from (select "token" from anfitrion_secreto limit 1);

  -- En pruebas, solo quien él eligió para probar (v111.6).
  if not v_es_anfitrion
     and ((modo_pruebas_activo() and not colaborador_tiene_permiso('entrar_en_pruebas'))
          or not exists (select 1 from colaboradores c where c."authUserId" = auth.uid()))
  then
    raise exception 'No autorizado para guardar fotos familiares';
  end if;

  -- Un colaborador, solo la foto de SUS matrimonios, y mientras su
  -- esposo o esposa no haya pagado: la foto es de la pareja y se cierra
  -- con ella (él, v54). Antes cualquier colaborador podía escribir la de
  -- cualquier familia.
  if not v_es_anfitrion and exists (
    select 1 from jsonb_array_elements(coalesce(p_filas, '[]'::jsonb)) v
    where coalesce(v->>'grupoFamiliar', '') <> ''
      and not exists (
        select 1 from invitados i
        join colaboradores c on c."id" = i."colaboradorId"
        where c."authUserId" = auth.uid()
          and i."grupoFamiliar" = v->>'grupoFamiliar'
          and i."rolFamiliar" in ('esposo', 'esposa')
          and not coalesce(i."pagado", false)
      )
  ) then
    raise exception 'La foto de boda de esa familia ya está cerrada: la pareja ha pagado, o no es de tus invitados';
  end if;

  -- La de aniversario y la de boda con plantilla solo las toca el
  -- anfitrión. Un colaborador guarda la original de boda (la que sube en
  -- su formulario) sin poder pisar las otras, aunque las mande vacías.
  -- "sinFotoBoda" lo marcan igual el colaborador y el anfitrión.
  insert into fotos_familiares ("grupoFamiliar", "url", "urlAniversario", "urlBodaFinal", "sinFotoBoda")
  select
    v->>'grupoFamiliar',
    coalesce(v->>'url', ''),
    case when v_es_anfitrion then coalesce(v->>'urlAniversario', '') else '' end,
    case when v_es_anfitrion then coalesce(v->>'urlBodaFinal', '') else '' end,
    coalesce((v->>'sinFotoBoda')::boolean, false)
  from jsonb_array_elements(coalesce(p_filas, '[]'::jsonb)) v
  where coalesce(v->>'grupoFamiliar', '') <> ''
  on conflict ("grupoFamiliar") do update set
    "url" = excluded."url",
    "sinFotoBoda" = excluded."sinFotoBoda",
    "urlAniversario" = case
      when v_es_anfitrion then excluded."urlAniversario"
      else fotos_familiares."urlAniversario"
    end,
    "urlBodaFinal" = case
      when v_es_anfitrion then excluded."urlBodaFinal"
      else fotos_familiares."urlBodaFinal"
    end;
end;
$$;

-- Guarda el orden de los invitados dentro de cada familia.
CREATE FUNCTION public.guardar_orden_familias(p_token uuid, p_filas jsonb) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if p_token is distinct from (select "token" from anfitrion_secreto limit 1)
     and not colaborador_tiene_permiso('invitaciones_enviar')
  then
    raise exception 'No autorizado para guardar el orden de las familias';
  end if;

  -- «vanJuntos» (v101.1): quien no lo manda (un colaborador, que no lee
  -- esta tabla; una pestaña de antes) no lo borra: se queda el que había.
  insert into orden_familias ("grupoFamiliar", "orden", "invitacionEnviada", "invitacionEnviadaEn", "vanJuntos")
  select v->>'grupoFamiliar',
         coalesce(
           (select array_agg(x) from jsonb_array_elements_text(v->'orden') x),
           '{}'::text[]
         ),
         coalesce((v->>'invitacionEnviada')::boolean, false),
         (v->>'invitacionEnviadaEn')::timestamptz,
         case when v ? 'vanJuntos' then nullif(v->>'vanJuntos', '')
              else (select o."vanJuntos" from orden_familias o where o."grupoFamiliar" = v->>'grupoFamiliar') end
  from jsonb_array_elements(coalesce(p_filas, '[]'::jsonb)) v
  where coalesce(v->>'grupoFamiliar', '') <> ''
  on conflict ("grupoFamiliar") do update set
    "orden"               = excluded."orden",
    "invitacionEnviada"   = excluded."invitacionEnviada",
    "invitacionEnviadaEn" = excluded."invitacionEnviadaEn",
    "vanJuntos"           = excluded."vanJuntos";
end;
$$;


-- ------------------------------------------------------------
-- El anfitrión (los novios)
-- ------------------------------------------------------------

-- Hace una foto de los datos y entra en modo pruebas. Los colaboradores
-- quedan todos fuera (modo_pruebas_activo): no se elige a nadie.
CREATE FUNCTION public.anfitrion_activar_modo_pruebas(p_token uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if p_token is distinct from (select "token" from anfitrion_secreto limit 1) then
    return;
  end if;

  insert into modo_pruebas_snapshot ("id", "datos", "creadoEn")
  values (true, foto_de_datos(), now())
  on conflict ("id") do update set "datos" = excluded."datos", "creadoEn" = excluded."creadoEn";

  update evento set "modoPruebasActivo" = true where true;
end;
$$;

-- Al abrir «Emails enviados» (o Invitaciones), cada minuto mientras sigan
-- abiertas y, desde la v132.1, cada 5 minutos con el reloj (pg_cron, al
-- final): si no, un envío que Resend rechazó se quedaba «sin saber» para
-- siempre y Día del evento lo contaba como enviado (él: «marcaba enviado
-- pero no valía de referencia»). Si Resend aceptó cada envío reciente
-- (`exito`, y su id) y,
-- desde v110 (él: «quiero una comprobación de que el email llegó»), cómo
-- acabó (`entrega`: delivered, bounced…). Para eso le pide a Resend la lista
-- de sus envíos (GET /emails, de 100 en 100) y la recoge en la llamada
-- siguiente: pg_net no manda nada hasta que termina la transacción. Las
-- respuestas se leen en net._http_response, nunca con http_collect_response
-- (fallaba en silencio). Cada
-- envío se reconoce por su id o, si se envió antes de guardarlo, por email,
-- asunto y hora.
-- Devuelve 'pendiente' si queda una respuesta por recoger (la app vuelve a
-- llamar a los pocos segundos), 'llave' si la llave de Resend no deja
-- consultar (solo enviar) o null.
CREATE FUNCTION public.anfitrion_actualizar_estado_avisos(p_token uuid) RETURNS text
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'net', 'pg_temp'
    AS $$
declare
  fila record;
  v_consulta consulta_entregas;
  v_hay boolean;
  v_codigo integer;
  v_contenido text;
  v_cuerpo jsonb;
  v_item jsonb;
  v_para text;
  v_creado timestamptz;
  v_aviso bigint;
  v_desde timestamptz;
  v_mas_antiguo timestamptz;
  v_despues text;
  v_llave boolean;
begin
  if p_token is distinct from (select "token" from anfitrion_secreto limit 1) then
    return null;
  end if;

  -- 1. ¿Lo aceptó Resend? Y su id, para saber luego si llegó. Se lee la
  -- respuesta guardada por pg_net (net._http_response) directamente: la
  -- función que la recogía (http_collect_response) fallaba en silencio y
  -- ninguna quedaba marcada (v110.2: 113 invitaciones con su respuesta y
  -- ninguna leída). Hasta un día atrás: pg_net la guarda unas horas, y un
  -- envío rechazado por el límite diario (429) solo lo dice ahí. Sin código
  -- (se cortó la espera), no se sabe: lo decide la lista de Resend (paso 2).
  for fila in
    select a."id", r.status_code, r.content
    from avisos_enviados a
    join net._http_response r on r.id = a."requestId"
    where a."exito" is null
      and a."creadoEn" > now() - interval '1 day'
      and r.status_code is not null
  loop
    update avisos_enviados
    set "exito" = (fila.status_code between 200 and 299)
    where "id" = fila."id";
    begin
      update avisos_enviados set "resendId" = fila.content::jsonb ->> 'id'
      where "id" = fila."id" and fila.status_code between 200 and 299;
    exception when others then
      null;
    end;
  end loop;

  -- 2. La consulta que quedó en camino: cómo acabó cada envío.
  v_consulta := (select c from consulta_entregas c where c.id limit 1);
  v_llave := coalesce(v_consulta."falloLlave", false);
  if v_consulta."requestId" is not null then
    v_hay := exists (select 1 from net._http_response r where r.id = v_consulta."requestId");
    if not v_hay and v_consulta."pedidaEn" > now() - interval '2 minutes' then
      return case when v_llave then 'llave' else 'pendiente' end;
    end if;
    v_codigo := (select r.status_code from net._http_response r where r.id = v_consulta."requestId");
    v_contenido := (select r.content from net._http_response r where r.id = v_consulta."requestId");
    v_llave := coalesce(v_codigo in (401, 403), false);
    update consulta_entregas set "requestId" = null, "despuesDe" = null, "falloLlave" = v_llave where id;
    if v_codigo between 200 and 299 then
      begin
        v_cuerpo := v_contenido::jsonb;
      exception when others then
        v_cuerpo := null;
      end;
      for v_item in select e from jsonb_array_elements(coalesce(v_cuerpo -> 'data', '[]'::jsonb)) e loop
        v_para := lower(trim(case jsonb_typeof(v_item -> 'to') when 'array' then v_item -> 'to' ->> 0 else v_item ->> 'to' end));
        begin
          v_creado := (v_item ->> 'created_at')::timestamptz;
        exception when others then
          v_creado := null;
        end;
        v_aviso := coalesce(
          (select a."id" from avisos_enviados a where a."resendId" = v_item ->> 'id' limit 1),
          (select a."id" from avisos_enviados a
           where a."resendId" is null
             and lower(trim(a."destinatario")) = v_para
             and a."asunto" = v_item ->> 'subject'
             and a."creadoEn" between v_creado - interval '10 minutes' and v_creado + interval '10 minutes'
           order by abs(extract(epoch from a."creadoEn" - v_creado))
           limit 1)
        );
        if v_aviso is not null then
          update avisos_enviados
          set "resendId" = v_item ->> 'id', "entrega" = nullif(v_item ->> 'last_event', '')
          where "id" = v_aviso;
        end if;
        if v_creado is not null and (v_mas_antiguo is null or v_creado < v_mas_antiguo) then
          v_mas_antiguo := v_creado;
        end if;
      end loop;
      -- Hay más envíos y aún pueden estar ahí los que faltan: la página
      -- siguiente, ahora mismo. Hasta 14 días atrás (v132.1; antes, 3):
      -- Resend guarda la lista 30 días en todos sus planes, y así alcanza
      -- a los de una tanda de la semana anterior.
      v_desde := (select min("creadoEn") from avisos_enviados
                  where "creadoEn" > now() - interval '14 days' and coalesce("exito", true)
                    and coalesce("entrega", '') not in ('delivered', 'opened', 'clicked', 'complained', 'bounced', 'suppressed', 'failed'));
      if coalesce((v_cuerpo ->> 'has_more')::boolean, false)
         and v_desde is not null and v_mas_antiguo > v_desde - interval '10 minutes' then
        v_despues := v_cuerpo -> 'data' -> -1 ->> 'id';
      elsif v_consulta."inicioRonda" is not null
            and exists (select 1 from avisos_enviados where "resendId" is not null and "creadoEn" > now() - interval '14 days') then
        -- La ronda ha visto todos los envíos de Resend hasta los que faltan:
        -- uno que no está y del que nunca llegó respuesta, Resend no lo
        -- aceptó (él, v110: pasado el límite de 100 al día, «no sé a quién
        -- no le llegó»). Solo los anteriores a la ronda.
        update avisos_enviados set "exito" = false
        where "exito" is null and "resendId" is null
          and "creadoEn" > now() - interval '14 days'
          and "creadoEn" < v_consulta."inicioRonda" - interval '5 minutes';
      end if;
    end if;
  end if;

  -- 3. ¿Hace falta preguntar? Solo si queda algún envío de estos días sin
  -- saber cómo acabó; la lista entera, como mucho cada 30 segundos (con la
  -- llave que no deja, cada 10 minutos).
  if v_despues is null then
    v_desde := (select min("creadoEn") from avisos_enviados
                where "creadoEn" > now() - interval '14 days' and coalesce("exito", true)
                  and coalesce("entrega", '') not in ('delivered', 'opened', 'clicked', 'complained', 'bounced', 'suppressed', 'failed'));
    if v_desde is null
       or v_consulta."pedidaEn" > now() - (case when v_llave then interval '10 minutes' else interval '30 seconds' end) then
      return case when v_llave then 'llave' end;
    end if;
  end if;

  insert into consulta_entregas ("id", "requestId", "pedidaEn", "despuesDe", "inicioRonda")
  values (
    true,
    net.http_get(
      url := 'https://api.resend.com/emails',
      params := jsonb_build_object('limit', '100') || case when v_despues is not null then jsonb_build_object('after', v_despues) else '{}'::jsonb end,
      headers := jsonb_build_object('Authorization', 'Bearer ' || (select "resendApiKey" from config_secretos limit 1)),
      timeout_milliseconds := 20000
    ),
    now(),
    v_despues,
    case when v_despues is null then now() else v_consulta."inicioRonda" end
  )
  on conflict ("id") do update
  set "requestId" = excluded."requestId", "pedidaEn" = excluded."pedidaEn", "despuesDe" = excluded."despuesDe",
      "inicioRonda" = excluded."inicioRonda";
  return case when v_llave then 'llave' else 'pendiente' end;
end;
$$;

-- Los saltos de línea de una plantilla de email (v109.4, él: «quiero que
-- todos los textos editables sí tengan salto con Intro»). En HTML un Intro
-- es un espacio más: cada uno pasa a <br>, salvo justo detrás de algo que
-- ya salta (un <br> escrito a mano, </p>, </div>…), y los del final, fuera.
-- La misma regla que conSaltosDeLinea (src/lib/textoEnriquecido.js), que
-- la usa la invitación, enviada desde la app.
CREATE FUNCTION public.con_saltos_de_linea(p_texto text) RETURNS text
    LANGUAGE plpgsql IMMUTABLE
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_lineas text[];
  v_salida text;
begin
  v_lineas := string_to_array(
    regexp_replace(replace(replace(coalesce(p_texto, ''), E'\r\n', E'\n'), E'\r', E'\n'), '\s+$', ''),
    E'\n'
  );
  if coalesce(array_length(v_lineas, 1), 0) = 0 then
    return '';
  end if;
  v_salida := v_lineas[1];
  for i in 2 .. array_length(v_lineas, 1) loop
    v_salida := v_salida ||
      case when v_lineas[i - 1] ~* '</?(br|p|div|li|ul|ol|h[1-6]|tr|table)\y[^>]*>\s*$' then E'\n' else E'<br>\n' end ||
      v_lineas[i];
  end loop;
  return v_salida;
end;
$$;
REVOKE EXECUTE ON FUNCTION public.con_saltos_de_linea(text) FROM PUBLIC, anon, authenticated;

-- Manda a un colaborador el aviso de los invitados que se le han asignado.
CREATE FUNCTION public.anfitrion_avisar_colaborador(p_token uuid, p_colaborador_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  nuevos text;
  sin_datos text;
  v_nombre text := coalesce((select "nombre" from colaboradores where "id" = p_colaborador_id), '');
begin
  if p_token is distinct from (select "token" from anfitrion_secreto limit 1) then
    return;
  end if;

  -- Los nuevos de verdad (v73.5): confirmados y aún sin avisarle de ellos.
  select string_agg('<li>' || trim(coalesce("apellido", '')) || ', ' || trim(coalesce("nombre", '')) || '</li>', '' order by "apellido", "nombre")
  into nuevos
  from invitados
  where "colaboradorId" = p_colaborador_id and "avisoPendiente" and "confirmado";

  -- Los que ya tenía y siguen sin sus datos (año de nacimiento y alergias,
  -- la regla de datosCompletos en lib/invitados.js): se le recuerdan en el
  -- mismo correo, diciendo que NO son nuevos. Así no le llegan varios.
  select string_agg('<li>' || trim(coalesce("apellido", '')) || ', ' || trim(coalesce("nombre", '')) || '</li>', '' order by "apellido", "nombre")
  into sin_datos
  from invitados
  where "colaboradorId" = p_colaborador_id and not "avisoPendiente" and "confirmado"
    and not coalesce("noAsiste", false)
    and (coalesce("anioNacimiento", '') = '' or coalesce("alergias", '') = '');

  -- Sin nada que contar, no se manda nada.
  if nuevos is null and sin_datos is null then
    return;
  end if;

  perform enviar_email(
    (select "email" from colaboradores where "id" = p_colaborador_id),
    case when nuevos is not null then 'Tus invitados asignados' else 'Recordatorio: faltan datos de tus invitados' end,
    case
      when nuevos is not null then
        replace(con_saltos_de_linea((select "plantillaAsignacion" from evento limit 1)), '{colaborador}', v_nombre) ||
        '<p><b>Invitados nuevos asignados:</b></p><ul>' || nuevos || '</ul>'
      else 'Hola ' || v_nombre || ',<br>'
    end ||
    case
      when sin_datos is null then ''
      else '<p><b>Recuerda: aún faltan los datos de estos invitados, que ya tenías asignados (no son nuevos):</b></p><ul>' || sin_datos || '</ul>'
    end ||
    case
      when coalesce((select "urlPublica" from evento limit 1), '') = '' then ''
      else
        '<div style="margin-top:18px;"><a href="' ||
        -- Sin '?rol=' (v58.6): ese enlace-token se retiró en agosto de 2026
        -- y llevaba a la pantalla "No tienes acceso" a quien abría el
        -- correo sin sesión. Ya se quitó del otro aviso el 2026-09-23.
        (select "urlPublica" from evento limit 1) ||
        '" style="display:inline-block;background:#1F3A2E;color:#EFE9DE;' ||
        'padding:10px 22px;border-radius:6px;text-decoration:none;' ||
        'font-weight:600;font-family:sans-serif;">Abrir formulario</a></div>'
    end ||
    '<br><br><small>Aviso automático de la app de invitados del evento.</small>'
  );

  -- Ya avisado de ellos: dejan de ser nuevos para él (el trigger
  -- recalcula avisoPendiente con avisadoA).
  update invitados set "avisadoA" = "colaboradorId"
  where "colaboradorId" = p_colaborador_id and "avisoPendiente" and "confirmado";
end;
$$;

-- Da por buena la nueva dirección de correo de un colaborador.
CREATE FUNCTION public.anfitrion_confirmar_email_colaborador_actualizado(p_token uuid, p_colaborador_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if p_token is distinct from (select "token" from anfitrion_secreto limit 1) then
    return;
  end if;

  update colaboradores
  set "emailSincronizadoEn" = null
  where "id" = p_colaborador_id;
end;
$$;

-- Apunta una entrega de dinero de un colaborador (v87, él: «varias rondas
-- de recogida»): sus invitados, el importe y la propina, y le manda el acuse
-- de esa entrega. Un invitado entra en una sola entrega: si alguno ya está en
-- otra (un doble clic), no apunta nada y lo dice.
CREATE FUNCTION public.anfitrion_confirmar_entrega(p_token uuid, p_colaborador_id uuid, p_invitados uuid[], p_importe numeric, p_propina numeric, p_email text, p_asunto text, p_html text, p_adjunto_nombre text, p_adjunto_base64 text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if p_token is distinct from (select "token" from anfitrion_secreto limit 1) then
    return;
  end if;
  if coalesce(array_length(p_invitados, 1), 0) = 0 then
    raise exception 'Esta entrega no tiene invitados.';
  end if;
  if exists (
    select 1
    from colaboradores c
    cross join jsonb_array_elements(coalesce(c."entregas", '[]'::jsonb)) e
    cross join jsonb_array_elements_text(coalesce(e->'invitados', '[]'::jsonb)) i
    where i = any (select x::text from unnest(p_invitados) x)
  ) then
    raise exception 'Algún invitado de esta entrega ya estaba en otra.';
  end if;

  update colaboradores
  set "entregas" = coalesce("entregas", '[]'::jsonb) || jsonb_build_array(jsonb_build_object(
    'id', gen_random_uuid(),
    'fecha', now(),
    'importe', p_importe,
    'propina', nullif(p_propina, 0),
    'invitados', to_jsonb(p_invitados)
  ))
  where "id" = p_colaborador_id;

  perform enviar_email(p_email, p_asunto, p_html, p_adjunto_nombre, p_adjunto_base64, null, 'asignados');
end;
$$;

-- Sale del modo pruebas y devuelve los datos a como estaban. Las opiniones
-- dadas mientras (v104.1) se borran: no están en la foto, son aparte.
CREATE FUNCTION public.anfitrion_desactivar_modo_pruebas(p_token uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_datos jsonb;
begin
  if p_token is distinct from (select "token" from anfitrion_secreto limit 1) then
    return;
  end if;

  delete from opiniones where prueba;
  delete from opinaron where prueba;

  v_datos := (select "datos" from modo_pruebas_snapshot where "id" = true);
  if v_datos is null then
    update evento set "modoPruebasActivo" = false where true;
    return;
  end if;

  perform restaurar_foto(v_datos);
  delete from modo_pruebas_snapshot where true;
end;
$$;

-- Deshace la ÚLTIMA entrega de un colaborador (v87): es para el error
-- recién hecho. Sus invitados vuelven a «por entregar». Si la última ya no
-- es esa (otra pestaña apuntó otra), no toca nada.
CREATE FUNCTION public.anfitrion_deshacer_entrega(p_token uuid, p_colaborador_id uuid, p_entrega_id text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if p_token is distinct from (select "token" from anfitrion_secreto limit 1) then
    return;
  end if;

  update colaboradores
  set "entregas" = "entregas" - (-1)
  where "id" = p_colaborador_id
    and jsonb_array_length(coalesce("entregas", '[]'::jsonb)) > 0
    and "entregas"->-1->>'id' = p_entrega_id;
end;
$$;

-- Envía la invitación a una familia.
CREATE FUNCTION public.anfitrion_enviar_invitacion_familia(p_token uuid, p_email text, p_asunto text, p_html text, p_imagen_base64 text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_mapa text;
  v_calendario boolean;
begin
  if p_token is distinct from (select "token" from anfitrion_secreto limit 1) then
    return;
  end if;

  -- El botón "Ubicación del evento", con el mismo aspecto que los de los
  -- demás correos. Solo con un enlace https sin comillas ni espacios: va
  -- pegado dentro del HTML.
  -- Y debajo, «Añadir a mi calendario» (v92.6, él: «solo, al final»): la
  -- misma dirección que el botón del tablón (src/lib/calendario.js), solo
  -- con la fecha confirmada y a la vista, como allí (fechaApuntable).
  select coalesce("enlaceMapa", ''),
         "fecha" ~ '^\d{4}-\d{2}-\d{2}$' and not coalesce("fechaSinConfirmar", false) and not coalesce("tablonOcultarFecha", false)
    into v_mapa, v_calendario
  from evento limit 1;

  perform enviar_email(
    p_email, p_asunto,
    p_html ||
    case
      when v_mapa ~ '^https://[^"<>[:space:]]+$' then
        '<div style="margin-top:18px;"><a href="' || v_mapa ||
        '" style="display:inline-block;background:#1F3A2E;color:#EFE9DE;' ||
        'padding:10px 22px;border-radius:6px;text-decoration:none;' ||
        'font-weight:600;font-family:sans-serif;">Ubicación del evento</a></div>'
      else ''
    end ||
    case
      when coalesce(v_calendario, false) then
        '<div style="margin-top:12px;"><a href="https://nexuspoint.rsvp/api/calendario"' ||
        ' style="display:inline-block;background:#1F3A2E;color:#EFE9DE;' ||
        'padding:10px 22px;border-radius:6px;text-decoration:none;' ||
        'font-weight:600;font-family:sans-serif;">Añadir a mi calendario</a></div>'
      else ''
    end,
    'invitacion.png', p_imagen_base64,
    (select "emailRemitenteFamilia" from config_secretos limit 1),
    'invitacion'
  );
end;
$$;

-- Los emails en tandas (v111.1-111.2, el del álbum; v124, también el de
-- «opinión y fotos»): uno a cada persona con email, con SU enlace personal.
-- El texto es el suyo (Plantillas de email); los botones los pone aquí la
-- base, con el aspecto de los demás. Cada tipo, solo mientras lo que enseña
-- está abierto: si no, el enlace no enseñaría nada. Se apunta en «Emails
-- enviados» con su tipo ('album', 'opinion', 'aniversario').

-- El cuerpo del email del álbum: su texto y, debajo, el botón con el
-- enlace personal de cada uno (solo enlaces https sin comillas: si no,
-- null y no sale).
CREATE FUNCTION public.album_email_html(p_html text, p_enlace text) RETURNS text
    LANGUAGE sql IMMUTABLE
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select case when coalesce(p_enlace, '') ~ '^https://[^"<>[:space:]]+$' then
    p_html ||
    '<div style="margin-top:18px;"><a href="' || p_enlace ||
    '" style="display:inline-block;background:#1F3A2E;color:#EFE9DE;' ||
    'padding:10px 22px;border-radius:6px;text-decoration:none;' ||
    'font-weight:600;font-family:sans-serif;">Ver el álbum</a></div>'
  end;
$$;

REVOKE EXECUTE ON FUNCTION public.album_email_html(text, text) FROM PUBLIC, anon, authenticated;

-- El del email de opinión y fotos (v124): su texto con la pregunta y,
-- debajo, cinco estrellas (tocar una abre la encuesta con esa nota puesta) y
-- los botones «Danos tu opinión» y «Sube tu foto». ⚠️ abrir, nota, opinion y
-- fotos son los nombres de lib/emailOpinion.js: lo vigila su test.
CREATE FUNCTION public.opinion_email_html(p_html text, p_enlace text) RETURNS text
    LANGUAGE sql IMMUTABLE
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select case when coalesce(p_enlace, '') ~ '^https://[^"<>[:space:]]+$' then
    p_html ||
    '<div style="margin-top:4px;">' ||
    (select string_agg(
       '<a href="' || p_enlace || '&abrir=opinion&nota=' || n || '" title="' || n || ' de 5"' ||
       ' style="font-size:36px;line-height:1.1;color:#B08D57;text-decoration:none;padding:0 4px;">&#9733;</a>',
       '' order by n)
       from generate_series(1, 5) n) ||
    '</div>' ||
    '<div style="font-size:13px;color:#6B6B6B;font-family:sans-serif;">Toca una estrella: 1, poco; 5, mucho.</div>' ||
    '<div style="margin-top:20px;"><a href="' || p_enlace || '&abrir=opinion' ||
    '" style="display:inline-block;background:#1F3A2E;color:#EFE9DE;' ||
    'padding:10px 22px;border-radius:6px;text-decoration:none;margin:0 8px 8px 0;' ||
    'font-weight:600;font-family:sans-serif;">Danos tu opinión</a><a href="' || p_enlace || '&abrir=fotos' ||
    '" style="display:inline-block;background:#1F3A2E;color:#EFE9DE;' ||
    'padding:10px 22px;border-radius:6px;text-decoration:none;margin:0 8px 8px 0;' ||
    'font-weight:600;font-family:sans-serif;">Sube tu foto</a></div>'
  end;
$$;

REVOKE EXECUTE ON FUNCTION public.opinion_email_html(text, text) FROM PUBLIC, anon, authenticated;

-- El del email de aniversario (v131.2): su texto y el botón «Ver las
-- fotos», que abre su tablón en la tarjeta con su foto de boda y la de
-- aniversario (tablon_fotos_aniversario). ⚠️ abrir y aniversario son los
-- nombres de lib/emailOpinion.js: lo vigila su test.
CREATE FUNCTION public.aniversario_email_html(p_html text, p_enlace text) RETURNS text
    LANGUAGE sql IMMUTABLE
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select case when coalesce(p_enlace, '') ~ '^https://[^"<>[:space:]]+$' then
    p_html ||
    '<div style="margin-top:18px;"><a href="' || p_enlace || '&abrir=aniversario' ||
    '" style="display:inline-block;background:#1F3A2E;color:#EFE9DE;' ||
    'padding:10px 22px;border-radius:6px;text-decoration:none;' ||
    'font-weight:600;font-family:sans-serif;">Ver las fotos</a></div>'
  end;
$$;

REVOKE EXECUTE ON FUNCTION public.aniversario_email_html(text, text) FROM PUBLIC, anon, authenticated;

-- El cuerpo de cada tipo (null: tipo desconocido o enlace no válido).
CREATE FUNCTION public.email_tanda_html(p_tipo text, p_html text, p_enlace text) RETURNS text
    LANGUAGE sql IMMUTABLE
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select case p_tipo
    when 'album' then album_email_html(p_html, p_enlace)
    when 'opinion' then opinion_email_html(p_html, p_enlace)
    when 'aniversario' then aniversario_email_html(p_html, p_enlace)
  end;
$$;

REVOKE EXECUTE ON FUNCTION public.email_tanda_html(text, text, text) FROM PUBLIC, anon, authenticated;

-- ¿Está abierto lo que enseña? El álbum, con el álbum abierto; el de
-- opinión y fotos, con las fotos de la fiesta abiertas (y la encuesta con
-- ellas); el de aniversario, con el álbum (v131.2: sus fotos salen con
-- él). En plpgsql: fotos_fiesta_abiertas está más abajo.
CREATE FUNCTION public.email_tanda_abierto(p_tipo text) RETURNS boolean
    LANGUAGE plpgsql STABLE
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  return case p_tipo
    when 'album' then coalesce((select "albumAbierto" from evento limit 1), false)
    when 'opinion' then fotos_fiesta_abiertas()
    when 'aniversario' then coalesce((select "albumAbierto" from evento limit 1), false)
    else false
  end;
end;
$$;

REVOKE EXECUTE ON FUNCTION public.email_tanda_abierto(text) FROM PUBLIC, anon, authenticated;

-- El remitente de los emails en tandas (v124.2, él): cada uno el suyo, con
-- el nombre del evento delante, en el dominio del de la invitación (el que
-- está verificado en Resend). Con el de pruebas de Resend (resend.dev) solo
-- vale esa dirección, y se deja tal cual.
CREATE FUNCTION public.email_tanda_remitente(p_tipo text) RETURNS text
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_base text := (select "emailRemitenteFamilia" from config_secretos limit 1);
  v_dominio text := split_part(substring(v_base from '[^<>[:space:]]+@[^<>[:space:]]+'), '@', 2);
  -- Sin el punto final, como nombreDelEvento en la app (v124.3).
  v_nombre text := trim(regexp_replace(trim(regexp_replace(coalesce((select "nombre" from evento limit 1), ''), '[",<>;:@()]', '', 'g')), '\.+$', ''));
  v_direccion text;
begin
  v_direccion := case p_tipo when 'opinion' then 'tu-opinion' when 'album' then 'tu-album' when 'aniversario' then 'tu-aniversario' end;
  if v_direccion is null or coalesce(v_dominio, '') in ('', 'resend.dev') then
    return v_base;
  end if;
  v_direccion := v_direccion || '@' || v_dominio;
  return case when v_nombre = '' then v_direccion else v_nombre || ' <' || v_direccion || '>' end;
end;
$$;

REVOKE EXECUTE ON FUNCTION public.email_tanda_remitente(text) FROM PUBLIC, anon, authenticated;

-- Uno, a una persona, ahora. Devuelve si salió hacia Resend.
CREATE FUNCTION public.anfitrion_enviar_email_tanda(p_token uuid, p_tipo text, p_email text, p_enlace text, p_asunto text, p_html text) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if p_token is distinct from (select "token" from anfitrion_secreto limit 1) then
    return false;
  end if;
  if not email_tanda_abierto(p_tipo) or email_tanda_html(p_tipo, p_html, p_enlace) is null then
    return false;
  end if;
  perform enviar_email(
    p_email, p_asunto, email_tanda_html(p_tipo, p_html, p_enlace),
    null, null,
    email_tanda_remitente(p_tipo),
    p_tipo
  );
  return true;
end;
$$;

REVOKE EXECUTE ON FUNCTION public.anfitrion_enviar_email_tanda(uuid, text, text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.anfitrion_enviar_email_tanda(uuid, text, text, text, text, text) TO authenticated;

-- La vista previa (v124.1, él: «en la app todo tiene vista previa»): el
-- cuerpo tal cual sale, para que la app no lleve una segunda copia de las
-- estrellas y los botones. La app le pasa un enlace de muestra. Solo él.
CREATE FUNCTION public.anfitrion_ver_email_tanda(p_token uuid, p_tipo text, p_html text, p_enlace text) RETURNS text
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if p_token is distinct from (select "token" from anfitrion_secreto limit 1) then
    return null;
  end if;
  return email_tanda_html(p_tipo, p_html, p_enlace);
end;
$$;

REVOKE EXECUTE ON FUNCTION public.anfitrion_ver_email_tanda(uuid, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.anfitrion_ver_email_tanda(uuid, text, text, text) TO authenticated;

-- Deja en la lista de espera las tandas que no salen hoy (v111.2).
-- p_tandas: [{email, enlace, tanda}], tanda 1 = mañana. Sustituye a lo que
-- quedaba sin salir de ese tipo: al pulsar «Enviar» la app vuelve a
-- repartir a todos los que faltan. Devuelve cuántos quedan programados
-- (null: token malo).
CREATE FUNCTION public.anfitrion_programar_emails(p_token uuid, p_tipo text, p_tandas jsonb, p_asunto text, p_html text) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_hoy date := (now() at time zone 'Atlantic/Canary')::date;
  v_n integer;
begin
  if p_token is distinct from (select "token" from anfitrion_secreto limit 1) then
    return null;
  end if;
  delete from album_cola c where c."enviadoEn" is null and c."tipo" = p_tipo;
  insert into album_cola ("tipo", "email", "asunto", "html", "tanda", "enviarDesde")
  select p_tipo, f->>'email', p_asunto, email_tanda_html(p_tipo, p_html, f->>'enlace'),
         greatest(1, (f->>'tanda')::integer),
         ((v_hoy + greatest(1, (f->>'tanda')::integer)) + time '10:00') at time zone 'Atlantic/Canary'
    from jsonb_array_elements(coalesce(p_tandas, '[]'::jsonb)) f
   where coalesce(trim(f->>'email'), '') <> ''
     and email_tanda_html(p_tipo, p_html, f->>'enlace') is not null;
  get diagnostics v_n = row_count;
  return v_n;
end;
$$;

REVOKE EXECUTE ON FUNCTION public.anfitrion_programar_emails(uuid, text, jsonb, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.anfitrion_programar_emails(uuid, text, jsonb, text, text) TO authenticated;

-- Los que esperan su tanda, de un tipo: [{email, enviarDesde}], para que
-- la fila diga cuántos y cuándo, y no se manden dos veces.
CREATE FUNCTION public.anfitrion_ver_cola_emails(p_token uuid, p_tipo text) RETURNS jsonb
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if p_token is distinct from (select "token" from anfitrion_secreto limit 1) then
    return null;
  end if;
  return coalesce(
    (select jsonb_agg(jsonb_build_object('email', c."email", 'enviarDesde', c."enviarDesde") order by c."enviarDesde", c."email")
       from album_cola c where c."enviadoEn" is null and c."tipo" = p_tipo),
    '[]'::jsonb);
end;
$$;

REVOKE EXECUTE ON FUNCTION public.anfitrion_ver_cola_emails(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.anfitrion_ver_cola_emails(uuid, text) TO authenticated;

-- La llama el reloj (pg_cron) cada 5 minutos (v111.2): de cada tipo, si ya
-- es la hora de su tanda siguiente, la manda POCO A POCO, 8 cada vez
-- (v127.2): pg_net los suelta todos juntos al acabar y Resend solo acepta 10
-- por segundo; una tanda de 49 perdió unos 40. Una tanda al día de cada tipo
-- como mucho (si hoy ya salió otro de ese tipo, espera a mañana; la que ya
-- empezó, sigue), solo con lo suyo abierto, nunca en Modo Pruebas (irían
-- todos a él) y sin pasar de los 100 del día. Devuelve cuántos ha mandado.
CREATE FUNCTION public.emails_enviar_cola() RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  c_de_una_vez constant integer := 8;
  v_hoy date := (now() at time zone 'Atlantic/Canary')::date;
  v_tipo text;
  v_tanda integer;
  v_n integer := 0;
  r record;
begin
  if modo_pruebas_activo() then
    return 0;
  end if;
  foreach v_tipo in array array['album', 'opinion', 'aniversario'] loop
    continue when not email_tanda_abierto(v_tipo);
    v_tanda := (select min(c."tanda") from album_cola c
                 where c."tipo" = v_tipo and c."enviadoEn" is null and c."enviarDesde" <= now());
    continue when v_tanda is null;
    continue when not exists (select 1 from album_cola c
                               where c."tipo" = v_tipo and c."tanda" = v_tanda and (c."enviadoEn" at time zone 'Atlantic/Canary')::date = v_hoy)
      and exists (select 1 from avisos_enviados a
                   where a."tipo" = v_tipo and (a."creadoEn" at time zone 'Atlantic/Canary')::date = v_hoy);
    continue when (select count(*) from avisos_enviados a where (a."creadoEn" at time zone 'UTC')::date = (now() at time zone 'UTC')::date)
       + (select count(*) from album_cola c where c."tipo" = v_tipo and c."enviadoEn" is null and c."tanda" = v_tanda) > 100;
    for r in select c.* from album_cola c
              where c."tipo" = v_tipo and c."enviadoEn" is null and c."tanda" = v_tanda
              order by c."email" limit c_de_una_vez - v_n loop
      update album_cola c set "enviadoEn" = now() where c."id" = r."id";
      perform enviar_email(
        r."email", r."asunto", r."html", null, null,
        email_tanda_remitente(v_tipo),
        v_tipo
      );
      v_n := v_n + 1;
    end loop;
  end loop;
  return v_n;
end;
$$;

REVOKE EXECUTE ON FUNCTION public.emails_enviar_cola() FROM PUBLIC, anon, authenticated;

-- Envía a un colaborador el enlace para crear su cuenta de acceso.
CREATE FUNCTION public.anfitrion_enviar_invitacion_login(p_token uuid, p_colaborador_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_email text;
  v_nombre text;
  v_enlace text;
begin
  if p_token is distinct from (select "token" from anfitrion_secreto limit 1) then
    return;
  end if;

  select "email", "nombre" into v_email, v_nombre from colaboradores where "id" = p_colaborador_id;
  if v_email is null or trim(v_email) = '' then
    return;
  end if;

  v_enlace := coalesce((select "urlPublica" from evento limit 1), '')
    || '?crear=' || replace(v_email, '+', '%2B');

  perform enviar_email(
    v_email,
    'Tu acceso para colaborar',
    'Hola ' || coalesce(nullif(v_nombre, ''), '') || ',<br><br>' ||
    'Ya puedes crear tu cuenta para gestionar tus invitados asignados. ' ||
    'Pulsa el botón y elige tu contraseña:' ||
    '<div style="margin-top:18px;"><a href="' || v_enlace ||
    '" style="display:inline-block;background:#1F3A2E;color:#EFE9DE;' ||
    'padding:10px 22px;border-radius:6px;text-decoration:none;' ||
    'font-weight:600;font-family:sans-serif;">Crear mi cuenta</a></div>' ||
    -- ⚠️ El aviso del spam va AQUÍ, antes de que empiece, no solo en la
    -- pantalla de después: el usuario contó (2026-09-23) que a sus
    -- colaboradores el primer correo les cae siempre en spam y se quedan
    -- atascados sin saber por qué.
    '<div style="margin-top:20px;padding:12px 14px;border-radius:6px;' ||
    'background:#FBEAEC;border:1px solid #8C2F39;color:#8C2F39;' ||
    'font-family:sans-serif;font-size:14px;line-height:1.5;">' ||
    '<b>Después de crear la cuenta te llegará otro correo para confirmarla.</b><br>' ||
    'Ese suele caer en la carpeta de spam. Búscalo ahí y márcalo como ' ||
    '&laquo;No es spam&raquo;: así los siguientes te llegarán bien.</div>' ||
    '<br><small>Si el botón no funciona, copia este enlace: ' || v_enlace || '</small>'
  );
end;
$$;

-- Quién de los colaboradores tiene ya su cuenta, y cuándo entró por última
-- vez (v58.7, Progreso de recopilación). auth.users no se lee desde el
-- navegador: solo el anfitrión, por aquí. Únicamente esos dos datos.
CREATE FUNCTION public.anfitrion_estado_cuentas(p_token uuid) RETURNS TABLE("colaboradorId" uuid, "tieneCuenta" boolean, "ultimaEntrada" timestamp with time zone)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if p_token is distinct from (select "token" from anfitrion_secreto limit 1) then
    return;
  end if;

  -- El anfitrión que también es colaborador lleva su llave en su ficha
  -- como cualquiera desde v58.8 (mi_rol): aquí no hace falta nada aparte.
  -- La última entrada es la última vez que USÓ la app, no la última vez que
  -- escribió la contraseña (v58.9): la sesión se queda abierta días, y
  -- last_sign_in_at a secas decía "hace 50 d" de quien entra a diario. Su
  -- sesión se renueva sola al abrir la app y cada hora mientras está
  -- abierta Y A LA VISTA (supabase-js para con la pestaña oculta): esa
  -- renovación es la huella de uso. La guarda Supabase en
  -- sessions.refreshed_at, en UTC y sin zona (v59, comprobado en su código:
  -- tokens/service.go); las otras dos quedan de respaldo.
  return query
  select c."id", u.id is not null,
    greatest(
      u.last_sign_in_at,
      (select max(s.refreshed_at) from auth.sessions s where s.user_id = u.id) at time zone 'UTC',
      (select max(s.updated_at) from auth.sessions s where s.user_id = u.id),
      (select max(rt.updated_at) from auth.refresh_tokens rt where rt.user_id = u.id::text)
    )
  from colaboradores c
  left join auth.users u on u.id = c."authUserId";
end;
$$;
REVOKE EXECUTE ON FUNCTION public.anfitrion_estado_cuentas(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.anfitrion_estado_cuentas(uuid) TO authenticated;

-- Las sesiones abiertas de QUIEN PREGUNTA, y solo las suyas (v130, Mi cuenta
-- → «Sesiones»): cómo se presentó el navegador, el último uso y cuál es
-- esta. Cerrar todas las demás lo hace Supabase (signOut, «others»).
-- refreshed_at, en UTC y sin zona: ver anfitrion_estado_cuentas.
CREATE FUNCTION public.mis_sesiones() RETURNS TABLE("id" uuid, "agente" text, "ultimoUso" timestamp with time zone, "esta" boolean)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select s.id, s.user_agent, greatest(s.created_at, s.refreshed_at at time zone 'UTC'),
    coalesce(s.id::text = auth.jwt() ->> 'session_id', false)
  from auth.sessions s
  where s.user_id = auth.uid()
    and (s.not_after is null or s.not_after > now())
  order by 4 desc, 3 desc;
$$;
REVOKE EXECUTE ON FUNCTION public.mis_sesiones() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mis_sesiones() TO authenticated;

-- Cerrar UNA de las suyas, la elegida con su X (v130.1). Nunca la de otro
-- ni la que está usando; su llave de renovar se borra con ella (cascade).
CREATE FUNCTION public.cerrar_mi_sesion(p_id uuid) RETURNS void
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  delete from auth.sessions s
  where s.id = p_id
    and s.user_id = auth.uid()
    and s.id::text is distinct from auth.jwt() ->> 'session_id';
$$;
REVOKE EXECUTE ON FUNCTION public.cerrar_mi_sesion(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cerrar_mi_sesion(uuid) TO authenticated;

-- Guarda la lista de colaboradores y sus permisos.
-- ⚠️ Norma 12: p_filas son solo los cambiados; p_ids, los que deben quedar.
CREATE FUNCTION public.anfitrion_guardar_colaboradores(p_token uuid, p_filas jsonb, p_ids uuid[]) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  r record;
  resumen text;
begin
  if p_token is distinct from (select "token" from anfitrion_secreto limit 1) then
    return;
  end if;

  -- Aviso de "ponerse al día": si un colaborador pasa de no tener email a
  -- tenerlo, le mandamos ya mismo la lista de invitados que tuviera
  -- asignados de antes (por si se le asignaron sin que aún tuviera email).
  for r in
    select
      (f->>'id')::uuid as colaborador_id,
      nullif(f->>'email','') as nuevo_email,
      c."email" as anterior_email
    from jsonb_array_elements(p_filas) as f
    left join colaboradores c on c."id" = (f->>'id')::uuid
  loop
    if r.nuevo_email is not null and coalesce(r.anterior_email, '') = '' then
      select string_agg(
        '<li>' || coalesce(i."nombre", '') || ' ' || coalesce(i."apellido", '') || '</li>',
        '' order by i."apellido", i."nombre"
      )
      into resumen
      from invitados i
      where i."colaboradorId" = r.colaborador_id;

      if resumen is not null then
        perform enviar_email(
          r.nuevo_email,
          'Tus invitados asignados',
          'Hola,<br><br>Ya tienes registrado tu email. Estos son los invitados que ya tenías asignados:' ||
            '<ul>' || resumen || '</ul>' ||
            case
              when coalesce((select "urlPublica" from evento limit 1), '') = '' then ''
              else
                '<div style="margin-top:18px;"><a href="' ||
                -- Sin '?rol=': ese enlace-token se retiró en agosto de 2026 y
                -- llevaba a la pantalla de "no tienes acceso". Se coló aquí
                -- hasta el 2026-09-23.
                (select "urlPublica" from evento limit 1) ||
                '" style="display:inline-block;background:#1F3A2E;color:#EFE9DE;' ||
                'padding:10px 22px;border-radius:6px;text-decoration:none;' ||
                'font-weight:600;font-family:sans-serif;">Abrir formulario</a></div>'
            end ||
            '<small>Aviso automático de la app de invitados del evento.</small>'
        );
      end if;
    end if;
  end loop;

  insert into colaboradores ("id", "nombre", "invitadoId", "email", "permisos")
  select
    (f->>'id')::uuid, f->>'nombre', nullif(f->>'invitadoId','')::uuid,
    coalesce(f->>'email', ''),
    coalesce(f->'permisos', '[]'::jsonb)
  from jsonb_array_elements(p_filas) as f
  on conflict ("id") do update
    set "nombre" = excluded."nombre",
        "invitadoId" = excluded."invitadoId",
        "email" = excluded."email",
        "permisos" = excluded."permisos";

  if p_ids is not null then
    -- Al eliminar un colaborador se borra también su cuenta de acceso (él,
    -- v53.5): eliminar_colaboradores, con sus dos seguros.
    perform eliminar_colaboradores(array(
      select c."id" from colaboradores c where not (c."id" = any(p_ids))
    ));
  end if;
end;
$$;

-- Guarda la lista de gastos.
-- ⚠️ Norma 12: p_filas son solo los cambiados; p_ids, los que deben quedar.
CREATE FUNCTION public.anfitrion_guardar_gastos(p_token uuid, p_filas jsonb, p_ids uuid[]) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if p_token <> (select "token" from anfitrion_secreto limit 1) then
    return;
  end if;

  -- `creadoEn` solo al apuntarlo: corregir un gasto no lo sube arriba.
  insert into gastos ("id", "concepto", "categoria", "importe", "pagado", "fecha", "creadoEn")
  select
    (f->>'id')::uuid,
    coalesce(f->>'concepto', ''),
    coalesce(f->>'categoria', ''),
    coalesce(f->>'importe', ''),
    coalesce((f->>'pagado')::boolean, false),
    nullif(f->>'fecha', '')::date,
    coalesce((f->>'creadoEn')::timestamptz, now())
  from jsonb_array_elements(p_filas) as f
  on conflict ("id") do update
    set "concepto" = excluded."concepto",
        "categoria" = excluded."categoria",
        "importe" = excluded."importe",
        "pagado" = excluded."pagado",
        "fecha" = excluded."fecha";

  if p_ids is not null then
    delete from gastos g where not (g."id" = any(p_ids));
  end if;
end;
$$;

-- Guarda la lista de invitados. Es la función más usada de toda la app.
-- ⚠️ p_filas son SOLO las filas cambiadas, no la lista entera
-- (2026-09-23). Mandarla entera hacía que el anfitrión pisara sin
-- enterarse lo que un colaborador acabara de rellenar: su pantalla podía
-- llevar hasta un minuto abierta y guardaba su copia vieja de TODOS. El
-- borrado necesita aparte la lista completa de ids (p_ids), que es como
-- se sabe a quién se ha quitado.
CREATE FUNCTION public.anfitrion_guardar_invitados(p_token uuid, p_filas jsonb, p_ids uuid[]) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if p_token is distinct from (select "token" from anfitrion_secreto limit 1) then
    return;
  end if;

  insert into invitados (
    "id","nombre","apellido","zona","confirmado","colaboradorId",
    "grupoFamiliar","mesa","anioNacimiento","anioBoda","email",
    "cancion","alergias","observaciones","pagado","rolesTrabajo",
    "excluidoTablon","rolFamiliar","presente","excepcionesRevision","sinCancion","sinEmail",
    "conservarDatos","noAsiste","pagoPendienteHasta","plazosPago","telefono","avisoPagoEn",
    "invitaEvento","enlaceTablonEn","sinSitioPropio","bajaUltimaHora"
  )
  select
    (f->>'id')::uuid, f->>'nombre', f->>'apellido', f->>'zona',
    coalesce((f->>'confirmado')::boolean, false),
    nullif(f->>'colaboradorId','')::uuid,
    f->>'grupoFamiliar', nullif(f->>'mesa','')::integer,
    f->>'anioNacimiento', f->>'anioBoda', f->>'email', f->>'cancion',
    f->>'alergias', f->>'observaciones',
    coalesce((f->>'pagado')::boolean, false),
    coalesce(f->'rolesTrabajo', '[]'::jsonb),
    coalesce((f->>'excluidoTablon')::boolean, false),
    coalesce(f->>'rolFamiliar', ''),
    coalesce((f->>'presente')::boolean, false),
    coalesce(f->'excepcionesRevision', '[]'::jsonb),
    coalesce((f->>'sinCancion')::boolean, false),
    coalesce((f->>'sinEmail')::boolean, false),
    coalesce((f->>'conservarDatos')::boolean, false),
    coalesce((f->>'noAsiste')::boolean, false),
    nullif(f->>'pagoPendienteHasta', '')::date,
    coalesce((f->>'plazosPago')::integer, 0),
    f->>'telefono',
    nullif(f->>'avisoPagoEn', '')::timestamptz,
    (f->>'invitaEvento')::boolean,
    nullif(f->>'enlaceTablonEn', '')::timestamptz,
    (f->>'sinSitioPropio')::boolean,
    (f->>'bajaUltimaHora')::boolean
  from jsonb_array_elements(p_filas) as f
  on conflict ("id") do update set
    "nombre"=excluded."nombre", "apellido"=excluded."apellido",
    "zona"=excluded."zona", "confirmado"=excluded."confirmado",
    "colaboradorId"=excluded."colaboradorId", "grupoFamiliar"=excluded."grupoFamiliar",
    "mesa"=excluded."mesa", "anioNacimiento"=excluded."anioNacimiento",
    "anioBoda"=excluded."anioBoda", "email"=excluded."email",
    "cancion"=excluded."cancion", "alergias"=excluded."alergias",
    "observaciones"=excluded."observaciones", "pagado"=excluded."pagado",
    "rolesTrabajo"=excluded."rolesTrabajo", "excluidoTablon"=excluded."excluidoTablon",
    "rolFamiliar"=excluded."rolFamiliar", "presente"=excluded."presente",
    "excepcionesRevision"=excluded."excepcionesRevision",
    "sinCancion"=excluded."sinCancion",
    "sinEmail"=excluded."sinEmail",
    "conservarDatos"=excluded."conservarDatos",
    "noAsiste"=excluded."noAsiste",
    "pagoPendienteHasta"=excluded."pagoPendienteHasta",
    "plazosPago"=excluded."plazosPago",
    -- Una fila sin teléfono (de una pantalla abierta antes de la v78) no
    -- borra el que ya hay.
    "telefono"=coalesce(excluded."telefono", invitados."telefono"),
    -- Igual el «Avisado» del aviso de pago (v89.1): una pantalla abierta
    -- antes no lo conoce, y su guardado no puede borrarlo.
    "avisoPagoEn"=coalesce(excluded."avisoPagoEn", invitados."avisoPagoEn"),
    -- Y «Lo invita el evento» (v103): una pantalla de antes no lo conoce.
    "invitaEvento"=coalesce(excluded."invitaEvento", invitados."invitaEvento"),
    -- Y el «Recordatorio del tablón» (v105), igual que el aviso de pago.
    "enlaceTablonEn"=coalesce(excluded."enlaceTablonEn", invitados."enlaceTablonEn"),
    -- Y «Sin sitio propio» (v110.9): una pantalla de antes no lo conoce.
    "sinSitioPropio"=coalesce(excluded."sinSitioPropio", invitados."sinSitioPropio"),
    -- Y la «Baja de última hora» (v123): una pantalla de antes no la conoce.
    "bajaUltimaHora"=coalesce(excluded."bajaUltimaHora", invitados."bajaUltimaHora");

  -- Solo se borra si de verdad llega la lista de quién debe quedar: un
  -- p_ids nulo por error no puede vaciar la tabla.
  if p_ids is not null then
    -- Un invitado que es colaborador se elimina del todo desde la Lista (él,
    -- v53.8): también como colaborador, con su cuenta. Sus invitados quedan
    -- pendientes de colaborador. En el mismo guardado: todo o nada.
    perform eliminar_colaboradores(array(
      select c."id" from colaboradores c
      where c."invitadoId" is not null and not (c."invitadoId" = any(p_ids))
    ));
    delete from invitados g where not (g."id" = any(p_ids));
  end if;
end;
$$;

-- Guarda las mesas y su posición en el plano.
-- ⚠️ Norma 12: p_filas son solo las cambiadas; p_numeros, las que deben quedar.
CREATE FUNCTION public.anfitrion_guardar_mesas(p_token uuid, p_filas jsonb, p_numeros integer[]) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if p_token is distinct from (select "token" from anfitrion_secreto limit 1) then
    raise exception 'Token no válido';
  end if;

  if p_numeros is not null then
    delete from mesas where not ("numero" = any(p_numeros));
  end if;

  insert into mesas ("numero", "capacidad", "posX", "posY", "bloqueada", "turnoSentar")
  select (v->>'numero')::int,
         coalesce((v->>'capacidad')::int, 10),
         (v->>'posX')::numeric,
         (v->>'posY')::numeric,
         coalesce((v->>'bloqueada')::boolean, false),
         (v->>'turnoSentar')::int
  from jsonb_array_elements(coalesce(p_filas, '[]'::jsonb)) v
  on conflict ("numero") do update set
    "capacidad"   = excluded."capacidad",
    "posX"        = excluded."posX",
    "posY"        = excluded."posY",
    "bloqueada"   = excluded."bloqueada",
    "turnoSentar" = excluded."turnoSentar";
end;
$$;

-- Guarda las novedades del tablón.
-- ⚠️ Norma 12: p_filas son SOLO las novedades cambiadas. El borrado usa
-- p_ids, la lista completa de las que deben quedar.
CREATE FUNCTION public.anfitrion_guardar_novedades(p_token uuid, p_filas jsonb, p_ids uuid[]) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if p_token is distinct from (select "token" from anfitrion_secreto limit 1) then
    return;
  end if;

  insert into novedades ("id", "titulo", "cuerpo", "publicada", "creadaEn", "esNovedad", "imagen")
  select
    (f->>'id')::uuid, coalesce(f->>'titulo', ''), coalesce(f->>'cuerpo', ''),
    coalesce((f->>'publicada')::boolean, true),
    coalesce((f->>'creadaEn')::timestamptz, now()),
    coalesce((f->>'esNovedad')::boolean, false),
    nullif(f->>'imagen', '')
  from jsonb_array_elements(p_filas) as f
  on conflict ("id") do update
    set "titulo" = excluded."titulo",
        "cuerpo" = excluded."cuerpo",
        "publicada" = excluded."publicada",
        "esNovedad" = excluded."esNovedad",
        "imagen" = excluded."imagen";

  if p_ids is not null then
    delete from novedades n where not (n."id" = any(p_ids));
  end if;
end;
$$;

-- Guarda la pregunta de control del tablón y su respuesta.
CREATE FUNCTION public.anfitrion_guardar_pregunta_tablon(p_token uuid, p_pregunta text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if p_token is distinct from (select "token" from anfitrion_secreto limit 1) then
    return;
  end if;
  update tablon_secreto set "pregunta" = p_pregunta where true;
end;
$$;

-- Lista los intentos raros de entrar al tablón.
CREATE FUNCTION public.anfitrion_listar_accesos_tablon_sospechosos(p_token uuid) RETURNS TABLE("nombreNormalizado" text, "numDispositivos" bigint, "ultimoAcceso" timestamp with time zone)
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select ta."nombreNormalizado", count(*), max(ta."actualizadoEn")
  from tablon_accesos ta
  where p_token = (select "token" from anfitrion_secreto limit 1)
  group by ta."nombreNormalizado"
  having count(*) > 1
  order by max(ta."actualizadoEn") desc;
$$;

-- Quién ha entrado al tablón (él, v75.2: el circulito de la Lista). La
-- última entrada de cada invitado, reconocido como en la puerta (apellido
-- y nombre, sin el año, que no se guarda). Solo desde que la puerta pide el
-- año (v70): «solo me interesan los que han entrado desde el último
-- cambio». La fecha sale del día en que se subió ese SQL, no escrita a mano.
CREATE FUNCTION public.anfitrion_entradas_tablon(p_token uuid) RETURNS TABLE("invitadoId" uuid, "ultimaEntrada" timestamp with time zone)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'extensions', 'pg_temp'
    AS $$
  select i."id", max(ta."actualizadoEn")
  from invitados i
  join tablon_accesos ta
    on ta."nombreNormalizado" = normalizar_nombre_tablon(coalesce(i."apellido", '') || ' ' || coalesce(i."nombre", ''))
  where p_token = (select "token" from anfitrion_secreto limit 1)
    and ta."actualizadoEn" >= (select "aplicadaEn" from migraciones_aplicadas where "nombre" = 'v70-tablon-anio')
  group by i."id";
$$;

SET default_tablespace = '';

SET default_table_access_method = heap;

-- Lista los emails enviados y si salieron bien: TODAS las invitaciones
-- (v110.7: Invitaciones mira la última a cada email de cada familia; con
-- solo los 200 últimos, las antiguas se quedaban fuera al reenviar) y los
-- 200 últimos de lo demás.
CREATE FUNCTION public.anfitrion_listar_avisos_enviados(p_token uuid) RETURNS SETOF public.avisos_enviados
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select a.* from avisos_enviados a
  where p_token = (select "token" from anfitrion_secreto limit 1)
    and (a.tipo in ('invitacion', 'album', 'opinion', 'aniversario')
         or a.id in (select o.id from avisos_enviados o where o.tipo not in ('invitacion', 'album', 'opinion', 'aniversario') order by o."creadoEn" desc limit 200))
  order by a."creadoEn" desc;
$$;

-- Lista los colaboradores.
CREATE FUNCTION public.anfitrion_listar_colaboradores(p_token uuid) RETURNS SETOF public.colaboradores
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select c.* from colaboradores c
  where p_token = (select "token" from anfitrion_secreto limit 1)
  order by c."nombre";
$$;

-- Lista los gastos.
CREATE FUNCTION public.anfitrion_listar_gastos(p_token uuid) RETURNS SETOF public.gastos
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select * from gastos
  where p_token = (select "token" from anfitrion_secreto limit 1)
  order by "creadoEn" desc nulls last, "categoria", "concepto";
$$;

-- Lista las versiones anteriores de un texto, para deshacer.
CREATE FUNCTION public.anfitrion_listar_historial_texto(p_token uuid, p_origen text, p_ref_id uuid, p_campo text) RETURNS SETOF public.historial_texto
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select h.* from historial_texto h
  where p_token = (select "token" from anfitrion_secreto limit 1)
    and h."origen" = p_origen
    and coalesce(h."refId", '00000000-0000-0000-0000-000000000000'::uuid) = coalesce(p_ref_id, '00000000-0000-0000-0000-000000000000'::uuid)
    and h."campo" = p_campo
  order by h."guardadoEn" desc
  limit 10;
$$;

-- Lista los invitados.
CREATE FUNCTION public.anfitrion_listar_invitados(p_token uuid) RETURNS SETOF public.invitados
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select i.* from invitados i
  where p_token = (select "token" from anfitrion_secreto limit 1)
  order by i."apellido", i."nombre";
$$;

-- Lista las novedades.
CREATE FUNCTION public.anfitrion_listar_novedades(p_token uuid) RETURNS SETOF public.novedades
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select n.* from novedades n
  where p_token = (select "token" from anfitrion_secreto limit 1)
  order by n."creadaEn" desc;
$$;

-- Lee la pregunta de control del tablón.
CREATE FUNCTION public.anfitrion_obtener_pregunta_tablon(p_token uuid) RETURNS text
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select "pregunta" from tablon_secreto
  where p_token = (select "token" from anfitrion_secreto limit 1);
$$;

-- Lee la llave del tablón (la del enlace que se manda por WhatsApp).
CREATE FUNCTION public.anfitrion_obtener_token_tablon(p_token uuid) RETURNS uuid
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select case
    when p_token = (select "token" from anfitrion_secreto limit 1)
    then (select "token" from tablon_secreto limit 1)
    else null
  end;
$$;

-- Envía un correo de prueba para comprobar que la dirección funciona.
CREATE FUNCTION public.anfitrion_probar_email_colaborador(p_token uuid, p_colaborador_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if p_token is distinct from (select "token" from anfitrion_secreto limit 1) then
    return;
  end if;

  perform enviar_email(
    (select "email" from colaboradores where "id" = p_colaborador_id),
    'Email de prueba',
    'Hola,<br><br>Esto es un email de prueba para confirmar que esta dirección está bien escrita ' ||
    'y te llegan los avisos de la app de invitados del evento.<br><br>' ||
    'Si has recibido esto, todo funciona correctamente — no hace falta que respondas.'
  );
end;
$$;

-- Vuelve a enviar el acuse de recibo a un colaborador.
CREATE FUNCTION public.anfitrion_reenviar_acuse_colaborador(p_token uuid, p_email text, p_asunto text, p_html text, p_adjunto_nombre text, p_adjunto_base64 text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if p_token is distinct from (select "token" from anfitrion_secreto limit 1) then
    return;
  end if;

  perform enviar_email(p_email, p_asunto, p_html, p_adjunto_nombre, p_adjunto_base64, null, 'asignados');
end;
$$;

-- Marca todos los avisos como no enviados.
CREATE FUNCTION public.anfitrion_resetear_avisos(p_token uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if p_token <> (select "token" from anfitrion_secreto limit 1) then
    return;
  end if;
  delete from avisos_enviados where true;
  -- Sin «avisado», vuelven a ser nuevos (el trigger recalcula avisoPendiente).
  update invitados set "avisadoA" = null where "colaboradorId" is not null;
end;
$$;

-- Quita asignaciones o campos de unos invitados concretos. Nunca borra invitados.
CREATE FUNCTION public.anfitrion_resetear_por_invitados(p_token uuid, p_invitado_ids uuid[], p_categoria text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if p_token <> (select "token" from anfitrion_secreto limit 1) then
    return;
  end if;

  if p_categoria = 'datos' then
    update invitados set
      "anioNacimiento" = '', "anioBoda" = '', "email" = '',
      "cancion" = '', "alergias" = '', "observaciones" = '',
      -- Vuelve a ser «nuevo» para su colaborador: así una prueba se repite
      -- sin reasignar (v73.5; antes lo hacía cualquier cambio de la ficha).
      "avisadoA" = null
    where "id" = any(p_invitado_ids);
  elsif p_categoria = 'pago' then
    update invitados set "pagado" = false, "avisadoA" = null, "avisoPagoEn" = null
    where "id" = any(p_invitado_ids);
  elsif p_categoria = 'mesa' then
    update invitados set "mesa" = null, "avisadoA" = null
    where "id" = any(p_invitado_ids);
  elsif p_categoria = 'asignacion' then
    update invitados set "colaboradorId" = null
    where "id" = any(p_invitado_ids);
  elsif p_categoria = 'foto' then
    delete from fotos_familiares where "grupoFamiliar" in (
      select distinct coalesce(nullif("grupoFamiliar", ''), "apellido")
      from invitados where "id" = any(p_invitado_ids)
    );
  elsif p_categoria = 'invitacion' then
    update orden_familias set "invitacionEnviada" = false, "invitacionEnviadaEn" = null
    where "grupoFamiliar" in (
      select distinct coalesce(nullif("grupoFamiliar", ''), "apellido")
      from invitados where "id" = any(p_invitado_ids)
    );
  end if;
end;
$$;


-- ------------------------------------------------------------
-- Los colaboradores
-- ------------------------------------------------------------

-- El colaborador da por terminada su recogida de datos.
CREATE FUNCTION public.colaborador_confirmar_datos_completos(p_colaborador_id uuid) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  total integer;
  completos integer;
begin
  if not colaborador_puede_actuar(p_colaborador_id) then
    return false;
  end if;

  total := (select count(*) from invitados where "colaboradorId" = p_colaborador_id and "confirmado" = true);
  completos := (
    select count(*) from invitados
    where "colaboradorId" = p_colaborador_id and "confirmado" = true
      and coalesce("anioNacimiento", '') <> '' and coalesce("alergias", '') <> ''
  );

  if total > 0 and total = completos then
    perform enviar_email(
      (select "emailAnfitrion" from evento limit 1),
      'Datos completados',
      replace(
        con_saltos_de_linea((select "plantillaDatosCompletados" from evento limit 1)),
        '{colaborador}', coalesce((select "nombre" from colaboradores where "id" = p_colaborador_id), '')
      ) || '<br><br><small>Aviso automático de la app de invitados del evento.</small>',
      p_tipo := 'datos'
    );
    perform avisar_anfitrion('pasos', 'Paso hecho', 'Datos de todos sus invitados, completos');
    return true;
  end if;
  return false;
end;
$$;

-- El colaborador da por terminados sus cobros.
CREATE FUNCTION public.colaborador_confirmar_pagos_completos(p_colaborador_id uuid) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  total integer;
  pagados integer;
begin
  if not colaborador_puede_actuar(p_colaborador_id) then
    return false;
  end if;

  total := (select count(*) from invitados where "colaboradorId" = p_colaborador_id and "confirmado" = true);
  pagados := (select count(*) from invitados where "colaboradorId" = p_colaborador_id and "confirmado" = true and "pagado");

  if total > 0 and total = pagados then
    perform enviar_email(
      (select "emailAnfitrion" from evento limit 1),
      'Pagos completos',
      replace(
        con_saltos_de_linea((select "plantillaPagoRegistrado" from evento limit 1)),
        '{colaborador}', coalesce((select "nombre" from colaboradores where "id" = p_colaborador_id), '')
      ) || '<br><br><small>Aviso automático de la app de invitados del evento.</small>',
      p_tipo := 'datos'
    );
    perform avisar_anfitrion('pasos', 'Paso hecho', 'Todos sus invitados han pagado');
    return true;
  end if;
  return false;
end;
$$;

-- Las familias del colaborador SIN ningún email de un adulto (2026-09-19):
-- regla del usuario, al menos un email por familia (el del esposo o la
-- esposa; el suelto, el suyo). Lo calcula la base porque ve a la familia
-- entera, y el colaborador solo a sus invitados (un matrimonio puede
-- llevarlo dos colaboradores). Solo devuelve la clave de la familia, nunca
-- un dato de nadie. ⚠️ La misma regla está en lib/invitados.js
-- (familiasSinEmail): si cambia una, cambiar la otra.
CREATE FUNCTION public.colaborador_familias_sin_email(p_colaborador_id uuid) RETURNS SETOF text
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  with mias as (
    select distinct lower(trim(coalesce(nullif(i."grupoFamiliar", ''), i."apellido", ''))) as familia
    from invitados i
    where i."colaboradorId" = p_colaborador_id
      and i."confirmado"
      and exists (
        select 1 from colaboradores c
        where c."id" = p_colaborador_id and c."authUserId" = auth.uid()
      )
  )
  select m.familia from mias m
  where m.familia <> ''
    and not exists (
      select 1
      from invitados i
      left join colaboradores c on c."invitadoId" = i."id"
      where lower(trim(coalesce(nullif(i."grupoFamiliar", ''), i."apellido", ''))) = m.familia
        and i."rolFamiliar" in ('esposo', 'esposa', 'padre', 'suelto')
        and (coalesce(i."email", '') <> '' or coalesce(c."email", '') <> '')
    );
$$;

REVOKE EXECUTE ON FUNCTION public.colaborador_familias_sin_email(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.colaborador_familias_sin_email(uuid) TO authenticated;

-- El colaborador guarda los datos de uno de sus invitados.
CREATE FUNCTION public.colaborador_guardar_invitado(p_colaborador_id uuid, p_invitado_id uuid, p_cambios jsonb) RETURNS SETOF public.invitados
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if not colaborador_puede_actuar(p_colaborador_id) then
    return;
  end if;

  perform set_config('eventos.recalculo_aviso_activo', 'off', true);
  return query
  update invitados set
    "anioNacimiento" = coalesce(p_cambios->>'anioNacimiento', "anioNacimiento"),
    "anioBoda"       = coalesce(p_cambios->>'anioBoda', "anioBoda"),
    "email"          = coalesce(p_cambios->>'email', "email"),
    "telefono"       = coalesce(p_cambios->>'telefono', "telefono"),
    "cancion"        = coalesce(p_cambios->>'cancion', "cancion"),
    "alergias"       = coalesce(p_cambios->>'alergias', "alergias"),
    "observaciones"  = coalesce(p_cambios->>'observaciones', "observaciones"),
    "sinCancion"     = coalesce((p_cambios->>'sinCancion')::boolean, "sinCancion"),
    "sinEmail"       = coalesce((p_cambios->>'sinEmail')::boolean, "sinEmail"),
    "conservarDatos" = coalesce((p_cambios->>'conservarDatos')::boolean, "conservarDatos")
  -- Pagado, sus datos ya solo los cambia el anfitrión (él, v54): sobre
  -- ellos se han sacado las listas, y la acreditación no los abre.
  where "id" = p_invitado_id and "colaboradorId" = p_colaborador_id
    and not coalesce("pagado", false)
  returning *;
end;
$$;

-- El colaborador cambia las canciones de uno de sus invitados (él, v82.8),
-- también si ya ha pagado: es lo único que sigue abierto tras el pago. Solo
-- toca la canción: sin rozar el pago, ni la invitación caduca ni salta el
-- aviso de «Familia pagada».
CREATE FUNCTION public.colaborador_guardar_canciones(p_colaborador_id uuid, p_invitado_id uuid, p_cancion text) RETURNS SETOF public.invitados
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if not colaborador_puede_actuar(p_colaborador_id) then
    return;
  end if;

  perform set_config('eventos.recalculo_aviso_activo', 'off', true);
  return query
  update invitados set "cancion" = coalesce(p_cancion, '')
  where "id" = p_invitado_id and "colaboradorId" = p_colaborador_id
  returning *;
end;
$$;

REVOKE EXECUTE ON FUNCTION public.colaborador_guardar_canciones(uuid, uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.colaborador_guardar_canciones(uuid, uuid, text) TO authenticated;

-- El colaborador escribe en el tablón de novedades, si tiene permiso.
CREATE FUNCTION public.colaborador_guardar_novedades(p_colaborador_id uuid, p_filas jsonb) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if not colaborador_puede_editar_novedades(p_colaborador_id) then
    return;
  end if;

  update novedades n
  set "titulo" = coalesce(f->>'titulo', n."titulo"),
      "cuerpo" = coalesce(f->>'cuerpo', n."cuerpo"),
      "publicada" = coalesce((f->>'publicada')::boolean, n."publicada")
  from jsonb_array_elements(p_filas) as f
  where n."id" = (f->>'id')::uuid;
end;
$$;

-- El colaborador ve las novedades.
CREATE FUNCTION public.colaborador_listar_novedades(p_colaborador_id uuid) RETURNS SETOF public.novedades
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select n.* from novedades n
  where colaborador_puede_editar_novedades(p_colaborador_id)
  order by n."creadaEn" desc;
$$;

-- El colaborador marca a un invitado como pagado.
CREATE FUNCTION public.colaborador_marcar_pagado(p_colaborador_id uuid, p_invitado_id uuid, p_pagado boolean) RETURNS SETOF public.invitados
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  actualizado invitados;
begin
  if not colaborador_puede_actuar(p_colaborador_id) then
    return;
  end if;

  if p_pagado then
    perform 1 from invitados
    where "id" = p_invitado_id and "colaboradorId" = p_colaborador_id
      and coalesce("anioNacimiento", '') <> '' and coalesce("alergias", '') <> '';
    if not found then
      return;
    end if;
  end if;

  perform set_config('eventos.recalculo_aviso_activo', 'off', true);
  update invitados set "pagado" = p_pagado
  where "id" = p_invitado_id and "colaboradorId" = p_colaborador_id
  returning * into actualizado;

  if not found then
    return;
  end if;

  return next actualizado;
end;
$$;

-- El colaborador marca a un invitado como presente el día de la boda.
CREATE FUNCTION public.colaborador_marcar_presente(p_colaborador_id uuid, p_invitado_id uuid, p_presente boolean) RETURNS SETOF public.invitados
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  actualizado invitados;
begin
  if not colaborador_puede_actuar(p_colaborador_id) then
    return;
  end if;

  if p_presente then
    if not coalesce((select "asistenciaAbierta" from evento limit 1), false) then
      return;
    end if;

    perform 1 from invitados
    where "id" = p_invitado_id and "colaboradorId" = p_colaborador_id
      and coalesce("anioNacimiento", '') <> ''
      and coalesce("alergias", '') <> ''
      and "pagado" = true;
    if not found then
      return;
    end if;
  end if;

  perform set_config('eventos.recalculo_aviso_activo', 'off', true);
  update invitados set "presente" = p_presente
  where "id" = p_invitado_id and "colaboradorId" = p_colaborador_id
  returning * into actualizado;

  if not found then
    return;
  end if;

  return next actualizado;
end;
$$;

-- La familia de un invitado, para la pregunta "¿es para toda la familia?"
-- del pago y la llegada (norma 11). Devuelve los CONFIRMADOS de su misma
-- familia (grupo familiar o, si está vacío, el apellido: lib/invitados.js,
-- claveFamilia), aunque parte la lleve OTRO colaborador (un matrimonio
-- puede tener dos). Solo lo que hace falta para preguntar: nombre, año de
-- nacimiento, zona y si lo invita el evento (el importe: con el regalo, a
-- 0 €, también el DJ desde la v103.2), si tiene los datos obligatorios, y
-- si ya ha pagado o llegado. Nada de alergias ni contacto.
CREATE FUNCTION public.colaborador_familia_de(p_colaborador_id uuid, p_invitado_id uuid)
    RETURNS TABLE(id uuid, nombre text, apellido text, "anioNacimiento" text, "datosCompletos" boolean, pagado boolean, presente boolean, zona text, "invitaEvento" boolean)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_familia text;
begin
  if not colaborador_puede_actuar(p_colaborador_id) then
    return;
  end if;
  select lower(trim(coalesce(nullif(i."grupoFamiliar", ''), i."apellido", ''))) into v_familia
  from invitados i
  where i."id" = p_invitado_id and i."colaboradorId" = p_colaborador_id;
  if coalesce(v_familia, '') = '' then
    return;
  end if;
  return query
    select i."id", i."nombre", i."apellido", i."anioNacimiento",
      (coalesce(i."anioNacimiento", '') <> '' and coalesce(i."alergias", '') <> ''),
      coalesce(i."pagado", false), coalesce(i."presente", false),
      coalesce(i."zona", ''), coalesce(i."invitaEvento", false)
    from invitados i
    where i."confirmado" = true
      and lower(trim(coalesce(nullif(i."grupoFamiliar", ''), i."apellido", ''))) = v_familia;
end;
$$;

-- Marcar el pago o la llegada a TODA la familia de un invitado suyo, de una
-- vez: o todos o ninguno (norma 11). Hace las mismas comprobaciones que
-- colaborador_marcar_pagado / colaborador_marcar_presente, para cada uno:
-- si uno no cumple, no se toca a nadie. Deshacer (p_valor false) no se
-- bloquea nunca: un error hay que poder corregirlo.
CREATE FUNCTION public.colaborador_marcar_familia(p_colaborador_id uuid, p_invitado_id uuid, p_campo text, p_valor boolean)
    RETURNS SETOF public.invitados
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_ids uuid[];
begin
  -- Toda la familia: los mismos que colaborador_marcar_miembros, con todos
  -- dentro (v60). Una sola pieza hace las comprobaciones y marca.
  select array_agg(f.id) into v_ids from colaborador_familia_de(p_colaborador_id, p_invitado_id) f;
  return query select * from colaborador_marcar_miembros(p_colaborador_id, p_invitado_id, v_ids, p_campo, p_valor);
end;
$$;

-- Marcar el pago o la llegada a VARIOS de la familia de un invitado suyo,
-- los elegidos (v60: "No" a «¿pagan todos?» y se elige quién). Aunque
-- alguno lo lleve otro colaborador (norma 11). Las mismas comprobaciones
-- que colaborador_marcar_pagado / colaborador_marcar_presente, para cada
-- uno: si uno no cumple, no se toca a nadie. Deshacer (p_valor false) no
-- se bloquea nunca: un error hay que poder corregirlo.
CREATE FUNCTION public.colaborador_marcar_miembros(p_colaborador_id uuid, p_invitado_id uuid, p_ids uuid[], p_campo text, p_valor boolean)
    RETURNS SETOF public.invitados
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_familia text;
  v_ids uuid[];
begin
  if p_campo not in ('pagado', 'presente') or not colaborador_puede_actuar(p_colaborador_id) then
    return;
  end if;
  select lower(trim(coalesce(nullif(i."grupoFamiliar", ''), i."apellido", ''))) into v_familia
  from invitados i
  where i."id" = p_invitado_id and i."colaboradorId" = p_colaborador_id;
  if coalesce(v_familia, '') = '' then
    return;
  end if;
  -- Solo los de ESA familia: un id de fuera se ignora.
  select array_agg(i."id") into v_ids
  from invitados i
  where i."confirmado" = true
    and lower(trim(coalesce(nullif(i."grupoFamiliar", ''), i."apellido", ''))) = v_familia
    and i."id" = any(coalesce(p_ids, '{}'));
  if v_ids is null then
    return;
  end if;

  if p_valor then
    if p_campo = 'presente' and not coalesce((select "asistenciaAbierta" from evento limit 1), false) then
      return;
    end if;
    perform 1 from invitados i
    where i."id" = any(v_ids)
      and (coalesce(i."anioNacimiento", '') = '' or coalesce(i."alergias", '') = ''
           or (p_campo = 'presente' and coalesce(i."pagado", false) = false));
    if found then
      return;
    end if;
  end if;

  perform set_config('eventos.recalculo_aviso_activo', 'off', true);
  if p_campo = 'pagado' then
    return query update invitados i set "pagado" = p_valor where i."id" = any(v_ids) returning i.*;
  else
    return query update invitados i set "presente" = p_valor where i."id" = any(v_ids) returning i.*;
  end if;
end;
$$;

-- La acreditación por QR (él, v83.2). Quien lee: el anfitrión o un
-- colaborador con el permiso «Acreditar en la entrada». También en Modo
-- Pruebas (él, v89.8: «solo los que tienen permisos»), para probar la
-- entrada con los móviles de los acomodadores: lo acreditado se borra al
-- restaurar. Por eso no pasa por colaborador_tiene_permiso, que en pruebas
-- dice que no a todo colaborador.
CREATE FUNCTION public.puede_acreditar() RETURNS boolean
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select es_anfitrion() or exists (
    select 1 from colaboradores c
    where c."authUserId" = auth.uid()
      and c."permisos" ? 'acreditar_entrada'
  );
$$;

REVOKE EXECUTE ON FUNCTION public.puede_acreditar() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.puede_acreditar() TO authenticated;

-- El código de una familia, para su invitación; si no tiene, se le crea.
CREATE FUNCTION public.qr_codigo_familia(p_token uuid, p_grupo text) RETURNS text
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_codigo text;
begin
  if not (p_token is not null and p_token = (select "token" from anfitrion_secreto limit 1))
     and not colaborador_tiene_permiso('invitaciones_enviar') then
    raise exception 'No autorizado';
  end if;
  v_codigo := (select q.codigo from qr_familias q where q."grupoFamiliar" = p_grupo);
  if v_codigo is null then
    insert into qr_familias ("grupoFamiliar", codigo)
    values (p_grupo, substr(replace(gen_random_uuid()::text, '-', ''), 1, 12))
    on conflict ("grupoFamiliar") do nothing;
    v_codigo := (select q.codigo from qr_familias q where q."grupoFamiliar" = p_grupo);
  end if;
  return v_codigo;
end;
$$;

REVOKE EXECUTE ON FUNCTION public.qr_codigo_familia(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.qr_codigo_familia(uuid, text) TO authenticated;

-- Los códigos del QR de las mesas, para sus tarjetas (v93): solo el
-- anfitrión. A la mesa que aún no tiene el suyo se le crea al pedirlos.
CREATE FUNCTION public.anfitrion_qr_mesas(p_token uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if p_token is distinct from (select "token" from anfitrion_secreto limit 1) then
    raise exception 'Token no válido';
  end if;
  insert into qr_mesas (numero, codigo)
  select m."numero", substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)
  from mesas m
  on conflict (numero) do nothing;
  return coalesce((
    select jsonb_agg(jsonb_build_object('numero', m."numero", 'codigo', q.codigo) order by m."numero")
    from mesas m join qr_mesas q on q.numero = m."numero"
  ), '[]'::jsonb);
end;
$$;

REVOKE EXECUTE ON FUNCTION public.anfitrion_qr_mesas(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.anfitrion_qr_mesas(uuid) TO authenticated;

-- Lo que ve quien lee el QR: sus confirmados y si están en regla. Lo justo:
-- nada de alergias ni contacto.
CREATE FUNCTION public.acreditar_estado(p_grupo text) RETURNS jsonb
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select jsonb_build_object(
    'familia', regexp_replace(p_grupo, '\s*\d+\s*$', ''),
    'abierta', coalesce((select e."asistenciaAbierta" from evento e limit 1), false),
    'exigir', not modo_pruebas_activo(),
    'miembros', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', i."id",
        'nombre', i."nombre",
        'apellido', i."apellido",
        'presente', coalesce(i."presente", false),
        'mesa', i."mesa",
        'enRegla', coalesce(i."pagado", false) and coalesce(i."anioNacimiento", '') <> '' and coalesce(i."alergias", '') <> ''
      ) order by i."apellido", i."nombre")
      from invitados i
      where i."confirmado" = true
        and coalesce(nullif(i."grupoFamiliar", ''), i."apellido") = p_grupo
    ), '[]'::jsonb)
  );
$$;

REVOKE EXECUTE ON FUNCTION public.acreditar_estado(text) FROM PUBLIC, anon, authenticated;

-- Al leer el QR.
CREATE FUNCTION public.acreditar_familia(p_codigo text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_grupo text;
begin
  if not puede_acreditar() then
    return jsonb_build_object('error', 'permiso');
  end if;
  v_grupo := (select q."grupoFamiliar" from qr_familias q where q.codigo = lower(trim(p_codigo)));
  if v_grupo is null then
    return jsonb_build_object('error', 'codigo');
  end if;
  return acreditar_estado(v_grupo);
end;
$$;

REVOKE EXECUTE ON FUNCTION public.acreditar_familia(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.acreditar_familia(text) TO authenticated;

-- Deja acreditados a ESOS de la familia, y a los demás no: así la misma
-- pantalla sirve para corregir. Con las comprobaciones de siempre para quien
-- entra de nuevo (llegadas abiertas, pagado y con sus datos); quitar una
-- llegada no se bloquea nunca. En Modo Pruebas no se exige nada.
CREATE FUNCTION public.acreditar_marcar(p_codigo text, p_ids uuid[]) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_grupo text;
  v_ids uuid[] := coalesce(p_ids, '{}');
begin
  if not puede_acreditar() then
    return jsonb_build_object('error', 'permiso');
  end if;
  v_grupo := (select q."grupoFamiliar" from qr_familias q where q.codigo = lower(trim(p_codigo)));
  if v_grupo is null then
    return jsonb_build_object('error', 'codigo');
  end if;

  if not modo_pruebas_activo() and exists (
    select 1 from invitados i
    where i."confirmado" = true
      and coalesce(nullif(i."grupoFamiliar", ''), i."apellido") = v_grupo
      and i."id" = any(v_ids)
      and not coalesce(i."presente", false)
  ) then
    if not coalesce((select e."asistenciaAbierta" from evento e limit 1), false) then
      return jsonb_build_object('error', 'cerrada');
    end if;
    if exists (
      select 1 from invitados i
      where i."confirmado" = true
        and coalesce(nullif(i."grupoFamiliar", ''), i."apellido") = v_grupo
        and i."id" = any(v_ids)
        and not coalesce(i."presente", false)
        and (not coalesce(i."pagado", false) or coalesce(i."anioNacimiento", '') = '' or coalesce(i."alergias", '') = '')
    ) then
      return jsonb_build_object('error', 'regla');
    end if;
  end if;

  perform set_config('eventos.recalculo_aviso_activo', 'off', true);
  update invitados i set "presente" = (i."id" = any(v_ids))
  where i."confirmado" = true
    and coalesce(nullif(i."grupoFamiliar", ''), i."apellido") = v_grupo
    and coalesce(i."presente", false) is distinct from (i."id" = any(v_ids));
  return acreditar_estado(v_grupo);
end;
$$;

REVOKE EXECUTE ON FUNCTION public.acreditar_marcar(text, uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.acreditar_marcar(text, uuid[]) TO authenticated;

-- El colaborador ve su propia ficha y sus permisos.
CREATE FUNCTION public.colaborador_mi_perfil(p_colaborador_id uuid) RETURNS SETOF public.colaboradores
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$ select * from colaboradores where "id" = p_colaborador_id; $$;

-- Las familias del colaborador, completas (v60): para cobrar y acreditar
-- por familia ve también a los miembros que lleva otro colaborador (un
-- matrimonio puede tener dos). Lo justo para agrupar y cobrar: nombre,
-- años (importe y aniversario), zona, si lo invita el evento (con el
-- regalo entra a 0 €, también el DJ desde la v103.2), papel en la familia,
-- si tiene sus datos obligatorios y si ha pagado o llegado. Nada de
-- alergias ni contacto.
CREATE FUNCTION public.colaborador_mis_familias(p_colaborador_id uuid)
    RETURNS TABLE(id uuid, nombre text, apellido text, "anioNacimiento" text, "anioBoda" text, "grupoFamiliar" text, "rolFamiliar" text, "datosCompletos" boolean, pagado boolean, presente boolean, "esMio" boolean, "pagoPendienteHasta" date, "plazosPago" integer, zona text, "invitaEvento" boolean)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if not colaborador_puede_actuar(p_colaborador_id) then
    return;
  end if;
  return query
    with mias as (
      select distinct lower(trim(coalesce(nullif(i."grupoFamiliar", ''), i."apellido", ''))) as clave
      from invitados i
      where i."colaboradorId" = p_colaborador_id and i."confirmado" = true
    )
    select i."id", i."nombre", i."apellido", i."anioNacimiento", i."anioBoda", i."grupoFamiliar", i."rolFamiliar",
      (coalesce(i."anioNacimiento", '') <> '' and coalesce(i."alergias", '') <> ''),
      coalesce(i."pagado", false), coalesce(i."presente", false),
      i."colaboradorId" is not distinct from p_colaborador_id,
      i."pagoPendienteHasta", coalesce(i."plazosPago", 0),
      coalesce(i."zona", ''), coalesce(i."invitaEvento", false)
    from invitados i
    where i."confirmado" = true
      and lower(trim(coalesce(nullif(i."grupoFamiliar", ''), i."apellido", ''))) in (select m.clave from mias m where m.clave <> '');
end;
$$;
REVOKE EXECUTE ON FUNCTION public.colaborador_mis_familias(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.colaborador_mis_familias(uuid) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.colaborador_marcar_miembros(uuid, uuid, uuid[], text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.colaborador_marcar_miembros(uuid, uuid, uuid[], text, boolean) TO authenticated;

-- El colaborador ve solo los invitados que le tocan.
CREATE FUNCTION public.colaborador_mis_invitados(p_colaborador_id uuid) RETURNS SETOF public.invitados
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select i.* from invitados i
  where i."colaboradorId" = p_colaborador_id
    and i."confirmado" = true
    and exists (
      select 1 from colaboradores c
      where c."id" = p_colaborador_id and c."authUserId" = auth.uid()
    );
$$;

-- El que no paga con su familia (v61): «¿va a ir a la fiesta?». Sí: pago
-- pendiente otra semana, como mucho 3 plazos (él). No: «No asiste» -- deja
-- de estar confirmado y libera su mesa. Aunque lo lleve otro colaborador
-- (norma 11), con un invitado suyo de la misma familia (p_invitado_id).
CREATE FUNCTION public.colaborador_responder_impago(p_colaborador_id uuid, p_invitado_id uuid, p_id uuid, p_va boolean)
    RETURNS SETOF public.invitados
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_familia text;
begin
  if not colaborador_puede_actuar(p_colaborador_id) then
    return;
  end if;
  v_familia := (
    select lower(trim(coalesce(nullif(i."grupoFamiliar", ''), i."apellido", ''))) from invitados i
    where i."id" = p_invitado_id and i."colaboradorId" = p_colaborador_id
  );
  if coalesce(v_familia, '') = '' then
    return;
  end if;
  -- Solo alguien confirmado y sin pagar de ESA familia.
  perform 1 from invitados i
  where i."id" = p_id and i."confirmado" = true and coalesce(i."pagado", false) = false
    and lower(trim(coalesce(nullif(i."grupoFamiliar", ''), i."apellido", ''))) = v_familia;
  if not found then
    return;
  end if;

  perform set_config('eventos.recalculo_aviso_activo', 'off', true);
  if p_va then
    -- Pasados los 3 plazos ya no se aplaza más: solo «No asiste».
    return query
      update invitados i
      set "pagoPendienteHasta" = current_date + 7, "plazosPago" = coalesce(i."plazosPago", 0) + 1
      where i."id" = p_id and coalesce(i."plazosPago", 0) < 3
      returning i.*;
  else
    return query
      update invitados i
      set "noAsiste" = true, "confirmado" = false, "mesa" = null, "pagoPendienteHasta" = null
      where i."id" = p_id
      returning i.*;
  end if;
  if found then
    perform avisar_anfitrion('impago', 'Impago',
      (select trim(coalesce(i."apellido", '')) || ', ' || trim(coalesce(i."nombre", '')) from invitados i where i."id" = p_id)
      || case when p_va then ': va, paga en una semana' else ': no asiste' end);
  end if;
end;
$$;
REVOKE EXECUTE ON FUNCTION public.colaborador_responder_impago(uuid, uuid, uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.colaborador_responder_impago(uuid, uuid, uuid, boolean) TO authenticated;

-- El colaborador lee la llave del tablón para poder compartir el enlace.
CREATE FUNCTION public.colaborador_obtener_token_tablon(p_colaborador_id uuid) RETURNS uuid
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select case
    when exists (
      select 1 from colaboradores c
      where c."id" = p_colaborador_id and c."authUserId" = auth.uid()
    )
    then (select "token" from tablon_secreto limit 1)
    else null
  end;
$$;

-- La clave del enlace personal al tablón del PROPIO colaborador (v89.2):
-- «Novedades», en su Mi cuenta, abre su enlace personal, porque el general
-- puede decir solo que pida el acceso (v88.6). Su ficha puede llevarla otro
-- colaborador, así que no siempre está en colaborador_mis_invitados. Solo a
-- él, con su sesión, y solo si la puerta le deja entrar.
CREATE FUNCTION public.colaborador_mi_clave_tablon(p_colaborador_id uuid) RETURNS text
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select i."claveTablon" from colaboradores c
  join invitados i on i."id" = c."invitadoId"
  where c."id" = p_colaborador_id and c."authUserId" = auth.uid()
    and i."confirmado" = true and not coalesce(i."noAsiste", false) and not coalesce(i."excluidoTablon", false)
  limit 1;
$$;
REVOKE EXECUTE ON FUNCTION public.colaborador_mi_clave_tablon(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.colaborador_mi_clave_tablon(uuid) TO authenticated;


-- ------------------------------------------------------------
-- El tablón público
-- ------------------------------------------------------------

-- Devuelve las novedades publicadas a quien ha pasado el control.
CREATE FUNCTION public.tablon_listar_novedades(p_token uuid, p_respuesta text, p_dispositivo_id text) RETURNS SETOF public.novedades
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'extensions', 'pg_temp'
    AS $$
declare
  v_valido boolean;
begin
  v_valido := tablon_verificar_respuesta(p_token, p_respuesta);
  if v_valido then
    -- Sin el año (v70): la alarma agrupa por persona, y el año no se le
    -- enseña ni al anfitrión. El nombre, el de su ficha (v88.6): con el
    -- enlace personal la respuesta lleva su clave, no su nombre.
    insert into tablon_accesos ("nombreNormalizado", "dispositivoId")
    select normalizar_nombre_tablon(coalesce(y."apellido", '') || ' ' || coalesce(y."nombre", '')), coalesce(nullif(p_dispositivo_id, ''), 'desconocido')
    from tablon_invitado(p_token, p_respuesta) y
    on conflict ("nombreNormalizado", "dispositivoId") do update set "actualizadoEn" = now();
  end if;

  return query
  select n.* from novedades n
  where v_valido and n."publicada" = true
  order by n."creadaEn" desc;
end;
$$;

-- Devuelve la pregunta de control a quien abre el tablón.
CREATE FUNCTION public.tablon_obtener_pregunta(p_token uuid) RETURNS text
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select case
    when p_token = (select "token" from tablon_secreto limit 1)
    then (select "pregunta" from tablon_secreto limit 1)
    else null
  end;
$$;

-- La clave con la que se entra al tablón (él, v70): apellido, nombre Y año
-- de nacimiento, normalizados como siempre. La respuesta viaja como
-- «Apellido Nombre 1975». UNA definición para la puerta
-- (tablon_verificar_respuesta) y para todo lo demás (tablon_invitado): si
-- solo la comprobara la puerta, bastaría saltársela llamando directamente
-- a lo de dentro. Sin año en su ficha no hay clave: no entra
-- (tablon_falta_anio le dice por qué).
CREATE FUNCTION public.clave_tablon(p_apellido text, p_nombre text, p_anio text) RETURNS text
    LANGUAGE sql IMMUTABLE
    SET search_path TO 'public', 'extensions', 'pg_temp'
    AS $$
  select case when trim(coalesce(p_anio, '')) ~ '^[0-9]{4}$'
    then normalizar_nombre_tablon(coalesce(p_apellido, '') || ' ' || coalesce(p_nombre, '') || ' ' || trim(p_anio))
  end;
$$;

-- ¿Esta respuesta abre la puerta a esta ficha? UNA definición para la
-- puerta y para todo lo de dentro (tablon_verificar_respuesta,
-- tablon_invitado). Dos formas:
-- - la del enlace personal (v88.6): «<claveTablon> <año>», la clave secreta
--   de su ficha y su año (tablon_por_clave la da sin el año);
-- - la general (v70): «Apellido Nombre 1975» (clave_tablon), salvo con
--   «Solo con enlace personal» (evento."tablonSoloPersonal").
-- ⚠️ La forma de la clave (16 cifras hexadecimales) está también en
-- lib/tablonEntrada.js (esRespuestaPersonal).
CREATE FUNCTION public.tablon_respuesta_vale(p_clave_ficha text, p_apellido text, p_nombre text, p_anio text, p_respuesta text) RETURNS boolean
    LANGUAGE sql STABLE
    SET search_path TO 'public', 'extensions', 'pg_temp'
    AS $$
  select case
    when trim(coalesce(p_respuesta, '')) ~ '^[0-9a-f]{16} [0-9]{4}$'
      then coalesce(p_clave_ficha, '') = split_part(trim(p_respuesta), ' ', 1)
        and trim(coalesce(p_anio, '')) = split_part(trim(p_respuesta), ' ', 2)
    else not coalesce((select e."tablonSoloPersonal" from evento e limit 1), false)
      and clave_tablon(p_apellido, p_nombre, p_anio) = normalizar_nombre_tablon(p_respuesta)
  end;
$$;
REVOKE EXECUTE ON FUNCTION public.tablon_respuesta_vale(text, text, text, text, text) FROM PUBLIC, anon, authenticated;

-- Comprueba la respuesta contra la lista de confirmados.
CREATE FUNCTION public.tablon_verificar_respuesta(p_token uuid, p_respuesta text) RETURNS boolean
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'extensions', 'pg_temp'
    AS $$
  select p_token = (select "token" from tablon_secreto limit 1)
    and exists (
      select 1 from invitados i
      where i."confirmado" = true
        and i."excluidoTablon" = false
        and tablon_respuesta_vale(i."claveTablon", i."apellido", i."nombre", i."anioNacimiento", p_respuesta)
    );
$$;

-- Para el mensaje de la puerta (v70): ese nombre es de un confirmado, pero
-- su ficha aún no tiene el año, así que no puede entrar todavía. Con el
-- enlace personal (v88.6) llega su clave en vez del nombre; y con «Solo con
-- enlace personal», por nombre nunca: por nombre no se entra.
CREATE FUNCTION public.tablon_falta_anio(p_token uuid, p_nombre text) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'extensions', 'pg_temp'
    AS $$
  select p_token = (select "token" from tablon_secreto limit 1)
    and exists (
      select 1 from invitados i
      where i."confirmado" = true
        and i."excluidoTablon" = false
        and clave_tablon(i."apellido", i."nombre", i."anioNacimiento") is null
        and (
          (coalesce(trim(p_nombre), '') <> '' and i."claveTablon" = trim(p_nombre))
          or (not coalesce((select e."tablonSoloPersonal" from evento e limit 1), false)
            and normalizar_nombre_tablon(i."apellido" || ' ' || i."nombre") = normalizar_nombre_tablon(p_nombre))
        )
    );
$$;

-- Los años que ofrece el desplegable de la puerta (v70): del más antiguo al
-- más reciente de los confirmados. Solo el rango, nunca de quién es cada uno.
CREATE FUNCTION public.tablon_anios(p_token uuid) RETURNS jsonb
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select jsonb_build_object('desde', min(trim(i."anioNacimiento")::int), 'hasta', max(trim(i."anioNacimiento")::int))
  from invitados i
  where p_token = (select "token" from tablon_secreto limit 1)
    and i."confirmado" = true and trim(i."anioNacimiento") ~ '^[0-9]{4}$';
$$;

-- El invitado que entra al tablón con ese nombre y año (v67, v70): uno
-- solo, confirmado y no excluido. La pieza común de las funciones tablon_* que
-- necesitan saber quién es. Da la ficha entera: solo para usar por dentro.
CREATE FUNCTION public.tablon_invitado(p_token uuid, p_respuesta text) RETURNS SETOF public.invitados
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'extensions', 'pg_temp'
    AS $$
  with candidatos as (
    select i.* from invitados i
    where p_token = (select "token" from tablon_secreto limit 1)
      and i."confirmado" = true
      and i."excluidoTablon" = false
      and tablon_respuesta_vale(i."claveTablon", i."apellido", i."nombre", i."anioNacimiento", p_respuesta)
  )
  select c.* from candidatos c where (select count(*) from candidatos) = 1;
$$;
REVOKE EXECUTE ON FUNCTION public.tablon_invitado(uuid, text) FROM PUBLIC, anon, authenticated;

-- El enlace personal (v85.2, él): con la llave del tablón y la clave de una
-- ficha, su nombre para la puerta («Hola, Pacheco, Ana») y la respuesta sin
-- el año, que es lo único que se le pide: su clave (v88.6), que con el año
-- abre aunque la puerta general esté cerrada (tablon_respuesta_vale). Solo
-- de quien la puerta deja entrar (confirmado y no excluido). Nunca el año:
-- sigue siendo la llave.
CREATE FUNCTION public.tablon_por_clave(p_token uuid, p_clave text) RETURNS jsonb
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select jsonb_build_object('nombre', i."apellido" || ', ' || i."nombre", 'respuesta', i."claveTablon")
  from invitados i
  where p_token = (select "token" from tablon_secreto limit 1)
    and coalesce(p_clave, '') <> ''
    and i."claveTablon" = p_clave
    and i."confirmado" = true
    and i."excluidoTablon" = false
  limit 1;
$$;

-- Su email, para que vea si está bien escrito (v87.2, él). SOLO con su
-- enlace personal: la clave de su ficha (secreta, se la manda su
-- colaborador) Y su respuesta con el año. Por la puerta general, nunca:
-- nombre y año se pueden ir probando. Vacío, null.
CREATE FUNCTION public.tablon_mi_email(p_token uuid, p_clave text, p_respuesta text) RETURNS text
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'extensions', 'pg_temp'
    AS $$
  select nullif(trim(coalesce(y."email", '')), '')
  from tablon_invitado(p_token, p_respuesta) y
  where coalesce(p_clave, '') <> ''
    and y."claveTablon" = p_clave;
$$;

-- Sus canciones para bailar, desde el tablón (v92.1, él). SOLO con su
-- enlace personal, como su email (tablon_mi_email): la clave de su ficha Y
-- su respuesta con el año; por la puerta general, nombre y año se pueden ir
-- probando. Solo toca su «cancion» (hasta 3, una por línea, como en la
-- app), y no con «Canciones cerradas». Sin rozar el pago ni la mesa: ni
-- caduca la invitación (trg_invalidar_invitacion_familia) ni salta ningún
-- aviso a su colaborador. Si escribe alguna, deja de constar que prefiere
-- no pedir ninguna.
CREATE FUNCTION public.tablon_guardar_canciones(p_token uuid, p_clave text, p_respuesta text, p_cancion text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'extensions', 'pg_temp'
    AS $$
declare
  v_id uuid;
  v_cancion text;
begin
  select y."id" into v_id
  from tablon_invitado(p_token, p_respuesta) y
  where coalesce(p_clave, '') <> '' and y."claveTablon" = p_clave;
  if v_id is null then
    return jsonb_build_object('error', 'llave');
  end if;
  if coalesce((select e."cancionesCerradas" from evento e limit 1), false) then
    return jsonb_build_object('error', 'cerradas');
  end if;

  v_cancion := array_to_string((string_to_array(left(coalesce(p_cancion, ''), 600), E'\n'))[1:3], E'\n');
  perform set_config('eventos.recalculo_aviso_activo', 'off', true);
  update invitados
  set "cancion" = v_cancion,
      "sinCancion" = case when v_cancion ~ '[^[:space:]]' then false else "sinCancion" end
  where "id" = v_id;
  return jsonb_build_object('ok', true);
end;
$$;

-- La clave de familia de un invitado, igual que claveFamilia en la app.
CREATE FUNCTION public.clave_familia(p_grupo text, p_apellido text) RETURNS text
    LANGUAGE sql IMMUTABLE
    AS $$ select lower(trim(coalesce(nullif(p_grupo, ''), p_apellido, ''))); $$;

-- La edad de un invitado el año del evento, como calcularEdad en la app
-- (sin fecha, este año). Vacía si no ha dado un año de nacimiento válido.
CREATE FUNCTION public.edad_en_evento(p_anio text) RETURNS integer
    LANGUAGE sql STABLE
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select case when trim(coalesce(p_anio, '')) ~ '^[0-9]{4}$' then
    coalesce((select substring(e."fecha" from '^[0-9]{4}')::int from evento e limit 1), extract(year from now())::int)
      - trim(p_anio)::int
  end;
$$;

-- ¿Fotos y opiniones abiertas ahora? (v104) El botón de Día del evento Y,
-- si tiene fecha, hasta el final de ese día en Canarias, donde se celebra.
-- La app lo mira igual (fotosAbiertasAhora, lib/encuesta.js).
CREATE FUNCTION public.fotos_fiesta_abiertas() RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select coalesce((
    select e."fotosFiestaAbierta"
      and (coalesce(e."fotosFiestaHasta", '') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
           or (now() at time zone 'Atlantic/Canary')::date <= e."fotosFiestaHasta"::date)
    from evento e limit 1
  ), false);
$$;
REVOKE EXECUTE ON FUNCTION public.fotos_fiesta_abiertas() FROM PUBLIC, anon, authenticated;

-- La marca de quien ya opinó (v104): no es su id a la vista, y no se une a
-- ninguna opinión.
CREATE FUNCTION public.marca_opinion(p_invitado uuid) RETURNS text
    LANGUAGE sql IMMUTABLE
    AS $$
  select md5('opinion:' || p_invitado::text);
$$;
REVOKE EXECUTE ON FUNCTION public.marca_opinion(uuid) FROM PUBLIC, anon, authenticated;

-- ¿Este móvil ya confirmó que es este invitado? (v68.1)
CREATE FUNCTION public.foto_fiesta_movil_verificado(p_invitado uuid, p_dispositivo text) RETURNS boolean
    LANGUAGE sql STABLE
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select exists (
    select 1 from fotos_fiesta_intentos i
    where i."invitadoId" = p_invitado and i."dispositivoId" = p_dispositivo and i."acierto"
  );
$$;

-- ¿Puede subir fotos desde este móvil? (v124, él: «A, sin escanear nada»).
-- Quien entra con su enlace personal (la clave de su ficha y su año, que
-- tablon_invitado ya ha comparado con su ficha) ya ha dicho quién es; quien
-- entra con su nombre y su año, además, confirma el móvil con el QR. ⚠️ La
-- forma de la respuesta personal, la de tablon_respuesta_vale.
CREATE FUNCTION public.foto_fiesta_puede_subir(p_invitado uuid, p_dispositivo text, p_respuesta text) RETURNS boolean
    LANGUAGE sql STABLE
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select trim(coalesce(p_respuesta, '')) ~ '^[0-9a-f]{16} [0-9]{4}$'
    or foto_fiesta_movil_verificado(p_invitado, p_dispositivo);
$$;
REVOKE EXECUTE ON FUNCTION public.foto_fiesta_puede_subir(uuid, text, text) FROM PUBLIC, anon, authenticated;

-- ¿Tiene su ficha las dos claves para confirmar el móvil? (v68.3, él: «la
-- condición son año Y mesa; si no, es un solo filtro»).
CREATE FUNCTION public.ficha_con_claves(p_anio text, p_mesa integer) RETURNS boolean
    LANGUAGE sql IMMUTABLE
    AS $$ select trim(coalesce(p_anio, '')) ~ '^[0-9]{4}$' and p_mesa is not null; $$;

-- Confirmar en este móvil que es quien dice (v68.1): su año de nacimiento
-- y su número de mesa contra su ficha de la lista; los datos de la ficha no
-- salen de aquí. Los DOS, siempre: sin alguno en su ficha no se confirma
-- (v68.3). La mesa, desde la v93, la del QR de su tarjeta (él): número y
-- código secreto (qr_mesas), sin que elija nada; un número sin su código no
-- vale. Responde 'ok', 'no', 'otra' (el QR de verdad de otra mesa: se ha
-- equivocado de tarjeta, no cuenta como fallo), 'faltan' (a su ficha le
-- falta alguno), 'bloqueado' (5 fallos en 15 minutos con ese nombre),
-- 'nombre' o 'movil' (el navegador no le da id).
CREATE FUNCTION public.tablon_verificar_foto(p_token uuid, p_respuesta text, p_dispositivo text, p_anio text, p_mesa integer, p_codigo text) RETURNS text
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'extensions', 'pg_temp'
    AS $$
declare
  v_yo invitados;
  v_tarjeta boolean;
  v_acierto boolean;
begin
  select * into v_yo from tablon_invitado(p_token, p_respuesta);
  if v_yo.id is null then
    return 'nombre';
  end if;
  if coalesce(p_dispositivo, '') = '' then
    return 'movil';
  end if;
  if not ficha_con_claves(v_yo."anioNacimiento", v_yo."mesa") then
    return 'faltan';
  end if;
  perform pg_advisory_xact_lock(hashtext('fotos_fiesta_intentos:' || v_yo.id));
  if (select count(*) from fotos_fiesta_intentos i
      where i."invitadoId" = v_yo.id and not i."acierto"
        and i."creadoEn" > now() - interval '15 minutes') >= 5 then
    return 'bloqueado';
  end if;
  v_tarjeta := exists (
    select 1 from qr_mesas q
    where q.numero = p_mesa and q.codigo = lower(trim(coalesce(p_codigo, '')))
  );
  if v_tarjeta and v_yo."mesa" is distinct from p_mesa then
    return 'otra';
  end if;
  v_acierto := v_tarjeta and trim(v_yo."anioNacimiento") = trim(coalesce(p_anio, '')) and v_yo."mesa" = p_mesa;
  insert into fotos_fiesta_intentos ("invitadoId", "dispositivoId", "acierto")
  values (v_yo.id, p_dispositivo, v_acierto);
  return case when v_acierto then 'ok' else 'no' end;
end;
$$;

-- Lo mismo con el QR de SU INVITACIÓN (él, v111.4), para quien no escaneó
-- el de la mesa en el evento («se distrajo») y quiere subir después: el
-- código de su familia (qr_familias), su año y, además, que conste
-- ACREDITADO en la entrada (él: quien no fue no se acreditó, y la
-- invitación se puede reenviar; si al acomodador se le olvidó, el marcador
-- de la entrada ya avisa). Responde 'ok', 'no' (no es una invitación del
-- evento, o el año no coincide), 'otraFamilia' (cuenta como fallo),
-- 'llegada' (no consta acreditado: no cuenta como fallo), 'faltan',
-- 'bloqueado', 'nombre' o 'movil', como tablon_verificar_foto.
-- Con el evento en modo local, las llegadas las sabe el Mac y no la nube:
-- mientras dura no se exige (las fotos del álbum las elige él).
CREATE FUNCTION public.tablon_verificar_foto_invitacion(p_token uuid, p_respuesta text, p_dispositivo text, p_anio text, p_codigo text) RETURNS text
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'extensions', 'pg_temp'
    AS $$
declare
  v_yo invitados;
  v_grupo text;
  v_acierto boolean;
begin
  v_yo := (select t from tablon_invitado(p_token, p_respuesta) t limit 1);
  if v_yo.id is null then
    return 'nombre';
  end if;
  if coalesce(p_dispositivo, '') = '' then
    return 'movil';
  end if;
  if not ficha_con_claves(v_yo."anioNacimiento", v_yo."mesa") then
    return 'faltan';
  end if;
  perform pg_advisory_xact_lock(hashtext('fotos_fiesta_intentos:' || v_yo.id));
  if (select count(*) from fotos_fiesta_intentos i
      where i."invitadoId" = v_yo.id and not i."acierto"
        and i."creadoEn" > now() - interval '15 minutes') >= 5 then
    return 'bloqueado';
  end if;
  v_grupo := (select q."grupoFamiliar" from qr_familias q where q.codigo = lower(trim(coalesce(p_codigo, ''))));
  if v_grupo is not null and v_grupo is distinct from coalesce(nullif(v_yo."grupoFamiliar", ''), v_yo."apellido") then
    insert into fotos_fiesta_intentos ("invitadoId", "dispositivoId", "acierto")
    values (v_yo.id, p_dispositivo, false);
    return 'otraFamilia';
  end if;
  v_acierto := v_grupo is not null and trim(v_yo."anioNacimiento") = trim(coalesce(p_anio, ''));
  if v_acierto and not coalesce(v_yo."presente", false) and not modo_local_activo() then
    return 'llegada';
  end if;
  insert into fotos_fiesta_intentos ("invitadoId", "dispositivoId", "acierto")
  values (v_yo.id, p_dispositivo, v_acierto);
  return case when v_acierto then 'ok' else 'no' end;
end;
$$;

-- «De dónde venimos» (v73, él): las zonas de los confirmados (sin los que
-- dijeron «No asiste») y cuántos de cada una, tal como están escritas en
-- la Lista. Solo a un invitado identificado (la misma llave que
-- tablon_fotos), con la noticia publicada. Su propia zona, para marcarla. El
-- orden alfabético lo pone la app.
-- La cuenta, una sola para el tablón y la vista previa (v83.9): las zonas y
-- cuántos niños vienen. Solo en total, nunca por zona (él: en una zona
-- pequeña señalaría a un niño concreto). Cerrada: la llaman esas dos. La
-- zona «DJ» solo sale si él marca su casilla (zonaDjVisible, v84.1): oculta,
-- tampoco suma en el total; los niños se cuentan igual.
-- Y las familias de cada zona (v99.9, él: «entre los invitados se verán los
-- nombres y apellidos y zona»), para verlas al tocarla, como en la
-- invitación: «Abreu: Luis y Ana». Solo el nombre de pila y el apellido de la
-- familia: nada más de la ficha. Familia, apellido y orden, los de la
-- invitación (lib/familiasInvitacion.js, familiasDelEvento): la clave es
-- grupoFamiliar, o el apellido, o la ficha; el apellido, el de la primera
-- persona confirmada en el orden de la invitación (v109.6, él: «es Gatell
-- y la app la envía como Fernández»: iba el primero por orden alfabético);
-- los nombres, en el orden que él puso (orden_familias) y luego los demás.
CREATE FUNCTION public.resumen_zonas() RETURNS jsonb
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  with familias as (
    select i.*, coalesce(nullif(i."grupoFamiliar", ''), nullif(i."apellido", ''), i.id::text) as clave
    from invitados i
  ),
  apellidos as (
    select f.clave,
      coalesce(
        (array_agg(trim(f."apellido") order by array_position(o."orden", f.id::text) nulls last, f."apellido", f."nombre")
          filter (where f."confirmado" and trim(f."apellido") <> ''))[1],
        (array_agg(trim(f."apellido") order by f."apellido", f."nombre") filter (where trim(f."apellido") <> ''))[1]
      ) as apellido
    from familias f
    left join orden_familias o on o."grupoFamiliar" = f.clave
    group by f.clave
  ),
  vienen as (
    select f.*, trim(f."zona") as z
    from familias f
    where f."confirmado" and not coalesce(f."noAsiste", false) and trim(coalesce(f."zona", '')) <> ''
      and (upper(trim(f."zona")) <> 'DJ' or coalesce((select e."zonaDjVisible" from evento e limit 1), false))
  ),
  por_familia as (
    select v.z, count(*) as n,
      jsonb_build_object(
        'apellido', coalesce(a.apellido, ''),
        'nombres', jsonb_agg(trim(v."nombre") order by array_position(o."orden", v.id::text) nulls last, v."apellido", v."nombre")
      ) as familia
    from vienen v
    join apellidos a on a.clave = v.clave
    left join orden_familias o on o."grupoFamiliar" = v.clave
    group by v.z, v.clave, a.apellido
  )
  select jsonb_build_object(
    'zonas', coalesce((
      select jsonb_agg(jsonb_build_object('zona', z.z, 'confirmados', z.n, 'familias', z.familias))
      from (
        select p.z, sum(p.n)::int as n, jsonb_agg(p.familia order by p.familia->>'apellido') as familias
        from por_familia p
        group by p.z
      ) z
    ), '[]'::jsonb),
    'ninos', (
      select jsonb_build_object(
        'de0a4', count(*) filter (where p.edad between 0 and 4),
        'de5a11', count(*) filter (where p.edad between 5 and 11)
      )
      from (
        select edad_en_evento(i."anioNacimiento") as edad
        from invitados i
        where i."confirmado" and not coalesce(i."noAsiste", false)
      ) p
    )
  );
$$;

REVOKE EXECUTE ON FUNCTION public.resumen_zonas() FROM PUBLIC, anon, authenticated;

-- Lo que verá el invitado, esté publicada o no (v83.9): solo el anfitrión.
CREATE FUNCTION public.anfitrion_zonas_previa(p_token uuid) RETURNS jsonb
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select resumen_zonas() || jsonb_build_object('miZona', '')
  where p_token = (select "token" from anfitrion_secreto limit 1);
$$;

CREATE FUNCTION public.tablon_zonas(p_token uuid, p_respuesta text) RETURNS jsonb
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'extensions', 'pg_temp'
    AS $$
declare
  v_yo invitados;
begin
  v_yo := (select t from tablon_invitado(p_token, p_respuesta) t limit 1);
  if v_yo.id is null or not coalesce((select "zonasTablon" from evento limit 1), false) then
    return null;
  end if;
  return resumen_zonas() || jsonb_build_object('miZona', trim(coalesce(v_yo."zona", '')));
end;
$$;

-- Las fotos de la fiesta de quien entra, para el tablón (v68): si la
-- recogida está abierta, el máximo (2), si es menor de 16 (no sube) o de
-- 16-17 (con permiso de sus padres), si este móvil ya confirmó que es él
-- (`verificado`, v68.1), qué años y mesas ofrecer al confirmarlo (v68.2,
-- él: con desplegables, sin teclado: el rango de años de la lista y sus
-- mesas) y cada foto suya subida; `mia`, que la subió ESTE móvil (solo
-- ahí se puede quitar). Sin la foto: no se ven. La foto de familia
-- (v85.5): cuál suya lo es, si viene en familia y quién la marcó ya.
CREATE FUNCTION public.tablon_fotos(p_token uuid, p_respuesta text, p_dispositivo text DEFAULT NULL) RETURNS jsonb
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'extensions', 'pg_temp'
    AS $$
declare
  v_yo invitados;
  v_edad integer;
begin
  v_yo := (select t from tablon_invitado(p_token, p_respuesta) t limit 1);
  if v_yo.id is null then
    return null;
  end if;
  v_edad := edad_en_evento(v_yo."anioNacimiento");
  return jsonb_build_object(
    'abierta', fotos_fiesta_abiertas(),
    'maximo', 2,
    -- Desde los 15 (él, v98; antes, 16): la edad del email (EDAD_EMAIL).
    'menor', coalesce(v_edad < 15, false),
    'conPermiso', coalesce(v_edad between 15 and 17, false),
    'verificado', foto_fiesta_puede_subir(v_yo.id, p_dispositivo, p_respuesta),
    'faltanDatos', not ficha_con_claves(v_yo."anioNacimiento", v_yo."mesa"),
    'anios', (
      select jsonb_build_object('desde', min(trim(i."anioNacimiento")::int), 'hasta', max(trim(i."anioNacimiento")::int))
      from invitados i where trim(i."anioNacimiento") ~ '^[0-9]{4}$'
    ),
    'mesas', coalesce((select jsonb_agg(m."numero" order by m."numero") from mesas m), '[]'::jsonb),
    'fotos', coalesce((
      select jsonb_agg(jsonb_build_object('id', f.id, 'quien', f."quien", 'creadaEn', f."creadaEn",
        'mia', f."dispositivoId" is null or f."dispositivoId" = p_dispositivo,
        'deFamilia', coalesce(f."deFamilia", false)) order by f."creadaEn")
      from fotos_fiesta f
      where f."invitadoId" = v_yo.id and f."subida" and not f."quitada"
    ), '[]'::jsonb),
    -- La foto de familia (v85.5): si viene con más confirmados de su
    -- familia, y quién de ellos marcó ya la suya (null: nadie).
    'enFamilia', (
      select count(*) > 1 from invitados i
      where i."confirmado" and clave_familia(i."grupoFamiliar", i."apellido") = clave_familia(v_yo."grupoFamiliar", v_yo."apellido")
    ),
    'fotoFamilia', (
      select f."quien" from fotos_fiesta f
      where f."familia" = clave_familia(v_yo."grupoFamiliar", v_yo."apellido")
        and coalesce(f."deFamilia", false) and f."subida" and not f."quitada"
      limit 1
    )
  );
end;
$$;

-- Reserva el sitio de una foto antes de subirla (v68): recogida abierta (con su fecha, v104),
-- invitado reconocido, de 15 años o más (16 hasta la v98), con el móvil confirmado (v68.1) y
-- con menos de 2 (contando las reservas de los últimos 15 minutos). Apunta
-- el móvil que la sube.
-- Devuelve la ruta donde subirla, o el motivo.
CREATE FUNCTION public.tablon_reservar_foto(p_token uuid, p_respuesta text, p_dispositivo text DEFAULT NULL) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'extensions', 'pg_temp'
    AS $$
declare
  v_yo invitados;
  v_familia text;
  v_id uuid := gen_random_uuid();
  v_ruta text;
begin
  v_yo := (select t from tablon_invitado(p_token, p_respuesta) t limit 1);
  if v_yo.id is null then
    return jsonb_build_object('error', 'nombre');
  end if;
  if not fotos_fiesta_abiertas() then
    return jsonb_build_object('error', 'cerrada');
  end if;
  if coalesce(edad_en_evento(v_yo."anioNacimiento") < 15, false) then
    return jsonb_build_object('error', 'menor');
  end if;
  if not foto_fiesta_puede_subir(v_yo.id, p_dispositivo, p_respuesta) then
    return jsonb_build_object('error', 'verificar');
  end if;
  v_familia := clave_familia(v_yo."grupoFamiliar", v_yo."apellido");
  -- Dos móviles con el mismo nombre a la vez no pueden pasar de 2.
  perform pg_advisory_xact_lock(hashtext('fotos_fiesta:' || v_yo.id));
  if (select count(*) from fotos_fiesta f
      where f."invitadoId" = v_yo.id and not f."quitada"
        and (f."subida" or f."creadaEn" > now() - interval '15 minutes')) >= 2 then
    return jsonb_build_object('error', 'completa');
  end if;
  v_ruta := 'fiesta/' || v_id || '.jpg';
  insert into fotos_fiesta (id, "familia", "invitadoId", "quien", "ruta", "dispositivoId")
  values (v_id, v_familia, v_yo.id, v_yo."apellido" || ', ' || v_yo."nombre", v_ruta, p_dispositivo);
  return jsonb_build_object('id', v_id, 'ruta', v_ruta);
end;
$$;

-- Ya subida: la reserva pasa a foto (v67). Solo su autor, y solo si el
-- archivo está de verdad en el cajón.
CREATE FUNCTION public.tablon_confirmar_foto(p_token uuid, p_respuesta text, p_id uuid) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'extensions', 'pg_temp'
    AS $$
declare
  v_yo invitados;
begin
  select * into v_yo from tablon_invitado(p_token, p_respuesta);
  if v_yo.id is null then
    return false;
  end if;
  update fotos_fiesta f set "subida" = true
  where f.id = p_id and f."invitadoId" = v_yo.id and not f."quitada"
    and exists (select 1 from storage.objects o where o.bucket_id = 'fotos-fiesta' and o.name = f."ruta");
  return found;
end;
$$;

-- Quitar una foto suya para poner otra (v67), solo desde el móvil que la
-- subió (v68; las de antes, sin móvil apuntado, desde cualquiera).
-- Devuelve la ruta: el archivo lo borra el propio móvil, que el cajón le
-- deja borrar solo si está quitada (foto_fiesta_quitada).
CREATE FUNCTION public.tablon_quitar_foto(p_token uuid, p_respuesta text, p_id uuid, p_dispositivo text DEFAULT NULL) RETURNS text
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'extensions', 'pg_temp'
    AS $$
declare
  v_yo invitados;
  v_ruta text;
begin
  select * into v_yo from tablon_invitado(p_token, p_respuesta);
  if v_yo.id is null then
    return null;
  end if;
  update fotos_fiesta f set "quitada" = true
  where f.id = p_id and f."invitadoId" = v_yo.id and not f."quitada"
    and (f."dispositivoId" is null or f."dispositivoId" = p_dispositivo)
  returning f."ruta" into v_ruta;
  return v_ruta;
end;
$$;

-- La foto de familia (v85.5, él: «uno de los miembros de la familia
-- subiría la foto familiar; las demás son personales»): quien la subió,
-- desde el mismo móvil (como quitarla), la marca o la desmarca. Una por
-- familia: si ya la marcó otro de ella, no se cambia y se devuelve quién
-- fue; si era otra suya, pasa a esta. Devuelve '' si se hizo, el nombre de
-- quien ya la tiene, o null si esa foto no es suya.
CREATE FUNCTION public.tablon_marcar_foto_familia(p_token uuid, p_respuesta text, p_id uuid, p_dispositivo text, p_marcar boolean) RETURNS text
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'extensions', 'pg_temp'
    AS $$
declare
  v_yo invitados;
  v_foto fotos_fiesta;
  v_otra fotos_fiesta;
begin
  v_yo := (select t from tablon_invitado(p_token, p_respuesta) t limit 1);
  if v_yo.id is null then
    return null;
  end if;
  v_foto := (
    select f from fotos_fiesta f
    where f.id = p_id and f."invitadoId" = v_yo.id and f."subida" and not f."quitada"
      and (f."dispositivoId" is null or f."dispositivoId" = p_dispositivo)
    limit 1
  );
  if v_foto.id is null then
    return null;
  end if;
  if p_marcar then
    -- Dos de la familia marcando a la vez: solo una.
    perform pg_advisory_xact_lock(hashtext('foto_familia:' || v_foto."familia"));
    v_otra := (
      select f from fotos_fiesta f
      where f."familia" = v_foto."familia" and coalesce(f."deFamilia", false)
        and f."subida" and not f."quitada" and f.id <> v_foto.id
      limit 1
    );
    if v_otra.id is not null then
      if v_otra."invitadoId" is distinct from v_yo.id then
        return v_otra."quien";
      end if;
      update fotos_fiesta f set "deFamilia" = false where f.id = v_otra.id;
    end if;
  end if;
  update fotos_fiesta f set "deFamilia" = p_marcar where f.id = v_foto.id;
  return '';
end;
$$;

-- Las fotos de la fiesta, para el anfitrión (v67): las subidas y no
-- quitadas, por familia y por orden.
CREATE FUNCTION public.anfitrion_fotos_fiesta(p_token uuid) RETURNS SETOF public.fotos_fiesta
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if p_token is distinct from (select "token" from anfitrion_secreto limit 1) then
    return;
  end if;
  return query
    select f.* from fotos_fiesta f
    where f."subida" and not f."quitada"
    order by f."familia", f."creadaEn";
end;
$$;

-- Las fotos del álbum (v111): él las elige FUERA de la app y arrastra las
-- del ZIP; la app las reconoce por el nombre (lib/albumFiesta.js) y aquí se
-- marcan. Las que no vienen dejan de estar (el álbum = las últimas que
-- arrastró). Las que añadió él (v127) no se tocan. Devuelve cuántas quedan.
CREATE FUNCTION public.anfitrion_elegir_album(p_token uuid, p_ids uuid[]) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if p_token is distinct from (select "token" from anfitrion_secreto limit 1) then
    return null;
  end if;
  update fotos_fiesta f set "elegida" = (f.id = any(coalesce(p_ids, '{}')))
  where f."archivo" is null and f."elegida" is distinct from (f.id = any(coalesce(p_ids, '{}')));
  return (select count(*) from fotos_fiesta f where f."elegida" and f."subida" and not f."quitada");
end;
$$;

REVOKE EXECUTE ON FUNCTION public.anfitrion_elegir_album(uuid, uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.anfitrion_elegir_album(uuid, uuid[]) TO authenticated;

-- Una foto del anfitrión para el álbum (v127), o un vídeo (v128, en su propio
-- cajón): ya subida, con sus copias en album/ (lib/albumFiesta.js). Entra elegida y sin invitado:
-- no cuenta como foto de nadie ni como la de ninguna familia.
CREATE FUNCTION public.anfitrion_anadir_foto_album(p_token uuid, p_id uuid, p_archivo text, p_de_familia boolean) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_ruta text;
begin
  if p_token is distinct from (select "token" from anfitrion_secreto limit 1) then
    return false;
  end if;
  v_ruta := (
    select o.name from storage.objects o
    where (o.bucket_id = 'fotos-fiesta' and o.name = 'album/' || p_id || '-original.jpg')
      or (o.bucket_id = 'videos-fiesta' and o.name = 'album/' || p_id || '.mp4')
    limit 1
  );
  if coalesce(trim(p_archivo), '') = '' or v_ruta is null then
    return false;
  end if;
  insert into fotos_fiesta (id, "familia", "quien", "ruta", "subida", "elegida", "deFamilia", "archivo")
  values (p_id, '(anfitrión)', 'Anfitrión', v_ruta, true, true, coalesce(p_de_familia, false), p_archivo);
  return true;
end;
$$;

REVOKE EXECUTE ON FUNCTION public.anfitrion_anadir_foto_album(uuid, uuid, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.anfitrion_anadir_foto_album(uuid, uuid, text, boolean) TO authenticated;

-- Y quitar una del álbum (v127): la suya, para siempre; la de un invitado
-- (v127.3) NUNCA se borra: solo deja de estar elegida. Los archivos los borra
-- la app, después.
CREATE FUNCTION public.anfitrion_quitar_foto_album(p_token uuid, p_id uuid) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if p_token is distinct from (select "token" from anfitrion_secreto limit 1) then
    return false;
  end if;
  delete from fotos_fiesta f where f.id = p_id and f."archivo" is not null;
  if found then
    return true;
  end if;
  update fotos_fiesta f set "elegida" = false, "albumFamilia" = null where f.id = p_id and f."elegida";
  return found;
end;
$$;

REVOKE EXECUTE ON FUNCTION public.anfitrion_quitar_foto_album(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.anfitrion_quitar_foto_album(uuid, uuid) TO authenticated;

-- Cambiarla de apartado al revisar el álbum (v127.3): con las de familia o
-- en «Momentos».
CREATE FUNCTION public.anfitrion_mover_foto_album(p_token uuid, p_id uuid, p_de_familia boolean) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if p_token is distinct from (select "token" from anfitrion_secreto limit 1) then
    return false;
  end if;
  update fotos_fiesta f set "albumFamilia" = coalesce(p_de_familia, false) where f.id = p_id and f."elegida";
  return found;
end;
$$;

REVOKE EXECUTE ON FUNCTION public.anfitrion_mover_foto_album(uuid, uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.anfitrion_mover_foto_album(uuid, uuid, boolean) TO authenticated;

-- El álbum en el tablón (v111, él: «solo los que tienen email pueden ver el
-- álbum»): SOLO con su enlace personal (la clave de su ficha, como
-- tablon_mi_email), con email (el suyo o el de su cuenta de colaborador) y
-- con el álbum abierto. Da un pase de 2 horas y las fotos: primero las de
-- familia; ninguna dice de quién es (él: «que la foto no identifique a
-- nadie por nombre»). Si no, null: el tablón no enseña nada.
CREATE FUNCTION public.tablon_album(p_token uuid, p_clave text, p_respuesta text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_yo invitados;
  v_pase uuid;
begin
  v_yo := (select t from tablon_invitado(p_token, p_respuesta) t limit 1);
  if v_yo.id is null or coalesce(p_clave, '') = '' or v_yo."claveTablon" is distinct from p_clave then
    return null;
  end if;
  if not coalesce((select "albumAbierto" from evento limit 1), false) then
    return null;
  end if;
  if coalesce(trim(v_yo."email"), '') = '' and not exists (
    select 1 from colaboradores c where c."invitadoId" = v_yo.id and coalesce(trim(c."email"), '') <> ''
  ) then
    return null;
  end if;
  delete from album_pases p where p.caduca < now();
  insert into album_pases ("invitadoId") values (v_yo.id) returning id into v_pase;
  return jsonb_build_object(
    'pase', v_pase,
    'fotos', coalesce((
      select jsonb_agg(jsonb_build_object('id', f.id, 'ruta', f."ruta", 'deFamilia', coalesce(f."albumFamilia", f."deFamilia", false))
        order by coalesce(f."albumFamilia", f."deFamilia", false) desc, f."creadaEn")
      from fotos_fiesta f
      where f."elegida" and f."subida" and not f."quitada"
    ), '[]'::jsonb)
  );
end;
$$;

-- Para la política del cajón (v111): el pase de la cabecera «x-album» vale
-- (sin caducar, con el álbum abierto) y el archivo es de una foto elegida:
-- la original o sus copias pequeñas de album/ (lib/albumFiesta.js).
CREATE FUNCTION public.album_pase_vale(p_nombre text) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select coalesce((select "albumAbierto" from evento limit 1), false)
    and exists (
      select 1 from album_pases p
      where p.id::text = (coalesce(nullif(current_setting('request.headers', true), ''), '{}')::json ->> 'x-album')
        and p.caduca > now()
    )
    and exists (
      select 1 from fotos_fiesta f
      where f."elegida" and f."subida" and not f."quitada"
        and p_nombre in (f."ruta", 'album/' || f.id || '-mini.jpg', 'album/' || f.id || '-medio.jpg')
    );
$$;

-- Sus fotos de aniversario en el tablón (v131.2, él: «solo a los que tengan
-- el rol O o A, y que les devuelva la foto original y la de aniversario,
-- asociadas a esa familia»). Como el álbum: SOLO con su enlace personal y
-- con el álbum abierto; además, esposo o esposa de una familia con foto de
-- aniversario. Da un pase de 2 horas (el mismo del álbum) y las dos rutas;
-- la de boda, null si la familia no la dio. Si no, null: no sale nada.
CREATE FUNCTION public.tablon_fotos_aniversario(p_token uuid, p_clave text, p_respuesta text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_yo invitados;
  v_fotos fotos_familiares;
  v_pase uuid;
begin
  v_yo := (select t from tablon_invitado(p_token, p_respuesta) t limit 1);
  if v_yo.id is null or coalesce(p_clave, '') = '' or v_yo."claveTablon" is distinct from p_clave
     or coalesce(v_yo."rolFamiliar", '') not in ('esposo', 'esposa') then
    return null;
  end if;
  if not coalesce((select "albumAbierto" from evento limit 1), false) then
    return null;
  end if;
  v_fotos := (select f from fotos_familiares f
               where f."grupoFamiliar" = coalesce(nullif(v_yo."grupoFamiliar", ''), v_yo."apellido") limit 1);
  if coalesce(v_fotos."urlAniversario", '') = '' then
    return null;
  end if;
  delete from album_pases p where p.caduca < now();
  insert into album_pases ("invitadoId") values (v_yo.id) returning id into v_pase;
  return jsonb_build_object('pase', v_pase, 'boda', nullif(coalesce(v_fotos."url", ''), ''), 'aniversario', v_fotos."urlAniversario");
end;
$$;

-- Para la política del cajón de las fotos de matrimonio (v131.2): el pase
-- de la cabecera «x-album» vale (sin caducar, con el álbum abierto), es de
-- un esposo o una esposa, y el archivo es la foto de boda o la de
-- aniversario (o su miniatura) de SU familia. Ninguna otra.
CREATE FUNCTION public.aniversario_pase_vale(p_nombre text) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select coalesce((select "albumAbierto" from evento limit 1), false)
    and exists (
      select 1
      from album_pases p
      join invitados i on i.id = p."invitadoId"
      join fotos_familiares f on f."grupoFamiliar" = coalesce(nullif(i."grupoFamiliar", ''), i."apellido")
      where p.id::text = (coalesce(nullif(current_setting('request.headers', true), ''), '{}')::json ->> 'x-album')
        and p.caduca > now()
        and i."rolFamiliar" in ('esposo', 'esposa')
        and coalesce(f."urlAniversario", '') <> ''
        and p_nombre in (f."url", f."urlAniversario", 'miniaturas/' || f."urlAniversario")
    );
$$;

-- Su opinión, para el tablón (v104): si están abiertas, si esta persona ya
-- opinó (desde cualquier móvil) y la suya, solo si este móvil tiene su clave.
CREATE FUNCTION public.tablon_mi_opinion(p_token uuid, p_respuesta text, p_clave text) RETURNS jsonb
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_yo invitados;
  v_mia opiniones;
begin
  v_yo := (select t from tablon_invitado(p_token, p_respuesta) t limit 1);
  if v_yo.id is null then
    return null;
  end if;
  if length(coalesce(p_clave, '')) >= 32 then
    v_mia := (select o from opiniones o where o."claveMovil" = md5(p_clave) limit 1);
  end if;
  return jsonb_build_object(
    'abierta', fotos_fiesta_abiertas(),
    'yaOpino', exists (select 1 from opinaron o where o.marca = marca_opinion(v_yo.id)),
    'mia', case when v_mia.id is null then null
      else jsonb_build_object('respuestas', v_mia.respuestas, 'comentario', v_mia.comentario) end
  );
end;
$$;

-- Guarda su opinión (v104), sin su nombre: con la clave de su móvil, la
-- cambia; sin ella, la crea, si esa persona no opinó ya desde otro. La
-- marca y la opinión se apuntan por separado, sin nada que las una.
-- Devuelve 'ok' o el motivo: 'nombre', 'cerrada', 'otro' o 'no'.
CREATE FUNCTION public.tablon_guardar_opinion(p_token uuid, p_respuesta text, p_clave text, p_respuestas jsonb, p_comentario text) RETURNS text
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_yo invitados;
  v_marca text;
  v_clave text;
  v_comentario text := left(coalesce(p_comentario, ''), 500);
begin
  v_yo := (select t from tablon_invitado(p_token, p_respuesta) t limit 1);
  if v_yo.id is null then
    return 'nombre';
  end if;
  if not fotos_fiesta_abiertas() then
    return 'cerrada';
  end if;
  if length(coalesce(p_clave, '')) < 32 or jsonb_typeof(p_respuestas) is distinct from 'object'
     or length(p_respuestas::text) > 4000 then
    return 'no';
  end if;
  v_clave := md5(p_clave);
  update opiniones o set respuestas = p_respuestas, comentario = v_comentario
  where o."claveMovil" = v_clave;
  if found then
    return 'ok';
  end if;
  v_marca := marca_opinion(v_yo.id);
  -- Dos móviles con el mismo nombre a la vez: solo uno opina.
  perform pg_advisory_xact_lock(hashtext(v_marca));
  if exists (select 1 from opinaron o where o.marca = v_marca) then
    return 'otro';
  end if;
  insert into opinaron (marca, prueba) values (v_marca, modo_pruebas_activo());
  insert into opiniones ("claveMovil", respuestas, comentario, prueba) values (v_clave, p_respuestas, v_comentario, modo_pruebas_activo());
  return 'ok';
end;
$$;

-- Las opiniones, para el anfitrión (v104): sin nombres, sin hora y en
-- desorden, para que el orden tampoco diga quién fue.
CREATE FUNCTION public.anfitrion_opiniones(p_token uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if p_token is distinct from (select "token" from anfitrion_secreto limit 1) then
    return null;
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('respuestas', o.respuestas, 'comentario', o.comentario) order by random())
    from opiniones o
  ), '[]'::jsonb);
end;
$$;
REVOKE EXECUTE ON FUNCTION public.anfitrion_opiniones(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.anfitrion_opiniones(uuid) TO authenticated;

-- Para las políticas del cajón «fotos-fiesta» (v67): ¿esta ruta está
-- reservada y sin subir, o quitada por su autor?
CREATE FUNCTION public.foto_fiesta_reservada(p_ruta text) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select exists (
    select 1 from fotos_fiesta f
    where f."ruta" = p_ruta and not f."subida" and not f."quitada"
      and f."creadaEn" > now() - interval '15 minutes'
  );
$$;

-- También sus copias pequeñas del álbum (v128): quien la quita la borra entera.
CREATE FUNCTION public.foto_fiesta_quitada(p_ruta text) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select exists (
    select 1 from fotos_fiesta f
    where f."quitada" and p_ruta in (f."ruta", 'album/' || f.id || '-mini.jpg', 'album/' || f.id || '-medio.jpg')
  );
$$;

-- Quién ha entrado al tablón (él, v64-64.3), con el mismo nombre que el
-- acceso. Nada si el nombre no casa con una sola persona.
--   nombre           como en la lista, «Apellido, Nombre» («Has entrado
--                    como … · Cambiar», para un móvil que comparte la familia)
--   colaborador      quien le atiende, también si es él mismo: que lo sepa
--   colaboradorEsYo  su colaborador es él
--   esColaborador    tiene cuenta de colaborador: se le recuerda entrar
--   datosCompletos,  la guía de las tres rondas (v69.4): solo sí o no,
--   pagado, presente nunca sus datos (el año es clave de las fotos).
--                    datosCompletos es la misma regla que datosCompletos
--                    de lib/invitados.js: año de nacimiento y alergias.
--   alergias, cancion, «Lo que te ha apuntado» (v85.1, él): para que vea lo
--   sinCancion,       que su colaborador le apuntó y avise si algo está mal.
--   conservarDatos,   anioBoda, solo del esposo o la esposa (null: no es
--   anioBoda,         matrimonio). tieneEmail (v85.2): si dio email para la
--   tieneEmail        invitación, sí o no. NUNCA el año de nacimiento (es la
--                     llave), ni el email ni el teléfono (la puerta no es una
--                     contraseña: se podrían ir sacando uno a uno). El email,
--                     solo con su enlace personal: tablon_mi_email.
--   faltaFotoBoda     «Te falta» (v87.2, él): sí o no, solo del esposo o la
--                     esposa (null: no es matrimonio). Ni la foto ni su ruta.
--   invitaEvento      lo invita el evento (v103): su «Pagado» va sin importe.
CREATE FUNCTION public.tablon_quien_soy(p_token uuid, p_respuesta text) RETURNS jsonb
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'extensions', 'pg_temp'
    AS $$
  select jsonb_build_object(
    'nombre', y."apellido" || ', ' || y."nombre",
    'colaborador', c."nombre",
    'colaboradorEsYo', c."invitadoId" is not distinct from y."id",
    'esColaborador', exists (select 1 from colaboradores cc where cc."invitadoId" = y."id"),
    'datosCompletos', coalesce(y."anioNacimiento", '') <> '' and coalesce(y."alergias", '') <> '',
    'pagado', y."pagado",
    'presente', y."presente",
    'alergias', y."alergias",
    'cancion', y."cancion",
    'sinCancion', coalesce(y."sinCancion", false),
    'conservarDatos', coalesce(y."conservarDatos", false),
    'anioBoda', case when y."rolFamiliar" in ('esposo', 'esposa') then y."anioBoda" end,
    'tieneEmail', coalesce(trim(y."email"), '') <> '',
    'zona', trim(coalesce(y."zona", '')),
    'invitaEvento', coalesce(y."invitaEvento", false),
    'faltaFotoBoda', case when y."rolFamiliar" in ('esposo', 'esposa') then not exists (
      select 1 from fotos_familiares f
      where f."grupoFamiliar" = coalesce(y."grupoFamiliar", '')
        and (coalesce(f."url", '') <> '' or coalesce(f."sinFotoBoda", false))
    ) end
  )
  from tablon_invitado(p_token, p_respuesta) y
  left join colaboradores c on c."id" = y."colaboradorId";
$$;


-- ------------------------------------------------------------
-- Funciones que disparan los avisos automáticos (triggers)
-- ------------------------------------------------------------

-- Si un colaborador cambia su email de acceso, lo copia a su ficha.
CREATE FUNCTION public.sincronizar_email_colaborador() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  update colaboradores
  set "email" = new.email, "emailSincronizadoEn" = now()
  where "authUserId" = new.id;
  return new;
end;
$$;

-- Cuando alguien se registra, le engancha su ficha de colaborador.
CREATE FUNCTION public.vincular_cuenta_nueva() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  -- NUNCA da acceso de anfitrión (v53.4). Antes, una cuenta nueva con el
  -- mismo correo que "Email anfitrión" pasaba a ser anfitriona, y ese campo
  -- lo podía cambiar un colaborador con permiso: se hacía anfitrión él
  -- mismo. Hay un solo anfitrión, y se añade a mano.
  update colaboradores
  set "authUserId" = new.id
  where lower("email") = lower(new.email);
  return new;
end;
$$;

-- Recalcula si un invitado tiene un aviso pendiente de enviar.
CREATE FUNCTION public.trg_recalcular_aviso_pendiente() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
begin
  -- Vía de escape para las funciones del propio colaborador (rellenar
  -- datos, marcar pago) y para reponer una foto tal cual.
  if coalesce(current_setting('eventos.recalculo_aviso_activo', true), 'on') = 'off' then
    return new;
  end if;

  -- «Nuevo» para su colaborador (v73.5): confirmado, asignado y aún sin
  -- avisarle a ÉL de este invitado. Antes cualquier cambio en la ficha
  -- (mesa, pago, alergias…) lo volvía «nuevo» y el colaborador recibía
  -- otra vez «Tus invitados asignados» con gente que ya tenía.
  new."avisoPendiente" := new."colaboradorId" is not null
    and new."confirmado"
    and new."colaboradorId" is distinct from new."avisadoA";
  return new;
end;
$$;

-- Los dos cónyuges (rolFamiliar esposo/esposa de la misma familia) tienen
-- SIEMPRE el mismo año de boda, igual que comparten la foto (2026-09-19).
-- Lo cazó el usuario: el colaborador rellena la ficha de uno, y el otro
-- se quedaba sin año -- o con otro distinto. El colaborador guarda una
-- sola ficha cada vez, así que la copia tiene que hacerla la base.
CREATE FUNCTION public.trg_igualar_anio_boda_pareja() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
declare
  v_actual invitados;
  v_familia text;
  v_anio text;
begin
  -- La copia al cónyuge vuelve a disparar este trigger: esa no hace nada.
  if pg_trigger_depth() > 1 then
    return null;
  end if;
  if TG_OP = 'UPDATE'
     and old."anioBoda" is not distinct from new."anioBoda"
     and old."rolFamiliar" is not distinct from new."rolFamiliar"
     and old."grupoFamiliar" is not distinct from new."grupoFamiliar"
     and old."apellido" is not distinct from new."apellido" then
    return null;
  end if;
  -- Se relee la fila: en un guardado de muchas filas a la vez (el del
  -- anfitrión), otra pasada de este trigger puede haberla cambiado ya.
  select * into v_actual from invitados where "id" = new."id";
  if not found or v_actual."rolFamiliar" not in ('esposo', 'esposa') then
    return null;
  end if;
  v_familia := lower(trim(coalesce(nullif(v_actual."grupoFamiliar", ''), v_actual."apellido", '')));
  if v_familia = '' then
    return null;
  end if;
  v_anio := coalesce(v_actual."anioBoda", '');

  -- Recién marcado como cónyuge (o recién movido de familia) y sin año:
  -- toma el de su pareja. Si lo que ha hecho es BORRAR su año, no: eso se
  -- copia tal cual, más abajo.
  if v_anio = '' and not (TG_OP = 'UPDATE' and old."anioBoda" is distinct from new."anioBoda") then
    select p."anioBoda" into v_anio from invitados p
    where p."id" <> v_actual."id" and p."rolFamiliar" in ('esposo', 'esposa')
      and lower(trim(coalesce(nullif(p."grupoFamiliar", ''), p."apellido", ''))) = v_familia
      and coalesce(p."anioBoda", '') <> ''
    limit 1;
    if coalesce(v_anio, '') <> '' then
      update invitados set "anioBoda" = v_anio where "id" = v_actual."id";
    end if;
    return null;
  end if;

  -- En cualquier otro caso, su año pasa a su pareja.
  update invitados p set "anioBoda" = v_anio
  where p."id" <> v_actual."id" and p."rolFamiliar" in ('esposo', 'esposa')
    and lower(trim(coalesce(nullif(p."grupoFamiliar", ''), p."apellido", ''))) = v_familia
    and p."anioBoda" is distinct from v_anio;
  return null;
end;
$$;

-- Una ficha que entra sin clave del tablón (v85.2) recibe una: las nuevas
-- ya la traen por defecto, pero una foto de Deshacer anterior a la columna
-- la trae vacía, y sin ella no habría enlace personal.
CREATE FUNCTION public.trg_clave_tablon() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if coalesce(new."claveTablon", '') = '' then
    new."claveTablon" := substr(replace(gen_random_uuid()::text, '-', ''), 1, 16);
  end if;
  return new;
end;
$$;

-- Lo que va solo con el pago y la confirmación (v61), venga de quien venga
-- (colaborador o anfitrión): al pagar desaparece el pago pendiente y sus
-- plazos; al volver a confirmar a alguien, deja de ser «No asiste».
-- A quien invita el evento (v103) se le tiene por pagado siempre: nadie
-- puede quitárselo sin quitar antes la marca; y al quitarla, vuelve a estar
-- sin pagar (lo suyo no lo cobró nadie).
-- La baja de última hora (v123) es un «No asiste»: sin él, no hay baja (al
-- volver a confirmarle, la pierde).
CREATE FUNCTION public.trg_pago_y_asistencia() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
begin
  if coalesce(new."invitaEvento", false) then
    new."pagado" := true;
  elsif TG_OP = 'UPDATE' and coalesce(old."invitaEvento", false) then
    new."pagado" := false;
  end if;
  if new."pagado" then
    new."pagoPendienteHasta" := null;
    new."plazosPago" := 0;
  end if;
  if new."confirmado" then
    new."noAsiste" := false;
  end if;
  if not coalesce(new."noAsiste", false) then
    new."bajaUltimaHora" := false;
  end if;
  return new;
end;
$$;

-- Avisa al anfitrión (v79.3) cuando una familia queda con los datos de todos
-- completos, o toda pagada: lo que mueve su progreso. Por familia y no por
-- invitado, para no llenarle el móvil; y una vez por sentencia (pagar a la
-- familia entera es una sola). Cómo estaba antes, de las filas viejas.
CREATE FUNCTION public.trg_avisar_anfitrion_progreso() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  f record;
begin
  if not avisa_al_anfitrion() then
    return null;
  end if;
  for f in
    select
      coalesce(nullif(max(i."grupoFamiliar"), ''), max(i."apellido")) as familia,
      count(*) as total,
      count(*) filter (where coalesce(i."anioNacimiento", '') <> '' and coalesce(i."alergias", '') <> '') as datos,
      count(*) filter (where case when v."id" is null
        then coalesce(i."anioNacimiento", '') <> '' and coalesce(i."alergias", '') <> ''
        else coalesce(v."anioNacimiento", '') <> '' and coalesce(v."alergias", '') <> '' end) as datos_antes,
      count(*) filter (where coalesce(i."pagado", false)) as pagados,
      count(*) filter (where coalesce(case when v."id" is null then i."pagado" else v."pagado" end, false)) as pagados_antes
    from invitados i
    left join viejos v on v."id" = i."id"
    where i."confirmado" = true
      and clave_familia(i."grupoFamiliar", i."apellido") in (select clave_familia(n."grupoFamiliar", n."apellido") from nuevos n)
    group by clave_familia(i."grupoFamiliar", i."apellido")
  loop
    if f.datos = f.total and f.datos_antes < f.total then
      perform avisar_anfitrion('datos', 'Datos completos', 'Familia ' || f.familia || ' (' || f.total || ')');
    end if;
    if f.pagados = f.total and f.pagados_antes < f.total then
      perform avisar_anfitrion('pago', 'Familia pagada', 'Familia ' || f.familia || ' (' || f.total || ')');
    end if;
  end loop;
  return null;
end;
$$;

-- Avisa al anfitrión (v79.3) de cada foto de boda nueva que sube el equipo.
CREATE FUNCTION public.trg_avisar_anfitrion_foto() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if coalesce(new."url", '') = '' then
    return null;
  end if;
  if TG_OP = 'UPDATE' and new."url" is not distinct from old."url" then
    return null;
  end if;
  perform avisar_anfitrion('foto', 'Foto de boda nueva', 'Familia ' || new."grupoFamiliar");
  return null;
end;
$$;

-- Si cambian los datos de un invitado, marca la invitación de su familia como caducada.
CREATE FUNCTION public.trg_invalidar_invitacion_familia() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
declare
  clave text;
  clave_anterior text;
begin
  -- Solo si cambia de verdad algo de lo que lleva la invitación (v83.1). El
  -- guardado del anfitrión escribe todas las columnas de cada fila, y sin
  -- esto corregir una canción la daba por no enviada (y le quitaría a la
  -- familia su mesa fija).
  if TG_OP = 'UPDATE'
     and new."confirmado" is not distinct from old."confirmado"
     and new."pagado" is not distinct from old."pagado"
     and new."mesa" is not distinct from old."mesa"
     and new."grupoFamiliar" is not distinct from old."grupoFamiliar"
     and new."apellido" is not distinct from old."apellido" then
    return new;
  end if;

  clave := coalesce(nullif(new."grupoFamiliar", ''), new."apellido");
  update orden_familias set "invitacionEnviada" = false, "invitacionEnviadaEn" = null
  where "grupoFamiliar" = clave and "invitacionEnviada" = true;

  if TG_OP = 'UPDATE' then
    clave_anterior := coalesce(nullif(old."grupoFamiliar", ''), old."apellido");
    if clave_anterior is distinct from clave then
      update orden_familias set "invitacionEnviada" = false, "invitacionEnviadaEn" = null
      where "grupoFamiliar" = clave_anterior and "invitacionEnviada" = true;
    end if;
  end if;

  return new;
end;
$$;

-- Cuando una familia entera cambia de código («Luis» → «Luis03»), lo que
-- cuelga de ese código se muda con ella (él, v98.3): sus fotos (la original
-- y la de aniversario), el QR de su invitación, su orden y su «invitación
-- enviada», y las fotos de la fiesta. Antes se quedaban colgadas del código
-- viejo: no se borraban, pero la familia dejaba de verlas, y el QR de una
-- invitación ya enviada no la habría encontrado en la entrada. Solo cuando
-- ya no queda NADIE con el código viejo (si se va una persona sola, todo se
-- queda con los que siguen), y nunca pisa: si el código nuevo ya tiene lo
-- suyo, lo viejo se queda donde está y la Revisión lo enseña («Fotos sin
-- familia»). La invitación enviada la caduca antes trg_invalidar_invitacion_familia
-- (el disparador va detrás por orden alfabético): habrá que reenviarla, con
-- el mismo QR.
CREATE FUNCTION public.trg_mudar_datos_familia() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  vieja text := coalesce(nullif(old."grupoFamiliar", ''), old."apellido");
  nueva text := coalesce(nullif(new."grupoFamiliar", ''), new."apellido");
  vieja_fiesta text := clave_familia(old."grupoFamiliar", old."apellido");
  nueva_fiesta text := clave_familia(new."grupoFamiliar", new."apellido");
begin
  if vieja is not distinct from nueva or coalesce(vieja, '') = '' or coalesce(nueva, '') = '' then
    return null;
  end if;
  -- Si queda alguien con el código viejo, todo se queda con él.
  if exists (select 1 from invitados where coalesce(nullif("grupoFamiliar", ''), "apellido") = vieja) then
    return null;
  end if;

  update fotos_familiares set "grupoFamiliar" = nueva
  where "grupoFamiliar" = vieja
    and not exists (select 1 from fotos_familiares where "grupoFamiliar" = nueva);
  update orden_familias set "grupoFamiliar" = nueva
  where "grupoFamiliar" = vieja
    and not exists (select 1 from orden_familias where "grupoFamiliar" = nueva);
  update qr_familias set "grupoFamiliar" = nueva
  where "grupoFamiliar" = vieja
    and not exists (select 1 from qr_familias where "grupoFamiliar" = nueva);

  -- Las de la fiesta van por la clave en minúsculas (clave_familia).
  if vieja_fiesta is distinct from nueva_fiesta
     and not exists (select 1 from invitados where clave_familia("grupoFamiliar", "apellido") = vieja_fiesta) then
    update fotos_fiesta set "familia" = nueva_fiesta
    where "familia" = vieja_fiesta
      and not exists (select 1 from fotos_fiesta where "familia" = nueva_fiesta);
  end if;
  return null;
end;
$$;

-- Al cambiar el texto de una novedad, guarda el anterior.
CREATE FUNCTION public.trg_historial_novedad_cuerpo() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
begin
  if old."cuerpo" is distinct from new."cuerpo" then
    perform registrar_historial_texto('novedad', old."id", 'cuerpo', old."cuerpo");
  end if;
  return new;
end;
$$;

-- Al cambiar una plantilla de email, guarda la anterior.
CREATE FUNCTION public.trg_historial_plantillas_email() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
begin
  if old."plantillaAsignacion" is distinct from new."plantillaAsignacion" then
    perform registrar_historial_texto('plantilla', null, 'plantillaAsignacion', old."plantillaAsignacion");
  end if;
  if old."plantillaDatosCompletados" is distinct from new."plantillaDatosCompletados" then
    perform registrar_historial_texto('plantilla', null, 'plantillaDatosCompletados', old."plantillaDatosCompletados");
  end if;
  if old."plantillaPagoRegistrado" is distinct from new."plantillaPagoRegistrado" then
    perform registrar_historial_texto('plantilla', null, 'plantillaPagoRegistrado', old."plantillaPagoRegistrado");
  end if;
  if old."plantillaInvitacionFamilia" is distinct from new."plantillaInvitacionFamilia" then
    perform registrar_historial_texto('plantilla', null, 'plantillaInvitacionFamilia', old."plantillaInvitacionFamilia");
  end if;
  -- Y las de WhatsApp (v82.4). Nacen vacías (null) y el historial no
  -- admite null: la primera vez haría fallar el guardado entero.
  if old."plantillaWhatsappDatos" is distinct from new."plantillaWhatsappDatos" then
    perform registrar_historial_texto('plantilla', null, 'plantillaWhatsappDatos', coalesce(old."plantillaWhatsappDatos", ''));
  end if;
  if old."plantillaWhatsappMusica" is distinct from new."plantillaWhatsappMusica" then
    perform registrar_historial_texto('plantilla', null, 'plantillaWhatsappMusica', coalesce(old."plantillaWhatsappMusica", ''));
  end if;
  if old."plantillaWhatsappPagos" is distinct from new."plantillaWhatsappPagos" then
    perform registrar_historial_texto('plantilla', null, 'plantillaWhatsappPagos', coalesce(old."plantillaWhatsappPagos", ''));
  end if;
  if old."plantillaWhatsappEnlace" is distinct from new."plantillaWhatsappEnlace" then
    perform registrar_historial_texto('plantilla', null, 'plantillaWhatsappEnlace', coalesce(old."plantillaWhatsappEnlace", ''));
  end if;
  if old."plantillaWhatsappAvisoPago" is distinct from new."plantillaWhatsappAvisoPago" then
    perform registrar_historial_texto('plantilla', null, 'plantillaWhatsappAvisoPago', coalesce(old."plantillaWhatsappAvisoPago", ''));
  end if;
  if old."plantillaWhatsappRecordatorioTablon" is distinct from new."plantillaWhatsappRecordatorioTablon" then
    perform registrar_historial_texto('plantilla', null, 'plantillaWhatsappRecordatorioTablon', coalesce(old."plantillaWhatsappRecordatorioTablon", ''));
  end if;
  return new;
end;
$$;



-- El nombre de un colaborador es el de su ficha de invitado (v72.7, norma
-- 7). Antes se copiaba al hacerle colaborador y, si después se corregía la
-- ficha («Pacheo» → «Pacheco»), la copia se quedaba con la errata en la
-- Lista, el tablón, los correos y el acuse, sin ningún sitio donde
-- cambiarla. Lo mantiene la base: al guardar un colaborador enganchado a
-- un invitado (aunque el cliente mande una copia vieja) y al cambiar el
-- nombre o el apellido de ese invitado. Mismo formato que nombreCompleto.
CREATE FUNCTION public.trg_nombre_colaborador_de_su_ficha() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_nombre text;
begin
  if new."invitadoId" is null then
    return new;
  end if;
  select trim(coalesce(i."apellido", '')) || ', ' || trim(coalesce(i."nombre", '')) into v_nombre
  from invitados i where i."id" = new."invitadoId";
  if found then
    new."nombre" := v_nombre;
  end if;
  return new;
end;
$$;

CREATE FUNCTION public.trg_nombre_colaborador_al_cambiar_ficha() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  update colaboradores
  set "nombre" = trim(coalesce(new."apellido", '')) || ', ' || trim(coalesce(new."nombre", ''))
  where "invitadoId" = new."id"
    and "nombre" is distinct from trim(coalesce(new."apellido", '')) || ', ' || trim(coalesce(new."nombre", ''));
  return null;
end;
$$;

REVOKE EXECUTE ON FUNCTION public.trg_nombre_colaborador_de_su_ficha() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.trg_nombre_colaborador_al_cambiar_ficha() FROM public, anon, authenticated;

-- >>> MODO LOCAL: funciones
-- ------------------------------------------------------------
-- Modo local (local/LEEME.md)
-- ------------------------------------------------------------

-- Qué lleva el Mac mientras está activo: llegadas, mesas, pagos, bajas de
-- última hora, tiempos reales y programación de Multimedia. Lo demás
-- (fotos, opiniones, canciones, textos, cuentas) sigue siendo de la nube.
-- UNA sola lista para los dos lados: la nube se cierra con ella y el Mac no
-- deja cambiar nada de fuera de ella.
CREATE OR REPLACE FUNCTION public.modo_local_campos() RETURNS jsonb
    LANGUAGE sql IMMUTABLE
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select '{
    "invitados": ["presente", "mesa", "pagado", "confirmado", "noAsiste", "bajaUltimaHora",
                  "sinSitioPropio", "invitaEvento", "pagoPendienteHasta", "plazosPago"],
    "mesas": ["numero", "capacidad", "posX", "posY", "bloqueada", "turnoSentar"],
    "evento": ["asistenciaAbierta", "cronogramaReales", "cronogramaBloques", "cronogramaHoraInicio",
               "cronogramaHoraFin", "cortinillaRealce", "botonesVideo", "pantallaPrincipal",
               "acomodacionTerminada", "acomodaciones", "tamanoMesasPlano"]
  }'::jsonb;
$$;

CREATE OR REPLACE FUNCTION public.modo_local_activo() RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select coalesce((select m.activo from modo_local m where m.id), false);
$$;

CREATE OR REPLACE FUNCTION public.modo_local_huella(p_llave text) RETURNS text
    LANGUAGE sql IMMUTABLE
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select encode(sha256(convert_to(coalesce(p_llave, ''), 'UTF8')), 'hex');
$$;
REVOKE EXECUTE ON FUNCTION public.modo_local_huella(text) FROM PUBLIC, anon, authenticated;

-- La llave del Mac: la crea el anfitrión, dura 45 días y solo abre las
-- funciones modo_local_*. Con el modo local ya activo se renueva sin
-- cambiar de sesión (el Mac perdió la suya); si no, empieza otra.
CREATE OR REPLACE FUNCTION public.anfitrion_modo_local_llave(p_token uuid) RETURNS text
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_llave text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if p_token is null or p_token is distinct from (select "token" from anfitrion_secreto limit 1) then
    raise exception 'Token no válido';
  end if;
  insert into modo_local as m (id, sesion, llave, caduca)
  values (true, gen_random_uuid(), modo_local_huella(v_llave), now() + interval '45 days')
  on conflict (id) do update set
    llave = excluded.llave, caduca = excluded.caduca,
    sesion = case when m.activo then m.sesion else excluded.sesion end,
    "creadaEn" = now(),
    "preparadoEn" = case when m.activo then m."preparadoEn" end,
    "activadoEn" = case when m.activo then m."activadoEn" end,
    "terminadoEn" = null;
  return v_llave;
end;
$$;
REVOKE EXECUTE ON FUNCTION public.anfitrion_modo_local_llave(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.anfitrion_modo_local_llave(uuid) TO authenticated;

-- «Emergencia»: vuelve a mandar la nube aunque el Mac no haya subido lo
-- suyo (se ha roto, no está). No se pierde nada: si luego aparece, sube lo
-- que tenía y lo que choque con lo hecho aquí se le pregunta a él.
CREATE OR REPLACE FUNCTION public.anfitrion_modo_local_abrir(p_token uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if p_token is null or p_token is distinct from (select "token" from anfitrion_secreto limit 1) then
    raise exception 'Token no válido';
  end if;
  update modo_local set activo = false where id;
end;
$$;
REVOKE EXECUTE ON FUNCTION public.anfitrion_modo_local_abrir(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.anfitrion_modo_local_abrir(uuid) TO authenticated;

-- ¿Vale esta llave? Devuelve su sesión (o nada). Bloquea la fila: dos
-- subidas a la vez van una detrás de otra.
CREATE OR REPLACE FUNCTION public.modo_local_sesion(p_llave text) RETURNS uuid
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select m.sesion from modo_local m
  where m.id and m.llave = modo_local_huella(p_llave) and m.caduca > now() and m."terminadoEn" is null
  for update;
$$;
REVOKE EXECUTE ON FUNCTION public.modo_local_sesion(text) FROM PUBLIC, anon, authenticated;

-- La copia para el Mac. Nunca van: la llave del anfitrión, las de Resend,
-- las contraseñas, los avisos, las fotos de la fiesta ni las opiniones.
CREATE OR REPLACE FUNCTION public.modo_local_copia() RETURNS jsonb
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select jsonb_build_object(
    'evento', (select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from evento x),
    'mesas', (select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from mesas x),
    'invitados', (select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from invitados x),
    'colaboradores', (select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from colaboradores x),
    'anfitriones', (select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from anfitriones x),
    'gastos', (select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from gastos x),
    'novedades', (select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from novedades x),
    'orden_familias', (select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from orden_familias x),
    'fotos_familiares', (select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from fotos_familiares x),
    'qr_familias', (select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from qr_familias x),
    'qr_mesas', (select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from qr_mesas x)
  );
$$;
REVOKE EXECUTE ON FUNCTION public.modo_local_copia() FROM PUBLIC, anon, authenticated;

-- Preparar (p_activar false) y Activar (true). Activar es todo a la vez: la
-- última copia Y el cierre de la nube, en la misma transacción; así lo que
-- empieza el Mac es exactamente lo que había aquí.
CREATE OR REPLACE FUNCTION public.modo_local_exportar(p_llave text, p_activar boolean DEFAULT false) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_sesion uuid := modo_local_sesion(p_llave);
begin
  if v_sesion is null then
    return jsonb_build_object('error', 'llave');
  end if;
  if p_activar then
    -- Nadie escribe en la lista mientras se hace la última copia.
    lock table invitados, mesas, evento in share row exclusive mode;
    update modo_local set activo = true, "activadoEn" = coalesce("activadoEn", now()) where id;
  else
    update modo_local set "preparadoEn" = now() where id;
  end if;
  return jsonb_build_object(
    'sesion', v_sesion,
    'activo', modo_local_activo(),
    'hechaEn', now(),
    'migracion', (select g."nombre" from migraciones_aplicadas g order by g."aplicadaEn" desc, g."nombre" desc limit 1),
    'cuentas', (
      select coalesce(jsonb_agg(jsonb_build_object('id', u.id, 'email', u.email)), '[]'::jsonb)
      from auth.users u
      where u.email_confirmed_at is not null
        and (exists (select 1 from anfitriones a where a."authUserId" = u.id)
          or exists (select 1 from colaboradores c where c."authUserId" = u.id))
    ),
    'tablas', modo_local_copia()
  );
end;
$$;
REVOKE EXECUTE ON FUNCTION public.modo_local_exportar(text, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.modo_local_exportar(text, boolean) TO anon, authenticated;

-- Los archivos que hacen falta esa noche (portada, plano, cortinilla, fotos
-- de los matrimonios). Las de la fiesta y los vídeos del álbum, no.
CREATE OR REPLACE FUNCTION public.modo_local_archivos(p_llave text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if modo_local_sesion(p_llave) is null then
    return jsonb_build_object('error', 'llave');
  end if;
  return jsonb_build_object('archivos', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'cajon', o.bucket_id, 'ruta', o.name, 'publico', b.public, 'cambiadoEn', o.updated_at,
      'tipo', o.metadata->>'mimetype', 'bytes', o.metadata->'size')), '[]'::jsonb)
    from storage.objects o join storage.buckets b on b.id = o.bucket_id
    where o.bucket_id in ('imagenes-evento', 'og-imagen', 'cronograma', 'musica-ambiental', 'musica-fondo', 'fotos-matrimonios')
  ));
end;
$$;
REVOKE EXECUTE ON FUNCTION public.modo_local_archivos(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.modo_local_archivos(text) TO anon, authenticated;

-- Las fotos de los matrimonios están en un cajón cerrado: el Mac las baja
-- con su llave en la cabecera «x-modo-local», como el pase del álbum.
CREATE OR REPLACE FUNCTION public.modo_local_pase_vale() RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select exists (
    select 1 from modo_local m
    where m.id and m.caduca > now() and m."terminadoEn" is null
      and m.llave = modo_local_huella(coalesce(nullif(current_setting('request.headers', true), ''), '{}')::json ->> 'x-modo-local')
  );
$$;
REVOKE EXECUTE ON FUNCTION public.modo_local_pase_vale() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.modo_local_pase_vale() TO anon, authenticated;

-- Lo que hay ahora en esa fila, o nada.
CREATE OR REPLACE FUNCTION public.modo_local_fila(p_tabla text, p_fila text) RETURNS jsonb
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  return case p_tabla
    when 'invitados' then (select to_jsonb(i) from invitados i where i."id" = p_fila::uuid)
    when 'mesas' then (select to_jsonb(m) from mesas m where m."numero" = p_fila::integer)
    when 'evento' then (select to_jsonb(e) from evento e where e."id")
  end;
end;
$$;
REVOKE EXECUTE ON FUNCTION public.modo_local_fila(text, text) FROM PUBLIC, anon, authenticated;

-- Escribe esos campos, y solo esos, en esa fila.
CREATE OR REPLACE FUNCTION public.modo_local_escribir(p_tabla text, p_fila text, p_valores jsonb) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_campos text[];
  v_clave text := case p_tabla when 'mesas' then 'numero' else 'id' end;
begin
  v_campos := (select array_agg(k) from jsonb_object_keys(p_valores) k);
  if v_campos is null then
    return;
  end if;
  if exists (select 1 from unnest(v_campos) k where not coalesce(modo_local_campos()->p_tabla ? k, false)) then
    raise exception 'Ese dato no lo lleva el Mac: % (%)', p_tabla, array_to_string(v_campos, ', ');
  end if;
  perform set_config('eventos.modo_local', 'subiendo', true);
  perform set_config('eventos.recalculo_aviso_activo', 'off', true);
  execute format(
    'update public.%1$I t set %2$s where t.%3$I::text = $2',
    p_tabla,
    (select string_agg(format('%1$I = (jsonb_populate_record(null::public.%2$I, $1)).%1$I', k, p_tabla), ', ') from unnest(v_campos) k),
    v_clave
  ) using p_valores, p_fila;
  perform set_config('eventos.modo_local', '', true);
end;
$$;
REVOKE EXECUTE ON FUNCTION public.modo_local_escribir(text, text, jsonb) FROM PUBLIC, anon, authenticated;

-- Un cambio del Mac. La regla, explícita y sin mirar ninguna hora: se
-- aplica solo si la nube sigue teniendo lo que el Mac vio antes de
-- cambiarlo. Si ya tiene lo nuevo, no hay nada que hacer. Si tiene una
-- tercera cosa, es un conflicto: no se toca y se guardan las dos.
CREATE OR REPLACE FUNCTION public.modo_local_aplicar(p_op jsonb) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_tabla text := p_op->>'tabla';
  v_fila text := p_op->>'fila';
  v_antes jsonb := coalesce(nullif(p_op->'antes', 'null'::jsonb), '{}'::jsonb);
  v_despues jsonb := p_op->'despues';
  v_hay jsonb;
  v_nube jsonb;
begin
  if v_tabla not in ('invitados', 'mesas', 'evento') or jsonb_typeof(v_despues) is distinct from 'object' then
    return jsonb_build_object('resultado', 'error', 'detalle', 'Operación no válida');
  end if;
  for v_hay in execute format('select to_jsonb(t) from public.%I t where t.%I::text = $1 for update',
    v_tabla, case v_tabla when 'mesas' then 'numero' else 'id' end) using v_fila
  loop
    null; -- una fila como mucho: la deja bloqueada y en v_hay (nada, si no está)
  end loop;

  if v_hay is null then
    -- Solo una mesa puede ser nueva; a un invitado borrado aquí no se le
    -- resucita sin preguntar.
    if v_tabla = 'mesas' and p_op->>'accion' = 'nueva' then
      perform set_config('eventos.modo_local', 'subiendo', true);
      insert into mesas ("numero") values (v_fila::integer);
      perform modo_local_escribir(v_tabla, v_fila, v_despues);
      return jsonb_build_object('resultado', 'aplicada');
    end if;
    return jsonb_build_object('resultado', 'conflicto', 'detalle', 'Ya no está en la nube');
  end if;

  v_nube := (select jsonb_object_agg(k, v_hay->k) from jsonb_object_keys(v_despues) k);
  if v_nube = v_despues then
    return jsonb_build_object('resultado', 'igual');
  end if;
  if exists (
    select 1 from jsonb_object_keys(v_despues) k
    where v_hay->k is distinct from v_despues->k and v_hay->k is distinct from v_antes->k
  ) then
    return jsonb_build_object('resultado', 'conflicto', 'nube', v_nube);
  end if;
  perform modo_local_escribir(v_tabla, v_fila, v_despues);
  return jsonb_build_object('resultado', 'aplicada', 'nube', v_nube);
end;
$$;
REVOKE EXECUTE ON FUNCTION public.modo_local_aplicar(jsonb) FROM PUBLIC, anon, authenticated;

-- Los conflictos sin decidir, por fila y campo: lo que había al empezar, lo
-- último del Mac y lo que hay ahora aquí.
CREATE OR REPLACE FUNCTION public.modo_local_abiertos() RETURNS TABLE(sesion uuid, tabla text, fila text, campo text, inicial jsonb, mac jsonb, nube jsonb)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select c.sesion, c.tabla, c.fila, c.campo,
    (select o.antes->c.campo from modo_local_operaciones o
     where o.sesion = c.sesion and o.tabla = c.tabla and o.fila = c.fila and o.despues ? c.campo
     order by o.orden limit 1),
    (select o.despues->c.campo from modo_local_operaciones o
     where o.sesion = c.sesion and o.tabla = c.tabla and o.fila = c.fila and o.despues ? c.campo
     order by o.orden desc limit 1),
    modo_local_fila(c.tabla, c.fila)->c.campo
  from (
    select distinct o.sesion, o.tabla, o.fila, k.campo
    from modo_local_operaciones o cross join lateral jsonb_object_keys(o.despues) as k(campo)
    where o.resultado in ('conflicto', 'error') and o."resueltaEn" is null
  ) c;
$$;
REVOKE EXECUTE ON FUNCTION public.modo_local_abiertos() FROM PUBLIC, anon, authenticated;

-- Los que se resuelven solos, con una regla clara: al final las dos partes
-- dicen lo mismo, o el Mac acabó dejándolo como estaba al empezar (entonces
-- solo cambió la nube, y vale la nube).
CREATE OR REPLACE FUNCTION public.modo_local_repasar() RETURNS void
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  update modo_local_operaciones o set "resueltaEn" = now(), resolucion = 'sola'
  where o.resultado in ('conflicto', 'error') and o."resueltaEn" is null
    and modo_local_fila(o.tabla, o.fila) is not null
    and not exists (
      select 1 from modo_local_abiertos() a
      where a.sesion = o.sesion and a.tabla = o.tabla and a.fila = o.fila and o.despues ? a.campo
        and a.mac is distinct from a.nube and a.mac is distinct from a.inicial
    );
$$;
REVOKE EXECUTE ON FUNCTION public.modo_local_repasar() FROM PUBLIC, anon, authenticated;

-- Sube un lote. Cada operación, una sola vez aunque llegue diez (si se cortó
-- la conexión y el Mac no supo si había llegado): la repetida devuelve lo
-- que pasó la primera vez. Una que falle no frena a las demás.
CREATE OR REPLACE FUNCTION public.modo_local_subir(p_llave text, p_operaciones jsonb) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_op jsonb;
  v_r jsonb;
  v_previa text;
  v_salida jsonb := '[]'::jsonb;
begin
  if modo_local_sesion(p_llave) is null then
    return jsonb_build_object('error', 'llave');
  end if;
  for v_op in
    select x.value from jsonb_array_elements(coalesce(p_operaciones, '[]'::jsonb)) x
    order by (x.value->>'orden')::bigint
  loop
    v_previa := (select o.resultado from modo_local_operaciones o where o.id = (v_op->>'id')::uuid);
    if v_previa is null then
      begin
        v_r := modo_local_aplicar(v_op);
      exception when others then
        v_r := jsonb_build_object('resultado', 'error', 'detalle', sqlerrm);
      end;
      insert into modo_local_operaciones (id, sesion, orden, tabla, fila, antes, despues, "hechaEn", resultado, nube, detalle)
      values ((v_op->>'id')::uuid, (v_op->>'sesion')::uuid, (v_op->>'orden')::bigint, v_op->>'tabla', v_op->>'fila',
        v_op->'antes', v_op->'despues', (v_op->>'hechaEn')::timestamptz, v_r->>'resultado', v_r->'nube', v_r->>'detalle');
      v_previa := v_r->>'resultado';
    end if;
    v_salida := v_salida || jsonb_build_object('id', v_op->>'id', 'resultado', v_previa);
  end loop;
  perform modo_local_repasar();
  return jsonb_build_object('resultados', v_salida, 'conflictos', (select count(*) from modo_local_abiertos()));
end;
$$;
REVOKE EXECUTE ON FUNCTION public.modo_local_subir(text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.modo_local_subir(text, jsonb) TO anon, authenticated;

-- Terminar: la nube se abre solo si ha llegado TODO lo que el Mac dice que
-- tiene. Repetirlo (se cortó la respuesta) dice otra vez que sí. Un Mac de
-- una sesión anterior (hubo «Emergencia» y después otra llave) también puede
-- acabar la suya; la de ahora no se toca.
CREATE OR REPLACE FUNCTION public.modo_local_terminar(p_llave text, p_sesion uuid, p_total integer) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_hay integer := (select count(*) from modo_local_operaciones o where o.sesion = p_sesion);
begin
  perform 1 from modo_local m
  where m.id and m.llave = modo_local_huella(p_llave) and m.caduca > now() for update;
  if not found then
    return jsonb_build_object('error', 'llave');
  end if;
  if v_hay is distinct from p_total then
    return jsonb_build_object('error', 'faltan', 'hay', v_hay);
  end if;
  update modo_local set activo = false, "terminadoEn" = coalesce("terminadoEn", now()) where id and sesion = p_sesion;
  return jsonb_build_object('ok', true, 'conflictos', (select count(*) from modo_local_abiertos()));
end;
$$;
REVOKE EXECUTE ON FUNCTION public.modo_local_terminar(text, uuid, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.modo_local_terminar(text, uuid, integer) TO anon, authenticated;

-- Para la ventana del anfitrión: cómo está, cuánto ha subido y lo que le
-- toca decidir, con el nombre de quien es.
CREATE OR REPLACE FUNCTION public.anfitrion_modo_local_estado(p_token uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if p_token is null or p_token is distinct from (select "token" from anfitrion_secreto limit 1) then
    raise exception 'Token no válido';
  end if;
  return jsonb_build_object(
    'estado', (select to_jsonb(m) - 'llave' - 'id' from modo_local m where m.id),
    'subidas', (
      select coalesce(jsonb_object_agg(r.resultado, r.n), '{}'::jsonb)
      from (select o.resultado, count(*) as n from modo_local_operaciones o
            where o.sesion = (select m.sesion from modo_local m where m.id) group by o.resultado) r
    ),
    'conflictos', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'tabla', f.tabla, 'fila', f.fila, 'esta', f.esta,
        'nombre', case f.tabla
          when 'invitados' then coalesce((select trim(both ', ' from coalesce(i."apellido", '') || ', ' || coalesce(i."nombre", '')) from invitados i where i."id"::text = f.fila), 'Un invitado que ya no está')
          when 'mesas' then 'Mesa ' || f.fila
          else 'El evento' end,
        'campos', f.campos) order by f.tabla, f.fila), '[]'::jsonb)
      from (
        select a.tabla, a.fila, modo_local_fila(a.tabla, a.fila) is not null as esta,
          jsonb_agg(jsonb_build_object('campo', a.campo, 'inicial', a.inicial, 'mac', a.mac, 'nube', a.nube) order by a.campo) as campos
        from modo_local_abiertos() a group by a.tabla, a.fila
      ) f
    )
  );
end;
$$;
REVOKE EXECUTE ON FUNCTION public.anfitrion_modo_local_estado(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.anfitrion_modo_local_estado(uuid) TO authenticated;

-- Él decide: vale lo del Mac o lo de la nube. `p_visto`, lo de la nube que
-- tenía delante al decidir: si ha cambiado desde entonces, se le vuelve a
-- preguntar. Las dos versiones se quedan en modo_local_operaciones.
CREATE OR REPLACE FUNCTION public.anfitrion_modo_local_decidir(p_token uuid, p_tabla text, p_fila text, p_vale text, p_visto jsonb) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_mac jsonb;
  v_nube jsonb;
begin
  if p_token is null or p_token is distinct from (select "token" from anfitrion_secreto limit 1) then
    raise exception 'Token no válido';
  end if;
  if p_vale not in ('mac', 'nube') then
    raise exception 'Hay que elegir entre el Mac y la nube';
  end if;
  perform 1 from modo_local where id for update;
  v_mac := (select jsonb_object_agg(a.campo, a.mac) from modo_local_abiertos() a where a.tabla = p_tabla and a.fila = p_fila);
  v_nube := (select jsonb_object_agg(a.campo, a.nube) from modo_local_abiertos() a where a.tabla = p_tabla and a.fila = p_fila);
  if v_mac is null then
    return jsonb_build_object('ok', true);
  end if;
  if v_nube is distinct from p_visto then
    return jsonb_build_object('error', 'cambiado');
  end if;
  if p_vale = 'mac' and modo_local_fila(p_tabla, p_fila) is not null then
    perform modo_local_escribir(p_tabla, p_fila, v_mac);
  end if;
  update modo_local_operaciones o set "resueltaEn" = now(), resolucion = p_vale
  where o.tabla = p_tabla and o.fila = p_fila and o.resultado in ('conflicto', 'error') and o."resueltaEn" is null;
  return jsonb_build_object('ok', true);
end;
$$;
REVOKE EXECUTE ON FUNCTION public.anfitrion_modo_local_decidir(uuid, text, text, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.anfitrion_modo_local_decidir(uuid, text, text, text, jsonb) TO authenticated;

-- La nube, cerrada para lo que lleva el Mac. Va en un trigger y no en cada
-- función: así no se escapa ninguna (tampoco Deshacer ni salir de Pruebas).
-- Los invitados siguen con lo suyo: fotos, opinión y canciones.
CREATE OR REPLACE FUNCTION public.trg_modo_local_cerrado() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if coalesce(current_setting('eventos.modo_local', true), '') = 'subiendo' or not modo_local_activo() then
    return case when TG_OP = 'DELETE' then old else new end;
  end if;
  if TG_OP = 'UPDATE' and not exists (
    select 1 from jsonb_array_elements_text(modo_local_campos()->TG_TABLE_NAME::text) as c(campo)
    where to_jsonb(new)->c.campo is distinct from to_jsonb(old)->c.campo
  ) then
    return new;
  end if;
  raise exception 'El evento está en modo local: esto se cambia en el Mac del local, no aquí.';
end;
$$;
-- <<< MODO LOCAL: funciones


-- ============================================================
-- 5. AVISOS AUTOMÁTICOS (TRIGGERS)
-- ============================================================
-- Se disparan solos cuando cambia una fila. Son los que mantienen
-- al día el aviso pendiente de cada invitado, invalidan una
-- invitación cuando cambian los datos de la familia y guardan el
-- texto anterior para poder deshacer.

CREATE TRIGGER colaboradores_nombre_de_su_ficha BEFORE INSERT OR UPDATE ON public.colaboradores FOR EACH ROW EXECUTE FUNCTION public.trg_nombre_colaborador_de_su_ficha();

CREATE TRIGGER fotos_familiares_avisar_anfitrion AFTER INSERT OR UPDATE OF url ON public.fotos_familiares FOR EACH ROW EXECUTE FUNCTION public.trg_avisar_anfitrion_foto();

CREATE TRIGGER invitados_anio_boda_pareja AFTER INSERT OR UPDATE OF "anioBoda", "rolFamiliar", "grupoFamiliar", apellido ON public.invitados FOR EACH ROW EXECUTE FUNCTION public.trg_igualar_anio_boda_pareja();

CREATE TRIGGER invitados_avisar_anfitrion AFTER UPDATE ON public.invitados REFERENCING OLD TABLE AS viejos NEW TABLE AS nuevos FOR EACH STATEMENT EXECUTE FUNCTION public.trg_avisar_anfitrion_progreso();

CREATE TRIGGER invitados_clave_tablon BEFORE INSERT ON public.invitados FOR EACH ROW EXECUTE FUNCTION public.trg_clave_tablon();

CREATE TRIGGER invitados_invalidar_invitacion AFTER INSERT OR UPDATE OF confirmado, pagado, mesa, "grupoFamiliar", apellido ON public.invitados FOR EACH ROW EXECUTE FUNCTION public.trg_invalidar_invitacion_familia();

CREATE TRIGGER invitados_mudar_datos_familia AFTER UPDATE OF "grupoFamiliar", apellido ON public.invitados FOR EACH ROW EXECUTE FUNCTION public.trg_mudar_datos_familia();

CREATE TRIGGER invitados_nombre_colaborador AFTER INSERT OR UPDATE OF nombre, apellido ON public.invitados FOR EACH ROW EXECUTE FUNCTION public.trg_nombre_colaborador_al_cambiar_ficha();

CREATE TRIGGER invitados_pago_y_asistencia BEFORE INSERT OR UPDATE ON public.invitados FOR EACH ROW EXECUTE FUNCTION public.trg_pago_y_asistencia();

CREATE TRIGGER invitados_recalcular_aviso BEFORE INSERT OR UPDATE ON public.invitados FOR EACH ROW EXECUTE FUNCTION public.trg_recalcular_aviso_pendiente();

CREATE TRIGGER trg_historial_novedad_cuerpo AFTER UPDATE OF cuerpo ON public.novedades FOR EACH ROW EXECUTE FUNCTION public.trg_historial_novedad_cuerpo();

CREATE TRIGGER trg_historial_plantillas_email AFTER UPDATE ON public.evento FOR EACH ROW EXECUTE FUNCTION public.trg_historial_plantillas_email();

CREATE TRIGGER trg_sincronizar_email_colaborador AFTER UPDATE OF email ON auth.users FOR EACH ROW WHEN (((old.email)::text IS DISTINCT FROM (new.email)::text)) EXECUTE FUNCTION public.sincronizar_email_colaborador();

CREATE TRIGGER trg_vincular_cuenta_nueva AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.vincular_cuenta_nueva();



-- >>> MODO LOCAL: avisos automáticos
-- Los últimos de los BEFORE (van por orden alfabético): miran la fila como
-- la dejan los demás.
CREATE OR REPLACE TRIGGER zz_modo_local_cerrado BEFORE INSERT OR UPDATE OR DELETE ON public.invitados FOR EACH ROW EXECUTE FUNCTION public.trg_modo_local_cerrado();
CREATE OR REPLACE TRIGGER zz_modo_local_cerrado BEFORE INSERT OR UPDATE OR DELETE ON public.mesas FOR EACH ROW EXECUTE FUNCTION public.trg_modo_local_cerrado();
CREATE OR REPLACE TRIGGER zz_modo_local_cerrado BEFORE INSERT OR UPDATE OR DELETE ON public.evento FOR EACH ROW EXECUTE FUNCTION public.trg_modo_local_cerrado();

-- El Mac baja las fotos de los matrimonios con su llave (modo_local_pase_vale).
DROP POLICY IF EXISTS modo_local_ver ON storage.objects;
CREATE POLICY modo_local_ver ON storage.objects FOR SELECT TO anon USING (bucket_id = 'fotos-matrimonios' AND public.modo_local_pase_vale());
-- <<< MODO LOCAL: avisos automáticos


-- ============================================================
-- 6. PERMISOS DE LECTURA Y ESCRITURA (RLS)
-- ============================================================
-- Todas las tablas tienen la seguridad por fila activada. Solo
-- cuatro permiten lectura pública, que es lo que necesita la página
-- de la boda para verse sin entrar: los datos del evento, las fotos
-- de familia, las mesas y el orden de las familias.
--
-- El resto no tiene NINGUNA política. Eso significa que desde fuera
-- no se puede leer ni escribir nada: solo se llega a través de las
-- funciones de la sección 4. Ni la lista de invitados, ni los
-- emails, ni las llaves.

alter table public.evento enable row level security;
alter table public.invitados enable row level security;
alter table public.colaboradores enable row level security;
alter table public.mesas enable row level security;
alter table public.orden_familias enable row level security;
alter table public.fotos_familiares enable row level security;
alter table public.novedades enable row level security;
alter table public.gastos enable row level security;
alter table public.avisos_enviados enable row level security;
alter table public.historial_texto enable row level security;
alter table public.anfitriones enable row level security;
alter table public.anfitrion_secreto enable row level security;
alter table public.config_secretos enable row level security;
alter table public.tablon_secreto enable row level security;
alter table public.tablon_accesos enable row level security;
alter table public.fotos_fiesta enable row level security;
alter table public.fotos_fiesta_intentos enable row level security;
alter table public.deshacer_snapshot enable row level security;
alter table public.modo_pruebas_snapshot enable row level security;
alter table public.migraciones_aplicadas enable row level security;

-- `evento` NO se lee directamente (v63): guarda el enlace del grupo de
-- WhatsApp, el primer filtro para llegar al tablón, y el email del
-- anfitrión. Se lee con evento_publico() (sin eso), anfitrion_evento()
-- (entero) y colaborador_enlace_whatsapp() (el enlace, con permiso).
REVOKE SELECT ON public.evento FROM anon, authenticated;

-- Solo el equipo (v63.2): sin cuenta se veían los apellidos de las
-- familias invitadas. Las fotos por familia, el anfitrión y sus
-- colaboradores; el orden de las familias, solo el anfitrión.
CREATE POLICY lectura_equipo ON public.fotos_familiares FOR SELECT TO authenticated USING ((public.es_anfitrion() OR public.es_colaborador()));
REVOKE SELECT ON public.fotos_familiares FROM anon;

CREATE POLICY lectura_publica ON public.mesas FOR SELECT USING (true);

CREATE POLICY lectura_anfitrion ON public.orden_familias FOR SELECT TO authenticated USING (public.es_anfitrion());
REVOKE SELECT ON public.orden_familias FROM anon;

-- De lectura pública quedan las mesas y el registro de migraciones. Este
-- no es para la web: es para comprobar desde fuera qué SQL está ejecutado.
CREATE POLICY lectura_publica ON public.migraciones_aplicadas FOR SELECT USING (true);



-- ============================================================
-- 7. CARPETAS DE ARCHIVOS (STORAGE)
-- ============================================================
-- Cuatro carpetas públicas de lectura: cualquiera puede ver o oír
-- lo que hay dentro (hace falta para la página y para el mando de
-- música), pero solo el anfitrión puede subir, cambiar o borrar.

insert into storage.buckets (id, name, public) values ('musica-ambiental', 'musica-ambiental', true)
  on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('og-imagen', 'og-imagen', true)
  on conflict (id) do nothing;
-- La portada y la plantilla de invitación: en el cajón, no dentro de la
-- fila de `evento` (2026-09-24, v44). Público como og-imagen: la portada
-- la ve cualquiera que abra el tablón.
insert into storage.buckets (id, name, public) values ('imagenes-evento', 'imagenes-evento', true)
  on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('cronograma', 'cronograma', true)
  on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('musica-fondo', 'musica-fondo', true)
  on conflict (id) do nothing;

-- El quinto es CERRADO (public = false), a diferencia de los cuatro de
-- arriba: guarda las fotos de boda y de aniversario de cada matrimonio, y
-- esas no deben poder verse acertando una dirección. Para enseñarlas hay
-- que pedir un enlace temporal (createSignedUrl), ver lib/fotosAlmacen.js.
insert into storage.buckets (id, name, public) values ('fotos-matrimonios', 'fotos-matrimonios', false)
  on conflict (id) do nothing;

CREATE POLICY cronograma_lectura_publica ON storage.objects FOR SELECT USING ((bucket_id = 'cronograma'::text));

CREATE POLICY cronograma_solo_anfitrion_borra ON storage.objects FOR DELETE TO authenticated USING (((bucket_id = 'cronograma'::text) AND public.es_anfitrion()));

CREATE POLICY cronograma_solo_anfitrion_reemplaza ON storage.objects FOR UPDATE TO authenticated USING (((bucket_id = 'cronograma'::text) AND public.es_anfitrion())) WITH CHECK (((bucket_id = 'cronograma'::text) AND public.es_anfitrion()));

CREATE POLICY cronograma_solo_anfitrion_sube ON storage.objects FOR INSERT TO authenticated WITH CHECK (((bucket_id = 'cronograma'::text) AND public.es_anfitrion()));

CREATE POLICY musica_ambiental_lectura_publica ON storage.objects FOR SELECT USING ((bucket_id = 'musica-ambiental'::text));

CREATE POLICY musica_ambiental_solo_anfitrion_borra ON storage.objects FOR DELETE TO authenticated USING (((bucket_id = 'musica-ambiental'::text) AND public.es_anfitrion()));

CREATE POLICY musica_ambiental_solo_anfitrion_escribe ON storage.objects FOR INSERT TO authenticated WITH CHECK (((bucket_id = 'musica-ambiental'::text) AND public.es_anfitrion()));

CREATE POLICY musica_fondo_lectura_publica ON storage.objects FOR SELECT USING ((bucket_id = 'musica-fondo'::text));

CREATE POLICY musica_fondo_solo_anfitrion_borra ON storage.objects FOR DELETE TO authenticated USING (((bucket_id = 'musica-fondo'::text) AND public.es_anfitrion()));

CREATE POLICY musica_fondo_solo_anfitrion_reemplaza ON storage.objects FOR UPDATE TO authenticated USING (((bucket_id = 'musica-fondo'::text) AND public.es_anfitrion())) WITH CHECK (((bucket_id = 'musica-fondo'::text) AND public.es_anfitrion()));

CREATE POLICY musica_fondo_solo_anfitrion_sube ON storage.objects FOR INSERT TO authenticated WITH CHECK (((bucket_id = 'musica-fondo'::text) AND public.es_anfitrion()));

CREATE POLICY imagenes_evento_lectura_publica ON storage.objects FOR SELECT USING ((bucket_id = 'imagenes-evento'::text));

CREATE POLICY imagenes_evento_solo_anfitrion_sube ON storage.objects FOR INSERT TO authenticated WITH CHECK (((bucket_id = 'imagenes-evento'::text) AND public.es_anfitrion()));

CREATE POLICY imagenes_evento_solo_anfitrion_reemplaza ON storage.objects FOR UPDATE TO authenticated USING (((bucket_id = 'imagenes-evento'::text) AND public.es_anfitrion())) WITH CHECK (((bucket_id = 'imagenes-evento'::text) AND public.es_anfitrion()));

CREATE POLICY imagenes_evento_solo_anfitrion_borra ON storage.objects FOR DELETE TO authenticated USING (((bucket_id = 'imagenes-evento'::text) AND public.es_anfitrion()));

CREATE POLICY og_imagen_lectura_publica ON storage.objects FOR SELECT USING ((bucket_id = 'og-imagen'::text));

CREATE POLICY og_imagen_solo_anfitrion_reemplaza ON storage.objects FOR UPDATE TO authenticated USING (((bucket_id = 'og-imagen'::text) AND public.es_anfitrion())) WITH CHECK (((bucket_id = 'og-imagen'::text) AND public.es_anfitrion()));

CREATE POLICY og_imagen_solo_anfitrion_sube ON storage.objects FOR INSERT TO authenticated WITH CHECK (((bucket_id = 'og-imagen'::text) AND public.es_anfitrion()));

-- Los canales en vivo (mando de la música, llegadas), solo para quien
-- puede_usar_canal deja. Además, en el panel de Supabase (Realtime →
-- Settings) está apagado "Allow public access": sin eso, un canal
-- público con el mismo nombre seguiría abierto a cualquiera.
CREATE POLICY canales_leer ON realtime.messages FOR SELECT TO authenticated USING (((realtime.messages.extension = ANY (ARRAY['broadcast'::text, 'presence'::text])) AND public.puede_usar_canal((SELECT realtime.topic()))));

CREATE POLICY canales_escribir ON realtime.messages FOR INSERT TO authenticated WITH CHECK (((realtime.messages.extension = ANY (ARRAY['broadcast'::text, 'presence'::text])) AND public.puede_usar_canal((SELECT realtime.topic()))));

-- El timbre del tablón (v105, lib/canalTablon.js): lo oye cualquiera, también
-- sin sesión (el tablón es `anon`), porque el aviso no lleva nada: solo «ha
-- cambiado algo, vuelve a leer». Escribir en él, solo quien puede_usar_canal
-- deja (canales_escribir): el anfitrión y los colaboradores.
CREATE POLICY canal_tablon_oir ON realtime.messages FOR SELECT TO anon, authenticated USING (((realtime.messages.extension = 'broadcast'::text) AND ((SELECT realtime.topic()) = 'tablon-cambios'::text)));



-- ============================================================
-- 8. FILAS INICIALES
-- ============================================================
-- Las cuatro tablas de una sola fila necesitan que esa fila exista.
-- Las llaves se generan solas y no se escriben aquí: tras ejecutar
-- esto hay que copiar la del anfitrión desde la propia tabla, y la
-- clave de Resend se mete a mano en config_secretos.

insert into evento (id) values (true) on conflict (id) do nothing;
insert into anfitrion_secreto (id) values (true) on conflict (id) do nothing;
insert into tablon_secreto (id) values (true) on conflict (id) do nothing;
insert into config_secretos (id) values (true) on conflict (id) do nothing;

-- Las fotos de matrimonio: las ve cualquiera que haya entrado (anfitrión o
-- colaborador); desde fuera, solo cada matrimonio las suyas, con su pase
-- (fotos_matrimonios_pase, v131.2). Carpetas: "boda" (original, la sube el
-- colaborador), "boda-final" (con plantilla) y "aniversario"; en estas dos
-- últimas solo escribe el anfitrión, porque la condición de carpeta pide
-- exactamente 'boda'.
create policy fotos_matrimonios_ver on storage.objects
  for select to authenticated
  using (bucket_id = 'fotos-matrimonios');

-- Y desde el tablón, cada matrimonio las suyas (v131.2): su foto de boda y
-- la de aniversario, con el pase de la cabecera «x-album»
-- (aniversario_pase_vale). Nada más del cajón.
create policy fotos_matrimonios_pase on storage.objects
  for select to anon
  using (bucket_id = 'fotos-matrimonios' and public.aniversario_pase_vale(name));

create policy fotos_matrimonios_sube on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'fotos-matrimonios'
    and (public.es_anfitrion() or (storage.foldername(name))[1] = 'boda')
  );

create policy fotos_matrimonios_reemplaza on storage.objects
  for update to authenticated
  using (
    bucket_id = 'fotos-matrimonios'
    and (public.es_anfitrion() or (storage.foldername(name))[1] = 'boda')
  )
  with check (
    bucket_id = 'fotos-matrimonios'
    and (public.es_anfitrion() or (storage.foldername(name))[1] = 'boda')
  );

create policy fotos_matrimonios_borra on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'fotos-matrimonios'
    and (public.es_anfitrion() or (storage.foldername(name))[1] = 'boda')
  );

-- Cajón de las fotos de la fiesta (v67): CERRADO, y el propio almacén
-- rechaza lo que pase de 1,5 MB (v68: 132 personas x 2 caben en el plan
-- gratuito) o no sea JPEG (el móvil ya las reduce antes).
-- Sube quien tiene reservada esa ruta (tablon_reservar_foto); ve y borra
-- el anfitrión; su autor solo puede borrar la que ha quitado.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos-fiesta', 'fotos-fiesta', false, 1572864, array['image/jpeg'])
  on conflict (id) do update set public = false, file_size_limit = 1572864, allowed_mime_types = array['image/jpeg'];

-- Y el álbum (v111): el anfitrión sube las copias pequeñas a album/, y las
-- ve quien trae el pase (album_pase_vale).
create policy fotos_fiesta_sube on storage.objects
  for insert to anon, authenticated
  with check (
    bucket_id = 'fotos-fiesta'
    and (public.foto_fiesta_reservada(name) or (public.es_anfitrion() and (storage.foldername(name))[1] = 'album'))
  );

create policy fotos_fiesta_reemplaza on storage.objects
  for update to authenticated
  using (bucket_id = 'fotos-fiesta' and public.es_anfitrion() and (storage.foldername(name))[1] = 'album')
  with check (bucket_id = 'fotos-fiesta' and public.es_anfitrion() and (storage.foldername(name))[1] = 'album');

create policy fotos_fiesta_ver on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'fotos-fiesta' and (public.es_anfitrion() or public.foto_fiesta_quitada(name) or public.album_pase_vale(name)));

create policy fotos_fiesta_borra on storage.objects
  for delete to anon, authenticated
  using (bucket_id = 'fotos-fiesta' and (public.es_anfitrion() or public.foto_fiesta_quitada(name)));

-- Los vídeos del álbum (v128): CERRADO también, y aparte del de las fotos
-- para que ahí los invitados sigan sin poder subir nada de más de 1,5 MB.
-- Solo los sube, cambia y borra el anfitrión; los ve quien trae el pase.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('videos-fiesta', 'videos-fiesta', false, 12582912, array['video/mp4'])
  on conflict (id) do update set public = false, file_size_limit = 12582912, allowed_mime_types = array['video/mp4'];

create policy videos_fiesta_sube on storage.objects
  for insert to authenticated
  with check (bucket_id = 'videos-fiesta' and public.es_anfitrion());

create policy videos_fiesta_reemplaza on storage.objects
  for update to authenticated
  using (bucket_id = 'videos-fiesta' and public.es_anfitrion())
  with check (bucket_id = 'videos-fiesta' and public.es_anfitrion());

create policy videos_fiesta_ver on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'videos-fiesta' and (public.es_anfitrion() or public.album_pase_vale(name)));

create policy videos_fiesta_borra on storage.objects
  for delete to authenticated
  using (bucket_id = 'videos-fiesta' and public.es_anfitrion());


-- ============================================================
-- 9. TAREAS PROGRAMADAS (pg_cron)
-- ============================================================
-- Cada 5 minutos (v127.2; antes, cada hora): las tandas de los emails en
-- tandas (v111.2; v124, el álbum y el de opinión y fotos), de 8 en 8. Con el
-- mismo nombre se sustituye, no se duplica: por eso sigue llamándose
-- 'album-cola'.
select cron.schedule('album-cola', '*/5 * * * *', 'select public.emails_enviar_cola()');

-- Cada 5 minutos (v132.1): ¿salió y llegó cada email? Lo mismo que hace
-- «Emails enviados» abierta, sin depender de abrirla (ver
-- anfitrion_actualizar_estado_avisos). Sin nada por saber, no pregunta.
select cron.schedule('comprobar-entregas', '*/5 * * * *', 'select public.anfitrion_actualizar_estado_avisos((select "token" from public.anfitrion_secreto limit 1))');


-- Fin del archivo.
