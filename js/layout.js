/* =========================================================
   layout.js — Menú, ventanas, mensajes y acciones comunes
   ========================================================= */

/** Inicia una página del panel: exige sesión, carga datos y pinta el menú. */
async function iniciarPanel(activo, pintar) {
  if (!exigirSesion()) return false;
  const main = document.querySelector("main");
  const contenido = main.innerHTML;
  main.innerHTML = `<div class="cargando">Cargando…</div>`;
  try {
    await recargar();
  } catch (e) {
    if (e.status === 401) return false;
    main.innerHTML = `<div class="alerta error">${esc(e.message)}</div>
      <button class="btn secundario" type="button" onclick="location.reload()">Intentar de nuevo</button>`;
    return false;
  }
  main.innerHTML = contenido;
  pintarEncabezado(activo);
  if (pintar) pintar();
  return true;
}

function pintarEncabezado(activo) {
  const d = datos();
  const enlaces = [
    ["habitaciones", "Habitaciones", "habitaciones.html"],
    ["reservaciones", "Reservaciones", "reservaciones.html"],
    ["informacion", esAdmin() ? "Hotel y usuarios" : "Información del hotel", "informacion.html"],
  ];
  const nav = enlaces.map(([id, txt, href]) =>
    `<a href="${href}" class="${id === activo ? "activo" : ""}" ${id === activo ? 'aria-current="page"' : ""}>${txt}</a>`).join("");
  const header = document.createElement("header");
  header.className = "barra";
  header.innerHTML = `
    <a href="reservaciones.html" class="logo" title="${esc(d.hotel.nombre)}">HW</a>
    <nav aria-label="Menú del panel">${nav}</nav>
    <span class="espacio"></span>
    <a href="hotel.html?id=${encodeURIComponent(d.hotel.id)}" class="enlace-catalogo" target="_blank" rel="noopener">Ver ficha pública ↗</a>
    <span class="usuario-barra"><b>${esc(d.usuario.nombre)}</b>
      <span class="rol">${d.usuario.rol === "admin" ? "Administrador" : "Recepción"}</span>
      <button type="button" class="btn secundario chico" id="btnSalir">Salir</button></span>`;
  document.body.prepend(header);
  header.querySelector("#btnSalir").addEventListener("click", () => cerrarSesion());
}

/* ---------- Ventana modal ---------- */
function abrirModal({ titulo, cuerpo, acciones = [{ texto: "Cerrar" }] }) {
  cerrarModal();
  const fondo = document.createElement("div");
  fondo.className = "modal-fondo";
  fondo.id = "modal";
  fondo.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitulo">
      <h2 id="modalTitulo">${titulo}</h2>
      <div class="modal-cuerpo">${cuerpo}</div>
      <div class="modal-acciones"></div>
    </div>`;
  const zona = fondo.querySelector(".modal-acciones");
  acciones.forEach(a => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "btn " + (a.clase || "secundario");
    b.textContent = a.texto;
    b.addEventListener("click", async () => {
      if (a.alClic) {
        const r = await conBoton(b, () => a.alClic());
        if (r === false) return;
      }
      cerrarModal();
    });
    zona.appendChild(b);
  });
  fondo.addEventListener("click", e => { if (e.target === fondo) cerrarModal(); });
  document.addEventListener("keydown", escCerrar);
  document.body.appendChild(fondo);
  const ultimo = zona.querySelector("button:last-child");
  if (ultimo) ultimo.focus();
}
function escCerrar(e) { if (e.key === "Escape") cerrarModal(); }
function cerrarModal() {
  const m = document.getElementById("modal");
  if (m) m.remove();
  document.removeEventListener("keydown", escCerrar);
}

function mostrarMensaje(texto, tipo = "ok") {
  const t = document.createElement("div");
  t.className = "mensaje " + tipo;
  t.setAttribute("role", "status");
  t.textContent = texto;
  t.style.bottom = (20 + 56 * document.querySelectorAll(".mensaje").length) + "px";
  document.body.appendChild(t);
  setTimeout(() => t.classList.add("salir"), 3200);
  setTimeout(() => t.remove(), 3600);
}

function etiquetaEstado(estado) {
  const c = { Pendiente: "pendiente", Confirmada: "confirmada", Cancelada: "cancelada" }[estado] || "";
  return `<span class="etiqueta ${c}">${estado}</span>`;
}

/* ---------- Detalle de una reservación ---------- */
function verDetalleReserva(codigo, alCambiar) {
  const d = datos();
  const r = buscarReserva(d, codigo);
  if (!r) return;
  const hab = buscarHabitacion(d, r.habitacion);
  const n = noches(r.entrada, r.salida);
  const cruces = r.estado !== "Cancelada" ? buscarCruces(d, r) : [];
  const avisoCruce = cruces.length ? `<div class="alerta error">Choca con ${cruces.map(c => `<b>${c.codigo}</b> (${c.estado.toLowerCase()})`).join(", ")}
      la noche ${nochesEnComun(r, cruces[0]).map(fechaCorta).join(", ")}.</div>` : "";
  const hist = r.historial.slice().reverse().map(h =>
    `<li><span class="hist-fecha">${fechaHora(h.fecha)}${h.usuario ? " · " + esc(h.usuario) : ""}</span>${esc(h.texto)}</li>`).join("");
  const cuerpo = `
    ${avisoCruce}
    <dl class="detalle">
      <dt>Estado</dt><dd>${etiquetaEstado(r.estado)}</dd>
      <dt>Huésped</dt><dd>${esc(r.nombre)} · ${esc(r.telefono)}${r.correo ? " · " + esc(r.correo) : ""}</dd>
      <dt>Habitación</dt><dd>Hab. ${esc(r.habitacion)} · ${hab ? esc(hab.tipo) : ""}</dd>
      <dt>Fechas</dt><dd>Entrada ${fechaLarga(r.entrada)}<br>Salida ${fechaLarga(r.salida)}</dd>
      <dt>Noches que ocupa</dt><dd>${n.length} (${n.map(fechaCorta).join(", ")})</dd>
      <dt>Personas</dt><dd>${r.adultos} adulto(s)${r.ninos ? `, ${r.ninos} niño(s)` : ""}</dd>
      <dt>Canal</dt><dd>${esc(r.canal)}</dd>
      ${r.notas ? `<dt>Notas</dt><dd>${esc(r.notas)}</dd>` : ""}
    </dl>
    <h3 class="sub">Historial de cambios</h3>
    <ul class="historial">${hist}</ul>`;
  const acciones = [{ texto: "Cerrar" }];
  if (r.estado !== "Cancelada") {
    acciones.unshift({ texto: "Editar", alClic: () => { location.href = `reservacion.html?id=${encodeURIComponent(r.codigo)}`; return false; } });
    acciones.unshift({ texto: "Cancelar reservación", clase: "peligro-suave", alClic: () => { cancelarReserva(r.codigo, alCambiar); return false; } });
  }
  if (r.estado === "Pendiente") {
    acciones.push({ texto: "Confirmar", clase: "primario", alClic: async () => { await confirmarReserva(r.codigo, alCambiar); return false; } });
  }
  abrirModal({ titulo: `Reservación ${esc(r.codigo)}`, cuerpo, acciones });
}

/* ---------- Confirmar: la API rechaza si choca con otra confirmada ---------- */
async function confirmarReserva(codigo, alCambiar) {
  try {
    await api("POST", `/reservations/${encodeURIComponent(codigo)}/confirm`);
  } catch (e) {
    if (e.status === 409) {
      abrirModal({
        titulo: "No se puede confirmar",
        cuerpo: `<div class="alerta error">${esc(e.message)}</div>
          <p>${esc(codigo)} se queda <b>pendiente</b>. Puede ofrecer otra habitación o fechas al huésped.</p>`,
      });
    } else mostrarMensaje(e.message, "error");
    return false;
  }
  cerrarModal();
  mostrarMensaje(`${codigo} confirmada`);
  await recargar();
  if (alCambiar) alCambiar();
  return true;
}

function cancelarReserva(codigo, alCambiar) {
  const r = buscarReserva(datos(), codigo);
  abrirModal({
    titulo: `Cancelar ${esc(codigo)}`,
    cuerpo: `<p>La reservación se conserva en el historial y las noches ${noches(r.entrada, r.salida).map(fechaCorta).join(", ")} de la habitación ${esc(r.habitacion)} quedan libres.</p>
      <label class="campo"><span>Motivo (opcional)</span><input id="motivoCancelacion" type="text" maxlength="200" placeholder="Ej. el huésped avisó por teléfono"></label>`,
    acciones: [
      { texto: "Volver" },
      { texto: "Cancelar reservación", clase: "peligro", alClic: async () => {
          const motivo = document.getElementById("motivoCancelacion").value.trim();
          try {
            await api("POST", `/reservations/${encodeURIComponent(codigo)}/cancel`, { motivo });
          } catch (e) { mostrarMensaje(e.message, "error"); return false; }
          mostrarMensaje(`${codigo} cancelada`);
          await recargar();
          if (alCambiar) alCambiar();
        } },
    ],
  });
}
