// El guardia del esquema (2026-09-23).
//
// Nace de una idea del usuario: **una trampa que puede tener un test, lo
// tiene**. Lo que se comprueba aquí no es la app corriendo — es el TEXTO
// de `schema.sql`. La misma técnica que `theme.test.js` o el test del
// mapa: no prueban lo que hace el programa, prueban lo que dice el
// proyecto.
//
// Cada `it` de aquí es una trampa que ya se pagó una vez, con su fecha.
// Si alguno se pone en rojo, no es un capricho de estilo: es ese mismo
// fallo volviendo.
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const aqui = dirname(fileURLToPath(import.meta.url));
const sql = readFileSync(join(aqui, "schema.sql"), "utf-8");

// El cuerpo de una función, de su CREATE hasta el $$; que la cierra.
function cuerpoDe(nombre) {
  const i = sql.indexOf(`FUNCTION public.${nombre}(`);
  expect(i, `no encuentro la función ${nombre} en schema.sql`).toBeGreaterThan(-1);
  const j = sql.indexOf("\n$$;", i);
  const k = sql.indexOf("\n$_$;", i);
  const fin = j === -1 ? k : k === -1 ? j : Math.min(j, k);
  return sql.slice(i, fin);
}

const tablas = (cuerpo, verbo) =>
  [...cuerpo.matchAll(new RegExp(`${verbo}\\s+([a-z_]+)`, "g"))].map((m) => m[1]);

describe("restaurar_foto: el orden sigue las claves foráneas", () => {
  const cuerpo = cuerpoDe("restaurar_foto");
  const insertadas = tablas(cuerpo, "insert into");

  // 2026-09-20: los invitados se insertaban ANTES que las mesas, y
  // invitados."mesa" apunta a mesas."numero". Con un solo invitado
  // sentado, la restauración entera fallaba: el usuario no podía salir
  // del Modo Pruebas ni usar el Deshacer.
  it("las mesas se insertan antes que los invitados", () => {
    expect(insertadas.indexOf("mesas")).toBeGreaterThan(-1);
    expect(insertadas.indexOf("mesas")).toBeLessThan(insertadas.indexOf("invitados"));
  });

  // Los invitados entran sin colaborador y se enganchan después, porque
  // los colaboradores todavía no existen.
  it("los colaboradores se insertan después que los invitados", () => {
    expect(insertadas.indexOf("invitados")).toBeLessThan(insertadas.indexOf("colaboradores"));
  });

  // 2026-09-17: `novedades` estuvo meses en una lista y no en la otra, y
  // el Modo Pruebas no la restauraba. Si se borra una tabla y no se
  // repone, sus datos se pierden sin que nadie se entere.
  it("borra exactamente las mismas tablas que repone", () => {
    const borradas = [...tablas(cuerpo, "delete from")].sort();
    const repuestas = [...new Set(insertadas)].sort();
    expect(repuestas).toEqual(borradas);
  });

  // El trigger que recalcula "avisoPendiente" reescribiría el valor de
  // la foto al insertarla: una copia tiene que volver tal cual.
  it("apaga el recálculo de avisos mientras repone", () => {
    expect(cuerpo).toContain("eventos.recalculo_aviso_activo");
  });
});

// v63: el enlace del grupo de WhatsApp es el primer filtro para llegar al
// tablón; con la tabla abierta, cualquiera lo leía sin pasar por la app.
describe("el evento no se lee directamente", () => {
  it("evento sin política de lectura pública, y sin permiso de lectura", () => {
    expect(sql).not.toMatch(/CREATE POLICY\s+\w+\s+ON\s+public\.evento\s+FOR\s+SELECT/i);
    expect(sql).toContain("REVOKE SELECT ON public.evento FROM anon, authenticated;");
  });

  it("evento_publico quita lo privado", () => {
    const f = cuerpoDe("evento_publico");
    expect(f).toContain("- 'enlaceGrupoWhatsapp'");
    expect(f).toContain("- 'emailAnfitrion'");
    expect(f).toContain("- 'acomodaciones'");
    expect(f).toContain("- 'conceptosGastos'");
    expect(f).toContain("- 'catalogoCanciones'");
    expect(f).toContain("- 'cancionesFueraDj'");
    expect(f).toContain("- 'aPagar'");
    expect(f).toContain("- 'plantillaWhatsappAvisoPago'");
  });

  it("entero solo al anfitrión; el enlace, al colaborador con permiso de Novedades", () => {
    expect(cuerpoDe("anfitrion_evento")).toMatch(/p_token is distinct from \(select "token" from anfitrion_secreto/);
    const enlace = cuerpoDe("colaborador_enlace_whatsapp");
    expect(enlace).toContain("colaborador_puede_actuar(p_colaborador_id)");
    expect(enlace).toContain("colaborador_tiene_permiso('novedades_editar')");
  });
});

// v63.2: sin cuenta se veían los apellidos de las familias invitadas.
describe("las familias, solo para el equipo", () => {
  it("fotos por familia: anfitrión y colaboradores; orden: solo el anfitrión", () => {
    expect(sql).not.toMatch(/ON public\.(fotos_familiares|orden_familias) FOR SELECT USING \(true\)/);
    expect(sql).toMatch(/ON public\.fotos_familiares FOR SELECT TO authenticated USING \(\(public\.es_anfitrion\(\) OR public\.es_colaborador\(\)\)\)/);
    expect(sql).toMatch(/ON public\.orden_familias FOR SELECT TO authenticated USING \(public\.es_anfitrion\(\)\)/);
  });

  it("es_colaborador mira la cuenta conectada, sin abrir la tabla", () => {
    const f = cuerpoDe("es_colaborador");
    expect(f).toContain("SECURITY DEFINER");
    expect(f).toContain('c."authUserId" = auth.uid()');
  });
});

// v64: en el tablón, cada invitado ve quién le atiende antes del evento.
// v64-64.3: en el tablón, quién ha entrado y quién le atiende.
// comoElTablon (lib/revisionInvitados.js) copia esta regla para avisar de
// los apellidos que no dejarían entrar: si cambia aquí, se cambia allí.
describe("normalizar_nombre_tablon, la regla que copia la Revisión", () => {
  it("sin comas ni espacios de más, sin tildes y en minúscula", () => {
    expect(cuerpoDe("normalizar_nombre_tablon")).toContain(
      "trim(lower(unaccent(regexp_replace(coalesce(p_texto, ''), '[,\\s]+', ' ', 'g'))))"
    );
  });
});

// v70 (él): para entrar al tablón, apellido, nombre Y año de nacimiento. La
// misma clave en la puerta y en todo lo de dentro; sin año en la ficha, no
// hay clave (y la puerta dice por qué).
describe("la clave del tablón, con el año de nacimiento", () => {
  it("la clave exige un año de 4 cifras y lo añade al nombre normalizado", () => {
    const c = cuerpoDe("clave_tablon");
    expect(c).toContain("trim(coalesce(p_anio, '')) ~ '^[0-9]{4}$'");
    expect(c).toContain("normalizar_nombre_tablon(coalesce(p_apellido, '') || ' ' || coalesce(p_nombre, '') || ' ' || trim(p_anio))");
  });
  it("la puerta y lo de dentro comparan con la misma pieza; ninguna con el nombre solo", () => {
    for (const f of ["tablon_verificar_respuesta", "tablon_invitado"]) {
      expect(cuerpoDe(f)).toContain('tablon_respuesta_vale(i."claveTablon", i."apellido", i."nombre", i."anioNacimiento", p_respuesta)');
      expect(cuerpoDe(f)).not.toContain("normalizar_nombre_tablon(p_respuesta)");
    }
    expect(cuerpoDe("tablon_respuesta_vale")).toContain("clave_tablon(p_apellido, p_nombre, p_anio) = normalizar_nombre_tablon(p_respuesta)");
  });
  it("la alarma de accesos agrupa por persona, con el nombre de su ficha y sin el año", () => {
    const f = cuerpoDe("tablon_listar_novedades");
    expect(f).toContain(`select normalizar_nombre_tablon(coalesce(y."apellido", '') || ' ' || coalesce(y."nombre", ''))`);
    expect(f).toContain("from tablon_invitado(p_token, p_respuesta) y");
    expect(f).not.toContain("anioNacimiento");
  });
});

describe("el tablón: quién ha entrado y su colaborador", () => {
  const f = cuerpoDe("tablon_quien_soy");
  // La pieza común (v67): la usan también las funciones de las fotos.
  const yo = cuerpoDe("tablon_invitado");
  it("con la llave y el mismo nombre que el acceso, y solo si es una persona", () => {
    expect(yo).toContain('p_token = (select "token" from tablon_secreto');
    expect(yo).toContain('i."confirmado" = true');
    expect(yo).toContain('i."excluidoTablon" = false');
    // v70: con el año, la misma clave en la puerta y dentro.
    expect(yo).toContain('tablon_respuesta_vale(i."claveTablon", i."apellido", i."nombre", i."anioNacimiento", p_respuesta)');
    expect(yo).toContain("(select count(*) from candidatos) = 1");
    expect(f).toContain("from tablon_invitado(p_token, p_respuesta) y");
  });
  // v85.1 (él): «Lo que te ha apuntado». Lo justo, y nunca la llave ni lo
  // que se podría ir sacando con una puerta que no es contraseña.
  it("lo que le apuntó su colaborador, pero nunca el año de nacimiento, el email ni el teléfono", () => {
    for (const clave of ["'alergias'", "'cancion'", "'sinCancion'", "'conservarDatos'", "'anioBoda'", "'tieneEmail'"]) expect(f).toContain(clave);
    expect(f).toContain(`when y."rolFamiliar" in ('esposo', 'esposa') then y."anioBoda"`);
    // Del email, solo si lo dio (v85.2): sí o no, nunca la dirección.
    expect(f).toContain(`'tieneEmail', coalesce(trim(y."email"), '') <> ''`);
    for (const nunca of ["'anioNacimiento'", "'email'", "'telefono'", 'y."telefono"']) expect(f).not.toContain(nunca);
    expect(f).not.toMatch(/'\w+',\s*y\."(anioNacimiento|email|telefono)"/);
  });
  // v85.8 (él): el DJ no paga. Sin su zona, la ronda de Recaudación le
  // ponía el precio de adulto (rondasTablon → importeEsperadoInvitado).
  it("su zona, para el importe: el DJ, a 0 €", () => {
    expect(f).toContain(`'zona', trim(coalesce(y."zona", ''))`);
  });
  // v87.2 (él): «Te falta». La foto de boda, sí o no y solo del matrimonio:
  // ni la foto ni su ruta. Con «No tienen» marcado, ya no falta.
  it("si le falta la foto de boda: sí o no, solo al esposo o la esposa", () => {
    expect(f).toContain(`'faltaFotoBoda', case when y."rolFamiliar" in ('esposo', 'esposa') then not exists (`);
    expect(f).toContain(`coalesce(f."url", '') <> '' or coalesce(f."sinFotoBoda", false)`);
    expect(f).not.toMatch(/'\w+',\s*f\."url"/);
  });
  // v87.2 (él): ver su email para avisar si está mal escrito. Solo con su
  // enlace personal (la clave secreta de su ficha) y su año: por la puerta
  // general, nombre y año se pueden ir probando.
  it("su email, solo con la clave de su enlace personal y su año", () => {
    const e = cuerpoDe("tablon_mi_email");
    expect(e).toContain("from tablon_invitado(p_token, p_respuesta) y");
    expect(e).toContain(`coalesce(p_clave, '') <> ''`);
    expect(e).toContain(`y."claveTablon" = p_clave`);
    expect(e).not.toMatch(/telefono|anioNacimiento/);
  });
  it("su nombre como en la lista, su colaborador aunque sea él mismo, y si es colaborador", () => {
    expect(f).toContain(`'nombre', y."apellido" || ', ' || y."nombre"`);
    expect(f).toContain(`'colaborador', c."nombre"`);
    expect(f).toContain("'colaboradorEsYo'");
    expect(f).toContain("'esColaborador'");
    expect(f).not.toContain('is distinct from y."id"');
  });
  // v69.4: la guía de las tres rondas. Solo sí o no, y «datos completos»
  // con la MISMA regla que la app: si una cambia, esta prueba lo dice.
  it("para la guía de las rondas: datos completos, pagado y dentro, solo sí o no", () => {
    expect(f).toContain(`'datosCompletos', coalesce(y."anioNacimiento", '') <> '' and coalesce(y."alergias", '') <> ''`);
    expect(f).toContain(`'pagado', y."pagado"`);
    expect(f).toContain(`'presente', y."presente"`);
    // Las alergias, sí desde la v85.1 («Lo que te ha apuntado», él); el año
    // y la mesa, nunca: son llaves (la entrada y las fotos).
    expect(f).not.toMatch(/'\w+',\s*y\."(anioNacimiento|mesa)"\s*[,)]/);
    const app = readFileSync("src/lib/invitados.js", "utf8");
    expect(app).toContain("return Boolean(g.anioNacimiento) && Boolean(g.alergias);");
  });
});

// v67-68: las fotos de la fiesta. Solo las sube quien entra al tablón con
// su nombre, con la recogida abierta, de 15 años o más (v98) y 2 por persona;
// solo las quita el móvil que las subió; nadie las ve salvo el anfitrión;
// el almacén rechaza lo que pase de 1,5 MB.
describe("las fotos de la fiesta", () => {
  it("reservar: invitado reconocido, recogida abierta, 16 o más y menos de 2 por persona, sin carreras", () => {
    const f = cuerpoDe("tablon_reservar_foto");
    expect(f).toContain("from tablon_invitado(p_token, p_respuesta)");
    expect(f).toContain("if not fotos_fiesta_abiertas() then");
    expect(f).toContain("edad_en_evento(v_yo.\"anioNacimiento\") < 15");
    expect(f).toContain("hashtext('fotos_fiesta:' || v_yo.id)");
    expect(f).toMatch(/f\."invitadoId" = v_yo\.id and not f\."quitada"[\s\S]{0,120}\) >= 2 then/);
    expect(f).toContain("interval '15 minutes'");
    expect(f).toContain("p_dispositivo);");
  });

  it("confirmar, solo su autor; quitar, además, solo desde el móvil que la subió", () => {
    expect(cuerpoDe("tablon_confirmar_foto")).toContain('f."invitadoId" = v_yo.id');
    const quitar = cuerpoDe("tablon_quitar_foto");
    expect(quitar).toContain('f."invitadoId" = v_yo.id');
    expect(quitar).toContain('f."dispositivoId" = p_dispositivo');
  });

  it("los nuevos parámetros llevan DEFAULT: un tablón abierto con la app de antes no se cae", () => {
    for (const firma of [
      "tablon_fotos(p_token uuid, p_respuesta text, p_dispositivo text DEFAULT NULL)",
      "tablon_reservar_foto(p_token uuid, p_respuesta text, p_dispositivo text DEFAULT NULL)",
      "tablon_quitar_foto(p_token uuid, p_respuesta text, p_id uuid, p_dispositivo text DEFAULT NULL)",
    ])
      expect(sql).toContain(`CREATE FUNCTION public.${firma}`);
  });

  it("el cajón: cerrado, 1,5 MB, y solo sube quien reservó; ve y borra el anfitrión", () => {
    expect(sql).toContain("values ('fotos-fiesta', 'fotos-fiesta', false, 1572864, array['image/jpeg'])");
    expect(sql).toMatch(/fotos_fiesta_sube[\s\S]{0,140}foto_fiesta_reservada\(name\)/);
    expect(sql).toMatch(/fotos_fiesta_ver[\s\S]{0,160}public\.es_anfitrion\(\)/);
  });

  // v111 (él): el álbum lo ve SOLO quien tiene email, con su enlace
  // personal y el álbum abierto. Sin el pase, el cajón sigue cerrado.
  it("el álbum: enlace personal, email y abierto; un pase de 2 h que el cajón comprueba", () => {
    const a = cuerpoDe("tablon_album");
    expect(a).toContain("from tablon_invitado(p_token, p_respuesta)");
    expect(a).toContain(`coalesce(p_clave, '') = '' or v_yo."claveTablon" is distinct from p_clave`);
    expect(a).toContain(`if not coalesce((select "albumAbierto" from evento limit 1), false) then`);
    expect(a).toContain(`coalesce(trim(v_yo."email"), '') = '' and not exists`);
    expect(a).toContain('c."invitadoId" = v_yo.id');
    // Ninguna foto dice de quién es (él).
    expect(a).not.toMatch(/'quien'|"invitadoId", 'familia'|f\."familia"/);
    expect(sql).toContain("caduca timestamp with time zone DEFAULT (now() + interval '2 hours') NOT NULL");
    expect(sql).toContain("REVOKE ALL ON public.album_pases FROM anon, authenticated;");
    expect(cuerpoDe("foto_de_datos")).not.toContain("album_pases");
    const vale = cuerpoDe("album_pase_vale");
    expect(vale).toContain("current_setting('request.headers', true)");
    expect(vale).toContain("->> 'x-album'");
    expect(vale).toContain("p.caduca > now()");
    expect(vale).toContain(`f."elegida" and f."subida" and not f."quitada"`);
    expect(sql).toMatch(/fotos_fiesta_ver[\s\S]{0,200}public\.album_pase_vale\(name\)/);
    // Las copias pequeñas, solo el anfitrión y solo en album/.
    expect(sql).toMatch(/fotos_fiesta_sube[\s\S]{0,240}public\.es_anfitrion\(\) and \(storage\.foldername\(name\)\)\[1\] = 'album'/);
    expect(cuerpoDe("anfitrion_elegir_album")).toContain('if p_token is distinct from (select "token" from anfitrion_secreto limit 1) then');
    expect(sql).toContain("REVOKE EXECUTE ON FUNCTION public.anfitrion_elegir_album(uuid, uuid[]) FROM PUBLIC, anon;");
    // Las que añade el anfitrión (v127): elegir las del ZIP no las toca, y
    // solo se borran las suyas, nunca la de un invitado.
    expect(cuerpoDe("anfitrion_elegir_album")).toContain('where f."archivo" is null and');
    for (const f of ["anfitrion_anadir_foto_album", "anfitrion_quitar_foto_album"])
      expect(cuerpoDe(f)).toContain('if p_token is distinct from (select "token" from anfitrion_secreto limit 1) then');
    expect(cuerpoDe("anfitrion_anadir_foto_album")).toContain("or v_ruta is null then");
    // Los vídeos (v128), en su cajón: el de las fotos sigue en 1,5 MB.
    expect(sql).toContain("values ('videos-fiesta', 'videos-fiesta', false, 12582912, array['video/mp4'])");
    for (const p of ["sube", "reemplaza", "borra"]) expect(sql).toMatch(new RegExp(`create policy videos_fiesta_${p} on storage\\.objects\\s+for \\w+ to authenticated\\s+(using|with check) \\(bucket_id = 'videos-fiesta' and public\\.es_anfitrion\\(\\)\\)`));
    expect(sql).toContain("using (bucket_id = 'videos-fiesta' and (public.es_anfitrion() or public.album_pase_vale(name)));");
    // Quien quita su foto borra también las copias del álbum.
    expect(cuerpoDe("foto_fiesta_quitada")).toContain(`f."quitada" and p_ruta in (f."ruta", 'album/' || f.id || '-mini.jpg', 'album/' || f.id || '-medio.jpg')`);
    expect(cuerpoDe("anfitrion_quitar_foto_album")).toContain('delete from fotos_fiesta f where f.id = p_id and f."archivo" is not null;');
    expect(cuerpoDe("anfitrion_quitar_foto_album").match(/delete from/g)).toHaveLength(1);
    // El apartado que elige el anfitrión (v127.3) no toca la marca del invitado.
    expect(a).toContain(`'deFamilia', coalesce(f."albumFamilia", f."deFamilia", false)`);
    expect(cuerpoDe("anfitrion_mover_foto_album")).toContain('if p_token is distinct from (select "token" from anfitrion_secreto limit 1) then');
    expect(cuerpoDe("anfitrion_mover_foto_album")).not.toContain('"deFamilia"');
    expect(sql).toContain("REVOKE EXECUTE ON FUNCTION public.anfitrion_mover_foto_album(uuid, uuid, boolean) FROM PUBLIC, anon;");
    expect(sql).toContain("REVOKE EXECUTE ON FUNCTION public.anfitrion_anadir_foto_album(uuid, uuid, text, boolean) FROM PUBLIC, anon;");
    expect(sql).toContain("REVOKE EXECUTE ON FUNCTION public.anfitrion_quitar_foto_album(uuid, uuid) FROM PUBLIC, anon;");
  });

  // v111.1 el del álbum; v124 también el de opinión y fotos: una sola pieza
  // con su tipo, solo él, solo con lo suyo abierto y un enlace limpio.
  it("los emails en tandas: solo él, con lo suyo abierto y un enlace limpio; apuntados con su tipo", () => {
    const e = cuerpoDe("anfitrion_enviar_email_tanda");
    expect(e).toContain('if p_token is distinct from (select "token" from anfitrion_secreto limit 1) then');
    expect(e).toContain("if not email_tanda_abierto(p_tipo) or email_tanda_html(p_tipo, p_html, p_enlace) is null then");
    expect(e).toMatch(/email_tanda_remitente\(p_tipo\),\s+p_tipo\s+\);/);
    const abierto = cuerpoDe("email_tanda_abierto");
    expect(abierto).toContain(`when 'album' then coalesce((select "albumAbierto" from evento limit 1), false)`);
    expect(abierto).toContain("when 'opinion' then fotos_fiesta_abiertas()");
    expect(abierto).toContain(`when 'aniversario' then coalesce((select "albumAbierto" from evento limit 1), false)`);
    expect(abierto).toContain("else false");
    const html = cuerpoDe("email_tanda_html");
    expect(html).toContain("when 'album' then album_email_html(p_html, p_enlace)");
    expect(html).toContain("when 'opinion' then opinion_email_html(p_html, p_enlace)");
    expect(html).toContain("when 'aniversario' then aniversario_email_html(p_html, p_enlace)");
    for (const f of ["album_email_html", "opinion_email_html", "aniversario_email_html"]) {
      expect(cuerpoDe(f)).toContain(`coalesce(p_enlace, '') ~ '^https://[^"<>[:space:]]+$'`);
    }
    expect(sql).toContain("REVOKE EXECUTE ON FUNCTION public.anfitrion_enviar_email_tanda(uuid, text, text, text, text, text) FROM PUBLIC, anon;");
    // El remitente (v124.2, él): cada email en tandas el suyo, con el
    // nombre del evento delante; la invitación sigue con el de siempre.
    const rem = cuerpoDe("email_tanda_remitente");
    expect(rem).toContain("when 'opinion' then 'tu-opinion' when 'album' then 'tu-album' when 'aniversario' then 'tu-aniversario'");
    expect(rem).toContain("in ('', 'resend.dev')");
    expect(rem).toContain("v_nombre || ' <' || v_direccion || '>'");
    // El nombre, sin el punto final, como nombreDelEvento (v124.3: salía
    // «Las Bodas de todos.» en el remitente y sin punto en el asunto).
    expect(rem).toContain("'\\.+$', ''");
    expect(cuerpoDe("anfitrion_enviar_email_tanda")).toContain("email_tanda_remitente(p_tipo)");
    expect(cuerpoDe("emails_enviar_cola")).toContain("email_tanda_remitente(v_tipo)");
    expect(cuerpoDe("anfitrion_enviar_email_tanda")).not.toContain("emailRemitenteFamilia");
    expect(cuerpoDe("emails_enviar_cola")).not.toContain("emailRemitenteFamilia");
    expect(cuerpoDe("anfitrion_enviar_invitacion_familia")).toContain("emailRemitenteFamilia");
    expect(sql).toContain("REVOKE EXECUTE ON FUNCTION public.email_tanda_remitente(text) FROM PUBLIC, anon, authenticated;");
    // La vista previa (v124.1): el mismo cuerpo, solo para él.
    const v = cuerpoDe("anfitrion_ver_email_tanda");
    expect(v).toContain('if p_token is distinct from (select "token" from anfitrion_secreto limit 1) then');
    expect(v).toContain("return email_tanda_html(p_tipo, p_html, p_enlace);");
    expect(sql).toContain("REVOKE EXECUTE ON FUNCTION public.anfitrion_ver_email_tanda(uuid, text, text, text) FROM PUBLIC, anon;");
    for (const f of ["album_email_html(text, text)", "opinion_email_html(text, text)", "aniversario_email_html(text, text)", "email_tanda_html(text, text, text)", "email_tanda_abierto(text)"]) {
      expect(sql).toContain(`REVOKE EXECUTE ON FUNCTION public.${f} FROM PUBLIC, anon, authenticated;`);
    }
    // Las funciones de antes, solo del álbum, ya no existen.
    for (const f of ["anfitrion_enviar_album", "anfitrion_programar_album", "anfitrion_ver_cola_album", "album_enviar_cola"]) {
      expect(sql).not.toContain(`FUNCTION public.${f}(`);
    }
    // Quién lo tiene ya sale de la lista: los de ambos no se caen de ella.
    expect(cuerpoDe("anfitrion_listar_avisos_enviados")).toContain("a.tipo in ('invitacion', 'album', 'opinion', 'aniversario')");
    expect(cuerpoDe("guardar_evento")).toContain("'plantillaAlbum'");
    expect(cuerpoDe("guardar_evento")).toContain("'plantillaOpinion'");
    expect(cuerpoDe("guardar_evento")).toContain("'plantillaAniversario'");
    expect(sql).toMatch(/"plantillaOpinion" text,/);
    expect(sql).toMatch(/"plantillaAniversario" text,/);
  });

  // v131.2 (él): cada matrimonio ve SUS dos fotos (la de boda y la de
  // aniversario) desde el tablón, y ninguna más del cajón.
  it("las fotos de aniversario en el tablón: solo con su enlace personal, esposo o esposa, álbum abierto y su familia", () => {
    const f = cuerpoDe("tablon_fotos_aniversario");
    expect(f).toContain(`v_yo."claveTablon" is distinct from p_clave`);
    expect(f).toContain(`coalesce(v_yo."rolFamiliar", '') not in ('esposo', 'esposa')`);
    expect(f).toContain(`if not coalesce((select "albumAbierto" from evento limit 1), false) then`);
    expect(f).toContain(`f."grupoFamiliar" = coalesce(nullif(v_yo."grupoFamiliar", ''), v_yo."apellido")`);
    expect(f).toContain(`if coalesce(v_fotos."urlAniversario", '') = '' then`);
    const v = cuerpoDe("aniversario_pase_vale");
    expect(v).toContain("->> 'x-album'");
    expect(v).toContain("p.caduca > now()");
    expect(v).toContain(`i."rolFamiliar" in ('esposo', 'esposa')`);
    expect(v).toContain(`p_nombre in (f."url", f."urlAniversario", 'miniaturas/' || f."urlAniversario")`);
    expect(sql).toMatch(/create policy fotos_matrimonios_pase on storage\.objects\s+for select to anon\s+using \(bucket_id = 'fotos-matrimonios' and public\.aniversario_pase_vale\(name\)\);/);
  });

  // v111.2 (él): 60 al día sin partir familias; el resto sale solo, una
  // tanda por día y por tipo (v124).
  it("la lista de espera: solo él la llena y la ve, cada tipo lo suyo; el reloj manda una tanda al día de cada uno", () => {
    expect(sql).toContain("REVOKE ALL ON public.album_cola FROM anon, authenticated;");
    expect(sql).toContain("tipo text DEFAULT 'album'::text NOT NULL,");
    for (const f of ["anfitrion_programar_emails", "anfitrion_ver_cola_emails"]) {
      expect(cuerpoDe(f)).toContain('if p_token is distinct from (select "token" from anfitrion_secreto limit 1) then');
    }
    expect(sql).toContain("REVOKE EXECUTE ON FUNCTION public.anfitrion_programar_emails(uuid, text, jsonb, text, text) FROM PUBLIC, anon;");
    expect(sql).toContain("REVOKE EXECUTE ON FUNCTION public.anfitrion_ver_cola_emails(uuid, text) FROM PUBLIC, anon;");
    // Lo que no ha salido de ESE tipo se sustituye entero; lo ya enviado, y lo del otro, se queda.
    expect(cuerpoDe("anfitrion_programar_emails")).toContain('delete from album_cola c where c."enviadoEn" is null and c."tipo" = p_tipo;');
    expect(cuerpoDe("anfitrion_ver_cola_emails")).toContain('c."enviadoEn" is null and c."tipo" = p_tipo');
    const c = cuerpoDe("emails_enviar_cola");
    expect(c).toContain("if modo_pruebas_activo() then");
    expect(c).toContain("foreach v_tipo in array array['album', 'opinion', 'aniversario'] loop");
    expect(c).toContain("continue when not email_tanda_abierto(v_tipo);");
    expect(c).toMatch(/a\."tipo" = v_tipo and \(a\."creadoEn" at time zone 'Atlantic\/Canary'\)::date = v_hoy/);
    expect(c).toContain("> 100;");
    expect(sql).toContain("REVOKE EXECUTE ON FUNCTION public.emails_enviar_cola() FROM PUBLIC, anon, authenticated;");
    // De 8 en 8 (v127.2): pg_net los suelta todos juntos y Resend acepta 10
    // por segundo; la primera tanda automática perdió unos 40 de 49.
    expect(c).toContain("c_de_una_vez constant integer := 8;");
    expect(c).toContain('order by c."email" limit c_de_una_vez - v_n loop');
    expect(sql).toContain("select cron.schedule('album-cola', '*/5 * * * *', 'select public.emails_enviar_cola()');");
  });

  // v124 (él: «A, sin escanear nada»): con su enlace personal sube fotos sin
  // el QR; con nombre y año, sigue haciendo falta.
  it("las fotos: con el enlace personal, sin QR; si no, el móvil confirmado", () => {
    const p = cuerpoDe("foto_fiesta_puede_subir");
    expect(p).toContain("trim(coalesce(p_respuesta, '')) ~ '^[0-9a-f]{16} [0-9]{4}$'");
    expect(p).toContain("or foto_fiesta_movil_verificado(p_invitado, p_dispositivo)");
    // La misma forma de respuesta personal que la puerta del tablón.
    expect(cuerpoDe("tablon_respuesta_vale")).toContain("when trim(coalesce(p_respuesta, '')) ~ '^[0-9a-f]{16} [0-9]{4}$'");
    expect(cuerpoDe("tablon_fotos")).toContain("'verificado', foto_fiesta_puede_subir(v_yo.id, p_dispositivo, p_respuesta),");
    expect(cuerpoDe("tablon_reservar_foto")).toContain("if not foto_fiesta_puede_subir(v_yo.id, p_dispositivo, p_respuesta) then");
    expect(sql).toContain("REVOKE EXECUTE ON FUNCTION public.foto_fiesta_puede_subir(uuid, text, text) FROM PUBLIC, anon, authenticated;");
  });

  // v111.4 (él): con el QR de su invitación, solo si consta acreditado.
  it("confirmar con la invitación: su familia, su año y acreditado; otra familia cuenta como fallo", () => {
    const f = cuerpoDe("tablon_verificar_foto_invitacion");
    expect(f).toContain("from tablon_invitado(p_token, p_respuesta)");
    expect(f).toContain('if not ficha_con_claves(v_yo."anioNacimiento", v_yo."mesa") then');
    expect(f).toMatch(/not i\."acierto"[\s\S]{0,90}interval '15 minutes'\) >= 5 then/);
    expect(f).toContain("from qr_familias q where q.codigo = lower(trim(coalesce(p_codigo, '')))");
    expect(f).toContain(`coalesce(nullif(v_yo."grupoFamiliar", ''), v_yo."apellido")`);
    expect(f).toContain(`if v_acierto and not coalesce(v_yo."presente", false) and not modo_local_activo() then`);
    // 'otraFamilia' apunta el fallo; 'llegada' no.
    expect(f.indexOf("return 'otraFamilia';")).toBeGreaterThan(f.indexOf("insert into fotos_fiesta_intentos"));
    expect(f.indexOf("return 'llegada';")).toBeLessThan(f.lastIndexOf("insert into fotos_fiesta_intentos"));
  });

  it("subir pide antes confirmar el móvil (salvo con el enlace personal, v124): año y mesa contra su ficha, con tope de 5 fallos", () => {
    expect(cuerpoDe("tablon_reservar_foto")).toContain("if not foto_fiesta_puede_subir(v_yo.id, p_dispositivo, p_respuesta) then");
    const v = cuerpoDe("tablon_verificar_foto");
    expect(v).toContain("from tablon_invitado(p_token, p_respuesta)");
    // Los DOS, siempre (él, v68.3): sin alguno en la ficha no se confirma.
    expect(v).toContain('if not ficha_con_claves(v_yo."anioNacimiento", v_yo."mesa") then');
    // La mesa, la del QR de su tarjeta (v93): número Y código secreto.
    expect(v).toContain("where q.numero = p_mesa and q.codigo = lower(trim(coalesce(p_codigo, '')))");
    expect(v).toContain('v_acierto := v_tarjeta and trim(v_yo."anioNacimiento") = trim(coalesce(p_anio, \'\')) and v_yo."mesa" = p_mesa;');
    // El QR de verdad de otra mesa: se avisa sin contarlo como fallo.
    expect(v.indexOf("return 'otra';")).toBeGreaterThan(-1);
    expect(v.indexOf("return 'otra';"), "antes de apuntar el intento").toBeLessThan(v.indexOf("insert into fotos_fiesta_intentos"));
    expect(v).not.toMatch(/"mesa" is null or/);
    expect(v).toMatch(/not i\."acierto"[\s\S]{0,90}interval '15 minutes'\) >= 5 then/);
    expect(v).toContain("insert into fotos_fiesta_intentos");
    expect(sql).toContain("alter table public.fotos_fiesta_intentos enable row level security;");
  });

  it("para elegir sin teclado, el tablón recibe el rango de años de la lista y las mesas, nunca la ficha", () => {
    const f = cuerpoDe("tablon_fotos");
    expect(f).toContain("'anios', (");
    expect(f).toContain("min(trim(i.\"anioNacimiento\")::int)");
    expect(f).toContain("'mesas', coalesce((select jsonb_agg(m.\"numero\" order by m.\"numero\") from mesas m)");
    // Solo si la ficha TIENE las claves (sí/no), nunca cuáles son.
    expect(f).not.toMatch(/'\w+',\s*v_yo\."(mesa|anioNacimiento)"/);
  });

  it("la ficha entera del invitado no sale nunca por fuera", () => {
    expect(sql).toContain("REVOKE EXECUTE ON FUNCTION public.tablon_invitado(uuid, text) FROM PUBLIC, anon, authenticated;");
  });
});

// «Tu opinión del evento» (v104), anónima de verdad (él: «no quiero de
// ninguna forma poder ver esos nombres»).
describe("las opiniones, sin nombres", () => {
  const tabla = (nombre) => {
    const i = sql.indexOf(`CREATE TABLE IF NOT EXISTS public.${nombre} (`);
    expect(i, `no encuentro la tabla ${nombre}`).toBeGreaterThan(-1);
    return sql.slice(i, sql.indexOf(");", i));
  };
  it("la opinión no guarda quién ni cuándo; la marca de quién opinó, no su id", () => {
    expect(tabla("opiniones")).not.toMatch(/invitado|quien|creada|creado|fecha|hora|timestamp/i);
    expect(tabla("opinaron")).not.toMatch(/invitado|opinion|creada|creado|timestamp/i);
    expect(cuerpoDe("marca_opinion")).toContain("md5('opinion:' || p_invitado::text)");
  });
  it("cerradas a todos; él las lee sin la clave del móvil y en desorden", () => {
    for (const t of ["opiniones", "opinaron"]) expect(sql).toContain(`REVOKE ALL ON public.${t} FROM anon, authenticated;`);
    const leer = cuerpoDe("anfitrion_opiniones");
    expect(leer).not.toContain("claveMovil");
    expect(leer).toContain("order by random()");
    expect(sql).toContain("REVOKE EXECUTE ON FUNCTION public.anfitrion_opiniones(uuid) FROM PUBLIC, anon;");
  });
  it("guardar: invitado reconocido, abiertas, una por persona y sin unir la marca a la opinión", () => {
    const f = cuerpoDe("tablon_guardar_opinion");
    expect(f).toContain("from tablon_invitado(p_token, p_respuesta)");
    expect(f).toContain("if not fotos_fiesta_abiertas() then");
    expect(f).toContain("pg_advisory_xact_lock(hashtext(v_marca))");
    expect(f).toMatch(/insert into opinaron \(marca, prueba\) values \(v_marca, /);
    expect(f).toMatch(/insert into opiniones \("claveMovil", respuestas, comentario, prueba\)/);
  });
  it("las del Modo Pruebas se marcan y se borran al salir de él; las de verdad, nunca", () => {
    const f = cuerpoDe("tablon_guardar_opinion");
    expect(f).toContain("insert into opinaron (marca, prueba) values (v_marca, modo_pruebas_activo());");
    expect(f).toContain("values (v_clave, p_respuestas, v_comentario, modo_pruebas_activo());");
    const salir = cuerpoDe("anfitrion_desactivar_modo_pruebas");
    expect(salir).toContain("delete from opiniones where prueba;");
    expect(salir).toContain("delete from opinaron where prueba;");
    // Antes de mirar la foto: también si no la hay.
    expect(salir.indexOf("delete from opiniones")).toBeLessThan(salir.indexOf("if v_datos is null"));
  });
});

describe("nada abierto a escritura anónima", () => {
  // 2026-09-06: cuatro tablas tenían `for all using (true) with check
  // (true)`. `evento` guarda las plantillas de los emails automáticos:
  // reescribirlas desde fuera es decidir el texto que la app manda a
  // ~140 invitados con el remitente legítimo del anfitrión.
  it("ninguna política es FOR ALL: las públicas son de solo lectura", () => {
    const politicas = [...sql.matchAll(/CREATE POLICY[^;]+;/gi)].map((m) => m[0]);
    const escritura = politicas.filter((p) => /FOR\s+ALL/i.test(p));
    expect(escritura).toEqual([]);
  });

  it("toda política pública de public.* es FOR SELECT", () => {
    const publicas = [...sql.matchAll(/CREATE POLICY\s+\w+\s+ON\s+public\.[^;]+;/gi)].map((m) => m[0]);
    for (const p of publicas) expect(p, p.slice(0, 80)).toMatch(/FOR\s+SELECT/i);
  });

  // `foto_de_datos` y `restaurar_foto` vacían y repueblan tablas
  // enteras. Postgres concede EXECUTE a PUBLIC por defecto.
  it("las funciones que vacían tablas están revocadas", () => {
    for (const f of ["foto_de_datos()", "restaurar_foto(jsonb)"]) {
      expect(sql, f).toContain(`REVOKE EXECUTE ON FUNCTION public.${f} FROM public, anon, authenticated;`);
    }
  });
});

describe("la foto del Deshacer deja fuera lo que no se repone", () => {
  // Historia real (historial_texto, tablon_accesos) y cuentas y llaves
  // (anfitriones, anfitrion_secreto, config_secretos, tablon_secreto).
  // Reponerlas borraría lo que pasó o dejaría a todo el mundo fuera.
  it("foto_de_datos no incluye ninguna", () => {
    const i = sql.indexOf("FUNCTION public.foto_de_datos");
    const cuerpo = sql.slice(i, sql.indexOf("$$;", sql.indexOf("AS $$", i)));
    const dentro = ["historial_texto", "tablon_accesos", "fotos_fiesta", "fotos_fiesta_intentos", "opiniones", "opinaron", "anfitriones", "anfitrion_secreto", "config_secretos", "tablon_secreto"]
      .filter((t) => cuerpo.includes(t));
    expect(dentro).toEqual([]);
  });
});

describe("todo UPDATE y DELETE lleva WHERE", () => {
  // Supabase rechaza un UPDATE/DELETE sin filtro. La función de la
  // pregunta del tablón fallaba SIEMPRE por eso. Si de verdad se quiere
  // tocar la tabla entera, se escribe \`where true\`, a propósito.
  const sentencias = (texto) =>
    [...texto.replace(/--[^\n]*/g, "").matchAll(/\b(?:update\s+(?:public\.)?"?\w+"?\s+set\b|delete\s+from\s+\S+)[^;]*;/gi)].map((m) => m[0]);
  const sinWhere = (texto) => sentencias(texto).filter((t) => !/\bwhere\b/i.test(t));

  it("en schema.sql no hay ninguno sin WHERE", () => {
    expect(sentencias(sql).length).toBeGreaterThan(20);
    expect(sinWhere(sql)).toEqual([]);
  });

  it("el guardia caza uno sin WHERE (y deja pasar el que lo lleva)", () => {
    expect(sinWhere("update tablon_secreto set pregunta = 'x';")).toHaveLength(1);
    expect(sinWhere("update tablon_secreto set pregunta = 'x' where true;")).toHaveLength(0);
    expect(sinWhere("insert into t values (1) on conflict (id) do update set a = 1;")).toHaveLength(0);
  });
});

describe("una política nunca mira una tabla cerrada a pelo", () => {
  // Los cajones de fotos llevaron vacíos desde que se crearon: sus
  // políticas consultaban directamente una tabla cerrada, y eso falla en
  // silencio. Se arregló pasando por es_anfitrion() (security definer).
  it("ninguna política consulta anfitrion_secreto, anfitriones, config_secretos ni tablon_secreto", () => {
    const politicas = [...sql.matchAll(/CREATE POLICY[^;]+;/gi)].map((m) => m[0]);
    const culpables = politicas.filter((p) => /anfitrion_secreto|anfitriones|config_secretos|tablon_secreto/.test(p));
    expect(culpables).toEqual([]);
  });
});

describe("el anfitrión no pisa lo que rellena un colaborador", () => {
  // 2026-09-23. El guardado del anfitrión mandaba la lista ENTERA y la
  // función borraba a quien no viniera en ella. Su pantalla puede llevar
  // hasta un minuto abierta: si un colaborador rellenaba un email en ese
  // rato, el siguiente guardado del anfitrión lo devolvía a como estaba
  // en su copia, sin error y sin aviso. Con un colaborador no coincidía;
  // con cinco a la vez, sí.
  const cuerpo = cuerpoDe("anfitrion_guardar_invitados");

  it("recibe la lista de ids aparte de las filas", () => {
    expect(sql).toContain("anfitrion_guardar_invitados(p_token uuid, p_filas jsonb, p_ids uuid[])");
  });

  it("borra por p_ids, nunca por ausencia en p_filas", () => {
    expect(cuerpo).toMatch(/delete from invitados[\s\S]*p_ids/);
    expect(cuerpo, "vuelve a borrar por lo que falte en p_filas").not.toMatch(
      /delete from invitados[\s\S]{0,200}jsonb_array_elements\(p_filas\)/
    );
  });

  it("un p_ids nulo no puede vaciar la tabla", () => {
    expect(cuerpo).toContain("if p_ids is not null then");
  });
});

describe("el token del anfitrión siempre es uuid", () => {
  // 2026-09-06: cuatro funciones se escribieron con `p_token text`
  // mientras `anfitrion_secreto.token` es uuid. La comparación no
  // fallaba: simplemente nunca era cierta, así que las funciones no
  // hacían nada y no avisaban de nada.
  it("ninguna función declara p_token como text", () => {
    expect(sql).not.toMatch(/p_token\s+text/i);
  });
});

describe("schema.sql es un plano, no un diario", () => {
  // Antes se apuntaba cada cambio al final y había funciones repetidas
  // hasta cinco veces: al ir a tocar una, era fácil copiar la vieja. Si
  // cambia algo, se cambia en su sitio (cabecera de schema.sql).
  it("cada tabla y cada función aparecen una sola vez", () => {
    const nombres = [...sql.matchAll(/^create (?:or replace )?(function|table) (?:if not exists )?([\w."]+)/gim)].map(
      (m) => `${m[1].toLowerCase()} ${m[2].toLowerCase().replace(/"/g, "")}`
    );
    expect(nombres.length).toBeGreaterThan(20);
    const repetidos = nombres.filter((n, i) => nombres.indexOf(n) !== i);
    expect(repetidos).toEqual([]);
  });
});

describe("el que no paga con su familia (v61)", () => {
  const cuerpo = cuerpoDe("colaborador_responder_impago");

  it("solo ese colaborador, y solo alguien confirmado y sin pagar de SU familia", () => {
    expect(cuerpo).toContain("colaborador_puede_actuar(p_colaborador_id)");
    expect(cuerpo).toContain('"colaboradorId" = p_colaborador_id');
    expect(cuerpo).toMatch(/"confirmado" = true and coalesce\(i\."pagado", false\) = false/);
    expect(cuerpo).toContain("= v_familia");
  });

  it("«Sí»: una semana, y como mucho 3 plazos", () => {
    expect(cuerpo).toContain("current_date + 7");
    expect(cuerpo).toMatch(/coalesce\(i\."plazosPago", 0\) < 3/);
  });

  it("«No»: deja de estar confirmado y libera su mesa", () => {
    expect(cuerpo).toMatch(/"noAsiste" = true, "confirmado" = false, "mesa" = null/);
  });

  it("no le avisa al colaborador de su propio cambio", () => {
    expect(cuerpo).toContain("set_config('eventos.recalculo_aviso_activo', 'off', true)");
  });

  it("pagar borra el plazo y volver a confirmar quita «No asiste», lo guarde quien lo guarde", () => {
    const disparador = cuerpoDe("trg_pago_y_asistencia");
    expect(disparador).toMatch(/if new\."pagado" then[\s\S]*"pagoPendienteHasta" := null/);
    expect(disparador).toMatch(/if new\."confirmado" then\s+new\."noAsiste" := false/);
    expect(sql).toMatch(/CREATE TRIGGER invitados_pago_y_asistencia BEFORE INSERT OR UPDATE ON public\.invitados/);
  });

  it("el anfitrión guarda las columnas nuevas", () => {
    const guardar = cuerpoDe("anfitrion_guardar_invitados");
    for (const c of ['"noAsiste"', '"pagoPendienteHasta"', '"plazosPago"']) expect(guardar).toContain(c);
  });
});

describe("marcar a toda la familia: o todos o ninguno (norma 11)", () => {
  // Desde v60 marca la pieza común, colaborador_marcar_miembros (toda la
  // familia, o los elegidos): las comprobaciones viven ahí.
  const cuerpo = cuerpoDe("colaborador_marcar_miembros");

  it("marcar a toda la familia pasa por la misma pieza que marcar a los elegidos", () => {
    expect(cuerpoDe("colaborador_marcar_familia")).toMatch(/colaborador_marcar_miembros\(/);
  });

  it("solo los de esa familia: un id de fuera se ignora", () => {
    expect(cuerpo).toMatch(/i\."id" = any\(coalesce\(p_ids, '\{\}'\)\)/);
  });

  it("comprueba que quien marca es ese colaborador", () => {
    expect(cuerpo).toContain("colaborador_puede_actuar(p_colaborador_id)");
    expect(cuerpo).toContain('"colaboradorId" = p_colaborador_id');
  });

  it("si uno de la familia no cumple, sale ANTES de tocar a nadie", () => {
    const comprobacion = cuerpo.indexOf("if found then");
    const primerUpdate = cuerpo.indexOf("update invitados");
    expect(comprobacion).toBeGreaterThan(-1);
    expect(comprobacion).toBeLessThan(primerUpdate);
  });

  it("no le avisa al colaborador de su propio cambio", () => {
    expect(cuerpo).toContain("set_config('eventos.recalculo_aviso_activo', 'off', true)");
  });
});

// Modo Pruebas (v49): los colaboradores quedan fuera y los correos van solo
// al anfitrión. Si una de estas puertas olvida la comprobación, un
// colaborador trabajaría sobre datos que se van a restaurar.
describe("Modo Pruebas en la base", () => {
  it("toda puerta de escritura de colaborador comprueba modo_pruebas_activo()", () => {
    for (const f of ["colaborador_puede_actuar", "colaborador_tiene_permiso", "colaborador_tiene_permiso_de", "colaborador_puede_editar_novedades", "guardar_fotos_familiares"]) {
      expect(cuerpoDe(f), f).toMatch(/modo_pruebas_activo\(\)/);
    }
  });

  // v111.6 (él): los que él elige para probar con él sí pasan; los demás, no.
  it("en pruebas solo pasa el colaborador con «Entrar en Modo Pruebas»", () => {
    const puerta = `(not modo_pruebas_activo() or c."permisos" ? 'entrar_en_pruebas')`;
    for (const f of ["colaborador_puede_actuar", "colaborador_tiene_permiso", "colaborador_tiene_permiso_de", "colaborador_puede_editar_novedades"]) {
      expect(cuerpoDe(f), f).toContain(puerta);
      expect(cuerpoDe(f), f).not.toContain("select not modo_pruebas_activo() and");
    }
    expect(cuerpoDe("guardar_fotos_familiares")).toContain("(modo_pruebas_activo() and not colaborador_tiene_permiso('entrar_en_pruebas'))");
  });

  it("en pruebas, el correo va al anfitrión y el asunto dice a quién iba", () => {
    const f = cuerpoDe("enviar_email");
    expect(f).toMatch(/if modo_pruebas_activo\(\) then/);
    expect(f).toMatch(/v_para := \(select "emailAnfitrion" from evento/);
    expect(f).toMatch(/'to', v_para/);
    expect(f).toMatch(/'subject', v_asunto/);
  });

  it("ya no queda la lista de colaboradores habilitados", () => {
    expect(sql).not.toMatch(/habilitadoEnPruebas/);
  });
});

// v53.4: el acceso de anfitrión no se da SOLO nunca. Antes, una cuenta
// nueva con el correo de "Email anfitrión" se hacía anfitriona, y ese campo
// lo podía cambiar un colaborador con permiso: se hacía anfitrión él mismo.
describe("el acceso de anfitrión", () => {
  it("ninguna función de la base mete a nadie en anfitriones", () => {
    expect(sql).not.toMatch(/insert into anfitriones/i);
  });

  it("un colaborador no puede cambiar el «Email anfitrión»", () => {
    const permitidas = cuerpoDe("guardar_evento").match(/v_permitidas text\[\] := array\[([\s\S]*?)\];/)[1];
    expect(permitidas).not.toMatch(/emailAnfitrion/);
  });

  it("al entrar, una cuenta ya existente se une a su ficha por su correo CONFIRMADO", () => {
    const f = cuerpoDe("mi_rol");
    expect(f).toMatch(/update colaboradores c/);
    expect(f).toMatch(/email_confirmed_at is not null/);
    expect(f).toMatch(/c\."authUserId" is null/);
  });
});

// v53.5: al eliminar un colaborador se borra su cuenta de acceso, con dos
// seguros; y el Deshacer no puede romperse por una cuenta que ya no existe.
describe("borrar la cuenta al eliminar un colaborador", () => {
  it("solo se borra con los dos seguros: nunca la del anfitrión ni una que use otra ficha", () => {
    const f = cuerpoDe("eliminar_colaboradores");
    const borrado = f.slice(f.indexOf("delete from auth.users"));
    expect(borrado).toMatch(/not exists \(select 1 from anfitriones a where a\."authUserId" = u\.id\)/);
    expect(borrado).toMatch(/not exists \(select 1 from colaboradores c where c\."authUserId" = u\.id\)/);
  });

  it("ninguna otra función borra cuentas de acceso", () => {
    const veces = (sql.match(/delete from auth\.users/gi) || []).length;
    expect(veces).toBe(1);
  });

  it("restaurar una foto no falla por la cuenta de un colaborador que ya no existe", () => {
    const f = cuerpoDe("restaurar_foto");
    expect(f).toMatch(/elem - 'authUserId'/);
  });
});

// v53.8: un colaborador existe porque se eligió de la Lista de invitados.
// Borrarlo desde la Lista lo elimina del todo, por la MISMA pieza que
// eliminarlo desde Colaboradores.
describe("eliminar a un colaborador desde la Lista de invitados", () => {
  it("los dos caminos usan la misma pieza, eliminar_colaboradores", () => {
    expect(cuerpoDe("anfitrion_guardar_colaboradores")).toMatch(/perform eliminar_colaboradores\(/);
    expect(cuerpoDe("anfitrion_guardar_invitados")).toMatch(/perform eliminar_colaboradores\(/);
  });

  it("borrar invitados elimina antes a los colaboradores que eran esos invitados", () => {
    const f = cuerpoDe("anfitrion_guardar_invitados");
    expect(f.indexOf("perform eliminar_colaboradores(")).toBeLessThan(f.indexOf("delete from invitados"));
    expect(f).toMatch(/c\."invitadoId" = any\(p_ids\)/);
  });

  it("nadie de fuera puede llamar a la pieza que borra cuentas", () => {
    expect(sql).toMatch(/REVOKE EXECUTE ON FUNCTION public\.eliminar_colaboradores\(uuid\[\]\) FROM public, anon, authenticated;/);
  });
});


// Pagado, los datos ya solo los cambia el anfitrión (él, v54). La pantalla
// no abre la ficha; esto es lo que de verdad lo impide.
describe("la ficha pagada, cerrada al colaborador", () => {
  it("colaborador_guardar_invitado no toca a un invitado pagado", () => {
    expect(cuerpoDe("colaborador_guardar_invitado")).toMatch(/and not coalesce\("pagado", false\)/);
  });

  // Las canciones, lo único abierto tras el pago (él, v82.8).
  it("colaborador_guardar_canciones: solo la canción, solo de sus invitados, y sin rozar el pago", () => {
    const f = cuerpoDe("colaborador_guardar_canciones");
    expect(f).toContain("colaborador_puede_actuar(p_colaborador_id)");
    expect(f).toContain(`update invitados set "cancion" = coalesce(p_cancion, '')`);
    expect(f).toContain(`where "id" = p_invitado_id and "colaboradorId" = p_colaborador_id`);
    expect(f).toContain("eventos.recalculo_aviso_activo");
    expect(f).not.toMatch(/"pagado"/);
    expect(sql).toContain("REVOKE EXECUTE ON FUNCTION public.colaborador_guardar_canciones(uuid, uuid, text) FROM PUBLIC, anon;");
  });

  it("cambiar la canción no caduca la invitación: «cancion» no está entre lo que la vigila", () => {
    const disparador = sql.match(/CREATE TRIGGER invitados_invalidar_invitacion[^;]*;/)[0];
    expect(disparador).not.toContain("cancion");
  });

  it("la foto de boda: solo de sus matrimonios, y mientras la pareja no haya pagado", () => {
    const f = cuerpoDe("guardar_fotos_familiares");
    expect(f).toMatch(/c\."authUserId" = auth\.uid\(\)/);
    expect(f).toMatch(/i\."rolFamiliar" in \('esposo', 'esposa'\)/);
    expect(f).toMatch(/and not coalesce\(i\."pagado", false\)/);
  });
});

// Los canales en vivo, privados (v55): sin sesión no se entra. Un canal
// nuevo que no fuera privado, o que no tuviera su permiso aquí, o se
// quedaría abierto a cualquiera o no conectaría nunca.
describe("los canales en vivo, solo con sesión y permiso", () => {
  const src = join(aqui, "..", "src");
  const conCanal = [];
  const buscar = (dir) => {
    for (const n of readdirSync(dir)) {
      const r = join(dir, n);
      if (statSync(r).isDirectory()) buscar(r);
      else if (/\.jsx?$/.test(n) && !/\.test\./.test(n) && readFileSync(r, "utf-8").includes("supabase.channel(")) conCanal.push(r);
    }
  };
  buscar(src);

  it("hay canales que mirar (si no, el buscador está roto)", () => {
    expect(conCanal.length).toBeGreaterThanOrEqual(2);
  });

  it("todo canal se abre con private: true", () => {
    for (const r of conCanal) {
      const llamadas = readFileSync(r, "utf-8").match(/supabase\.channel\([^)]*\)/gs) || [];
      for (const l of llamadas) expect(l, r).toMatch(/private: true/);
    }
  });

  it("y cada uno tiene su permiso en puede_usar_canal", () => {
    const permisos = cuerpoDe("puede_usar_canal");
    // Todos los nombres de canal de esos archivos ("…-evento"), no solo
    // el primero: useMandoMusica abre también el del vídeo (v58).
    const nombres = conCanal.flatMap((r) => [...readFileSync(r, "utf-8").matchAll(/= "([a-z]+-evento)"/g)].map((m) => m[1]));
    expect(nombres).toEqual(expect.arrayContaining(["musica-evento", "asistencia-evento", "video-evento"]));
    for (const nombre of nombres) expect(permisos, nombre).toContain(`'${nombre}'`);
  });

  it("al mando de la música entra el anfitrión y quien tenga el permiso Multimedia", () => {
    expect(cuerpoDe("puede_usar_canal")).toMatch(/when 'musica-evento' then es_anfitrion\(\) or colaborador_tiene_permiso\('multimedia'\)\s*\n/);
  });

  // v126.2: un solo permiso. Al canal del mando, también quien lleva solo
  // algún tiempo o sorpresa; al del micro, solo todo el mando.
  it("al del vídeo entra también quien lleve algún botón de Multimedia", () => {
    expect(cuerpoDe("puede_usar_canal")).toMatch(
      /when 'video-evento' then es_anfitrion\(\) or colaborador_tiene_permiso\('multimedia'\)\s+or colaborador_tiene_permiso_de\('multimedia:'\)\n/
    );
    expect(cuerpoDe("marcar_tiempo_real")).toMatch(
      /if not es_anfitrion\(\) and not colaborador_tiene_permiso\('multimedia'\)\s+and not colaborador_tiene_permiso_de\('multimedia:tiempo:'\) then\s+raise exception 'No autorizado/
    );
  });

  it("los tres permisos de antes ya no se miran en la base", () => {
    expect(sql).not.toMatch(/'(tiempos_reales|llamar_mesas|marcador_pantalla)'/);
  });

  it("las políticas de realtime.messages preguntan a puede_usar_canal, solo con sesión", () => {
    expect(sql).toMatch(/CREATE POLICY canales_leer ON realtime\.messages FOR SELECT TO authenticated[^;]*puede_usar_canal/);
    expect(sql).toMatch(/CREATE POLICY canales_escribir ON realtime\.messages FOR INSERT TO authenticated[^;]*puede_usar_canal/);
  });
});

// El enlace-token ?rol= se retiró en agosto de 2026: el que lo abre sin
// sesión ve "No tienes acceso". Se coló en dos correos, de uno en uno
// (2026-09-23 y v58.6). Ningún correo de la base puede volver a llevarlo.
describe("ningún correo lleva el enlace viejo ?rol=", () => {
  it("ni una sola vez en schema.sql (los comentarios que lo cuentan, aparte)", () => {
    const sinComentarios = sql.replace(/--.*$/gm, "");
    expect(sinComentarios).not.toMatch(/'\?rol='/);
  });
});

// «Sesiones abiertas» (v130): lee auth.sessions, donde están las de todos.
describe("mis_sesiones", () => {
  it("solo las de quien pregunta, sin la IP, y sin cuenta no responde", () => {
    const f = cuerpoDe("mis_sesiones");
    expect(f).toMatch(/where s\.user_id = auth\.uid\(\)/);
    expect(f).not.toMatch(/s\.ip/);
    expect(sql).toMatch(/REVOKE EXECUTE ON FUNCTION public\.mis_sesiones\(\) FROM PUBLIC, anon;/);
  });

  it("cerrar una: solo suya, nunca la que está usando, y sin cuenta no responde", () => {
    const f = cuerpoDe("cerrar_mi_sesion");
    expect(f).toMatch(/where s\.id = p_id\s+and s\.user_id = auth\.uid\(\)\s+and s\.id::text is distinct from auth\.jwt\(\)/);
    expect(sql).toMatch(/REVOKE EXECUTE ON FUNCTION public\.cerrar_mi_sesion\(uuid\) FROM PUBLIC, anon;/);
  });
});

// Si cada colaborador tiene cuenta y cuándo entró (v58.7): lee auth.users,
// así que solo con la llave del anfitrión, y nadie de fuera la puede llamar.
describe("el estado de las cuentas de los colaboradores", () => {
  it("pide la llave del anfitrión y no la puede usar anon", () => {
    expect(cuerpoDe("anfitrion_estado_cuentas")).toMatch(/if p_token is distinct from \(select "token" from anfitrion_secreto/);
    expect(sql).toMatch(/REVOKE EXECUTE ON FUNCTION public\.anfitrion_estado_cuentas\(uuid\) FROM PUBLIC, anon;/);
  });

  // Una persona, dos papeles (norma 16): la llave se une a su ficha de
  // colaborador ANTES de devolver "anfitrion", no se queda sin ella.
  it("la última entrada es el último USO (la sesión renovada), no la última contraseña", () => {
    const f = cuerpoDe("anfitrion_estado_cuentas");
    expect(f).toMatch(/auth\.sessions/);
    expect(f).toMatch(/max\(s\.refreshed_at\)/);
    expect(f).toMatch(/auth\.refresh_tokens/);
  });

  it("al entrar, el anfitrión que también es colaborador queda unido a su ficha", () => {
    const f = cuerpoDe("mi_rol");
    expect(f.indexOf("update colaboradores c")).toBeGreaterThan(-1);
    expect(f.indexOf("update colaboradores c")).toBeLessThan(f.indexOf("from anfitriones a"));
  });
});

// v72.7 (él: «no me deja corregir»): el nombre del colaborador era una copia
// de su ficha hecha al nombrarle, y al corregir la ficha la copia se
// quedaba con la errata. Ahora lo mantiene la base, desde los dos lados.
describe("el nombre del colaborador sale de su ficha de invitado", () => {
  it("al guardar un colaborador enganchado, su nombre se toma de la ficha", () => {
    expect(sql).toMatch(/CREATE TRIGGER colaboradores_nombre_de_su_ficha BEFORE INSERT OR UPDATE ON public\.colaboradores/);
    expect(cuerpoDe("trg_nombre_colaborador_de_su_ficha")).toMatch(/new\."nombre" := v_nombre/);
  });

  it("al corregir el nombre o el apellido de la ficha, se corrige el del colaborador", () => {
    expect(sql).toMatch(/CREATE TRIGGER invitados_nombre_colaborador AFTER INSERT OR UPDATE OF nombre, apellido ON public\.invitados/);
    expect(cuerpoDe("trg_nombre_colaborador_al_cambiar_ficha")).toMatch(/update colaboradores[\s\S]*where "invitadoId" = new\."id"/);
  });

  it("con el mismo formato que nombreCompleto: «Apellido, Nombre»", () => {
    expect(cuerpoDe("trg_nombre_colaborador_de_su_ficha")).toContain(`trim(coalesce(i."apellido", '')) || ', ' || trim(coalesce(i."nombre", ''))`);
  });
});

// v73.5 (él): «antes de avisar a los nuevos, comprobar que no lo son; si no,
// enviaremos varios emails y dejarán de prestarles atención».
describe("el aviso al colaborador: solo los nuevos de verdad", () => {
  it("«nuevo» es confirmado y aún sin avisarle a ÉL; cambiar la ficha ya no lo vuelve nuevo", () => {
    const f = cuerpoDe("trg_recalcular_aviso_pendiente");
    expect(f).toMatch(/new\."colaboradorId" is distinct from new\."avisadoA"/);
    expect(f).not.toMatch(/new\."mesa" is distinct from old\."mesa"/);
  });

  it("al avisar, se apunta a quién; y los que ya tenía sin datos van aparte, diciendo que no son nuevos", () => {
    const f = cuerpoDe("anfitrion_avisar_colaborador");
    expect(f).toMatch(/update invitados set "avisadoA" = "colaboradorId"/);
    expect(f).toContain("(no son nuevos)");
    expect(f).toMatch(/if nuevos is null and sin_datos is null then\s+return;/);
  });

  it("los reinicios los vuelven nuevos, para repetir una prueba sin reasignar", () => {
    expect(cuerpoDe("anfitrion_resetear_avisos")).toMatch(/"avisadoA" = null/);
    expect(cuerpoDe("anfitrion_resetear_por_invitados").match(/"avisadoA" = null/g)).toHaveLength(3);
  });
});

// v75.2 (él): el circulito del tablón en la Lista.
describe("quién ha entrado al tablón", () => {
  it("solo con la llave del anfitrión, y solo desde que la puerta pide el año", () => {
    const f = cuerpoDe("anfitrion_entradas_tablon");
    expect(f).toContain(`p_token = (select "token" from anfitrion_secreto limit 1)`);
    expect(f).toContain(`where "nombre" = 'v70-tablon-anio'`);
    // Reconoce a cada uno como la puerta: apellido y nombre, sin el año.
    expect(f).toContain("normalizar_nombre_tablon(");
    expect(f).not.toContain("anioNacimiento");
  });
});

// v76 (él): los gastos como hoja de cálculo.
describe("los gastos, con fecha y lo último arriba", () => {
  it("se guarda la fecha; cuándo se apuntó, solo al apuntarlo", () => {
    const f = cuerpoDe("anfitrion_guardar_gastos");
    expect(f).toContain(`nullif(f->>'fecha', '')::date`);
    expect(f).toContain(`coalesce((f->>'creadoEn')::timestamptz, now())`);
    expect(f.slice(f.indexOf("do update"))).not.toContain(`"creadoEn" =`);
  });

  it("se listan con lo último apuntado arriba", () => {
    expect(cuerpoDe("anfitrion_listar_gastos")).toContain(`order by "creadoEn" desc nulls last`);
  });

  it("cuándo se apuntó puede ir vacío: reponer una foto del Deshacer de antes no falla", () => {
    expect(sql).toMatch(/"creadoEn" timestamp with time zone DEFAULT now\(\)\n\);/);
  });
});

// v78 (él): el teléfono del invitado, para su colaborador.
describe("el teléfono del invitado", () => {
  it("lo guardan el anfitrión y el colaborador; una fila sin él no lo borra", () => {
    const anfitrion = cuerpoDe("anfitrion_guardar_invitados");
    expect(anfitrion).toContain(`f->>'telefono'`);
    expect(anfitrion).toContain(`"telefono"=coalesce(excluded."telefono", invitados."telefono")`);
    expect(cuerpoDe("colaborador_guardar_invitado")).toContain(`"telefono"       = coalesce(p_cambios->>'telefono', "telefono")`);
  });

  it("puede ir vacío: reponer una foto del Deshacer de antes no falla", () => {
    // Sin "not null" (desde la v85.2 ya no es la última columna).
    expect(sql).toMatch(/"telefono" text DEFAULT ''::text,?\n/);
  });
});

// v103 (él): «su importe lo invita el evento… debe de salir el sello pagado».
describe("lo invita el evento", () => {
  it("queda pagado lo guarde quien lo guarde, y al quitar la marca vuelve a sin pagar", () => {
    const d = cuerpoDe("trg_pago_y_asistencia");
    expect(d).toMatch(/if coalesce\(new\."invitaEvento", false\) then\s+new\."pagado" := true;/);
    expect(d).toMatch(/elsif TG_OP = 'UPDATE' and coalesce\(old\."invitaEvento", false\) then\s+new\."pagado" := false;/);
    // Antes que lo que va con pagar: el plazo pendiente también se borra.
    expect(d.indexOf('"invitaEvento"')).toBeLessThan(d.indexOf('if new."pagado" then'));
  });

  it("lo guarda el anfitrión; una pantalla de antes no lo borra", () => {
    const f = cuerpoDe("anfitrion_guardar_invitados");
    expect(f).toContain(`(f->>'invitaEvento')::boolean`);
    expect(f).toContain(`"invitaEvento"=coalesce(excluded."invitaEvento", invitados."invitaEvento")`);
  });

  it("la Contabilidad del colaborador lo sabe (para no contarlo en «Entra»)", () => {
    expect(cuerpoDe("colaborador_contabilidad")).toContain(`'invitaEvento', i."invitaEvento"`);
  });

  it("puede ir vacío: reponer una foto del Deshacer de antes no falla", () => {
    // Sin "not null" (desde la v110.9 ya no es la última columna).
    expect(sql).toMatch(/"invitaEvento" boolean,?\n/);
  });
});

// v79 (él): los avisos al móvil.
describe("los avisos al móvil", () => {
  it("nadie lee la tabla de móviles", () => {
    expect(sql).toContain("ALTER TABLE public.suscripciones_avisos ENABLE ROW LEVEL SECURITY;");
    expect(sql).toContain("REVOKE ALL ON public.suscripciones_avisos FROM anon, authenticated;");
    expect(sql).not.toMatch(/CREATE POLICY\s+\w+\s+ON\s+public\.suscripciones_avisos/i);
  });

  it("cada colaborador, solo su móvil y con su sesión", () => {
    for (const f of ["colaborador_guardar_suscripcion", "colaborador_quitar_suscripcion"]) {
      expect(cuerpoDe(f)).toContain(`c."authUserId" = auth.uid()`);
      expect(sql).toMatch(new RegExp(`REVOKE EXECUTE ON FUNCTION public\\.${f}\\([^)]*\\) FROM PUBLIC, anon;`));
    }
  });

  it("la lista de móviles, solo con la llave del anfitrión", () => {
    for (const f of ["anfitrion_suscripciones_avisos", "anfitrion_borrar_suscripcion", "anfitrion_colaboradores_con_avisos", "anfitrion_quitar_suscripcion", "anfitrion_suscripciones_anfitrion"]) {
      expect(cuerpoDe(f)).toContain(`p_token = (select "token" from anfitrion_secreto limit 1)`);
    }
    expect(cuerpoDe("anfitrion_guardar_suscripcion")).toContain(`p_token is distinct from (select "token" from anfitrion_secreto limit 1)`);
  });
});

// v79.3 (él): al anfitrión, lo que pide su atención.
describe("los avisos al anfitrión", () => {
  it("solo lo que hace el equipo: ni sus propios cambios, ni el Deshacer, ni el SQL pegado", () => {
    const f = cuerpoDe("avisa_al_anfitrion");
    expect(f).toContain("es_colaborador() and not es_anfitrion()");
    for (const g of ["avisar_anfitrion", "trg_avisar_anfitrion_progreso"]) expect(cuerpoDe(g)).toContain("if not avisa_al_anfitrion() then");
  });

  it("un aviso que falla no deshace lo que guardó el colaborador, y nadie de fuera lo puede pedir", () => {
    expect(cuerpoDe("avisar_anfitrion")).toMatch(/exception when others then\s+return;/);
    for (const f of ["avisa_al_anfitrion\\(\\)", "avisar_anfitrion\\(text, text, text\\)"]) {
      expect(sql).toMatch(new RegExp(`REVOKE EXECUTE ON FUNCTION public\\.${f} FROM PUBLIC, anon, authenticated;`));
    }
  });

  it("por familia y una vez por sentencia: pagar a la familia entera es un solo aviso", () => {
    expect(sql).toContain(
      "CREATE TRIGGER invitados_avisar_anfitrion AFTER UPDATE ON public.invitados REFERENCING OLD TABLE AS viejos NEW TABLE AS nuevos FOR EACH STATEMENT"
    );
    expect(cuerpoDe("trg_avisar_anfitrion_progreso")).toContain("f.datos_antes < f.total");
  });

  // 2026-11-02: el editor de Supabase tomó un «select … into total» por
  // crear una tabla, preguntó por RLS y cortó el SQL ahí (no entró nada).
  // Lo nuevo se escribe `v := (select …)` o `for f in select … loop`; las 20
  // de antes, si dan guerra al volver a pegarlas.
  it("ningún «select … into» nuevo", () => {
    const usos = sql
      .split("\n")
      .filter((l) => /\binto\s+[a-z_]/i.test(l) && !/\b(insert|merge)\s+into\b|\breturning\b/i.test(l) && !/^\s*--/.test(l));
    expect(usos.length).toBeLessThanOrEqual(20);
  });

  it("«De dónde venimos»: una sola cuenta para el tablón y la vista previa, y cerrada (v83.9)", () => {
    for (const f of ["tablon_zonas", "anfitrion_zonas_previa"]) expect(cuerpoDe(f)).toContain("resumen_zonas()");
    expect(cuerpoDe("anfitrion_zonas_previa")).toContain("anfitrion_secreto");
    expect(cuerpoDe("tablon_zonas")).toContain('"zonasTablon"');
    expect(cuerpoDe("resumen_zonas")).toContain('"zonaDjVisible"');
    expect(sql).toMatch(/REVOKE EXECUTE ON FUNCTION public\.resumen_zonas\(\) FROM PUBLIC, anon, authenticated/);
  });

  // v110 (él: «quiero una comprobación de que el email llegó»): la base le
  // pide a Resend la lista de envíos y la recoge en la llamada SIGUIENTE
  // (pg_net no manda nada hasta que termina la transacción); la tabla de la
  // consulta, cerrada y fuera del Deshacer; las columnas nuevas, sin not null.
  it("¿llegó el email?: se pregunta a Resend y se recoge después", () => {
    const cuerpo = cuerpoDe("anfitrion_actualizar_estado_avisos");
    expect(cuerpo).toContain("RETURNS text");
    expect(cuerpo).toContain("url := 'https://api.resend.com/emails'");
    expect(cuerpo).toContain('from net._http_response r where r.id = v_consulta."requestId"');
    expect(cuerpo).toContain('"entrega" = nullif(v_item ->> \'last_event\', \'\')');
    expect(sql).toMatch(/ALTER TABLE public\.consulta_entregas ENABLE ROW LEVEL SECURITY;\nREVOKE ALL ON public\.consulta_entregas FROM anon, authenticated;/);
    expect(cuerpoDe("foto_de_datos")).not.toContain("consulta_entregas");
    expect(sql).toMatch(/"resendId" text,\n {4}entrega text\n\);/);
  });

  // v132.1 (él: «marcaba enviado pero no valía de referencia»): lo comprueba
  // el reloj, no solo «Emails enviados» abierta. Si no, la respuesta de
  // Resend caduca en pg_net, el rechazado queda «sin saber» y Día del evento
  // lo da por enviado. Y el repaso llega a 14 días (Resend guarda 30).
  it("¿llegó el email?: lo comprueba también el reloj, cada 5 minutos y hasta 14 días atrás", () => {
    expect(sql).toContain(
      `select cron.schedule('comprobar-entregas', '*/5 * * * *', 'select public.anfitrion_actualizar_estado_avisos((select "token" from public.anfitrion_secreto limit 1))');`
    );
    const cuerpo = cuerpoDe("anfitrion_actualizar_estado_avisos");
    expect(cuerpo).not.toContain("interval '3 days'");
    expect(cuerpo.match(/interval '14 days'/g)).toHaveLength(4);
  });

  // v110.2: net.http_collect_response fallaba en silencio (113 invitaciones
  // con su respuesta guardada y ninguna leída). Se lee net._http_response.
  it("las respuestas de pg_net se leen en su tabla, nunca con http_collect_response", () => {
    const llamadas = sql.split("\n").filter((l) => !/^\s*--/.test(l) && /http_collect_response\(/.test(l));
    expect(llamadas).toEqual([]);
  });

  // v110.9: «Sin sitio propio», guardado y sin que una pantalla de antes lo borre.
  it("«sin sitio propio»: su columna, y el guardado lo conserva si no llega", () => {
    // Sin "not null" (desde la v123 ya no es la última columna).
    expect(sql).toMatch(/"sinSitioPropio" boolean,?\n/);
    expect(sql).toContain('"sinSitioPropio"=coalesce(excluded."sinSitioPropio", invitados."sinSitioPropio")');
  });

  // v123 (él): «5 no fueron en el último minuto… ese dinero no se va a
  // devolver… no pueden contar como que asistieron».
  it("«baja de última hora»: su columna, el guardado la conserva y sin «No asiste» no hay baja", () => {
    expect(sql).toMatch(/"bajaUltimaHora" boolean\n\);/);
    const f = cuerpoDe("anfitrion_guardar_invitados");
    expect(f).toContain(`(f->>'bajaUltimaHora')::boolean`);
    expect(f).toContain('"bajaUltimaHora"=coalesce(excluded."bajaUltimaHora", invitados."bajaUltimaHora")');
    // Confirmar quita «No asiste» ANTES, y con él la baja.
    const d = cuerpoDe("trg_pago_y_asistencia");
    expect(d).toMatch(/if not coalesce\(new\."noAsiste", false\) then\s+new\."bajaUltimaHora" := false;/);
    expect(d.indexOf('new."noAsiste" := false')).toBeLessThan(d.indexOf('new."bajaUltimaHora" := false'));
    // La Contabilidad del colaborador cuenta lo mismo que la del anfitrión.
    expect(cuerpoDe("colaborador_contabilidad")).toContain(`'bajaUltimaHora', i."bajaUltimaHora"`);
  });

  // v110.7: Invitaciones mira la última invitación a cada email de cada
  // familia; con solo los 200 últimos emails, al reenviar se perdían las
  // antiguas y la familia salía «sin reenviar».
  it("la lista de emails trae todas las invitaciones (y los del álbum, v111.1, de opinión, v124, y de aniversario, v131.2), no solo los 200 últimos", () => {
    const cuerpo = sql.slice(sql.indexOf("FUNCTION public.anfitrion_listar_avisos_enviados"), sql.indexOf("-- Lista los colaboradores."));
    expect(cuerpo).toContain("a.tipo in ('invitacion', 'album', 'opinion', 'aniversario')");
    expect(cuerpo).not.toMatch(/order by "creadoEn" desc\s+limit 200;/);
  });

  // v109.6 (él: «es Gatell y la app la envía como Fernández»): el apellido de
  // la familia, el de la primera persona confirmada en el orden de la
  // invitación, como familiasDelEvento; no el primero por orden alfabético.
  it("«De dónde venimos»: el apellido de la familia, el de la invitación", () => {
    const cuerpo = cuerpoDe("resumen_zonas");
    expect(cuerpo).toContain('order by array_position(o."orden", f.id::text) nulls last, f."apellido", f."nombre")');
    expect(cuerpo).toContain('filter (where f."confirmado" and trim(f."apellido") <> \'\'))[1]');
  });

  it("los pasos hechos y los impagos también le avisan", () => {
    for (const f of ["colaborador_confirmar_datos_completos", "colaborador_confirmar_pagos_completos"]) expect(cuerpoDe(f)).toContain("avisar_anfitrion('pasos'");
    expect(cuerpoDe("colaborador_responder_impago")).toContain("avisar_anfitrion('impago'");
  });
});

// v81 (él): «Canciones para bailar» para DJ Brown, con enlace y clave.
describe("el enlace del DJ", () => {
  it("nadie lee la tabla; el anfitrión, con su llave", () => {
    expect(sql).toContain("ALTER TABLE public.dj_secreto ENABLE ROW LEVEL SECURITY;");
    expect(sql).toContain("REVOKE ALL ON public.dj_secreto FROM anon, authenticated;");
    expect(sql).not.toMatch(/CREATE POLICY\s+\w+\s+ON\s+public\.dj_secreto/i);
    for (const f of ["anfitrion_dj", "anfitrion_dj_dejar"]) expect(cuerpoDe(f)).toContain(`p_token = (select "token" from anfitrion_secreto limit 1)`);
    expect(cuerpoDe("anfitrion_dj_compartir")).toContain(`p_token is distinct from (select "token" from anfitrion_secreto limit 1)`);
  });

  it("la clave: 5 de letras y números que no se confunden por teléfono", () => {
    const f = cuerpoDe("anfitrion_dj_compartir");
    expect(f).toContain("'ABCDEFGHJKMNPQRSTUVWXYZ23456789'");
    expect(f).toContain("for i in 0..4 loop");
    expect(f).not.toMatch(/'[^']*[01IOL][^']*'\s*;\s*\n\s*v_azar/);
  });

  it("el DJ: con enlace y clave, tope de 10 fallos, y nunca nombres", () => {
    const f = cuerpoDe("dj_canciones");
    expect(f).toContain(">= 10");
    expect(f).toContain("upper(trim(coalesce(p_clave, ''))) <> v_clave");
    expect(f).toContain("'cancion', i.\"cancion\", 'edad', edad_en_evento(i.\"anioNacimiento\")");
    expect(f).not.toMatch(/i\."(nombre|apellido|email|telefono)"/);
  });

  it("escuchar las muestras: con enlace y clave, y los fallos cuentan (v81.1)", () => {
    const f = cuerpoDe("dj_puede");
    expect(f).toContain(">= 10");
    expect(f).toContain("update dj_secreto set fallos = fallos + 1");
  });

  it("queda fuera de la foto del Deshacer: lleva la llave", () => {
    expect(cuerpoDe("foto_de_datos")).not.toContain("dj_secreto");
  });

  it("en la cuenta del DJ (v91.5): con el permiso, solo con sesión, y nunca nombres de invitados", () => {
    const f = cuerpoDe("colaborador_canciones_dj");
    expect(f).toContain("if not colaborador_tiene_permiso('canciones_dj') then");
    expect(f).toContain("'cancion', i.\"cancion\", 'edad', edad_en_evento(i.\"anioNacimiento\")");
    expect(f).not.toMatch(/i\."(nombre|apellido|email|telefono)"/);
    expect(sql).toContain("REVOKE EXECUTE ON FUNCTION public.colaborador_canciones_dj() FROM PUBLIC, anon;");
  });

  it("la Contabilidad para repasarla (v95): con el permiso, solo con sesión, y solo cifras", () => {
    const f = cuerpoDe("colaborador_contabilidad");
    expect(f).toContain("if not colaborador_tiene_permiso('contabilidad_ver') then");
    // Ni el nombre ni el contacto de ningún invitado, ni su zona (solo si es el DJ).
    expect(f).not.toMatch(/i\."(nombre|apellido|email|telefono|alergias|observaciones|cancion|mesa)"/);
    expect(f).toContain("case when upper(trim(i.\"zona\")) = 'DJ' then 'DJ' else '' end");
    // De los colaboradores, ni su email ni su cuenta.
    expect(f).not.toMatch(/c\."(email|authUserId|permisos)"/);
    expect(sql).toContain("REVOKE EXECUTE ON FUNCTION public.colaborador_contabilidad() FROM PUBLIC, anon;");
  });
});

describe("las plantillas de WhatsApp (v82.4)", () => {
  it("su historial no recibe null: nacen vacías y historial_texto lo rechazaría, y con él el guardado", () => {
    const cuerpo = cuerpoDe("trg_historial_plantillas_email");
    for (const c of ["Datos", "Musica", "Pagos"]) {
      expect(cuerpo).toContain(`coalesce(old."plantillaWhatsapp${c}", '')`);
    }
  });

  it("las columnas existen y sin «not null» (1.7, regla 7)", () => {
    for (const c of ["Datos", "Musica", "Pagos"]) expect(sql).toMatch(new RegExp(`"plantillaWhatsapp${c}" text,`));
  });
});

describe("la invitación caduca solo con cambios reales (v83.1)", () => {
  it("si no cambia nada de lo que lleva, no la toca", () => {
    const f = cuerpoDe("trg_invalidar_invitacion_familia");
    for (const c of ["confirmado", "pagado", "mesa", "grupoFamiliar", "apellido"]) {
      expect(f).toContain(`new."${c}" is not distinct from old."${c}"`);
    }
    expect(f.indexOf("is not distinct from"), "antes de tocar nada").toBeLessThan(f.indexOf("update orden_familias"));
  });
});

describe("lo que cuelga del código de familia se muda con ella (v98.3)", () => {
  // Él perdió de vista las dos fotos de los Luis al cambiar su código a
  // Luis03: se quedaron colgadas de «Luis».
  it("al cambiar el código de una familia entera, se mudan fotos, orden, invitación, QR y fotos de la fiesta", () => {
    const f = cuerpoDe("trg_mudar_datos_familia");
    for (const t of ["fotos_familiares", "orden_familias", "qr_familias", "fotos_fiesta"]) expect(f).toContain(`update ${t} set`);
    expect(sql).toContain(
      'CREATE TRIGGER invitados_mudar_datos_familia AFTER UPDATE OF "grupoFamiliar", apellido ON public.invitados FOR EACH ROW EXECUTE FUNCTION public.trg_mudar_datos_familia();'
    );
  });
  it("solo si ya no queda nadie con el código viejo, y sin pisar lo que tenga el nuevo", () => {
    const f = cuerpoDe("trg_mudar_datos_familia");
    expect(f.indexOf("if exists (select 1 from invitados"), "antes de mudar nada").toBeLessThan(f.indexOf("update fotos_familiares"));
    for (const t of ["fotos_familiares", "orden_familias", "qr_familias"]) {
      expect(f).toContain(`and not exists (select 1 from ${t} where "grupoFamiliar" = nueva)`);
    }
    expect(f).toContain('and not exists (select 1 from fotos_fiesta where "familia" = nueva_fiesta)');
  });
  it("va detrás del que caduca la invitación (los AFTER van por orden alfabético)", () => {
    expect("invitados_invalidar_invitacion" < "invitados_mudar_datos_familia").toBe(true);
  });
});

describe("la acreditación por QR (v83.2)", () => {
  it("los códigos, cerrados y fuera de la foto del Deshacer", () => {
    expect(sql).toContain("ALTER TABLE public.qr_familias ENABLE ROW LEVEL SECURITY;");
    expect(sql).toContain("REVOKE ALL ON public.qr_familias FROM anon, authenticated;");
    expect(cuerpoDe("foto_de_datos")).not.toContain("qr_familias");
  });

  it("el QR de cada mesa (v93): su código, cerrado y fuera del Deshacer; solo el anfitrión los pide", () => {
    expect(sql).toContain("ALTER TABLE public.qr_mesas ENABLE ROW LEVEL SECURITY;");
    expect(sql).toContain("REVOKE ALL ON public.qr_mesas FROM anon, authenticated;");
    expect(cuerpoDe("foto_de_datos")).not.toContain("qr_mesas");
    expect(cuerpoDe("anfitrion_qr_mesas")).toContain("if p_token is distinct from (select \"token\" from anfitrion_secreto limit 1) then");
    expect(sql).toContain("REVOKE EXECUTE ON FUNCTION public.anfitrion_qr_mesas(uuid) FROM PUBLIC, anon;");
  });

  it("solo el anfitrión o quien tenga el permiso; las funciones, cerradas a quien no ha entrado", () => {
    expect(cuerpoDe("puede_acreditar")).toMatch(/es_anfitrion\(\) or exists \([\s\S]*c\."authUserId" = auth\.uid\(\)[\s\S]*c\."permisos" \? 'acreditar_entrada'/);
    for (const f of ["acreditar_familia", "acreditar_marcar"]) expect(cuerpoDe(f)).toContain("if not puede_acreditar() then");
    for (const firma of ["puede_acreditar()", "qr_codigo_familia(uuid, text)", "acreditar_familia(text)", "acreditar_marcar(text, uuid[])"]) {
      expect(sql).toContain(`REVOKE EXECUTE ON FUNCTION public.${firma} FROM PUBLIC, anon;`);
    }
    expect(sql).toContain("REVOKE EXECUTE ON FUNCTION public.acreditar_estado(text) FROM PUBLIC, anon, authenticated;");
  });

  // v89.8 (él, «solo los que tienen permisos»): en Modo Pruebas el resto de
  // colaboradores sigue fuera, pero quien tiene este permiso acredita, para
  // probar la entrada con su móvil. Lo acreditado se borra al restaurar.
  it("en Modo Pruebas acredita quien tenga el permiso, y nadie más", () => {
    const f = cuerpoDe("puede_acreditar");
    expect(f).not.toContain("modo_pruebas_activo");
    expect(f).not.toContain("colaborador_tiene_permiso");
    expect(cuerpoDe("colaborador_tiene_permiso"), "los demás permisos siguen cerrados en pruebas").toMatch(/not modo_pruebas_activo\(\)/);
  });

  it("marcar: llegadas abiertas y en regla para quien entra de nuevo, y solo dentro de su familia", () => {
    const f = cuerpoDe("acreditar_marcar");
    expect(f).toContain("'cerrada'");
    expect(f).toContain("'regla'");
    expect(f).toContain("not modo_pruebas_activo()");
    expect(f).toContain(`coalesce(nullif(i."grupoFamiliar", ''), i."apellido") = v_grupo`);
    expect(f).toContain("eventos.recalculo_aviso_activo");
  });

  it("lo que se enseña, sin alergias, email ni teléfono", () => {
    const f = cuerpoDe("acreditar_estado");
    for (const dato of ["'alergias'", "'email'", "'telefono'"]) expect(f).not.toContain(dato);
  });

  it("sin «select … into»: el editor de Supabase las cortaría", () => {
    for (const f of ["qr_codigo_familia", "acreditar_familia", "acreditar_marcar"]) expect(cuerpoDe(f)).not.toMatch(/select[^;]*\binto\s+v_/i);
  });
});

// v85.2 (él): el enlace personal al tablón.
describe("el enlace personal al tablón", () => {
  const f = cuerpoDe("tablon_por_clave");
  it("cada ficha tiene su clave, distinta, puesta por la base y sin «not null»", () => {
    // Sin "not null" (desde la v89.1 ya no es la última columna).
    expect(sql).toMatch(/"claveTablon" text DEFAULT substr\(replace\(\(gen_random_uuid\(\)\)::text, '-'::text, ''::text\), 1, 16\),?\n/);
    expect(sql).toContain('ADD CONSTRAINT invitados_clave_tablon_key UNIQUE ("claveTablon")');
    expect(sql).toContain("CREATE TRIGGER invitados_clave_tablon BEFORE INSERT ON public.invitados");
    expect(cuerpoDe("trg_clave_tablon")).toContain(`if coalesce(new."claveTablon", '') = '' then`);
  });
  it("con la llave del tablón, la clave, y solo de quien la puerta deja entrar; nunca el año", () => {
    expect(f).toContain('p_token = (select "token" from tablon_secreto limit 1)');
    expect(f).toContain(`i."claveTablon" = p_clave`);
    expect(f).toContain(`coalesce(p_clave, '') <> ''`);
    expect(f).toContain('i."confirmado" = true');
    expect(f).toContain('i."excluidoTablon" = false');
    expect(f).not.toContain("anioNacimiento");
  });
  // v88.6: la respuesta del enlace es su clave (con el año la añade el
  // navegador), que entra aunque la puerta general esté cerrada.
  it("da su clave como respuesta, no su nombre", () => {
    expect(f).toContain(`'respuesta', i."claveTablon"`);
  });
  it("su mensaje de WhatsApp, editable y con su historial como los demás", () => {
    expect(sql).toContain('"plantillaWhatsappEnlace" text,');
    expect(cuerpoDe("trg_historial_plantillas_email")).toContain(`registrar_historial_texto('plantilla', null, 'plantillaWhatsappEnlace', coalesce(old."plantillaWhatsappEnlace", ''))`);
  });
});

// v90.7 (él): «Acomodación terminada», el candado del envío de invitaciones.
describe("el candado de las invitaciones", () => {
  it("una casilla en evento, sin «not null» (fotos del Deshacer de antes) y pública (el colaborador la necesita)", () => {
    expect(sql).toContain('"acomodacionTerminada" boolean DEFAULT false,');
    expect(cuerpoDe("evento_publico")).not.toContain("'acomodacionTerminada'");
  });
});

// v92.1 (él): cada invitado cambia sus canciones en el tablón, solo con su
// enlace personal, hasta que el anfitrión marca «Canciones cerradas».
describe("las canciones desde el tablón", () => {
  const f = cuerpoDe("tablon_guardar_canciones");
  it("«Canciones cerradas», en evento, sin «not null» y pública (el tablón la necesita)", () => {
    expect(sql).toContain('"cancionesCerradas" boolean DEFAULT false,');
    expect(cuerpoDe("evento_publico")).not.toContain("'cancionesCerradas'");
  });
  it("solo con el enlace personal: la clave de su ficha y su respuesta, como su email", () => {
    expect(f).toContain("tablon_invitado(p_token, p_respuesta)");
    expect(f).toContain(`y."claveTablon" = p_clave`);
    expect(f).toContain("coalesce(p_clave, '') <> ''");
  });
  it("con «Canciones cerradas», no guarda", () => {
    expect(f).toContain(`'error', 'cerradas'`);
  });
  it("solo su canción, hasta 3 líneas, y sin avisar a su colaborador", () => {
    expect(f).toMatch(/update invitados\s+set "cancion" = v_cancion,\s+"sinCancion"/);
    expect(f).toContain("[1:3]");
    expect(f).toContain("set_config('eventos.recalculo_aviso_activo', 'off', true)");
    expect(f).toContain(`where "id" = v_id`);
  });
});

// v88.6 (él): «Solo con enlace personal». El enlace general solo dice que
// se pida el acceso al colaborador; por nombre y año ya no entra nadie.
describe("el tablón, solo con el enlace personal", () => {
  const v = cuerpoDe("tablon_respuesta_vale");
  it("una casilla en evento, sin «not null» y pública (la puerta la necesita)", () => {
    expect(sql).toContain('"tablonSoloPersonal" boolean DEFAULT false,');
    expect(cuerpoDe("evento_publico")).not.toContain("'tablonSoloPersonal'");
  });
  it("la clave de su ficha y su año entran siempre; nombre y año, solo con la casilla apagada", () => {
    expect(v).toContain(`when trim(coalesce(p_respuesta, '')) ~ '^[0-9a-f]{16} [0-9]{4}$'`);
    expect(v).toContain(`then coalesce(p_clave_ficha, '') = split_part(trim(p_respuesta), ' ', 1)`);
    expect(v).toContain(`and trim(coalesce(p_anio, '')) = split_part(trim(p_respuesta), ' ', 2)`);
    expect(v).toContain(`else not coalesce((select e."tablonSoloPersonal" from evento e limit 1), false)`);
  });
  it("solo por dentro: desde fuera no se puede ir probando", () => {
    expect(sql).toContain("REVOKE EXECUTE ON FUNCTION public.tablon_respuesta_vale(text, text, text, text, text) FROM PUBLIC, anon, authenticated;");
    expect(v).not.toContain("SECURITY DEFINER");
  });
  it("con la casilla, la puerta no dice si a un nombre le falta el año; a su clave, sí", () => {
    const f = cuerpoDe("tablon_falta_anio");
    expect(f).toContain(`(coalesce(trim(p_nombre), '') <> '' and i."claveTablon" = trim(p_nombre))`);
    expect(f).toContain(`or (not coalesce((select e."tablonSoloPersonal" from evento e limit 1), false)
            and normalizar_nombre_tablon(i."apellido" || ' ' || i."nombre") = normalizar_nombre_tablon(p_nombre))`);
  });
});

// v89.2 (él): «Novedades», en Mi cuenta, abre el enlace PERSONAL de quien
// lo pulsa; el general puede decir solo que pida el acceso (v88.6).
describe("el enlace personal del propio colaborador", () => {
  const f = cuerpoDe("colaborador_mi_clave_tablon");
  it("solo a él, con su sesión, y solo si la puerta le deja entrar", () => {
    expect(f).toContain('c."authUserId" = auth.uid()');
    expect(f).toContain('i."id" = c."invitadoId"');
    expect(f).toContain('i."confirmado" = true and not coalesce(i."noAsiste", false) and not coalesce(i."excluidoTablon", false)');
    expect(sql).toContain("REVOKE EXECUTE ON FUNCTION public.colaborador_mi_clave_tablon(uuid) FROM PUBLIC, anon;");
  });
});

// v89.1 (él): el «Aviso de pago» guarda cuándo se avisó a cada persona, y
// su texto se puede cambiar como los otros mensajes de WhatsApp.
describe("el aviso de pago", () => {
  it("cuándo se avisó, por persona, sin «not null»", () => {
    // Sin «not null» (desde la v103 ya no es la última columna).
    expect(sql).toMatch(/"avisoPagoEn" timestamp with time zone,?\n/);
  });
  it("lo guarda el anfitrión, y una pantalla abierta antes no lo borra", () => {
    const g = cuerpoDe("anfitrion_guardar_invitados");
    expect(g).toContain(`nullif(f->>'avisoPagoEn', '')::timestamptz`);
    expect(g).toContain(`"avisoPagoEn"=coalesce(excluded."avisoPagoEn", invitados."avisoPagoEn")`);
  });
  it("reiniciar el pago lo quita", () => {
    expect(cuerpoDe("anfitrion_resetear_por_invitados")).toContain(`update invitados set "pagado" = false, "avisadoA" = null, "avisoPagoEn" = null`);
  });
  it("su texto, con historial como los demás", () => {
    expect(sql).toContain('"plantillaWhatsappAvisoPago" text,');
    expect(cuerpoDe("trg_historial_plantillas_email")).toContain(`registrar_historial_texto('plantilla', null, 'plantillaWhatsappAvisoPago', coalesce(old."plantillaWhatsappAvisoPago", ''))`);
  });
});

// v85.5 (él): la foto de familia, una por familia, la marca quien la subió.
describe("la foto de familia", () => {
  const f = cuerpoDe("tablon_marcar_foto_familia");
  it("una columna sin «not null», y el tablón dice cuál, si viene en familia y quién la marcó", () => {
    expect(sql).toContain('"deFamilia" boolean DEFAULT false,\n');
    const fotos = cuerpoDe("tablon_fotos");
    expect(fotos).toContain("'deFamilia', coalesce(f.\"deFamilia\", false)");
    expect(fotos).toContain("'enFamilia'");
    expect(fotos).toContain("'fotoFamilia'");
  });
  it("solo su autor, desde su móvil, y una por familia (si es de otro, dice quién)", () => {
    expect(f).toContain("v_yo := (select t from tablon_invitado(p_token, p_respuesta) t limit 1);");
    expect(f).toContain('f."invitadoId" = v_yo.id');
    expect(f).toContain('(f."dispositivoId" is null or f."dispositivoId" = p_dispositivo)');
    expect(f).toContain("pg_advisory_xact_lock(hashtext('foto_familia:' || v_foto.\"familia\"))");
    expect(f).toContain('return v_otra."quien";');
  });
});

// v85.8 (él): el DJ no paga. Las familias que se cobran juntas llegan de la
// base al colaborador; sin la zona, el DJ sumaba el precio de adulto. Desde
// la v103.2 lo que decide es el regalo («Lo invita el evento»), también para
// el DJ: sin él, a quien invita el evento le sumaría su entrada.
describe("las familias del colaborador traen si lo invita el evento, para el importe", () => {
  for (const nombre of ["colaborador_familia_de", "colaborador_mis_familias"]) {
    it(nombre, () => {
      const f = cuerpoDe(nombre);
      expect(f).toMatch(/RETURNS TABLE\([^)]*\bzona text, "invitaEvento" boolean\)/);
      expect(f).toContain(`coalesce(i."zona", ''), coalesce(i."invitaEvento", false)`);
    });
  }
});

// v87 (él): «un colaborador puede tener varias rondas de recogida de
// dinero». Cada entrega, con sus invitados, importe y propina (v85.9), en
// colaboradores.entregas: una sola pieza dice qué está entregado.
describe("las entregas de dinero de cada colaborador", () => {
  it("se guardan en una lista, sin «not null» (una foto anterior la trae vacía)", () => {
    expect(sql).toMatch(/entregas jsonb DEFAULT '\[\]'::jsonb\n\);/);
    expect(sql).not.toContain("dineroRecogido");
  });
  it("confirmar apunta una entrega nueva, y un invitado entra en una sola", () => {
    const f = cuerpoDe("anfitrion_confirmar_entrega");
    expect(f).toContain('p_token is distinct from (select "token" from anfitrion_secreto limit 1)');
    expect(f).toContain(`coalesce("entregas", '[]'::jsonb) || jsonb_build_array(`);
    expect(f).toContain("'propina', nullif(p_propina, 0)");
    expect(f).toContain("raise exception 'Algún invitado de esta entrega ya estaba en otra.'");
  });
  it("deshacer quita solo la última, y solo si es esa", () => {
    const f = cuerpoDe("anfitrion_deshacer_entrega");
    expect(f).toContain('p_token is distinct from (select "token" from anfitrion_secreto limit 1)');
    expect(f).toContain(`set "entregas" = "entregas" - (-1)`);
    expect(f).toContain(`"entregas"->-1->>'id' = p_entrega_id`);
  });
});

// v92.6 (él): «Añadir a mi calendario» al final de la invitación, la misma
// dirección que el botón del tablón y con la misma condición (lib/calendario.js).
describe("el calendario en la invitación", () => {
  it("el botón va tras «Ubicación del evento», solo con la fecha confirmada y a la vista", () => {
    const c = cuerpoDe("anfitrion_enviar_invitacion_familia");
    expect(c).toContain('href="https://nexuspoint.rsvp/api/calendario"');
    expect(c).toContain(`"fecha" ~ '^\\d{4}-\\d{2}-\\d{2}$' and not coalesce("fechaSinConfirmar", false) and not coalesce("tablonOcultarFecha", false)`);
    expect(c.indexOf("Ubicación del evento")).toBeLessThan(c.indexOf("Añadir a mi calendario"));
  });
});

// v109.4 (él): «todos los textos editables sí tengan salto con Intro».
// Los tres emails que monta la base pasan su plantilla por
// con_saltos_de_linea, la misma regla que conSaltosDeLinea de la app.
describe("los saltos de línea de las plantillas de email", () => {
  it("los tres avisos automáticos los respetan", () => {
    expect(cuerpoDe("anfitrion_avisar_colaborador")).toContain('con_saltos_de_linea((select "plantillaAsignacion" from evento limit 1))');
    expect(cuerpoDe("colaborador_confirmar_datos_completos")).toContain('con_saltos_de_linea((select "plantillaDatosCompletados" from evento limit 1))');
    expect(cuerpoDe("colaborador_confirmar_pagos_completos")).toContain('con_saltos_de_linea((select "plantillaPagoRegistrado" from evento limit 1))');
  });

  it("las mismas etiquetas que ya saltan que en la app, y nadie de fuera la llama", () => {
    expect(cuerpoDe("con_saltos_de_linea")).toContain("</?(br|p|div|li|ul|ol|h[1-6]|tr|table)\\y[^>]*>\\s*$");
    expect(sql).toContain("REVOKE EXECUTE ON FUNCTION public.con_saltos_de_linea(text) FROM PUBLIC, anon, authenticated;");
  });
});

// v112.7 (él): llamar a los acomodadores desde el Equipo. Los teléfonos son
// privados: solo los ve quien tiene el permiso.
describe("los teléfonos de los acomodadores", () => {
  it("solo con el permiso de llamarles y su sesión", () => {
    const f = cuerpoDe("colaborador_telefonos_acomodadores");
    expect(f).toContain("colaborador_tiene_permiso('llamar_acomodadores')");
    expect(f).toContain('yo."authUserId" = auth.uid()');
    expect(sql).toContain("REVOKE EXECUTE ON FUNCTION public.colaborador_telefonos_acomodadores(uuid) FROM PUBLIC, anon;");
  });
});
