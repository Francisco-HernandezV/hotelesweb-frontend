/* publico.js — Utilidades del catálogo público (no requiere sesión) */
const COLORES = ["#1F6F78", "#7A6A53", "#4E7A4F", "#5B5F8F", "#8F5B5B", "#4F6D7A"];
function colorDe(id) { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return COLORES[h % COLORES.length]; }
function precioDesde(h) { return h.tipos.length ? Math.min(...h.tipos.map(t => t.precio)) : 0; }

function barraPublica() {
  const b = document.createElement("header");
  b.className = "barra-publica";
  b.innerHTML = `<a class="marca" href="catalogo.html">Hoteles en Huejutla</a><span class="espacio"></span>
    <a href="${token() ? "reservaciones.html" : "login.html"}">${token() ? "Mi panel" : "Acceso para hoteles"}</a>`;
  document.body.prepend(b);
}

/* Mensajes simples sin depender del panel */
function mostrarMensaje(texto, tipo = "ok") {
  const t = document.createElement("div");
  t.className = "mensaje " + tipo; t.setAttribute("role", "status"); t.textContent = texto;
  t.style.bottom = (20 + 56 * document.querySelectorAll(".mensaje").length) + "px";
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}
