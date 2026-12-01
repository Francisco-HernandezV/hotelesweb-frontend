/* =========================================================
   api.js — Comunicación con la API y manejo de la sesión
   ========================================================= */
const CLAVE_TOKEN = "hw_token";
const CLAVE_USUARIO = "hw_usuario";

class ApiError extends Error {
  constructor(status, mensaje, datos = {}) { super(mensaje); this.status = status; this.datos = datos; }
}

function leerAlmacen(clave) { try { return localStorage.getItem(clave); } catch { return null; } }
function token() { return leerAlmacen(CLAVE_TOKEN); }
function usuarioActual() { try { return JSON.parse(leerAlmacen(CLAVE_USUARIO)) || null; } catch { return null; } }

function guardarSesion(tok, usuario) {
  try { localStorage.setItem(CLAVE_TOKEN, tok); localStorage.setItem(CLAVE_USUARIO, JSON.stringify(usuario)); } catch { /* sin almacenamiento */ }
}
function cerrarSesion(expirada = false) {
  try { localStorage.removeItem(CLAVE_TOKEN); localStorage.removeItem(CLAVE_USUARIO); } catch { /* nada */ }
  location.replace("login.html" + (expirada ? "?expirada=1" : ""));
}

/** Redirige al inicio de sesión si no hay sesión guardada. */
function exigirSesion() {
  if (token()) return true;
  const destino = location.pathname.split("/").pop() + location.search;
  location.replace("login.html?siguiente=" + encodeURIComponent(destino));
  return false;
}

async function api(metodo, ruta, cuerpo) {
  const tok = token();
  let res;
  try {
    res = await fetch(API_URL + ruta, {
      method: metodo,
      headers: { "Content-Type": "application/json", ...(tok ? { Authorization: "Bearer " + tok } : {}) },
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    });
  } catch {
    throw new ApiError(0, "No se pudo conectar con el servidor. Revise su conexión e intente de nuevo.");
  }
  let datos = {};
  try { datos = await res.json(); } catch { /* respuesta vacía */ }
  if (res.status === 401 && tok && !ruta.startsWith("/auth/login")) {
    cerrarSesion(true);
    throw new ApiError(401, datos.error || "La sesión expiró.");
  }
  if (!res.ok) throw new ApiError(res.status, datos.error || "Ocurrió un error. Intente de nuevo.", datos);
  return datos;
}

/** Marca un botón como ocupado mientras se espera a la API. */
async function conBoton(boton, fn) {
  if (boton) { boton.disabled = true; boton.setAttribute("aria-busy", "true"); }
  try { return await fn(); }
  finally { if (boton) { boton.disabled = false; boton.removeAttribute("aria-busy"); } }
}
