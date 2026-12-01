/* informacion.js — Datos públicos del hotel, habitaciones y usuarios */
(async () => {
if (!await iniciarPanel("informacion")) return;

const SERVICIOS = ["Wifi", "Estacionamiento", "Aire acondicionado", "TV", "Alberca", "Restaurante", "Desayuno incluido", "Admite mascotas"];
const g = id => document.getElementById(id);
const admin = esAdmin();

if (admin) {
  document.querySelector("h1").textContent = "Hotel y usuarios";
  g("seccionUsuarios").hidden = false;
} else {
  g("avisoRol").innerHTML = `<div class="alerta info">Solo el administrador del hotel puede cambiar esta información.</div>`;
  g("formInfo").classList.add("solo-lectura");
  g("btnGuardarInfo").hidden = true;
  g("zonaNuevaHab").hidden = true;
}

/* ---------- Datos generales ---------- */
function pintarHotel() {
  const { hotel } = datos();
  g("nombreHotel").value = hotel.nombre;
  g("descripcionHotel").value = hotel.descripcion;
  g("direccion").value = hotel.direccion;
  g("telHotel").value = hotel.telefono;
  g("checkIn").value = hotel.checkIn;
  g("checkOut").value = hotel.checkOut;
  g("publicado").checked = hotel.publicado;
  g("actualizado").textContent = `Última actualización: ${fechaHora(hotel.actualizado)}`;
  const todos = [...new Set([...SERVICIOS, ...hotel.servicios])];
  g("servicios").innerHTML = todos.map(s =>
    `<label><input type="checkbox" value="${esc(s)}" ${hotel.servicios.includes(s) ? "checked" : ""}> ${esc(s)}</label>`).join("");
  document.querySelectorAll("#formInfo .tarjeta:first-child input, #formInfo .tarjeta:first-child textarea").forEach(el => el.disabled = !admin);
}

function marcarError(idCampo, msg) {
  const c = g(idCampo);
  c.classList.toggle("con-error", !!msg);
  c.querySelector(".error-campo").textContent = msg || "";
}

g("formInfo").addEventListener("submit", async ev => {
  ev.preventDefault();
  if (!admin) return;
  const cuerpo = {
    nombre: g("nombreHotel").value.trim(),
    descripcion: g("descripcionHotel").value.trim(),
    direccion: g("direccion").value.trim(),
    telefono: g("telHotel").value.trim(),
    checkIn: g("checkIn").value, checkOut: g("checkOut").value,
    servicios: [...document.querySelectorAll("#servicios input:checked")].map(c => c.value),
    publicado: g("publicado").checked,
  };
  marcarError("c-nombreHotel", cuerpo.nombre.length < 3 ? "Escriba el nombre del hotel." : "");
  marcarError("c-telHotel", cuerpo.telefono.length < 7 ? "Escriba un teléfono de contacto." : "");
  if (cuerpo.nombre.length < 3 || cuerpo.telefono.length < 7) return mostrarMensaje("Faltan datos.", "error");
  try {
    await conBoton(g("btnGuardarInfo"), () => api("PUT", "/hotel", cuerpo));
    await recargar();
    pintarHotel();
    mostrarMensaje("Información guardada");
  } catch (e) { mostrarMensaje(e.message, "error"); }
});

/* ---------- Habitaciones ---------- */
function pintarHabitaciones() {
  const dis = admin ? "" : "disabled";
  g("tarifas").innerHTML = datos().habitaciones.map(h => `
    <tr data-hab="${esc(h.id)}">
      <td><b>${esc(h.id)}</b></td>
      <td><input class="mini" type="number" min="0" max="50" data-k="piso" value="${h.piso}" ${dis} aria-label="Piso de ${esc(h.id)}"></td>
      <td><input class="mini" maxlength="40" data-k="tipo" value="${esc(h.tipo)}" list="tiposHab" ${dis} aria-label="Tipo de ${esc(h.id)}"></td>
      <td><input class="mini" type="number" min="1" max="20" data-k="capacidad" value="${h.capacidad}" ${dis} aria-label="Personas en ${esc(h.id)}"></td>
      <td><input class="mini" type="number" min="100" step="10" data-k="precio" value="${h.precio}" ${dis} aria-label="Precio de ${esc(h.id)}"></td>
      <td>${admin ? `<div class="acciones"><button type="button" class="btn secundario chico" data-guardar hidden>Guardar</button>
        <button type="button" class="btn peligro-suave chico" data-borrar>Eliminar</button></div>` : ""}</td>
    </tr>`).join("");
  if (!admin) return;
  g("tarifas").querySelectorAll("tr").forEach(tr => {
    const id = tr.dataset.hab;
    const btnG = tr.querySelector("[data-guardar]");
    tr.querySelectorAll("input").forEach(i => i.addEventListener("input", () => { btnG.hidden = false; }));
    btnG.addEventListener("click", async () => {
      const v = k => tr.querySelector(`[data-k=${k}]`).value;
      try {
        await conBoton(btnG, () => api("PUT", `/rooms/${encodeURIComponent(id)}`,
          { piso: Number(v("piso")), tipo: v("tipo").trim(), capacidad: Number(v("capacidad")), precio: Number(v("precio")) }));
        await recargar(); pintarHabitaciones();
        mostrarMensaje(`Habitación ${id} actualizada`);
      } catch (e) { mostrarMensaje(e.datos?.campos ? Object.values(e.datos.campos)[0] : e.message, "error"); }
    });
    tr.querySelector("[data-borrar]").addEventListener("click", () => abrirModal({
      titulo: `Eliminar habitación ${esc(id)}`,
      cuerpo: "<p>La habitación dejará de aparecer en el panel y en el catálogo. Solo se puede eliminar si nunca tuvo reservaciones.</p>",
      acciones: [{ texto: "Volver" }, { texto: "Eliminar", clase: "peligro", alClic: async () => {
        try { await api("DELETE", `/rooms/${encodeURIComponent(id)}`); }
        catch (e) { mostrarMensaje(e.message, "error"); return; }
        await recargar(); pintarHabitaciones(); mostrarMensaje(`Habitación ${id} eliminada`);
      } }],
    }));
  });
}

g("btnAgregarHab").addEventListener("click", async () => {
  const cuerpo = { numero: g("nNumero").value.trim(), piso: Number(g("nPiso").value), tipo: g("nTipo").value.trim(),
    capacidad: Number(g("nCapacidad").value), precio: Number(g("nPrecio").value) };
  try {
    await conBoton(g("btnAgregarHab"), () => api("POST", "/rooms", cuerpo));
    g("nNumero").value = "";
    await recargar(); pintarHabitaciones();
    mostrarMensaje(`Habitación ${cuerpo.numero} agregada`);
  } catch (e) { mostrarMensaje(e.datos?.campos ? Object.values(e.datos.campos)[0] : e.message, "error"); }
});

/* ---------- Usuarios (solo administrador) ---------- */
async function pintarUsuarios() {
  if (!admin) return;
  const cuerpo = g("usuarios");
  try {
    const { usuarios } = await api("GET", "/users");
    const yo = datos().usuario.id;
    cuerpo.innerHTML = usuarios.map(u => `
      <tr><td>${esc(u.nombre)}${u.id === yo ? " (usted)" : ""}</td><td>${esc(u.email)}</td>
        <td>${u.rol === "admin" ? "Administrador" : "Recepción"}</td>
        <td>${u.activo ? '<span class="etiqueta confirmada">Activa</span>' : '<span class="etiqueta cancelada">Desactivada</span>'}</td>
        <td>${u.id === yo ? "" : `<button type="button" class="btn secundario chico" data-usuario="${u.id}" data-activo="${u.activo}">${u.activo ? "Desactivar" : "Activar"}</button>`}</td></tr>`).join("");
    cuerpo.querySelectorAll("[data-usuario]").forEach(b => b.addEventListener("click", async () => {
      try {
        await conBoton(b, () => api("PUT", `/users/${b.dataset.usuario}`, { activo: b.dataset.activo !== "true" }));
        pintarUsuarios();
      } catch (e) { mostrarMensaje(e.message, "error"); }
    }));
  } catch (e) { cuerpo.innerHTML = `<tr><td colspan="5" class="vacio">${esc(e.message)}</td></tr>`; }
}

g("formUsuario").addEventListener("submit", async ev => {
  ev.preventDefault();
  const cuerpo = { nombre: g("uNombre").value.trim(), email: g("uEmail").value.trim(), password: g("uPassword").value, rol: g("uRol").value };
  try {
    await conBoton(g("btnCrearUsuario"), () => api("POST", "/users", cuerpo));
    g("formUsuario").reset();
    mostrarMensaje("Cuenta creada. Comparta el correo y la contraseña con la persona.");
    pintarUsuarios();
  } catch (e) { mostrarMensaje(e.datos?.campos ? Object.values(e.datos.campos)[0] : e.message, "error"); }
});

pintarHotel();
pintarHabitaciones();
pintarUsuarios();
})();
