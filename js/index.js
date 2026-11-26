// ===== Instancia de TaskManager (Tarea 4 / Tarea 5) =====
const taskManager = new TaskManager();
console.log(taskManager.tasks);

// ===== Elementos del formulario y de la lista =====
const newTaskForm = document.querySelector("#newTaskForm");
const campoTarea = document.querySelector("#tarea");
const campoDescripcion = document.querySelector("#descripcion");
const campoFecha = document.querySelector("#entregaFecha");
const botonesPrioridad = document.querySelectorAll(".prioridadBoton");
const listaTarjetas = document.querySelector("#listaTarjetas");

const errorTarea = document.querySelector("#errorTarea");
const errorDescripcion = document.querySelector("#errorDescripcion");
const errorFecha = document.querySelector("#errorFecha");

let prioridadSeleccionada = "";

// ===== Selección de prioridad =====
botonesPrioridad.forEach((boton) => {
  boton.addEventListener("click", () => {
    prioridadSeleccionada = boton.textContent.trim();

    botonesPrioridad.forEach((b) => b.classList.remove("prioridadActiva"));
    boton.classList.add("prioridadActiva");
  });
});

// ===== Validación =====
function marcarError(campo, contenedorError, mensaje) {
  campo.classList.add("is-invalid");
  contenedorError.textContent = mensaje;
}

function limpiarErrores() {
  [campoTarea, campoDescripcion, campoFecha].forEach((campo) => {
    campo.classList.remove("is-invalid");
  });
  [errorTarea, errorDescripcion, errorFecha].forEach((error) => {
    error.textContent = "";
  });
}

// ===== Tarea 4 - Parte 2: marcar / desmarcar como completada =====
function alternarEstado(tarjeta, tarea, botonEstado, indicadorEstado) {
  const completada = tarjeta.classList.toggle("tareaCompletada");

  tarea.status = completada ? "COMPLETADA" : "PORHACER";
  indicadorEstado.textContent = completada ? "Completada" : "Pendiente";
  botonEstado.textContent = completada ? "Marcar pendiente" : "Marcar completada";
}

// ===== Pintar una tarea en la lista =====
function crearTarjeta(tarea) {
  const tarjeta = document.createElement("div");
  tarjeta.className = "card mb-3";
  tarjeta.dataset.id = tarea.id;

  const encabezado = document.createElement("div");
  encabezado.className = "card-header d-flex justify-content-between align-items-center";

  const prioridad = document.createElement("span");
  prioridad.textContent = tarea.priority || "Sin prioridad";

  const indicadorEstado = document.createElement("span");
  indicadorEstado.className = "estadoTarea";
  indicadorEstado.textContent = tarea.status === "COMPLETADA" ? "Completada" : "Pendiente";

  encabezado.append(prioridad, indicadorEstado);

  const cuerpo = document.createElement("div");
  cuerpo.className = "card-body";

  const titulo = document.createElement("h4");
  titulo.className = "card-title";
  titulo.textContent = tarea.name;

  const textoDescripcion = document.createElement("p");
  textoDescripcion.className = "card-text";
  textoDescripcion.textContent = tarea.description;

  const textoFecha = document.createElement("p");
  textoFecha.className = "card-text";
  textoFecha.textContent = tarea.dueDate ? `Fecha de entrega: ${tarea.dueDate}` : "";

  const botonEstado = document.createElement("button");
  botonEstado.type = "button";
  botonEstado.className = "estiloBotton";
  botonEstado.textContent = "Marcar completada";
  botonEstado.addEventListener("click", () => {
    alternarEstado(tarjeta, tarea, botonEstado, indicadorEstado);
  });

  cuerpo.append(titulo, textoDescripcion, textoFecha, botonEstado);
  tarjeta.append(encabezado, cuerpo);
  listaTarjetas.append(tarjeta);
}

// ===== Tarea 5: registrar tareas desde el formulario =====
newTaskForm.addEventListener("submit", (event) => {
  event.preventDefault();

  limpiarErrores();

  const name = campoTarea.value.trim();
  const description = campoDescripcion.value.trim();
  const dueDate = campoFecha.value;

  let esValido = true;

  if (!name) {
    marcarError(campoTarea, errorTarea, "Escribe el nombre de la tarea.");
    esValido = false;
  }

  if (!description) {
    marcarError(campoDescripcion, errorDescripcion, "Escribe una descripción.");
    esValido = false;
  }

  if (!dueDate) {
    marcarError(campoFecha, errorFecha, "Selecciona una fecha de entrega.");
    esValido = false;
  }

  // Solo se registra la tarea si la validación fue exitosa.
  if (!esValido) {
    return;
  }

  const nuevaTarea = taskManager.addTask(
    name,
    description,
    dueDate,
    "PORHACER",
    prioridadSeleccionada || "Sin prioridad"
  );

  console.log("Tarea registrada:", nuevaTarea);
  console.log("taskManager.tasks:", taskManager.tasks);

  crearTarjeta(nuevaTarea);

  // Limpiar el formulario y la prioridad seleccionada.
  newTaskForm.reset();
  prioridadSeleccionada = "";
  botonesPrioridad.forEach((b) => b.classList.remove("prioridadActiva"));
});
