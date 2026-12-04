// Guardias de reglas que viven en el proyecto, no en una función.
//
// Idea del usuario (2026-09-23): **una trampa que puede tener un test,
// lo tiene.** Aquí no se prueba la app corriendo, se prueba lo que dice
// el repositorio — la misma técnica que `theme.test.js`, el test del
// mapa y `supabase/schema.test.js`.
//
// Cada `it` es una trampa que ya se pagó. Si se pone en rojo, es ese
// mismo fallo volviendo.
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";

function jsx(dir = "src", acc = []) {
  for (const n of readdirSync(dir)) {
    const r = join(dir, n);
    if (statSync(r).isDirectory()) jsx(r, acc);
    // ⚠️ `.test.jsx` también fuera: las pruebas de pantalla llevan datos
    // de mentira dentro, y los guardias de abajo los tomaban por código
    // de la app.
    else if (/\.jsx?$/.test(n) && !/\.test\.jsx?$/.test(n)) acc.push(r);
  }
  return acc;
}
const archivos = jsx();
const leer = (r) => readFileSync(r, "utf-8");
// Una línea que empieza por // o * es un comentario: ahí las palabras
// prohibidas se mencionan a propósito, explicando por qué no se usan.
const sinComentarios = (t) =>
  t.split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join("\n");

// Un importe se escribe siempre con euros() (lib/formato.js, v61.4): había
// tres formatos a la vez ("€ 141.00", "47,00 €", "47 €").
describe("los importes, todos con euros()", () => {
  it("nadie pega el € a mano junto a un número", () => {
    const aMano = /€\s*\{|\}\s*€|toFixed\(2\)\}?\s*€|€\s*\$\{/;
    const fuera = archivos
      .filter((r) => !r.endsWith("VentanaVersiones.jsx"))
      .flatMap((r) => sinComentarios(leer(r)).split("\n").filter((l) => aMano.test(l)).map((l) => `${r}: ${l.trim()}`));
    expect(fuera).toEqual([]);
  });
});

// Iconos dibujados, no símbolos de teclado (v62): junto a los de la app se
// veían de otro tamaño y grosor. Avisos con LineaAviso; títulos, iconoTitulo;
// menús, `marcado`. (Novedades de versión cuenta la historia: fuera.)
describe("iconos: los dibujados, no ⚠ ✓ ✗ ▸ ▾ ℹ", () => {
  it("ningún símbolo de teclado en lo que se ve", () => {
    const simbolos = /[⚠✓✗✕▸▾ℹ]/;
    const fuera = archivos
      .filter((r) => !r.endsWith("VentanaVersiones.jsx"))
      .flatMap((r) =>
        sinComentarios(leer(r).replace(/\/\*[\s\S]*?\*\//g, ""))
          .split("\n")
          .filter((l) => simbolos.test(l))
          .map((l) => `${r}: ${l.trim()}`)
      );
    expect(fuera).toEqual([]);
  });
});

// Norma 4 (él, v62.2): icono y texto, el mismo hueco en todo un grupo. El
// hueco lo pone la pieza; lo que se escapa es un icono que no llena su
// cuadrado: el «+» suelto dejaba más aire hasta el texto en «Acciones».
describe("norma 4: en los menús, iconos que llenan su cuadrado", () => {
  it("ninguna opción de menú con un icono pequeño (+, −, ✓, X)", () => {
    const fuera = archivos.flatMap((r) =>
      sinComentarios(leer(r))
        .split("\n")
        .filter((l) => /icono: (Plus|Minus|Check|X)\b/.test(l))
        .map((l) => `${r}: ${l.trim()}`)
    );
    expect(fuera).toEqual([]);
  });
});

// Norma 4 (él, v93.7): «Exportar contactos» se salía del botón del menú
// (146 px de fila, ANCHO_FILA_MENU en MenuFlotante.jsx). Medido a ancho de
// móvil: con icono caben 13 letras («Aviso de pago»); «Terminar edición»
// y «Canciones para bailar» se salían. Si no cabe, se abrevia.
describe("norma 4: rótulos de menú que caben en su botón", () => {
  // Sin icono hay más sitio: medido, cabe.
  // «Pasar a Spotify» (v102.1), en el mismo menú y más corto que ese.
  const MEDIDOS = new Set(["Para Apple Music", "Pasar a Spotify"]);
  it("ningún rótulo de más de 13 letras", () => {
    const fuera = archivos.flatMap((r) =>
      [...sinComentarios(leer(r)).matchAll(/etiqueta: "([^"]+)"/g)]
        .map((m) => m[1])
        .filter((e) => e.length > 13 && !MEDIDOS.has(e))
        .map((e) => `${r}: «${e}»`)
    );
    expect(fuera).toEqual([]);
  });
});

// El ratón, en la ventana donde vive lo que se arrastra (realmDe,
// lib/realm.js): la Lista y Mesas son otras ventanas del sistema en el Mac,
// y escuchando en la principal nada se movía (v80.1 las ventanas
// flotantes; v93.9 las mesas del plano).
describe("arrastrar, con el ratón de su propia ventana", () => {
  it("nadie escucha el ratón ni el dedo en `window` directamente", () => {
    const fuera = archivos.flatMap((r) =>
      sinComentarios(leer(r))
        .split("\n")
        .filter((l) => /\bwindow\.addEventListener\(\s*["'](mouse|touch|pointer)/.test(l))
        .map((l) => `${r}: ${l.trim()}`)
    );
    expect(fuera).toEqual([]);
  });
});

// v63: el evento se lee a través del servidor (lib/leerEvento.js), que
// quita lo privado. La tabla está cerrada: leerla directamente fallaría.
describe("el evento, solo por leerEvento", () => {
  it("nadie lee la tabla evento", () => {
    const fuera = archivos.filter((r) => /from\(\s*["']evento["']\s*\)/.test(sinComentarios(leer(r))));
    expect(fuera).toEqual([]);
  });
});

// v63.3: las cabeceras de protección de la web (vercel.json). Sin
// frame-ancestors, otra página podía meter la app dentro de la suya y
// engañar con clics; con la llave del tablón en la dirección, el referrer
// no debe mandarla fuera.
describe("cabeceras de protección (vercel.json)", () => {
  it("ninguna web ajena puede meter la app en un marco; nosniff y referrer", () => {
    const cabeceras = JSON.parse(leer("vercel.json")).headers.find((h) => h.source === "/(.*)").headers;
    const valor = (k) => cabeceras.find((h) => h.key === k)?.value;
    expect(valor("X-Frame-Options")).toBe("SAMEORIGIN");
    expect(valor("Content-Security-Policy")).toContain("frame-ancestors 'self'");
    expect(valor("X-Content-Type-Options")).toBe("nosniff");
    expect(valor("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
  });
});

// v66: las llegadas se abren y se cierran en «Día del evento», y solo ahí
// (antes, en Datos Colab.): un interruptor en dos sitios acaba diciendo
// cosas distintas.
describe("los interruptores del día del evento, en un solo sitio", () => {
  it("solo VentanaDiaEvento cambia asistenciaAbierta", () => {
    // Quien escribe `asistenciaAbierta:` dentro de un evento que se guarda.
    const cambian = archivos.filter((r) => /\.\.\.evento,\s*asistenciaAbierta:/.test(sinComentarios(leer(r))));
    expect(cambian.map((r) => r.split("/").pop())).toEqual(["VentanaDiaEvento.jsx"]);
  });
  it("y las fotos de la fiesta (v67), también solo ahí", () => {
    const cambian = archivos.filter((r) => /\.\.\.evento,\s*fotosFiestaAbierta:/.test(sinComentarios(leer(r))));
    expect(cambian.map((r) => r.split("/").pop())).toEqual(["VentanaDiaEvento.jsx"]);
  });
  it("y el álbum (v111), también solo ahí", () => {
    const cambian = archivos.filter((r) => /\.\.\.evento,\s*albumAbierto:/.test(sinComentarios(leer(r))));
    expect(cambian.map((r) => r.split("/").pop())).toEqual(["VentanaDiaEvento.jsx"]);
  });
});

// Norma 9 (él, v59.1): las preguntas se responden «Sí» / «No». Solo lo que
// borra para siempre lleva verbo, para no borrar por un «Sí» con prisas.
describe("norma 9: «Sí» / «No», con verbo solo lo que borra para siempre", () => {
  const CON_VERBO = ["Sí, eliminar", "Sí, borrar todo", "Sí, borrarla", "Sí, descartar", "Sí, restaurar"];
  it("ningún «Sí, …» fuera de los que borran para siempre", () => {
    const fuera = archivos.flatMap((r) =>
      [...leer(r).matchAll(/rotulo: "(Sí, [^"]+)"/g)].map((m) => m[1]).filter((t) => !CON_VERBO.includes(t)).map((t) => `${r}: ${t}`)
    );
    expect(fuera).toEqual([]);
  });
});

describe("norma 9: nada de ventanas del navegador", () => {
  // Bloquean el navegador, y desde una ventana emergente salen en la
  // pestaña equivocada y la dejan colgada. Se migraron todas en la
  // v37.12; el guardia impide que vuelva a colarse una.
  it("ni window.alert ni window.confirm ni window.prompt", () => {
    // Cualquier objeto, no solo `window`: dentro de una ventana emergente
    // se llama desde SU window (`ventanaPropia.prompt(...)`), y así se
    // coló uno en Novedades que el guardia no veía (2026-09-25).
    const culpables = archivos.filter((r) => /\.(alert|confirm|prompt)\s*\(/.test(sinComentarios(leer(r))));
    expect(culpables).toEqual([]);
  });
});

describe("norma 6: la fila del invitado, de una sola línea y a la misma altura", () => {
  // Él, 2026-09-24: con "Rodríguez, Natasha" la fila se deformaba y el
  // botón de llegada dejaba de caer donde el de las filas de al lado.
  // Las columnas son fijas y el nombre se recorta; lo que no puede
  // volver es una altura escrita a mano, que es como se descuadran.
  const fila = leer("src/vistas/VistaColaborador.jsx");

  it("el nombre se recorta con puntos suspensivos, nunca envuelve", () => {
    expect(fila).toMatch(/className="truncate"/);
  });

  it("las alturas de la fila salen todas de ALTO_BOTON_FILA", () => {
    const aMano = sinComentarios(fila).match(/height: \d+,/g) || [];
    expect(aMano).toEqual([]);
  });

  it("las columnas fijas están definidas una sola vez", () => {
    for (const medida of ["ANCHO_PAGO", "ALTO_BOTON_FILA"]) {
      expect((fila.match(new RegExp(`const ${medida} = `, "g")) || []).length).toBe(1);
    }
  });
});

describe("norma 15: a las personas se las nombra Apellido, Nombre", () => {
  // Él, 2026-09-24: "los localizo por apellido, es la filosofía de la
  // app", y venía "desde su origen primitivo". La lista, el buscador y
  // los desplegables ya lo hacían; se salían los avisos y las preguntas
  // de confirmación, que decían "Juan Gatell". Una sola definición,
  // `nombreCompleto` en lib/formato.js.
  it("nadie vuelve a escribir el nombre delante del apellido", () => {
    const culpables = archivos.filter((r) =>
      /\$\{\w+\.nombre\}\s+\$\{\w+\.apellido\}/.test(sinComentarios(leer(r)))
    );
    expect(culpables).toEqual([]);
  });

  // v71.7: Invitaciones enseñaba «Benito», «Meritxell» (lo cazó él). Un
  // invitado en pantalla, nunca solo con su nombre. El TEXTO de la
  // invitación sí va sin apellido («Familia Fariña: Benito y Meritxell»),
  // pero se arma en lib/, que este guardia no mira.
  it("ninguna pantalla enseña a un invitado solo por su nombre", () => {
    // Los colaboradores (`c.nombre`) tienen un solo campo: no entran.
    const quien = "(?:m|g|inv|invitado|destinatario|miembro|persona|form)";
    // En pantalla: {m.nombre} o {x.destinatario.nombre}; no `${g.nombre}`, que va a un buscador.
    const suelto = new RegExp(`(?:(?<!\\$)\\{|\\.)${quien}\\??\\.nombre\\}`);
    const lista = new RegExp(`\\.map\\(\\((${quien})\\) => \\1\\.nombre\\)\\.join`);
    const culpables = archivos
      .filter((r) => r.endsWith(".jsx"))
      .filter((r) => {
        const texto = sinComentarios(leer(r));
        return (
          texto.split("\n").some((l) => suelto.test(l) && !l.includes(".apellido")) ||
          lista.test(texto)
        );
      });
    expect(culpables).toEqual([]);
  });
});

describe("las tildes en las ventanas que se abren aparte", () => {
  // v74.5 (él: «no me deja escribir bien la tilde en Cronograma y en la
  // Lista sí: no hay una regla unificada»). Una ventana aparte es otro root
  // de React: un campo controlado cuyo valor vive en la pestaña principal
  // se repinta tarde y la tilde, que se escribe en dos pasos, se pierde
  // («Acomodaci´ón»). Ahí va TextInputEnVentanaAparte (trampa 2.2). Lo que
  // se guarda en el estado de la propia ventana (setAlgo) no tiene ese
  // problema.
  const VENTANAS_APARTE = [
    "src/vistas/anfitrion/VentanaConfigCronograma.jsx",
    "src/vistas/anfitrion/VentanaNovedades.jsx",
    "src/vistas/anfitrion/SeccionInvitados.jsx",
    "src/vistas/anfitrion/VentanaMesas.jsx",
    "src/vistas/anfitrion/VentanaMarcador.jsx",
  ];
  it("ningún campo de texto guarda directamente fuera de su ventana", () => {
    const culpables = [];
    for (const ruta of VENTANAS_APARTE) {
      const texto = sinComentarios(leer(ruta));
      for (const [campo] of texto.matchAll(/<(?:input|textarea|TextInput)\b[\s\S]*?\/>/g)) {
        if (/type="(?:checkbox|file|radio)"/.test(campo)) continue;
        const cambio = campo.match(/onChange=\{\(?\w*\)?\s*=>\s*(\w+)\(/);
        if (cambio && !/^set[A-Z]/.test(cambio[1])) culpables.push(`${ruta}: ${cambio[1]}`);
      }
    }
    expect(culpables).toEqual([]);
  });
});

describe("Mi cuenta recibe todo lo que sabe mostrar", () => {
  // La v45 salió con el botón "Diseño app" invisible: VistaAnfitrion
  // mandaba `mostrarDiseno` a la Portada, y la Portada no se lo pasaba a
  // MiCuenta. Las pruebas de la ventana estaban en verde porque probaban
  // la ventana suelta, no el camino hasta el botón. Lo vio él: "v45 no
  // muestra nada nuevo".
  it("la Portada reenvía a MiCuenta cada `mostrar…` que MiCuenta acepta", () => {
    const firma = leer("src/components/MiCuenta.jsx").match(/export function MiCuenta\(\{([^}]*)\}\)/)[1];
    const mostrar = firma.match(/mostrar\w+/g);
    const portada = leer("src/components/Portada.jsx");
    const perdidos = mostrar.filter((p) => !portada.includes(`${p}={${p}}`));
    expect(perdidos).toEqual([]);
  });
});

describe("1.5: tú y ustedes, nunca vosotros", () => {
  // Español de Canarias. Solo palabras que no tienen otra lectura, para
  // que el guardia no salte en falso. Las plantillas que él guarda en la
  // base no las ve este test: son suyas y las cambia él.
  it("ningún texto de la app habla de vosotros", () => {
    const culpables = archivos.filter((r) =>
      /\b(vosotros|vosotras|vuestr[oa]s?|os esperamos|sentaros|decidme)\b/i.test(sinComentarios(leer(r)))
    );
    expect(culpables).toEqual([]);
  });
});

describe("norma 3: lo que se alinea a la derecha lleva su espejo zurdo", () => {
  // La elección de mano solo se aplica si CADA cosa pulsable lleva su
  // espejo. `mano.test.js` prueba el mecanismo, no esto: hasta hoy no lo
  // vigilaba nadie y se rompió una vez (2026-09-21).
  //
  // ⚠️ Dos casos que NO son fallo y por eso se saltan:
  //   · en una columna (`flex-col`), `justify-end` significa ABAJO, no a
  //     la derecha;
  //   · el mando de música tiene lenguaje propio aprobado (norma 4).
  //
  // ⚠️ Y lo que este guardia NO caza: un elemento pulsable suelto que no
  // se alinea a ningún lado. Ese fue justo el fallo del link de GitHub, y
  // sigue dependiendo de mirarlo.
  it("ningún `justify-end` horizontal se queda sin su `zurdo:`", () => {
    const culpables = [];
    for (const ruta of archivos) {
      if (ruta.endsWith("VentanaMusicaEvento.jsx")) continue;
      leer(ruta)
        .split("\n")
        .forEach((linea, i) => {
          if (!linea.includes("justify-end")) return;
          if (linea.includes("flex-col")) return;
          if (linea.includes("zurdo:")) return;
          culpables.push(`${ruta}:${i + 1}`);
        });
    }
    expect(culpables).toEqual([]);
  });
});

describe("norma 11: una sola definición de familia", () => {
  // La norma lo prometía y no era verdad: había CUATRO. Tres copiadas
  // palabra por palabra (matrimonios, revisión, invitados) y una
  // distinta (mesas, que añade el id). Lo destapó él el 2026-09-24
  // pidiendo repasar la 16 "que seguro que hay algo que corregir".
  it("solo `lib/invitados.js` define claveFamilia", () => {
    const definen = archivos.filter((r) => /function claveFamilia\b/.test(leer(r)));
    expect(definen).toEqual(["src/lib/invitados.js"]);
  });
});

describe("las imágenes no vuelven a meterse dentro de la ficha del evento", () => {
  // La norma «Las imágenes viven FUERA de la base» estaba escrita desde
  // el 2026-09-17 para las fotos de boda, y se incumplía en `evento`: la
  // portada y la plantilla de invitación iban como texto dentro de la
  // fila. 830 KB que se bajaban en cada apertura y cada minuto, y que de
  // paso cortaban el guardado por "statement timeout" al tocar cualquier
  // otra cosa del evento.
  it("nadie guarda un data: en evento.imagen ni en imagenInvitacion", () => {
    const culpables = archivos.filter((r) => /imagen\w*:\s*(dataUrl|"?data:)/.test(sinComentarios(leer(r))));
    expect(culpables).toEqual([]);
  });

  it("las dos subidas pasan por el almacén", () => {
    for (const ruta of [
      "src/vistas/anfitrion/VentanaConfigDatosEvento.jsx",
      "src/vistas/anfitrion/VentanaInvitaciones.jsx",
    ]) {
      expect(leer(ruta)).toContain("guardarImagenEvento(");
    }
  });
});

describe("cada pantalla tiene una prueba que la dibuja", () => {
  // Nació el 2026-09-24: un "Algo ha fallado" al pulsar un filtro que no
  // vieron ni el lint, ni el build, ni las 305 pruebas de entonces --
  // ninguna dibujaba una pantalla. Lo encontró él, pulsando.
  //
  // Esto está en vez de escribirlo como norma: un guardia dispara solo,
  // una norma solo si alguien la lee. Y no cuesta ni una palabra de
  // CLAUDE.md.
  //
  // ⚠️ La lista de abajo es de las que FALTAN, y va encogiendo. Añadir
  // una pantalla nueva sin su prueba obliga a meterla aquí, y eso se ve
  // en el diff: no es un olvido silencioso, es una decisión escrita.
  const SIN_PRUEBA_TODAVIA = [
    "VentanaInvitacionesColaborador",
    "VistaAnfitrion",
    "VistaNuevaContrasena",
    "VentanaColaboradoresDatos",
    "VentanaConfigDatosEvento",
    "VentanaConfigZonaPeligro",
    "VentanaConfigZonaReinicio",
    "VentanaVersiones",
  ];

  const pantallas = archivos
    .filter((r) => r.startsWith("src/vistas/"))
    .map((r) => r.split("/").pop().replace(".jsx", ""));

  const pruebasDePantalla = (function reunir(dir = "src", acc = []) {
    for (const n of readdirSync(dir)) {
      const r = join(dir, n);
      if (statSync(r).isDirectory()) reunir(r, acc);
      else if (/\.pantalla\.test\.jsx$/.test(n)) acc.push(leer(r));
    }
    return acc;
  })().join("\n");

  it("hay pantallas que mirar (si esto falla, el buscador está roto)", () => {
    expect(pantallas.length).toBeGreaterThan(15);
  });

  it("las que no están en la lista de pendientes, tienen su prueba", () => {
    const sinCubrir = pantallas.filter(
      (nombre) => !SIN_PRUEBA_TODAVIA.includes(nombre) && !pruebasDePantalla.includes(nombre)
    );
    expect(sinCubrir).toEqual([]);
  });

  it("la lista de pendientes no miente: si una ya tiene prueba, se quita de la lista", () => {
    const yaCubiertas = SIN_PRUEBA_TODAVIA.filter((nombre) => pruebasDePantalla.includes(nombre));
    expect(yaCubiertas).toEqual([]);
  });
});

describe("la Música del evento no se descarga en el local", () => {
  // Se abre en el local, con un wifi desconocido, delante de los
  // invitados: no puede quedarse descargando. Va DENTRO del trozo de
  // VistaAnfitrion a propósito, no en uno suyo.
  it("VentanaMusicaEvento no se carga con lazy()", () => {
    const culpables = archivos.filter((r) => /lazy\s*\([^)]*Musica/i.test(leer(r)));
    expect(culpables).toEqual([]);
  });

  // Desde v56 Música es una página propia (?musica): sale del MISMO trozo
  // que VistaAnfitrion, que el navegador ya tiene de abrir la app.
  it("la página de Música sale del trozo de VistaAnfitrion", () => {
    expect(leer("src/App.jsx")).toMatch(/cargarVista\(\(\) => import\("\.\/vistas\/VistaAnfitrion"\), "PaginaMusica"\)/);
    expect(leer("src/vistas/VistaAnfitrion.jsx")).toMatch(/export \{ PaginaMusica \} from "\.\/PaginaMusica"/);
  });
});

describe("una pestaña vieja tras un despliegue", () => {
  // Desde que la app se descarga a trozos, una pestaña abierta de antes
  // pide un trozo que ya no existe. Sin esto, se queda en blanco.
  it("main.jsx escucha vite:preloadError", () => {
    expect(leer("src/main.jsx")).toContain("vite:preloadError");
  });
});

describe("el tablón no enseña una fecha provisional", () => {
  // `tablonOcultarFecha` parece un resto de una opción retirada, pero
  // una foto de Deshacer o de Modo Pruebas ANTERIOR a la migración la
  // trae puesta: sin esta línea, al restaurarla se le escaparía la
  // fecha a los invitados sin que nadie se entere.
  it("VistaTablon sigue respetando tablonOcultarFecha", () => {
    expect(leer("src/vistas/VistaTablon.jsx")).toContain("tablonOcultarFecha");
  });
});

describe("el mapa no inventa colores", () => {
  // Tenía la paleta copiada a mano de theme.js y ya había derivado: sus
  // dos dorados no existían en la app.
  it("dibujar-mapa.mjs saca los colores de theme.js", () => {
    const t = leer("scripts/dibujar-mapa.mjs");
    expect(t).toContain('from "../src/theme.js"');
    const hex = [...t.matchAll(/"#[0-9A-Fa-f]{6}"/g)].map((m) => m[0]);
    // El blanco puro es el único literal admitido: no es de la paleta.
    expect(hex.filter((h) => h.toUpperCase() !== '"#FFFFFF"')).toEqual([]);
  });
});

describe("CI y la máquina de desarrollo, la misma versión de Node", () => {
  // 2026-09-20: el flujo pedía Node 20 y aquí se usa el 24. El
  // package-lock que escribe npm 11 se dejaba fuera una dependencia que
  // npm 10 exige, y `npm ci` reventaba. El flujo llevaba desde que se
  // creó sin pasar ni una vez.
  it(".nvmrc y pruebas.yml coinciden", () => {
    expect(existsSync(".nvmrc"), "falta .nvmrc").toBe(true);
    const nvmrc = leer(".nvmrc").trim().replace(/^v/, "").split(".")[0];
    const flujo = leer(".github/workflows/pruebas.yml");
    const m = flujo.match(/node-version:\s*"?(\d+)/);
    expect(m, "no encuentro node-version en pruebas.yml").not.toBeNull();
    expect(m[1]).toBe(nvmrc);
  });
});

describe("el guardado del anfitrión manda solo lo cambiado", () => {
  // La otra mitad del mismo arreglo: si el cliente vuelve a mandar
  // `next` entero, la función nueva ya no borra de más pero el anfitrión
  // seguiría pisando con su copia vieja lo que un colaborador acabe de
  // rellenar.
  const ledger = leer("src/useLedgerData.js");

  it("calcula las filas cambiadas contra la última verdad del servidor", () => {
    expect(ledger).toMatch(/const cambiadas = next\.filter/);
  });

  it("no manda la lista entera como p_filas", () => {
    expect(ledger).toContain("p_filas: cambiadas,");
    expect(ledger).not.toMatch(/anfitrion_guardar_invitados[\s\S]{0,120}p_filas:\s*next\b/);
  });

  it("manda aparte la lista completa de ids, para el borrado", () => {
    expect(ledger).toContain("p_ids: next.map((g) => g.id)");
  });

  // Norma 12, los otros dos sitios con más de un escritor. El usuario es
  // anfitrión Y colaborador a la vez (lleva 10 invitados suyos), así que
  // puede tener el móvil y el portátil escribiendo a la vez él solo.
  it("las novedades también mandan solo lo cambiado", () => {
    expect(ledger).toContain("p_filas: cambiadas,");
    expect(ledger).not.toMatch(/guardar_novedades[\s\S]{0,140}p_filas:\s*next\b/);
  });

  it("las fotos familiares también", () => {
    expect(ledger).toMatch(/const cambiadas = filas\.filter/);
    expect(ledger).not.toMatch(/guardar_fotos_familiares[\s\S]{0,120}p_filas:\s*filas\b/);
  });

  // ⚠️ La fila de `evento` se escapó de todo lo anterior porque va sola
  // (`p_fila`, sin ese), no en una colección. Y es la más cara de todas:
  // lleva la portada y la plantilla de invitación en base64, ~830 KB, así
  // que mandarla entera en cada tecla se cortaba por statement timeout.
  it("la fila del evento también manda solo lo cambiado", () => {
    expect(ledger).toContain("p_fila: cambios }");
    expect(ledger).not.toMatch(/guardar_evento[\s\S]{0,120}p_fila:\s*next\b/);
  });

  it("ninguna llamada de guardado manda una colección entera", () => {
    const sospechosas = [...ledger.matchAll(/p_filas:\s*(\w+)/g)].map((m) => m[1]);
    // `cambiadas` es lo correcto; cualquier otra cosa es la lista entera.
    expect([...new Set(sospechosas)]).toEqual(["cambiadas"]);
  });
});

describe("la Música del evento viene cargada, no a trozos", () => {
  // Se abre en el local con un wifi desconocido: si se descargara al
  // pulsarla, podría quedarse cargando delante de los invitados.
  // Desde v57 va por PaginaMusica, que VistaAnfitrion reexporta: sigue en
  // el mismo trozo, ya descargado al abrir la app.
  it("viaja en el trozo de VistaAnfitrion, sin lazy", () => {
    expect(leer("src/vistas/VistaAnfitrion.jsx")).toMatch(/^export \{ PaginaMusica \} from "\.\/PaginaMusica"/m);
    const pagina = leer("src/vistas/PaginaMusica.jsx");
    expect(pagina).toMatch(/^import \{ VentanaMusicaEvento \} from/m);
    expect(pagina).not.toMatch(/lazy\(/);
  });
});

describe("el Deshacer: la foto va ANTES, y si falla no se toca nada", () => {
  // Al revés, la acción se ejecutaba aunque la copia no llegara a existir.
  // Las ventanas que guardan la foto no pueden decir que no se puede
  // deshacer, ni prometer una descarga que ya no existe: lo decían tres,
  // y asustaban a quien iba a pulsar.
  it("ninguna ventana que guarda la foto dice que no se puede deshacer", () => {
    const mal = archivos
      .filter((r) => leer(r).includes("guardarFotoDeshacer("))
      .filter((r) => /no se puede deshacer|se descargar[aá]/i.test(leer(r)));
    expect(mal).toEqual([]);
  });

  it("cada foto va seguida de «si no se guardó, parar»", () => {
    const usos = archivos
      .map((r) => [r, leer(r)])
      .filter(([, texto]) => texto.includes("await guardarFotoDeshacer("));
    expect(usos.length).toBeGreaterThan(0);
    for (const [ruta, texto] of usos) {
      const trozos = texto.split("await guardarFotoDeshacer(").slice(1);
      for (const trozo of trozos) {
        expect(trozo.slice(0, 200), ruta).toMatch(/if \(!guardada\)\s*(return|\{[^}]*return)/);
      }
    }
  });
});

describe("toda cita a una norma apunta a una que existe", () => {
  // Las normas de 1.2 se citan por número en el código ("norma 12"). Si
  // se juntan o se quitan, una cita vieja apuntaría a otra norma, o a
  // ninguna, sin que nada lo dijera.
  it("ningún «norma N» pasa del número de normas de 1.2", () => {
    const manual = leer("CLAUDE.md");
    const seccion = manual.slice(manual.indexOf("## 1.2 "), manual.indexOf("## 1.3 "));
    const total = [...seccion.matchAll(/^(\d+)\. \*\*/gm)].length;
    expect(total).toBeGreaterThan(10);
    const fuera = [];
    const reunir = (dir) => {
      for (const n of readdirSync(dir)) {
        const r = join(dir, n);
        if (statSync(r).isDirectory()) reunir(r);
        else if (/\.(jsx?|mjs|css|sql)$/.test(n))
          for (const m of leer(r).matchAll(/\b[Nn]orma (\d+)\b/g))
            if (+m[1] < 1 || +m[1] > total) fuera.push(`${r}: norma ${m[1]}`);
      }
    };
    ["src", "scripts", "supabase"].forEach(reunir);
    expect(fuera).toEqual([]);
  });
});

describe("la invitación se envía de una sola manera (v83.2)", () => {
  // Llega a todos los de la familia con email. El envío en bloque iba por
  // su cuenta y seguía mandándola a uno solo.
  it("nadie llama a enviarInvitacionFamilia fuera del motor: todo pasa por enviarATodos", () => {
    const fuera = archivos.filter((r) => !/useMotorInvitaciones|useLedgerData/.test(r) && /enviarInvitacionFamilia\(/.test(sinComentarios(leer(r))));
    expect(fuera).toEqual([]);
  });
});

describe("WhatsApp se abre de una sola manera (v82.7)", () => {
  // Con wa.me en una ventana nueva, en el móvil quedaba una ventana del
  // navegador en blanco al volver de WhatsApp. Todo pasa por abrirWhatsApp.
  it("nadie escribe un enlace a wa.me fuera de lib/telefono.js", () => {
    const fuera = archivos.filter((r) => !r.endsWith("lib/telefono.js") && /wa\.me\//.test(sinComentarios(leer(r))));
    expect(fuera).toEqual([]);
  });
});

describe("el panel del colaborador: todo apartado está en APARTADOS_PANEL", () => {
  // Uno que falte cuenta como la ficha de un invitado y, en el móvil, deja
  // el panel en blanco sin poder cerrarlo (pasó con «Avisos», v79.1).
  it("cada `abiertoId === \"…\"` de un apartado está en la lista", () => {
    const vista = leer("src/vistas/VistaColaborador.jsx");
    const lista = JSON.parse(vista.match(/const APARTADOS_PANEL = (\[[^\]]*\]);/)[1]);
    const usados = [...vista.matchAll(/abiertoId === "([^"]+)"/g)].map((m) => m[1]);
    expect(usados.length, "encuentra los apartados").toBeGreaterThan(0);
    expect(usados.filter((u) => !lista.includes(u))).toEqual([]);
  });
});

describe("el versionado: tras el .9 viene el siguiente entero", () => {
  // Regla suya (1.11, regla 4): 45.9 → 46, nunca 45.10. Las antiguas del
  // historial (30.16, 37.13…) son de antes de la regla y se quedan.
  it("la versión actual no pasa del .9", () => {
    const version = leer("src/constants.js").match(/VERSION_APP = "([^"]+)"/)[1];
    expect(version).toMatch(/^\d+(\.[1-9])?$/);
  });

  it("el rótulo de campo (Field) no es un <label>: reenviaría el toque al primer botón de dentro", () => {
    const field = leer("src/components/Formulario.jsx").split("export function Field")[1].split("\nexport ")[0];
    expect(field).not.toMatch(/<label/);
  });

  it("en Modo Pruebas los colaboradores no entran, y los requisitos los decide una sola pieza", () => {
    // Desde la v111.6 la puerta es una pieza (fueraPorPruebas): fuera todos
    // menos el anfitrión y quien él elige para probar.
    expect(leer("src/App.jsx")).toMatch(/if \(fueraPorPruebas\(\{ evento: data\.evento, esAnfitrion: data\.esAnfitrion/);
    expect(leer("src/lib/modoPruebas.js")).toMatch(/if \(!evento\?\.modoPruebasActivo \|\| esAnfitrion\) return false;/);
    for (const f of ["src/vistas/VistaColaborador.jsx", "src/vistas/anfitrion/VentanaInvitaciones.jsx", "src/lib/useMotorInvitaciones.js", "src/lib/familiaCobroLlegada.js", "src/lib/invitados.js"]) {
      expect(leer(f), f).toMatch(/requisitosActivos\(/);
    }
  });
});


// v93.2: el acuse de recogida pesaba casi 6 MB (la imagen de la hoja entra
// en el PDF sin comprimir, píxel a píxel): desde el móvil tardaba un minuto
// o más en enviarse. Comprimida («FAST», sin perder nitidez), 162 KB.
describe("las imágenes de un PDF, comprimidas", () => {
  it("todo addImage lleva su compresión", () => {
    for (const f of archivos) {
      const llamadas = sinComentarios(leer(f)).match(/addImage\([^;]*\);/g) || [];
      for (const l of llamadas) expect(l, f).toMatch(/"FAST"\)/);
    }
  });
});

// v103.3: con el sistema en modo oscuro, el «Adaptive Dark Mode» de Safari
// 27.3 repinta de negro las páginas claras (su Lista salió negra, con la
// papelera en rosa). La app es solo clara: lo dice en index.html, en
// index.css y en cada ventana aparte, que no hereda el <head>.
describe("la app, solo en claro", () => {
  it("index.html, index.css y las ventanas aparte lo declaran", () => {
    expect(leer("index.html")).toContain('<meta name="color-scheme" content="light only" />');
    expect(leer("src/index.css")).toMatch(/:root\s*\{\s*color-scheme:\s*light only;/);
    const ventana = leer("src/lib/usePopupWindow.js");
    expect(ventana).toContain('metaColor.name = "color-scheme";');
    expect(ventana).toContain('metaColor.content = "light only";');
  });
});

// v109.5 (él: «lo cambié en el móvil, cerré y no cambió»): lo que se guarda
// al salir del campo (onBlur) se perdía al cerrar la ventana en el móvil,
// que cierra sin sacar al campo. Todo campo que guarde al salir guarda
// también al cerrar (`useGuardarAlCerrar`).
describe("lo escrito se guarda también al cerrar", () => {
  it("todo archivo que guarda con onBlur usa useGuardarAlCerrar", () => {
    for (const f of archivos) {
      const t = sinComentarios(leer(f));
      if (/onBlur=/.test(t)) expect(t, f).toMatch(/useGuardarAlCerrar\(/);
    }
  });
});
