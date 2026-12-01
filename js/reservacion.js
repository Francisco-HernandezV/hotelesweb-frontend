/* reservacion.js — Registrar o editar una reservación */
(async () => {
const codigoEditar = parametro("id");
if (!await iniciarPanel("reservaciones")) return;

const $ = id => document.getElementById(id);
let intentoGuardar = false;
let erroresServidor = {};
const d0 = datos();

d0.habitaciones.forEach(h => {
  const o = document.createElement("option");
  o.value = h.id; o.textContent = `Hab. ${h.id} · ${h.tipo} · ${dinero(h.precio)}`;
  $("habitacion").appendChild(o);
});

/* ---------- Cargar datos si se está editando ---------- */
let original = null;
if (codigoEditar) {
  original = buscarReserva(d0, codigoEditar);
  if (!original) {
    document.querySelector("main").innerHTML = `<div class="alerta error">No existe la reservación ${esc(codigoEditar)}.</div><a href="reservaciones.html">Volver</a>`;
    return;
  }
  $("titulo").textContent = `Editar reservación ${original.codigo}`;
  document.title = `${original.codigo} · HotelesWeb`;
  $("nombre").value = original.nombre;
  $("telefono").value = original.telefono;
  $("correo").value = original.correo || "";
  $("adultos").value = original.adultos;
  $("ninos").value = original.ninos;
  $("entrada").value = original.entrada;
  $("salida").value = original.salida;
  $("habitacion").value = original.habitacion;
  $("notas").value = original.notas || "";
  const canal = document.querySelector(`input[name=canal][value="${original.canal}"]`); if (canal) canal.checked = true;
  const est = document.querySelector(`input[name=estado][value="${original.estado}"]`); if (est) est.checked = true;
  $("cajaHistorial").hidden = false;
  $("historial").innerHTML = original.historial.slice().reverse()
    .map(h => `<li><span class="hist-fecha">${fechaHora(h.fecha)}${h.usuario ? " · " + esc(h.usuario) : ""}</span>${esc(h.texto)}</li>`).join("");
  if (original.estado === "Cancelada") {
    document.querySelectorAll("#form input, #form select, #form textarea").forEach(el => el.disabled = true);
    $("btnGuardar").disabled = true;
  } else {
    $("btnCancelarRes").hidden = false;
    $("btnCancelarRes").addEventListener("click", () =>
      cancelarReserva(original.codigo, () => { location.href = `reservaciones.html?ok=${encodeURIComponent(original.codigo)}&accion=cancelada`; }));
  }
} else {
  if (parametro("hab")) $("habitacion").value = parametro("hab");
  if (parametro("entrada")) $("entrada").value = parametro("entrada");
}

function leer() {
  return {
    codigo: original ? original.codigo : "(nueva)",
    nombre: $("nombre").value.trim(),
    telefono: $("telefono").value.replace(/[\s-]/g, ""),
    correo: $("correo").value.trim(),
    adultos: parseInt($("adultos").value, 10) || 0,
    ninos: parseInt($("ninos").value, 10) || 0,
    entrada: $("entrada").value,
    salida: $("salida").value,
    habitacion: $("habitacion").value,
    canal: document.querySelector("input[name=canal]:checked").value,
    estado: document.querySelector("input[name=estado]:checked").value,
    notas: $("notas").value.trim(),
  };
}

/* Validación en el navegador (la API vuelve a validar todo) */
function validar(r) {
  const hab = buscarHabitacion(datos(), r.habitacion);
  const e = {};
  if (r.nombre.length < 3) e.nombre = "Escriba el nombre del huésped.";
  if (!r.telefono) e.telefono = "Falta el teléfono. Pídalo al huésped.";
  else if (!/^\d{10}$/.test(r.telefono)) e.telefono = "El teléfono debe tener 10 dígitos.";
  if (r.correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.correo)) e.correo = "Revise el correo.";
  if (r.adultos < 1) e.adultos = "Debe haber al menos 1 adulto.";
  if (hab && r.adultos + r.ninos > hab.capacidad) e.adultos = `La habitación ${hab.id} es para máximo ${hab.capacidad} personas.`;
  if (!r.entrada) e.entrada = "Falta la fecha de entrada. Pídala al huésped.";
  if (!r.salida) e.salida = "Falta la fecha de salida. Pídala al huésped.";
  else if (r.entrada && r.salida <= r.entrada) e.salida = "La salida debe ser después de la entrada.";
  if (!r.habitacion) e.habitacion = "Elija una habitación.";
  return e;
}
function mostrarErrores(e) {
  ["nombre", "telefono", "correo", "adultos", "entrada", "salida", "habitacion"].forEach(k => {
    const c = $("c-" + k);
    const msg = intentoGuardar ? (e[k] || erroresServidor[k] || "") : "";
    c.classList.toggle("con-error", !!msg);
    c.querySelector(".error-campo").textContent = msg;
  });
}

/* ---------- Resumen y disponibilidad en vivo ---------- */
function actualizar() {
  const d = datos();
  const r = leer();
  const hab = buscarHabitacion(d, r.habitacion);
  const n = noches(r.entrada, r.salida);
  $("rHab").textContent = hab ? `Hab. ${hab.id} · ${hab.tipo} · ${dinero(hab.precio)} / noche` : "—";
  $("rFechas").textContent = `Entrada ${r.entrada ? fechaCorta(r.entrada) : "—"} → Salida ${r.salida ? fechaCorta(r.salida) : "—"}`;
  $("rNoches").textContent = n.length ? `${n.length} noche(s): ${n.map(fechaCorta).join(", ")}` : (r.entrada && !r.salida ? "— (falta fecha de salida)" : "—");
  $("rPersonas").textContent = `${r.adultos} adulto(s)${r.ninos ? `, ${r.ninos} niño(s)` : ""}`;
  $("rTotal").textContent = hab && n.length ? dinero(hab.precio * n.length) : "—";
  mostrarErrores(validar(r));

  const caja = $("disponibilidad");
  const optConf = $("optConfirmada");
  let bloqueaConfirmar = false;
  if (original && original.estado === "Cancelada") {
    caja.innerHTML = `<div class="alerta info">Esta reservación está cancelada. Solo se puede consultar.</div>`;
    return;
  }
  if (!hab || !n.length) {
    caja.innerHTML = r.entrada && !r.salida
      ? `<div class="alerta error">No se puede guardar: falta la fecha de salida.</div>`
      : `<div class="alerta info">Elija habitación y fechas para revisar disponibilidad.</div>`;
  } else {
    const cruces = buscarCruces(d, r);
    const conf = cruces.filter(c => c.estado === "Confirmada");
    const pend = cruces.filter(c => c.estado === "Pendiente");
    if (conf.length) {
      bloqueaConfirmar = true;
      const c = conf[0];
      const libres = d.habitaciones.filter(h => h.id !== r.habitacion && h.capacidad >= r.adultos + r.ninos &&
        !buscarCruces(d, { ...r, habitacion: h.id }).length).slice(0, 4);
      caja.innerHTML = `<div class="alerta error"><b>Choca con ${esc(c.codigo)}</b> (confirmada, ${fechaCorta(c.entrada)} a ${fechaCorta(c.salida)})
        la noche ${nochesEnComun(r, c).map(fechaCorta).join(", ")}. No se puede confirmar en esta habitación; puede dejarla pendiente.</div>
        ${libres.length ? `<div class="alerta info">Libres en esas fechas: ${libres.map(h => `<button type="button" class="enlace" data-cambiar="${esc(h.id)}">Hab. ${esc(h.id)}</button>`).join(", ")}</div>` : ""}`;
      caja.querySelectorAll("[data-cambiar]").forEach(b => b.addEventListener("click", () => { $("habitacion").value = b.dataset.cambiar; actualizar(); }));
    } else if (pend.length) {
      caja.innerHTML = `<div class="alerta aviso">Hay otra solicitud pendiente para esas noches: ${pend.map(p => esc(p.codigo)).join(", ")}. Solo una se podrá confirmar.</div>`;
    } else {
      caja.innerHTML = `<div class="alerta ok">✓ Hab. ${esc(hab.id)} libre en esas fechas.</div>`;
    }
  }
  optConf.disabled = bloqueaConfirmar;
  if (bloqueaConfirmar && optConf.checked) document.querySelector("input[name=estado][value=Pendiente]").checked = true;
  $("ayudaEstado").textContent = bloqueaConfirmar
    ? "No se puede confirmar: la habitación ya está confirmada para otra reservación esas noches."
    : "Deje la solicitud pendiente hasta que el hotel autorice confirmarla.";
}

/* ---------- Guardar en la API ---------- */
$("form").addEventListener("submit", async ev => {
  ev.preventDefault();
  intentoGuardar = true;
  erroresServidor = {};
  actualizar();
  const r = leer();
  if (Object.keys(validar(r)).length) {
    mostrarMensaje("Faltan datos o hay datos por corregir.", "error");
    const primero = document.querySelector(".con-error input, .con-error select");
    if (primero) primero.focus();
    return;
  }
  const { codigo, ...cuerpo } = r;
  try {
    const res = await conBoton($("btnGuardar"), () => original
      ? api("PUT", `/reservations/${encodeURIComponent(original.codigo)}`, cuerpo)
      : api("POST", "/reservations", cuerpo));
    const cod = res.reservacion.codigo;
    location.href = `reservaciones.html?ok=${encodeURIComponent(cod)}&accion=${original ? "actualizada" : "guardada"}`;
  } catch (e) {
    if (e.datos && e.datos.campos) { erroresServidor = e.datos.campos; mostrarErrores(validar(r)); }
    if (e.status === 409) { await recargar(); actualizar(); }
    mostrarMensaje(e.message, "error");
  }
});

document.querySelectorAll("#form input, #form select, #form textarea").forEach(el => {
  el.addEventListener("input", () => { erroresServidor = {}; actualizar(); });
  el.addEventListener("change", actualizar);
});
actualizar();
})();
