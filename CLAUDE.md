# Contexto del proyecto para Claude

**Si algo tiene que sobrevivir, va aquí:** este archivo se relee en cada
conversación; el chat se compacta o se cierra.

**Para qué es la app:** organizar la boda del usuario **y reutilizarla
para otros eventos**; por eso la Zona de Reinicio es permanente. ⚠️ El
día que OTRA persona organice su evento con ella, deja de ser una
actividad personal suya (ver «Autorizo expresamente a que guarden mis
datos»).

## Cómo está ordenado este archivo, y qué se guarda

1. **PARTE 1 — Reglas que hay que obedecer siempre**, numeradas dentro
   de su sección: se citan ("1.6, regla 3") y la app las cuenta. Lo que
   no es una regla (la 1.12) va con viñetas. Se lee antes de tocar nada.
2. **PARTE 2 — Trampas ya pagadas** que **no se pueden vigilar con un
   test** (regla 5 de «Cómo trabajar aquí»). Cada una, de 3 a 8 líneas:
   si crece, se ha colado relato.

⚠️ **Salvaguardas automáticas** (`lib/manual.test.js`): **4.500 palabras
como mucho** (pasar de ahí lo decide él), **ninguna fecha**, **todo
archivo o función que se nombra existe de verdad** y **ninguna frase
copiada en dos secciones**.

⚠️ **Se lee también dentro de la app** (Mi cuenta → «Diseño app»): solo
se dibujan párrafos, listas, código, títulos, negrita y cursiva, y **tras
cada cambio se sella**: `node scripts/sellar-manual.mjs`.

### Qué entra

**Si borro esto, ¿qué error repetiría o qué decisión desharía?** Si
ninguno, no se escribe: el código lo cuenta, git guarda cómo se llegó y
los tests vigilan lo demás. Dicho como él: **o es una norma, o es una
trampa corregida. Lo demás es relato.**

- **Un "no" suyo razonado ES una norma**: si no se conoce, se la vuelvo
  a proponer.
- **Las decisiones van aquí, no en un `DECISIONS.md` aparte**: dos
  archivos contando lo mismo acaban contando cosas distintas.
- **Nada que se presente como "el presente"** (estado, versión, próximos
  pasos): nace caducando. La versión vive en `src/constants.js` y la
  fecha en la base.

### Cuánto motivo

**El motivo se guarda cuando su ausencia provoca un error.**

- **La conclusión**, siempre.
- **El motivo**, solo si sin él alguien —yo— la desharía creyendo que
  simplifica. Basta una línea: *"las fotos viven fuera de la base: son
  100 y se descargarían todas en cada apertura"*.
- **El camino, nunca.** Solo si alguien ya resbaló por él, una frase con
  dónde.

======================================================================

# PARTE 1 — Reglas que hay que obedecer siempre

## 1.1 Cómo trabajar aquí

**Sobre CÓMO trabajo**; cómo es la app, en la 1.2.

1. **Comprobar en la fuente, nunca de memoria.** El código, la versión
   instalada de cada librería (`package.json`) y los paneles o API de
   otras empresas (cambian a menudo) se abren y se comprueban antes de
   afirmar nada. Si no se puede, decirlo. Si hay línea de comandos o
   API, usarla en vez de narrar clics.
2. **Concisión.** La mínima extensión necesaria. **Sin resúmenes finales
   salvo que los pida**, sin repetir código que ya está a la vista, sin
   explicar lo obvio. De los cambios de código, solo las líneas que
   importan. (Se suma a lo de siempre: conclusión primero, lenguaje de
   andar por casa, UN solo siguiente paso.)
3. **"NO DARME LA RAZÓN POR DEFECTO HACE MÁS SEGURA TU APORTACIÓN COMO
   IA."** **Antes de implementar algo nuevo, explicarle en sencillo** qué
   se va a hacer, qué de lo ya hecho toca, si choca con algo (un error, un
   riesgo, un mal enfoque, suyo o mío) y cómo queda más simple; y esperar
   su «sí». Arreglar lo que está roto a la vista no espera: se arregla y
   se le cuenta. Y en el mismo cambio, su norma: lo nuevo se escribe
   dentro de la que actualiza, y la que el cambio deja falsa se corrige o
   se borra.
4. **`lint`, `build` y `test`: los tres, siempre**: cada uno caza lo que
   los otros no ven. Y git no deja subir con el lint o las pruebas en rojo (`.githooks/pre-push`; en una máquina nueva,
   activarlo con `git config core.hooksPath .githooks`).
5. **Al arreglar un fallo, dejar un vigilante.** Si se puede probar, el
   test es parte del arreglo. Solo queda como texto en la PARTE 2 lo que
   no, diciendo dónde vive (Supabase, el iPhone, su Mac, el panel de
   otra empresa).
   ⚠️ **Un test también puede leer el TEXTO del proyecto**, sin ejecutar
   la app (`supabase/schema.test.js`, `src/reglas-del-proyecto.test.js`,
   `src/theme.test.js`). Antes de dar un fallo por no comprobable,
   buscar qué archivo lo delataría.
6. **Comprobar los cálculos.** En cálculos, algoritmos de varios pasos o
   lógica condicional enredada, ejecutarlo o repasarlo paso a paso antes
   de darlo por bueno.
7. **Siempre en español**, salvo que se pida lo contrario.


## 1.2 Normas de estándar de la app

**Repasarlas antes de construir o retocar cualquier pantalla**, y decir
en la propuesta cuáles se han comprobado. Lo fuerza
`scripts/portero-normas.mjs` (en `.claude/settings.json` y en
`~/.claude/settings.json`: él abre Claude Code desde su carpeta personal).

1. **Estandarizar = usar el modelo aprobado de la app.** Colores y
   medidas salen de `theme.js`; si falta un valor, se añade a la escala
   (única salida: `escala-libre:` y el motivo al lado). El aspecto se
   copia de cómo está resuelto lo mismo en la app y, si hay duda, **se
   pregunta en una línea ANTES de tocarlo**. Si una norma suya choca con
   algo que cualquiera reconoce de internet, preguntar por su alcance.
   Medidas y colores los vigila `src/theme.test.js`.
2. **Ventanas tan pequeñas como su contenido**: del ancho de un móvil en
   vertical, también en el ordenador. Toda ventana nueva es una
   `VentanaFlotante`; si crece mucho, lanzadora pequeña + una ventana por
   parte. ⚠️ Las que se usan **mientras se mira otra cosa** —como la Lista
   o Novedades— son ventanas de verdad del sistema
   (`usePopupWindow`); Multimedia, en el ordenador, una página propia
   (`lib/ventanaMusica.js`) que sigue mandando aunque se cierre la app; en
   el móvil, dentro de la app, con la barra de ventanas (`BarraVentanas`).
3. **Todo al alcance del pulgar QUE ELIJA CADA UNO.** La app entera se
   acomoda a esa elección; la derecha es solo lo que sale por defecto
   (ver 1.4).
4. **Siempre con las piezas compartidas**; los lenguajes propios ya
   aprobados —pastilla de inicio, aspecto del mando de Multimedia— se
   respetan tal cual.
   - **Lo que se PULSA** (también desplegables, títulos plegables e
     iconos de las tablas) → `Boton`: relieve, clic y vibración. Los
     apartados de un formulario llevan solo su rótulo y una flecha grande
     (`SeccionPlegable sencilla`). Lo plegado que esconde algo que hay que
     ver, en su franja de otro tono con «Mostrar» / «Ocultar» del lado del
     pulgar (`SeccionPlegable franja`).
   - **Lo que es un LINK** a otro sitio —otra pantalla del login, otra
     web— → `EnlaceTexto`: subrayado y en gris, el estándar de internet.
     Suelto lleva `py-2`: en el móvil un link fino se falla.
   - **Quitar o borrar** → `BotonQuitar`, el mismo círculo rojo en toda
     la app. X = quitar; papelera = para siempre.
   - **Las fotos** → `HuecoFoto` (16:9, mismo marco).
   - **Los botones de un mismo grupo**, todos iguales y del ancho del más
     largo; si un rótulo no cabe, se abrevia.
   - **Icono y texto, mismo hueco**: lo pone la pieza (`Boton`,
     `MenuFlotante`), con iconos que llenan su cuadrado (lo vigila
     `reglas-del-proyecto.test.js`).
5. **Todo plegado y una sola cosa abierta**; en el móvil lo abierto es el
   protagonista, y lo que se abre encima aclara el fondo con `VELO`: tras
   una ventana que atender, todo; tras «Abrir sección…» y cada submenú,
   también todo (tocarlo, un paso atrás); tras otro menú, solo alrededor
   de sus botones.
   Los textos de ayuda, al pie y
   plegados (`<details>`). Todo panel tiene su **salida ARRIBA y a la
   vista**, y salir deja la pantalla como estaba; un formulario acaba en
   **«Guardar» y «Cancelar»**. Una vista previa antes de enviar
   (invitación, acuse) lleva sus botones ARRIBA, del lado del pulgar; la
   del acuse, a pantalla entera (`pantallaEntera` de `ModalFlotante`).
6. **Tablas y listas: una sola línea por fila**, todas de la misma altura
   y sin aire extra (con 140 invitados, una lista con aire no cabe). Si
   no cabe, se ensancha o se recorta. Los anchos de las columnas, **fijos
   y definidos una sola vez**. Lo vigila `reglas-del-proyecto.test.js` en
   la fila del colaborador. **En un formulario, igual:** lo que va junto
   (rótulo, casilla, campo o foto) en una sola línea; si no cabe, se
   estrecha. El botón, **pegado a su rótulo**: nunca al otro extremo de
   una ventana ancha.
7. **Una sola pieza, no sincronizar**: si dos sitios tienen que decir
   siempre lo mismo —un componente, una constante, una función, qué es
   una familia (`claveFamilia`), cómo se nombra a alguien
   (`nombreCompleto`), su email (`emailDeInvitado`) o un importe
   (`euros`)—, comparten la
   definición: dos copias a mano **derivan sin que nadie lo vea**.
8. **La Lista de invitados es la raíz de toda la app** (la norma de
   origen): ahí se editan los datos y de ahí lee todo lo demás. Todos son
   invitados —colaboradores, acomodadores, el anfitrión—: su nombre sale
   de su ficha, y lo que se corrige en la Lista se corrige en toda la app.
   Si algo guarda una copia, la mantiene la base
   (`trg_nombre_colaborador_de_su_ficha`). Por eso, una vista que solo
   reordena o filtra lo que la Lista ya muestra va DENTRO de ella.
9. **Quitar o borrar pregunta antes**, en la ventana de la app
   (`usePreguntaSeguridad`; `BotonQuitar` ya la lleva dentro); lo que
   pasa fuera de la pantalla (una descarga, un envío) avisa en ella al
   terminar, y dónde está. Lo vigila `reglas-del-proyecto.test.js`. Se
   responde «Sí» / «No»; solo lo que borra para siempre dice qué borra
   («Sí, eliminar»), como en internet. Descartar lo escrito: «¿Descartar
   los cambios?», «Sí, descartar» / «No».
10. **Está hecho cuando él lo ha visto**: pedir la captura (mejor del
    móvil) ANTES de dar por hecho un cambio de aspecto. Y construir de
    uno en uno, enseñando cada paso.
11. **Lo que en la vida real va junto —una pareja, una familia— la app
    lo mantiene junto SOLA.** Ante un dato nuevo, preguntarse si debería
    ir junto con el de alguien más («Un matrimonio comparte año y foto
    de boda»). Los datos se recogen persona a persona; cerrados los de una
    familia, cobrar y acreditar van por familia (quien viene solo es la
    suya).
    - un dato compartido vale para todos (el año de boda); una acción,
      para todos (la mesa de la familia) o, si puede haber excepciones,
      **se pregunta con Sí/No si es para toda la familia**, aunque parte
      la lleve otro colaborador (el pago y la llegada, también al
      deshacer);
    - si no se puede cumplir entera, se deja todo como estaba y se avisa
      con la cifra ("son 4 y quedan 2 sitios");
    - si puede escribir un colaborador, que guarda ficha a ficha, la
      regla va en la BASE (trigger);
    - lo que ya estaba mal lo ENCUENTRA la Revisión y lo decide él; la
      fontanería (mover un archivo de sitio) se hace sin preguntar;
    - las excepciones que él marca quedan fuera;
    - ⚠️ por encima, sus reglas: cada colaborador lleva de 10 a 12
      invitados, así que un matrimonio PUEDE tener dos colaboradores, y
      es correcto.
12. **Guardar solo lo que cambió**: con dos escritores a la vez (un
    colaborador, él en el móvil y el Mac, un trigger), guardar la
    colección entera pisaría en silencio lo que el otro acaba de
    guardar. Modelo: `anfitrion_guardar_invitados`. Lo vigilan
    `reglas-del-proyecto.test.js` y `supabase/schema.test.js`.
13. **Un mensaje de error dice en qué se ha podido equivocar, y qué no
    importa**: *"escribe primero tu apellido y después tu nombre; dan
    igual las mayúsculas y las tildes"*. El motivo técnico, aparte y en
    pequeño (`detalle` de `PreguntaSeguridad`). ⚠️ Lo que «no importa»
    se comprueba antes en el código que compara
    (`normalizar_nombre_tablon`).
14. **Lo que ESCRIBE en los datos vive en `lib/`, con pruebas.** Devuelve
    la lista nueva y un `aviso`: si trae texto, o no se hizo el cambio (y
    ahí está el motivo) o se hizo con una salvedad que hay que contar.
    Modelo: `lib/mesas.js`. Lo que solo lee o pinta se queda en la
    pantalla.
15. **Una persona se nombra siempre "Apellido, Nombre"**: en listas,
    desplegables, avisos y preguntas (`nombreCompleto`). Lo vigila
    `reglas-del-proyecto.test.js`.
16. **Una persona, varios papeles** (invitado, colaborador, acomodador).
    Una lista de gente se arma con cada persona una vez y sus papeles al
    lado. Modelo: `personasAsignables` (`lib/cronograma.js`).


## 1.3 Cómo está hecha por dentro

1. **El reparto del código.** Si la lógica de una ventana no la usa nadie
   más, vive entera en su propio fichero bajo `src/vistas/anfitrion/`. Si
   la comparten dos o más, se queda en el cascarón (`VistaAnfitrion.jsx`)
   y se pasa como prop, nunca duplicada.
2. **El anfitrión ve la pantalla de un colaborador sin ser él**
   (`vistaPrevia` en `App.jsx`): se le pasan los datos que ya tiene
   cargados y `VistaColaborador` los filtra. Las funciones `colaborador_*`
   exigen la sesión de ESE colaborador (`auth.uid()`), así que una nueva
   no necesita ninguna excepción para el anfitrión.
3. **Los avisos pendientes se recalculan solos: leer lo que la app TIENE,
   no registrar lo que HACE.** `avisoPendiente` e `invitacionEnviada` los
   recalculan dos triggers de `invitados` (`trg_recalcular_aviso_pendiente`,
   `trg_invalidar_invitacion_familia`). Solo los tocan a mano
   `anfitrion_avisar_colaborador` y `anfitrion_resetear_avisos`. Toda
   función en que el COLABORADOR cambia sus datos llama antes a
   `set_config('eventos.recalculo_aviso_activo', 'off', true)`, para no
   avisarle de su propio cambio.
4. **Un reinicio nuevo:**
   - por `id` de invitado explícito y acotado (modelo:
     `anfitrion_resetear_por_invitados`);
   - `avisoPendiente` solo se apaga si la categoría desasigna al
     colaborador; en las demás vuelve a `("colaboradorId" is not null)`,
     para poder repetir una prueba sin reasignar;
   - palabra de confirmación exacta, y la foto del Deshacer ANTES (lo
     vigila `reglas-del-proyecto.test.js`);
   - "invitación enviada" y "foto familiar" son **por familia**: con
     alcance "un invitado" no aplican.
5. **El tablón se pone al día al momento** (v105, él): cada guardado que
   sale bien en `useLedgerData` llama a `avisarTablon()`, un aviso SIN
   DATOS por el canal `tablon-cambios`; el tablón abierto lo oye y vuelve
   a leer (`lib/canalTablon.js`). Lo oye cualquiera (`canal_tablon_oir`);
   avisa solo quien `puede_usar_canal` deja. Un guardado nuevo fuera de
   `useLedgerData` que cambie algo del tablón, que avise también.

## 1.4 El pulgar: la regla y cómo funciona

Lo vigilan `reglas-del-proyecto.test.js` y `mano.test.js`; cómo funciona,
en la cabecera de `lib/mano.js`.

1. **Todo lo pulsable que se ponga a un lado lleva SIEMPRE su espejo
   `zurdo:`** en el mismo cambio (`justify-end zurdo:justify-start`,
   `items-end zurdo:items-start`, `zurdo:flex-row-reverse` en filas de
   varios botones). Sin él, la elección de esa persona no se aplica.
2. **Un pulsable suelto que no se alinea a ningún lado se envuelve**:
   `<div className="flex justify-end zurdo:justify-start">`. Esto no lo
   caza ningún test.
3. **Lo que NO se invierte, a propósito**: el mando de la música (con él
   invertido, "atrás" quedaría a la derecha de "adelante"), la X de cerrar
   de las ventanas, las filas de las listas (el check de llegada, las
   papeleras) y las filas alineadas abajo (`items-end` en una fila es
   alinear abajo, no a la derecha).

## 1.5 "Tú y ustedes" en la app

Español de Canarias, en todo lo que lee un invitado o un colaborador. Lo
vigila `reglas-del-proyecto.test.js`.

1. **Singular tú** ("tus datos"); **plural ustedes / les / su**
   ("sentarles", "sus fotos").
2. ❌ **Nunca vosotros**, vuestro, -áis, -éis, os.
3. **Tilde**, no "acento", cuando se habla de lo que alguien escribe.
4. **Las plantillas guardadas en la base son suyas**: se le avisa, no se
   tocan.
5. **Nunca el «yo» del anfitrión**: tercera persona o el «tú» al lector.
   Es el espíritu del evento: «el protagonismo personal es corrosivo en
   un equipo». Sus mezclas («somos… consultarles») son a propósito.

## 1.6 El SQL que se le pasa

1. **Todo lo del SQL está en la skill `sql-supabase`**
   (`.claude/skills/sql-supabase/SKILL.md`): abrirla antes de darle SQL,
   tocar `schema.sql` o comprobar si algo está subido. Lo nuevo del SQL se
   escribe allí, no aquí.

## 1.7 El Deshacer

Lo vigila `supabase/schema.test.js`.

1. **Vive en el SERVIDOR, y las copias en JSON están descartadas**: él no
   puede restaurarlas, así que no le sirven.
2. **`foto_de_datos()` y `restaurar_foto()` son los ÚNICOS sitios** donde
   se hace la foto y donde se repone; el Modo Pruebas usa esas mismas.
   Mientras está activo, `requisitosActivos` (app) y
   `modo_pruebas_activo()` (base) saltan los requisitos de datos, dejan
   fuera a los colaboradores y mandan los correos solo al anfitrión.
   Excepción suya: acredita en la entrada quien tenga ese permiso
   (`puede_acreditar`), para probarla con los móviles de los acomodadores.
3. **Solo se guarda la ÚLTIMA foto**: lo de anteayer está en el volcado
   diario.
4. **`lib/backup.js` y la ventana "Backup" no se resucitan.** Un
   exportar/restaurar de verdad habría que escribirlo desde cero, con
   todas las tablas y conservando los ids.
5. **Quedan fuera a propósito**: `historial_texto`, `tablon_accesos`,
   `fotos_fiesta`, `fotos_fiesta_intentos`, `opiniones` y `opinaron` (es historia real), `anfitriones`, `anfitrion_secreto` y `config_secretos`
   (cuentas y llaves: vaciarlas dejaría a todos fuera), `tablon_secreto`
   (la fila lleva también el token) y `consulta_entregas` (técnica).
6. **Restaurar sigue el orden de las claves foráneas**: mesas antes que
   invitados; invitados sin colaborador y enganchados al final. Una tabla o
   una clave nueva obliga a repasar `restaurar_foto`.
7. **Una columna nueva va SIN `not null`**: una foto guardada antes de
   existir la trae vacía, y reponerla fallaría.

## 1.8 Los correos

1. **Los de Supabase Auth** (confirmar cuenta, recuperar contraseña) salen
   por **SMTP propio** (`acceso@mail.nexuspoint.rsvp`; Authentication →
   Emails → SMTP). El compartido de Supabase tiene un límite muy bajo: si
   vuelve "email rate limit exceeded", mirar ahí.
2. **Su enlace lleva a la Site URL** (Authentication → URL Configuration),
   que tiene que ser `https://nexuspoint.rsvp`. Se comprueba desde fuera:
   un `/auth/v1/verify` con un token falso redirige a ella.
3. **Un aviso que no llega:** antes de tocar el código, mirar "Emails
   enviados" (✓✓ llegó, ✗ rebotó: la base se lo pregunta a Resend, y
   necesita una llave «Full access»), los logs de Resend y el botón
   "Probar" junto al email del colaborador.

## 1.9 Backup automático de la base de datos

1. **Cada día, GitHub Actions hace un volcado de la base**
   (`.github/workflows/backup.yml`). Se guarda como **artifact** de esa
   ejecución (90 días), **nunca en un commit**: el repositorio es público y la base guarda
   secretos. Por eso excluye los datos de `config_secretos` y
   `anfitrion_secreto`.
2. **Necesita el secreto `SUPABASE_DB_URL` con la cadena "Session
   pooler"**: la "Direct connection" es solo IPv6 y GitHub no llega.
3. ⚠️ **`pg_dump` tiene que ser de versión igual o mayor que el Postgres
   de Supabase** (imagen `postgres:17`). Si falla con "server version
   mismatch", subir ese número.

## 1.10 Registro de errores con Sentry

Los fallos de cualquiera llegan a Sentry (región EU); lo arranca
`lib/registroErrores.js`. Su dirección (`VITE_SENTRY_DSN`) no es secreta:
está en Vercel y en `.env`.

1. ⚠️ **Sin datos de invitados** (decidido con él): nada personal, ni las
   consultas de las URLs (el enlace del tablón lleva la llave). Lo vigila
   `registroErrores.test.js`.
2. ⚠️ **La IP la deduce Sentry en su servidor**: tiene que estar activado
   en su panel Settings → Security & Privacy → "Prevent Storing of IP
   Addresses".
3. **Pesa +31 KB al abrir**: aceptado.
4. **Los errores se ven en Sentry** («Errores app», en Mi cuenta, solo
   anfitrión), nunca dentro de la app: exigiría una clave secreta en el
   navegador.

## 1.11 Por qué es así: decisiones que no se ven en el código

Sin esto escrito, yo propondría deshacerlas creyendo que mejoro algo.

1. **Las imágenes viven FUERA de la base**, en los cajones del almacén;
   en ella, solo la ruta. Son ~100 fotos: en una columna, la app las
   descargaría TODAS en cada apertura, también con el wifi del local.
   Vale para toda imagen. Lo vigila `reglas-del-proyecto.test.js`.
2. **La ventana "Aniversarios" no es una vista duplicada** (norma 8): no
   reordena la lista, es una zona de TRABAJO para ir cargando ~50 fotos
   durante semanas. Él descartó un panel dentro de la celda y soltar la
   carpeta entera: no volver a proponerlos.
3. **Sin cuenta, solo se lee, y lo justo** (lo vigila
   `supabase/schema.test.js`). Las políticas públicas, solo `for select`:
   `evento` guarda las plantillas de los emails, y reescribirlas desde
   fuera es hablar a los invitados con el remitente del anfitrión.
   `evento` lo da el servidor (`leerEvento`); `evento_publico` quita el
   enlace del grupo de WhatsApp —el primer filtro del tablón— y el email
   del anfitrión. ⚠️ Lo que no ve: una columna nueva de `evento` la ve
   cualquiera; si es privada, se quita ahí.
4. **Versionado: entero = tema nuevo, decimal = ajuste.** Nunca subir el
   entero por defecto, y tras el .9 viene el siguiente entero (45.9 →
   46). Se renumera desde la 1 cuando él lo diga (no lo propongo yo),
   tras usar toda la app sin fallo. Lo vigila `reglas-del-proyecto.test.js`.
   **Toda subida que cambie lo publicado lleva número nuevo y
   `AVISO_VERSION`**: sin él parece algo de fuera. Lo frena
   `scripts/version-subida.mjs`.
5. **La plantilla de invitación DEBE traer dibujado el sello «PAGADO»**:
   la app no lo dibuja, y lo pregunta antes de subir una. Nunca miente:
   solo hay invitación con toda la familia pagada y con mesa. Y no sale
   ninguna hasta que él marca «Acomodación terminada»
   (`envioInvitacionesBloqueado`), salvo en Modo Pruebas.
6. **Las canciones que pide cada invitado (hasta 3) no son una lista
   para ponerla**: sirven para conocer su perfil musical y generacional y
   acercarse lo más posible. Lo pedido dura horas, el baile dos o tres, y
   van de los 7 a los 77 años. Ningún texto de la app promete que sonarán.
7. **Las opiniones del evento son anónimas de verdad** (él: «no quiero de
   ninguna forma poder ver esos nombres»): cada una se guarda sin autor ni
   hora (`opiniones`) y, aparte, sin unirla a ninguna, una marca de quién
   ya opinó (`opinaron`, `marca_opinion`) para que nadie repita. Nunca
   añadir el autor, la hora ni una vista con nombres. Las dadas con el
   Modo Pruebas puesto (`prueba`) se borran al salir de él. Lo vigila
   `supabase/schema.test.js`.
8. **Multimedia: el mando y Tiempo real son lo mismo** (él, v125):
   tocar un tiempo es marcarlo, y volver atrás, desmarcar
   (`lib/mandoTiempos.js`). Un solo mando aunque lo lleven varios: las
   pantallas obedecen el «dónde estamos». Un solo permiso, «Multimedia»:
   todo el mando, o los tiempos y sorpresas que él marque
   (`lib/permisoMultimedia.js`). Cada tiempo y cada sorpresa programa,
   pantalla a pantalla, qué se ve y qué suena
   (`lib/programacion.js`). **La principal se elige una vez para toda la
   noche**: el ordenador más potente, el ÚNICO que suena. **Todos llevan
   los mismos archivos** (él): si uno falla, otro lo releva
   (`lib/relevoPantallas.js`). El **Piloto automático**, uno para todas,
   manda solo si lo programado falla o nadie ordena; y, sin internet 30
   segundos, en todas menos la principal, llevada desde su ordenador
   (`lib/sinRed.js`). «DJ» calla la app, también el Piloto; sin
   botón en el mando. El mando nunca finge: sin conexión, lo dice
   (`lib/conexionMando.js`).

## 1.12 Lo que está esperando, y por qué no es un fallo

No ofrecerlo como pendiente.

- ✅ **Licencia**: privada, todos los derechos reservados (README).
- **El mapa de la app sigue público** hasta que él lo retome: antes, él
  pone privado el repositorio (Vercel despliega igual).

======================================================================

# PARTE 2 — Trampas ya pagadas

### 2.1 El tablón: música y miniatura de WhatsApp

⚠️ **El navegador no deja sonar audio sin un toque previo.** Por eso la
música del tablón va en un botón visible; nunca un `audio.play()` al
abrir, que fallaría en silencio y parecería un fallo de la app.

⚠️ **WhatsApp guarda la miniatura de un enlace** la primera vez que
alguien lo pega. Si se cambia la foto después, los enlaces ya
compartidos siguen con la vieja un tiempo, y desde el código no se
puede forzar.

### 2.2 Ventanas de verdad del sistema (Novedades, Cronograma, Música, Lista)

⚠️ **El navegador solo deja abrir una ventana o copiar DENTRO del clic, y
en la ventana con el foco.** `abrir()`, en el propio clic, nunca vía un
estado y un `useEffect` (Safari la bloquea en silencio); dentro, SU
`window` (el de `usePopupWindow`); para copiar y abrir, se abre sin
esperar a la copia. Un campo cuyo valor vive en la pestaña principal va
con `TextInputEnVentanaAparte`, o pierde las tildes. El resto, en
`lib/usePopupWindow.js`.

### 2.3 Políticas que necesitan saber si eres el anfitrión

⚠️ Una política de seguridad (RLS) **nunca consulta directamente una
tabla cerrada**: falla en silencio. Se pregunta a través de `es_anfitrion()`,
y se prueba una subida real antes de darla por buena. Lo vigila
`supabase/schema.test.js`.

### 2.4 Un campo de texto no se recopia de su prop

⚠️ **Nunca con un `useEffect`**: se inicializa una vez al montar
(`useState(prop)`) y se guarda al salir del campo o con «Guardar». Si no, el propio
guardado repinta la ventana y borra lo que se está escribiendo al lado.
⚠️ **Y también al cerrar** (`useGuardarAlCerrar`): en el móvil, cerrar la
ventana no saca del campo y lo escrito se perdía.

### 2.5 Un matrimonio comparte año y foto de boda

Es el **administrador** quien declara el matrimonio, con los papeles
**O (esposo) y A (esposa)** en la misma familia; desde ese momento **lo
que rellena uno sale ya en la ficha del otro**. La foto es una por
familia; el año, que es de cada invitado, lo iguala la BASE
(`trg_igualar_anio_boda_pareja`), porque el colaborador guarda una ficha
cada vez. ⚠️ No mover el año a `fotos_familiares` "por ser una sola
pieza": obliga a cambiar una decena de archivos, y el disparador ya los
mantiene iguales.

### 2.6 "Autorizo expresamente a que guarden mis datos"

⚠️ **La nota de privacidad manda sobre el código**: la casilla existe
porque la nota lo promete. El texto vive en `evento."notaPrivacidad"` y
es editable, así que nadie avisa si alguien lo cambia (la ventana lo
dice en rojo, y es lo único). Porqués en `textos/nota-privacidad-tablon.md`.

⚠️ **Las fotos de boda SÍ se borran**, también las de quien autorizó: la
autorización habla de "mis datos", y ante la duda una foto se borra.
Cambiarlo es decisión suya, no un descuido que arreglar.

### 2.7 "Todavía no hay fecha confirmada"

⚠️ **La casilla NO borra la fecha escrita, solo deja de enseñarla**: el
año se sigue usando para los aniversarios (`anioDelEvento`), y si se
confirma ese mismo día no hay que volver a teclearlo.

⚠️ `VistaTablon.jsx` sigue respetando `tablonOcultarFecha` y **no es un
resto que quitar**: una foto de Deshacer o de Modo Pruebas anterior la
trae, y sin esa línea la fecha provisional se les escaparía a los
invitados. Lo vigila `reglas-del-proyecto.test.js`.

### 2.8 `nvm install` cambia su Mac, no solo la prueba

⚠️ Instalar otro Node dejó el alias `default` apuntando a nada: en un
terminal nuevo no había `node` ni `npm`. Mirar `nvm alias
default` ANTES de instalar, y dejarlo como estaba.

### 2.9 Algo raro con un botón SOLO en el iPhone

⚠️ Sospechar primero del interruptor invisible que `lib/respuestaTactil.js`
mete dentro de cada `<button>` para que vibre (el porqué y sus efectos,
en su cabecera). Se apaga quitando la llamada a `vigilarBotones`. Y no
volver al truco de pulsarlo desde el código: iOS 26.5 lo cerró.

### 2.10 "El tabulador no pasa por los botones"

⚠️ Es **Safari**, que de fábrica solo tabula campos de texto (Ajustes →
Avanzado, u Opción+Tab).
