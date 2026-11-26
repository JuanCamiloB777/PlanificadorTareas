// ===== Instancia de TaskManager =====
// El constructor recupera automáticamente las tareas guardadas en localStorage.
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

// ===== Eventos de la Lista de Tareas =====
// Un solo listener para todas las tarjetas (delegación de eventos).
listaTarjetas.addEventListener("click", (event) => {
  // Tarea 4 - Parte 2: marcar / desmarcar como completada
  if (event.target.classList.contains("toggle-button")) {
    const parentTask = event.target.closest("[data-task-id]");
    const taskId = Number(parentTask.dataset.taskId);
    const tarea = taskManager.tasks.find((t) => t.id === taskId);

    if (!tarea) {
      return;
    }

    tarea.status = tarea.status === "COMPLETADA" ? "PORHACER" : "COMPLETADA";

    taskManager.save();
    taskManager.render();
    return;
  }

  // Tarea 6: eliminar la tarea seleccionada
  if (event.target.classList.contains("delete-button")) {
    // closest() busca el contenedor que tiene data-task-id, igual que
    // parentElement pero sin depender de cuántos niveles tenga la tarjeta.
    const parentTask = event.target.closest("[data-task-id]");
    const taskId = Number(parentTask.dataset.taskId);

    taskManager.deleteTask(taskId);
    taskManager.save();
    taskManager.render();
  }
});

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

  taskManager.save();
  taskManager.render();

  // Limpiar el formulario y la prioridad seleccionada.
  newTaskForm.reset();
  prioridadSeleccionada = "";
  botonesPrioridad.forEach((b) => b.classList.remove("prioridadActiva"));
});

// ===== Mostrar las tareas guardadas al cargar la página =====
taskManager.render();
