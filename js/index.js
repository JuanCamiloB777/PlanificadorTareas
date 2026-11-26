// ===== Tarea 4 - Parte 1: instancia de TaskManager =====
// Se crea la instancia y se muestra la colección en consola (debe salir []).
const taskManager = new TaskManager();
console.log(taskManager.tasks);

// ===== Elementos del formulario y de la lista =====
const tarea = document.querySelector("#tarea");
const descripcionTarea = document.querySelector("#descripcion");
const entregaFecha = document.querySelector("#entregaFecha");
const botonesPrioridad = document.querySelectorAll(".prioridadBoton");
const enviar = document.querySelector("#enviarFormulario");
const listaTarjetas = document.querySelector("#listaTarjetas");

let prioridadSeleccionada = "";

// ===== Selección de prioridad =====
botonesPrioridad.forEach((boton) => {
  boton.addEventListener("click", () => {
    prioridadSeleccionada = boton.textContent.trim();

    // Quita el resaltado del botón anterior y resalta el elegido.
    botonesPrioridad.forEach((b) => b.classList.remove("prioridadActiva"));
    boton.classList.add("prioridadActiva");
  });
});

// ===== Tarea 4 - Parte 2: marcar / desmarcar como completada =====
function alternarEstado(tarjeta, botonEstado, indicadorEstado) {
  const completada = tarjeta.classList.toggle("tareaCompletada");

  indicadorEstado.textContent = completada ? "Completada" : "Pendiente";
  botonEstado.textContent = completada ? "Marcar pendiente" : "Marcar completada";
}

// ===== Crear tarjeta al enviar el formulario =====
enviar.addEventListener("click", () => {
  const nombre = tarea.value.trim();
  const descripcion = descripcionTarea.value.trim();
  const fecha = entregaFecha.value;

  if (!nombre) {
    alert("Escribe el nombre de la tarea.");
    return;
  }

  const tarjeta = document.createElement("div");
  tarjeta.className = "card mb-3";

  const encabezado = document.createElement("div");
  encabezado.className = "card-header d-flex justify-content-between align-items-center";

  const prioridad = document.createElement("span");
  prioridad.textContent = prioridadSeleccionada || "Sin prioridad";

  const indicadorEstado = document.createElement("span");
  indicadorEstado.className = "estadoTarea";
  indicadorEstado.textContent = "Pendiente";

  encabezado.append(prioridad, indicadorEstado);

  const cuerpo = document.createElement("div");
  cuerpo.className = "card-body";

  const titulo = document.createElement("h4");
  titulo.className = "card-title";
  titulo.textContent = nombre;

  const textoDescripcion = document.createElement("p");
  textoDescripcion.className = "card-text";
  textoDescripcion.textContent = descripcion;

  const textoFecha = document.createElement("p");
  textoFecha.className = "card-text";
  textoFecha.textContent = fecha ? `Fecha de entrega: ${fecha}` : "";

  const botonEstado = document.createElement("button");
  botonEstado.type = "button";
  botonEstado.className = "estiloBotton";
  botonEstado.textContent = "Marcar completada";
  botonEstado.addEventListener("click", () => {
    alternarEstado(tarjeta, botonEstado, indicadorEstado);
  });

  cuerpo.append(titulo, textoDescripcion, textoFecha, botonEstado);
  tarjeta.append(encabezado, cuerpo);
  listaTarjetas.append(tarjeta);

  // Limpiar el formulario
  tarea.value = "";
  descripcionTarea.value = "";
  entregaFecha.value = "";
  prioridadSeleccionada = "";
  botonesPrioridad.forEach((b) => b.classList.remove("prioridadActiva"));
});
