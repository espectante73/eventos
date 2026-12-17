// Lo que da la aplicación para pegar aquí: «local1.» y, dentro, la dirección
// de la nube, su clave pública y la llave.
export function leerLlave(texto) {
  const m = String(texto || "").trim().match(/^local1\.([A-Za-z0-9_-]+)$/);
  if (!m) return null;
  try {
    const { u, a, k } = JSON.parse(Buffer.from(m[1], "base64url").toString("utf8"));
    const url = new URL(u);
    if (url.protocol !== "https:" || !/^[0-9a-f]{64}$/.test(k) || typeof a !== "string" || a.length < 20) return null;
    return { nubeUrl: url.origin, nubeAnon: a, llave: k };
  } catch {
    return null;
  }
}
