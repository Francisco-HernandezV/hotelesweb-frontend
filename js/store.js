/* =========================================================
   store.js — Datos del panel (vienen de la API) y reglas de fechas
   ========================================================= */

let DATOS = null; // { usuario, hotel, habitaciones, reservaciones }

/** Pide a la API los datos del hotel del usuario. */
async function recargar() {
  DATOS = await api("GET", "/panel");
  try { localStorage.setItem(CLAVE_USUARIO, JSON.stringify(DATOS.usuario)); } catch { /* nada */ }
  return DATOS;
}
function datos() { return DATOS; }
function esAdmin() { return DATOS && DATOS.usuario.rol === "admin"; }

/* ---------- Fechas ---------- */
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const DIAS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];

function aFecha(iso) { const [y, m, d] = iso.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d)); }
function aISO(date) { return date.toISOString().slice(0, 10); }
function sumarDias(iso, n) { const d = aFecha(iso); d.setUTCDate(d.getUTCDate() + n); return aISO(d); }
function hoyISO() { const d = new Date(); return aISO(new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))); }
function fechaCorta(iso) { if (!iso) return "—"; const d = aFecha(iso); return `${d.getUTCDate()} ${MESES[d.getUTCMonth()]}`; }
function fechaLarga(iso) { if (!iso) return "—"; const d = aFecha(iso); return `${DIAS[d.getUTCDay()]} ${d.getUTCDate()} ${MESES[d.getUTCMonth()]} ${d.getUTCFullYear()}`; }
function fechaHora(ts) {
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getDate()} ${MESES[d.getMonth()]} ${d.getFullYear()}, ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

/* Una reservación del 10 al 12 ocupa las noches del 10 y del 11. */
function noches(entrada, salida) {
  const lista = [];
  if (!entrada || !salida || salida <= entrada) return lista;
  for (let d = entrada; d < salida; d = sumarDias(d, 1)) lista.push(d);
  return lista;
}
function ocupaNoche(res, iso) { return res.entrada <= iso && iso < res.salida; }

/* ---------- Cruces (la API también los valida) ---------- */
function seCruzan(a, b) { return a.habitacion === b.habitacion && a.entrada < b.salida && b.entrada < a.salida; }
function buscarCruces(d, res) {
  return d.reservaciones.filter(o => o.codigo !== res.codigo && o.estado !== "Cancelada" && seCruzan(o, res));
}
function nochesEnComun(a, b) { return noches(a.entrada, a.salida).filter(n => ocupaNoche(b, n)); }

function estadoNoche(d, habId, iso) {
  const activas = d.reservaciones.filter(r => r.habitacion === habId && r.estado !== "Cancelada" && ocupaNoche(r, iso));
  const conf = activas.find(r => r.estado === "Confirmada");
  if (conf) return { estado: "reservada", reserva: conf, pendientes: activas.filter(r => r.estado === "Pendiente") };
  if (activas.length) return { estado: "pendiente", reserva: activas[0], pendientes: activas };
  return { estado: "disponible", reserva: null, pendientes: [] };
}

/* ---------- Utilidades ---------- */
function buscarHabitacion(d, id) { return d.habitaciones.find(h => h.id === id); }
function buscarReserva(d, codigo) { return d.reservaciones.find(r => r.codigo === codigo); }
function dinero(n) { return "$" + Number(n).toLocaleString("es-MX"); }
function esc(t) { return String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
function parametro(nombre) { return new URLSearchParams(location.search).get(nombre); }
