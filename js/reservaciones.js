/* reservaciones.js — Lista y calendario de reservaciones */
(async () => {
if (!await iniciarPanel("reservaciones")) return;

const estadoUI = { estado: "", vista: parametro("vista") === "calendario" ? "calendario" : "lista" };
const inBuscar = document.getElementById("buscar");
const inHab = document.getElementById("filtroHab");
const inCal = document.getElementById("calInicio");
inCal.value = parametro("desde") || hoyISO();

// Opciones de habitación
datos().habitaciones.forEach(h => {
  const o = document.createElement("option");
  o.value = h.id; o.textContent = `Hab. ${h.id} · ${h.tipo}`;
  inHab.appendChild(o);
});

function repintar() { pintarLista(); pintarCalendario(); }

/* ---------- Lista ---------- */
function pintarLista() {
  const d = datos();
  const q = inBuscar.value.trim().toLowerCase();
  const lista = d.reservaciones
    .filter(r => !estadoUI.estado || r.estado === estadoUI.estado)
    .filter(r => !inHab.value || r.habitacion === inHab.value)
    .filter(r => !q || r.codigo.toLowerCase().includes(q) || r.nombre.toLowerCase().includes(q))
    .sort((a, b) => a.entrada.localeCompare(b.entrada) || a.codigo.localeCompare(b.codigo));

  const cuerpo = document.getElementById("cuerpoTabla");
  if (!lista.length) { cuerpo.innerHTML = `<tr><td colspan="9" class="vacio">No hay reservaciones con esos filtros.</td></tr>`; return; }

  cuerpo.innerHTML = lista.map(r => {
    const cruces = r.estado !== "Cancelada" ? buscarCruces(d, r) : [];
    const marca = cruces.length ? `<span class="marca-cruce">Choca con ${cruces.map(c => c.codigo).join(", ")}</span>` : "";
    const acciones = [`<button type="button" class="btn secundario chico" data-ver="${r.codigo}">Ver</button>`];
    if (r.estado !== "Cancelada") acciones.push(`<a class="btn secundario chico" href="reservacion.html?id=${encodeURIComponent(r.codigo)}">Editar</a>`);
    if (r.estado === "Pendiente") acciones.push(`<button type="button" class="btn primario chico" data-confirmar="${r.codigo}">Confirmar</button>`);
    if (r.estado !== "Cancelada") acciones.push(`<button type="button" class="btn peligro-suave chico" data-cancelar="${r.codigo}">Cancelar</button>`);
    return `<tr class="${cruces.length ? "fila-cruce" : ""}">
      <td class="codigo">${r.codigo}</td>
      <td>${esc(r.nombre)}</td>
      <td>Hab. ${esc(r.habitacion)}</td>
      <td>${fechaCorta(r.entrada)}</td>
      <td>${fechaCorta(r.salida)}</td>
      <td>${noches(r.entrada, r.salida).length}</td>
      <td>${esc(r.canal)}</td>
      <td>${etiquetaEstado(r.estado)}${marca}</td>
      <td><div class="acciones">${acciones.join("")}</div></td></tr>`;
  }).join("");

  cuerpo.querySelectorAll("[data-ver]").forEach(b => b.addEventListener("click", () => verDetalleReserva(b.dataset.ver, repintar)));
  cuerpo.querySelectorAll("[data-confirmar]").forEach(b => b.addEventListener("click", () => confirmarReserva(b.dataset.confirmar, repintar)));
  cuerpo.querySelectorAll("[data-cancelar]").forEach(b => b.addEventListener("click", () => cancelarReserva(b.dataset.cancelar, repintar)));
}

/* ---------- Calendario: habitaciones × 14 noches ---------- */
function pintarCalendario() {
  const d = datos();
  const inicio = inCal.value || hoyISO();
  const dias = Array.from({ length: 14 }, (_, i) => sumarDias(inicio, i));
  const hoy = hoyISO();
  const cab = dias.map(dia => {
    const f = aFecha(dia);
    return `<th class="${dia === hoy ? "hoy" : ""}">${DIAS[f.getUTCDay()]}<br>${f.getUTCDate()} ${MESES[f.getUTCMonth()]}</th>`;
  }).join("");

  const filas = d.habitaciones.map(h => {
    const celdas = dias.map(dia => {
      const activas = d.reservaciones.filter(r => r.habitacion === h.id && r.estado !== "Cancelada" && ocupaNoche(r, dia));
      if (!activas.length) {
        return `<td><button type="button" data-nueva="${esc(h.id)}|${dia}" aria-label="Hab. ${esc(h.id)}, noche del ${fechaLarga(dia)}: libre"></button></td>`;
      }
      const clase = activas.length > 1 ? "c-cruce" : (activas[0].estado === "Confirmada" ? "c-reservada" : "c-pendiente");
      const txt = activas.map(a => a.codigo).join(" + ");
      return `<td class="${clase}"><button type="button" data-ver="${activas[0].codigo}" title="${txt}"
        aria-label="Hab. ${esc(h.id)}, noche del ${fechaLarga(dia)}: ${txt}">${txt}</button></td>`;
    }).join("");
    return `<tr><th class="hab-col">Hab. ${esc(h.id)}</th>${celdas}</tr>`;
  }).join("");

  const cal = document.getElementById("calendario");
  cal.innerHTML = `<table><thead><tr><th class="hab-col">Habitación</th>${cab}</tr></thead><tbody>${filas}</tbody></table>`;
  cal.querySelectorAll("[data-ver]").forEach(b => b.addEventListener("click", () => verDetalleReserva(b.dataset.ver, repintar)));
  cal.querySelectorAll("[data-nueva]").forEach(b => b.addEventListener("click", () => {
    const [hab, d2] = b.dataset.nueva.split("|");
    location.href = `reservacion.html?hab=${encodeURIComponent(hab)}&entrada=${d2}`;
  }));
}

/* ---------- Cambiar de vista y filtros ---------- */
function mostrarVista(v) {
  estadoUI.vista = v;
  document.getElementById("panelLista").hidden = v !== "lista";
  document.getElementById("panelCalendario").hidden = v !== "calendario";
  document.getElementById("vistaLista").classList.toggle("activo", v === "lista");
  document.getElementById("vistaCalendario").classList.toggle("activo", v === "calendario");
  document.getElementById("vistaLista").setAttribute("aria-selected", v === "lista");
  document.getElementById("vistaCalendario").setAttribute("aria-selected", v === "calendario");
}
document.getElementById("vistaLista").addEventListener("click", () => mostrarVista("lista"));
document.getElementById("vistaCalendario").addEventListener("click", () => mostrarVista("calendario"));
document.querySelectorAll("#filtroEstado .chip").forEach(b => b.addEventListener("click", () => {
  estadoUI.estado = b.dataset.est;
  document.querySelectorAll("#filtroEstado .chip").forEach(x => x.classList.toggle("activo", x === b));
  pintarLista();
}));
inBuscar.addEventListener("input", pintarLista);
inHab.addEventListener("change", pintarLista);
inCal.addEventListener("change", pintarCalendario);
document.getElementById("calHoy").addEventListener("click", () => { inCal.value = hoyISO(); pintarCalendario(); });
document.getElementById("calAtras").addEventListener("click", () => { inCal.value = sumarDias(inCal.value || hoyISO(), -7); pintarCalendario(); });
document.getElementById("calAdelante").addEventListener("click", () => { inCal.value = sumarDias(inCal.value || hoyISO(), 7); pintarCalendario(); });

mostrarVista(estadoUI.vista);
repintar();

// Mensaje después de guardar en el formulario
if (parametro("ok")) {
  mostrarMensaje(`${parametro("ok")} ${parametro("accion") || "guardada"}`);
  history.replaceState(null, "", "reservaciones.html");
}
})();
