/* habitaciones.js — Estado de las habitaciones para una noche */
(async () => {
if (!await iniciarPanel("habitaciones")) return;

const inFecha = document.getElementById("fecha");
const inPiso = document.getElementById("piso");
inFecha.value = parametro("fecha") || hoyISO();

function pintar() {
  const d = datos();
  const noche = inFecha.value || hoyISO();
  const piso = inPiso.value;
  const habs = d.habitaciones.filter(h => !piso || String(h.piso) === piso);

  const conteo = { disponible: 0, pendiente: 0, reservada: 0 };
  const tarjetas = habs.map(h => {
    const e = estadoNoche(d, h.id, noche);
    conteo[e.estado]++;
    let texto = "Disponible";
    if (e.estado === "reservada") texto = `Reservada · ${e.reserva.codigo}`;
    if (e.estado === "pendiente") texto = `Pendiente · ${e.pendientes.map(p => p.codigo).join(", ")}`;
    const extra = e.estado === "reservada" && e.pendientes.length
      ? `<span class="marca-cruce">También pendiente: ${e.pendientes.map(p => p.codigo).join(", ")}</span>` : "";
    return `<button type="button" class="hab ${e.estado}" data-hab="${esc(h.id)}" aria-label="Habitación ${esc(h.id)}, ${texto}">
        <span class="num">Hab. ${esc(h.id)}</span>
        <span class="tipo">${esc(h.tipo)} · hasta ${h.capacidad} personas</span>
        <span class="est">${texto}</span>${extra}
        <span class="precio">${dinero(h.precio)} / noche</span>
      </button>`;
  }).join("");

  document.getElementById("rejilla").innerHTML = tarjetas;
  document.getElementById("resumen").innerHTML = `
    <div class="cifra">Noche consultada<b>${fechaLarga(noche)}</b></div>
    <div class="cifra">Disponibles<b>${conteo.disponible}</b></div>
    <div class="cifra">Pendientes<b>${conteo.pendiente}</b></div>
    <div class="cifra">Reservadas<b>${conteo.reservada}</b></div>`;

  document.querySelectorAll(".hab").forEach(b => b.addEventListener("click", () => detalleHabitacion(b.dataset.hab, noche)));
}

/* Al hacer clic en una habitación se muestran sus reservaciones próximas */
function detalleHabitacion(habId, noche) {
  const d = datos();
  const h = buscarHabitacion(d, habId);
  const e = estadoNoche(d, habId, noche);
  const lista = d.reservaciones
    .filter(r => r.habitacion === habId && r.estado !== "Cancelada" && r.salida > sumarDias(noche, -1))
    .sort((a, b) => a.entrada.localeCompare(b.entrada))
    .slice(0, 6);
  const filas = lista.length ? lista.map(r => `
      <li><button type="button" class="enlace" data-cod="${r.codigo}">${r.codigo}</button>
        · ${fechaCorta(r.entrada)} a ${fechaCorta(r.salida)} · ${etiquetaEstado(r.estado)}</li>`).join("")
    : "<li>Sin reservaciones próximas.</li>";

  let estadoTxt = `<div class="alerta ok">Libre la noche del ${fechaLarga(noche)}.</div>`;
  if (e.estado === "reservada") estadoTxt = `<div class="alerta info">No está libre la noche del ${fechaLarga(noche)}: confirmada para <b>${e.reserva.codigo}</b>.</div>`;
  if (e.estado === "pendiente") estadoTxt = `<div class="alerta aviso">Tiene solicitud pendiente (${e.pendientes.map(p => p.codigo).join(", ")}) la noche del ${fechaLarga(noche)}. Aún puede confirmarse solo una.</div>`;

  abrirModal({
    titulo: `Habitación ${esc(h.id)}`,
    cuerpo: `<p>${esc(h.tipo)} · hasta ${h.capacidad} personas · ${dinero(h.precio)} por noche · piso ${h.piso}</p>
      ${estadoTxt}
      <h3 class="sub">Reservaciones próximas</h3><ul class="historial">${filas}</ul>`,
    acciones: [
      { texto: "Cerrar" },
      { texto: "Reservar esta habitación", clase: "primario", alClic: () => { location.href = `reservacion.html?hab=${encodeURIComponent(h.id)}&entrada=${noche}`; return false; } },
    ],
  });
  document.querySelectorAll("#modal [data-cod]").forEach(b =>
    b.addEventListener("click", () => verDetalleReserva(b.dataset.cod, pintar)));
}

inFecha.addEventListener("change", pintar);
inPiso.addEventListener("change", pintar);
document.getElementById("btnHoy").addEventListener("click", () => { inFecha.value = hoyISO(); pintar(); });
document.getElementById("btnAnterior").addEventListener("click", () => { inFecha.value = sumarDias(inFecha.value || hoyISO(), -1); pintar(); });
document.getElementById("btnSiguiente").addEventListener("click", () => { inFecha.value = sumarDias(inFecha.value || hoyISO(), 1); pintar(); });
pintar();
})();
