// Pantalla de login (email + contraseña) vía Supabase Auth, con un modo
// "Crear cuenta" para autorregistro y otro de "recuperar contraseña". Se
// muestra cuando no hay sesión activa NI un enlace de token en la URL
// (?rol=...) — el modelo de enlaces se mantiene en paralelo durante la
// transición (ver plan de login en .claude/plans/login-supabase-auth.md),
// así que un enlace viejo sigue funcionando sin pasar por aquí.
//
// El modo "Crear cuenta" existe para no obligar al anfitrión a crear a
// mano, uno por uno, la cuenta de cada colaborador en el panel de
// Supabase: cada persona se registra ella misma con el email con el que
// YA está dada de alta (el mismo que se usa para los avisos), y un
// trigger en la base de datos (vincular_cuenta_nueva, ver schema.sql) la
// enlaza sola en cuanto termina de registrarse. Si el email no coincide
// con nadie conocido, la cuenta se crea igual pero sin ningún acceso
// (pantalla "cuenta sin vincular" de App.jsx) — autorregistrarse nunca
// concede acceso por sí solo.
//
// CAPTCHA (Cloudflare Turnstile, Fase D, 2026-08-24): Supabase Auth no
// trae de fábrica ningún bloqueo tras varios intentos fallidos de
// contraseña -- solo límites de tasa por IP en otros endpoints (emails,
// renovación de token). Turnstile añade una comprobación real contra
// scripts automatizados en los tres formularios de este archivo. El
// widget lo pinta su propio script (cargado en index.html, fuera de
// React) sobre el <div ref={cajaCaptchaRef}>; si VITE_TURNSTILE_SITE_KEY
// no está configurada (proyecto clonado en local sin Turnstile todavía),
// sencillamente no se pinta ni se exige -- no bloquea el login de nadie.
import { useState, useEffect, useRef } from "react";
import { C, inputStyle, OP, S, FONDO_VERDE } from "../theme";
import { supabase } from "../supabaseClient";
import { emailValido } from "../lib/validacion";
import { Boton, EnlaceTexto } from "../components/Boton";
import { CampoContrasena } from "../components/CampoContrasena";
import { errorDelEnlace, limpiarErrorDelEnlace, esCorreoSinConfirmar } from "../lib/enlaceAuth";
import { LineaAviso } from "../components/LineaAviso";
import { cargarTurnstile } from "../lib/turnstile";
import { EN_EL_MAC } from "../lib/modoLocal";

const TITULOS = { entrar: "Entrar", crear: "Crear cuenta", recuperar: "Recuperar contraseña" };
const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY;

export function VistaLogin({ modoInicial = "entrar", emailInicial = "" }) {
  const [modo, setModo] = useState(modoInicial); // "entrar" | "crear" | "recuperar"
  const [email, setEmail] = useState(emailInicial);
  const [password, setPassword] = useState("");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  // Si se llega desde un enlace de correo caducado o ya usado, se dice
  // nada más entrar (él, v53): antes no salía nada.
  const [aviso, setAviso] = useState(() =>
    errorDelEnlace ? "El enlace ha caducado o ya se usó. Entra con tu email y tu contraseña." : ""
  );
  useEffect(() => limpiarErrorDelEnlace(), []);
  // El email que ha intentado entrar sin haber confirmado su correo: ofrece
  // pedir otro correo de confirmación (él, v53). Sin esto se quedaba
  // atascado: "Email o contraseña incorrectos" con la contraseña buena.
  const [sinConfirmar, setSinConfirmar] = useState("");
  // Cuenta creada y pendiente de confirmar. Es una PANTALLA entera, no un
  // aviso debajo del formulario: el usuario contó (2026-09-23) que sus
  // colaboradores creaban la cuenta y "se les quedaba la pantalla como si
  // tuvieran que volver a crearla". Y tenían razón en lo que veían —
  // seguían delante del mismo formulario, con los botones de "crear
  // cuenta" y "he olvidado mi contraseña" a la vista. El aviso salía, pero
  // pequeño y debajo.
  const [cuentaCreada, setCuentaCreada] = useState("");
  const [captchaToken, setCaptchaToken] = useState("");
  const cajaCaptchaRef = useRef(null);
  const widgetIdRef = useRef(null);

  // Monta el widget UNA sola vez (no depende de `modo`: el <div> vive
  // fuera de las tres ramas del formulario, así no hay que desmontar y
  // volver a montar Turnstile cada vez que se cambia de pestaña). El
  // script se pide aquí mismo (lib/turnstile.js, v72.4) y llega async --
  // puede no estar listo todavía al primer render, de ahí el sondeo corto.
  //
  // La limpieza llama a window.turnstile.remove(...) -- sin esto (fallo
  // real encontrado en un examen honesto del código, 2026-08-24), React
  // StrictMode (activo en main.jsx) monta-desmonta-remonta cada efecto a
  // propósito en `npm run dev`, y como Turnstile pinta su iframe fuera
  // del control de React, el segundo montaje dejaba DOS widgets
  // superpuestos sobre el mismo <div> en local. En el build de
  // producción real (sin StrictMode) esto nunca llegaba a notarse.
  //
  // ⚠️ Y se vuelve a montar al volver de "Tu cuenta ya está creada" (él,
  // v53.2): esa pantalla sustituye al formulario entero, caja del captcha
  // incluida. Montado una sola vez, al pulsar "Ya la he confirmado —
  // entrar" el formulario volvía SIN captcha, y "Entrar" se quedaba
  // bloqueado sin decir nada. Le pasaba a todo colaborador nuevo.
  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || cuentaCreada) return;
    // Si no llega, el sondeo de abajo sigue esperando y «Entrar» no se
    // activa: lo mismo que pasaba con el script en index.html.
    cargarTurnstile().catch(() => {});
    let cancelado = false;
    const montar = () => {
      if (cancelado || !window.turnstile || !cajaCaptchaRef.current) return;
      widgetIdRef.current = window.turnstile.render(cajaCaptchaRef.current, {
        sitekey: TURNSTILE_SITE_KEY,
        callback: (token) => setCaptchaToken(token),
        "expired-callback": () => setCaptchaToken(""),
        "error-callback": () => setCaptchaToken(""),
      });
    };
    let espera;
    if (window.turnstile) {
      montar();
    } else {
      espera = setInterval(() => {
        if (window.turnstile) {
          clearInterval(espera);
          montar();
        }
      }, 100);
    }
    return () => {
      cancelado = true;
      if (espera) clearInterval(espera);
      if (window.turnstile && widgetIdRef.current !== null) {
        window.turnstile.remove(widgetIdRef.current);
        widgetIdRef.current = null;
      }
      setCaptchaToken("");
    };
  }, [cuentaCreada]);

  // El token de Turnstile es de un solo uso y caduca a los pocos
  // minutos -- se pide uno nuevo tras cada intento, con o sin éxito.
  const reiniciarCaptcha = () => {
    setCaptchaToken("");
    if (window.turnstile && widgetIdRef.current !== null) {
      window.turnstile.reset(widgetIdRef.current);
    }
  };

  const cambiarModo = (siguiente) => {
    setModo(siguiente);
    setError("");
    setAviso("");
    setSinConfirmar("");
  };

  const entrar = async (e) => {
    e.preventDefault();
    setError("");
    setAviso("");
    setCargando(true);
    const { error: errLogin } = await supabase.auth.signInWithPassword({
      email,
      password,
      ...(TURNSTILE_SITE_KEY ? { options: { captchaToken } } : {}),
    });
    setCargando(false);
    reiniciarCaptcha();
    if (!errLogin) return;
    // Norma 13: el error dice lo que ha pasado de verdad.
    if (esCorreoSinConfirmar(errLogin)) {
      setSinConfirmar(email);
      setError("Todavía no has confirmado tu correo. Busca el correo de confirmación (mira también en spam).");
    } else {
      // Norma 13: qué hacer, sin decir si el correo tiene cuenta. Supabase
      // contesta lo mismo en los dos casos a propósito, para que nadie
      // averigüe qué correos están registrados (él, v53.6).
      setError(
        "Email o contraseña incorrectos. Si todavía no tienes cuenta, pulsa «Crear cuenta»; si no recuerdas la contraseña, pulsa «He olvidado mi contraseña»."
      );
    }
  };

  const reenviarConfirmacion = async () => {
    setError("");
    setAviso("");
    setCargando(true);
    const { error: errReenvio } = await supabase.auth.resend({
      type: "signup",
      email: sinConfirmar,
      ...(TURNSTILE_SITE_KEY ? { options: { captchaToken } } : {}),
    });
    setCargando(false);
    reiniciarCaptcha();
    if (errReenvio) {
      setError(`No se pudo reenviar el correo de confirmación: ${errReenvio.message || JSON.stringify(errReenvio)}`);
      return;
    }
    setAviso(`Te hemos enviado otro correo de confirmación a ${sinConfirmar}. Mira también en spam.`);
    setSinConfirmar("");
  };

  const crearCuenta = async (e) => {
    e.preventDefault();
    setError("");
    setAviso("");
    if (password.length < 8) {
      setError("La contraseña debe tener al menos 8 caracteres.");
      return;
    }
    setCargando(true);
    const { data, error: errSignUp } = await supabase.auth.signUp({
      email,
      password,
      ...(TURNSTILE_SITE_KEY ? { options: { captchaToken } } : {}),
    });
    setCargando(false);
    reiniciarCaptcha();
    if (errSignUp) {
      setError(
        errSignUp.message.includes("already registered")
          ? "Ya existe una cuenta con ese email — entra con tu contraseña o pulsa \"He olvidado mi contraseña\"."
          : "No se pudo crear la cuenta."
      );
      return;
    }
    // Si el proyecto tiene activada la confirmación por email, signUp NO
    // deja sesión abierta todavía — hay que avisar de que revise su
    // correo. Si no está activada, la sesión ya queda abierta sola y
    // App.jsx pasa a la app en cuanto detecte el cambio.
    // Email que YA tenía cuenta: Supabase responde como si todo fuera bien
    // pero no envía nada (lo delata una lista de identidades vacía). Se
    // comprueba solo y se dice, en la pantalla de entrar (él, v53.3).
    if (data?.user?.identities?.length === 0) {
      cambiarModo("entrar");
      setError("Ese email ya tiene cuenta. Entra con tu contraseña o pulsa «He olvidado mi contraseña».");
      return;
    }
    if (!data.session) setCuentaCreada(email);
  };

  const enviarRecuperacion = async (e) => {
    e.preventDefault();
    setError("");
    setAviso("");
    setCargando(true);
    const { error: errReset } = await supabase.auth.resetPasswordForEmail(
      email,
      TURNSTILE_SITE_KEY ? { captchaToken } : undefined
    );
    setCargando(false);
    reiniciarCaptcha();
    if (errReset) {
      // El motivo real, no un "no se pudo" a secas: el 2026-09-07 el
      // usuario recibió el correo PERO vio este aviso de error, y sin el
      // mensaje de Supabase no había forma de saber por qué. Mismo
      // criterio que ya se aplicó a las subidas a Storage en agosto
      // (ver CLAUDE.md, sexta tanda del 2026-08-25): un error genérico
      // esconde la causa justo cuando más falta hace.
      // eslint-disable-next-line no-console
      console.error("resetPasswordForEmail devolvió error:", errReset);
      setError(
        `No se pudo enviar el email de recuperación: ${errReset.message || JSON.stringify(errReset)}`
      );
    } else {
      setAviso("Si ese email tiene una cuenta, te hemos enviado un enlace para crear una contraseña nueva.");
    }
  };

  const enviar = modo === "entrar" ? entrar : modo === "crear" ? crearCuenta : enviarRecuperacion;
  const captchaListo = !TURNSTILE_SITE_KEY || Boolean(captchaToken);

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4"
      style={{
        // Verde de la propia paleta (mismo degradado que la franja de
        // datos de la Portada) en vez del fondo crema plano de antes --
        // el recuadro blanco del formulario queda "flotando" encima, a
        // petición del usuario.
        background: FONDO_VERDE,
        fontFamily: "'Inter', sans-serif",
      }}
    >
      {cuentaCreada ? (
        <div
          className="w-full max-w-sm p-6 rounded-lg"
          style={{ background: C.tarjeta, border: `1px solid ${C.line}`, boxShadow: S.flotante }}
        >
          <h1
            className="text-xl mb-3 text-center"
            style={{ fontFamily: "'Fraunces', serif", color: C.ink, fontWeight: 700 }}
          >
            Tu cuenta ya está creada
          </h1>
          <p className="text-sm mb-3" style={{ color: C.charcoal, lineHeight: 1.5 }}>
            Te hemos enviado un correo a <b style={{ color: C.ink }}>{cuentaCreada}</b>. Ábrelo y
            pulsa el enlace para confirmarla.
          </p>
          <LineaAviso
            className="text-sm mb-4 p-3 rounded"
            style={{ background: C.avisoFondo, border: `1px solid ${C.wax}`, lineHeight: 1.5 }}
          >
            <b>Mira en la carpeta de spam</b>: el primer correo suele caer ahí. Márcalo como
            “No es spam” y así los siguientes te llegarán bien.
          </LineaAviso>
          <p className="text-sm mb-4" style={{ color: C.charcoal, lineHeight: 1.5 }}>
            Cuando lo hayas confirmado, vuelve aquí y entra con tu contraseña.
          </p>
          <Boton
            variante="principal"
            className="w-full"
            onClick={() => {
              setCuentaCreada("");
              cambiarModo("entrar");
            }}
          >
            Ya la he confirmado — entrar
          </Boton>
        </div>
      ) : (
      <form
        onSubmit={enviar}
        className="w-full max-w-sm p-6 rounded-lg"
        style={{ background: C.tarjeta, border: `1px solid ${C.line}`, boxShadow: S.flotante }}
      >
        <h1
          className="text-xl mb-4 text-center"
          style={{ fontFamily: "'Fraunces', serif", color: C.ink, fontWeight: 700 }}
        >
          {TITULOS[modo]}
        </h1>
        {modo === "crear" && (
          <>
            <p className="text-xs mb-2" style={{ color: C.charcoal, opacity: OP.secundario }}>
              Usa el mismo email con el que ya estás dado de alta como
              colaborador (el de los avisos) — así se te reconoce solo.
            </p>
            {/* Avisado ANTES de crear la cuenta, no solo después: así se
                sabe que hay que ir a buscarlo (usuario, 2026-09-23). */}
            <LineaAviso className="text-xs mb-3">
              Después te llegará un correo para confirmar la cuenta. Suele caer en spam:
              míralo ahí si no lo ves.
            </LineaAviso>
          </>
        )}
        {modo === "recuperar" && (
          <p className="text-xs mb-3" style={{ color: C.charcoal, opacity: OP.secundario }}>
            Escribe tu email y te enviamos un enlace para crear una
            contraseña nueva.
          </p>
        )}
        <label className="block text-xs mb-1" style={{ color: C.charcoal, opacity: OP.secundario }}>
          Email
        </label>
        <input
          type="email"
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full mb-1"
          style={{ ...inputStyle, width: "100%", height: 42 }}
          required
        />
        {/* Mismo criterio de "avisar en el momento" que ya usan
            Colaboradores y Email anfitrión -- a petición del usuario,
            2026-08-21 (Fase I). El botón ya bloquea el envío si el
            navegador considera el campo inválido (type="email"), esto
            es solo el aviso visible y consistente con el resto de la
            app, no una segunda validación. mb-2/mb-3 según si se
            muestra o no, para que el hueco antes del siguiente campo
            sea el mismo en los dos casos. */}
        {email && !emailValido(email) ? (
          <LineaAviso className="text-xs mb-2">
            No parece un email válido.
          </LineaAviso>
        ) : (
          <div className="mb-2" />
        )}
        {modo !== "recuperar" && (
          <>
            <CampoContrasena
              className="mb-3"
              autoComplete={modo === "entrar" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </>
        )}
        {error && (
          <p className="text-sm mb-3" style={{ color: C.wax }}>
            {error}
          </p>
        )}
        {modo === "entrar" && sinConfirmar && sinConfirmar === email && (
          <Boton
            className="w-full mb-3"
            onClick={reenviarConfirmacion}
            disabled={cargando || !captchaListo}
            titulo={captchaListo ? undefined : "Espera a que cargue la comprobación de seguridad"}
          >
            Reenviar correo de confirmación
          </Boton>
        )}
        {aviso && (
          <p className="text-sm mb-3" style={{ color: C.ink }}>
            {aviso}
          </p>
        )}
        {/* Solo ocupa sitio si hay Site Key configurada -- ver el aviso
            largo arriba sobre por qué esto no bloquea un local sin
            Turnstile todavía. */}
        {TURNSTILE_SITE_KEY && <div ref={cajaCaptchaRef} className="mb-3 flex justify-center" />}
        <button
          type="submit"
          disabled={cargando || !captchaListo}
          title={captchaListo ? undefined : "Espera a que cargue la comprobación de seguridad"}
          className="boton-3d boton-verde-solido w-full py-2 rounded-full font-medium mb-2"
          style={{ height: 44 }}
        >
          {cargando ? "Un momento…" : modo === "recuperar" ? "Enviar enlace" : TITULOS[modo]}
        </button>

        {/* Links, no botones: no hacen nada, solo cambian lo que enseña
            este mismo formulario. Es lo que hace cualquier login de
            internet, y el usuario lo fijó como estándar el 2026-09-21
            (ver la cabecera de EnlaceTexto en components/Boton.jsx). */}
        <div className="flex flex-col items-center">
          {/* En el Mac del evento no hay correos ni cuentas nuevas: cada uno
              entra con la clave del evento (local/LEEME.md). */}
          {EN_EL_MAC && (
            <p className="text-xs text-center" style={{ color: C.charcoal, opacity: OP.secundario }}>
              Con la clave del evento, que no es la tuya de siempre. Te la da el anfitrión, o su QR.
            </p>
          )}
          {modo === "entrar" && !EN_EL_MAC && (
            <>
              <EnlaceTexto onClick={() => cambiarModo("recuperar")} disabled={cargando}>
                He olvidado mi contraseña
              </EnlaceTexto>
              <EnlaceTexto onClick={() => cambiarModo("crear")} disabled={cargando}>
                ¿No tienes cuenta todavía? Crear cuenta
              </EnlaceTexto>
            </>
          )}
          {(modo === "crear" || modo === "recuperar") && (
            <EnlaceTexto onClick={() => cambiarModo("entrar")} disabled={cargando}>
              Ya tengo cuenta — entrar
            </EnlaceTexto>
          )}
        </div>
      </form>
      )}
    </div>
  );
}
