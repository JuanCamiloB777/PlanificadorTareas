const taskManager = new TaskManager();
console.log(taskManager.tasks);

// Elementos del formulario y de la lista 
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

// `obtenerFechaHoyISO()` se define en taskManager.js (se carga primero),
// así ambos archivos usan la misma fecha de referencia.

// El input type="date" entrega la fecha como "YYYY-MM-DD", por lo que
// comparar como texto equivale a comparar cronológicamente.
function esFechaAnteriorAHoy(fechaISO) {
  return fechaISO < obtenerFechaHoyISO();
}

// Bloquea en el calendario los días anteriores a hoy.
campoFecha.min = obtenerFechaHoyISO();

// Quita el error en cuanto el usuario corrige la fecha.
campoFecha.addEventListener("input", () => {
  campoFecha.classList.remove("is-invalid");
  errorFecha.textContent = "";
});

// Selección de prioridad 
botonesPrioridad.forEach((boton) => {
  boton.addEventListener("click", () => {
    prioridadSeleccionada = boton.textContent.trim();

    botonesPrioridad.forEach((b) => b.classList.remove("prioridadActiva"));
    boton.classList.add("prioridadActiva");
  });
});

// Validación 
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

listaTarjetas.addEventListener("click", (event) => {
  // marcar / desmarcar como completada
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

  // eliminar la tarea seleccionada
  if (event.target.classList.contains("delete-button")) {
    const parentTask = event.target.closest("[data-task-id]");
    const taskId = Number(parentTask.dataset.taskId);

    taskManager.deleteTask(taskId);
    taskManager.save();
    taskManager.render();
  }
});

// registrar tareas desde el formulario 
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
  } else if (esFechaAnteriorAHoy(dueDate)) {
    marcarError(campoFecha, errorFecha, "La fecha de entrega no puede ser anterior a hoy.");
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

taskManager.render();

// Si la pestaña estuvo abierta de un día para otro, recalcula los estados
// al volver a ella: una tarea pendiente puede haber pasado a "Tardía".
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    taskManager.render();
  }
});

// ---------------------------------------------------------------------------
// Fondo personalizado: color o imagen, guardado en localStorage.
// ---------------------------------------------------------------------------
const CLAVE_FONDO = "background";
const FONDO_POR_DEFECTO = "#212529";

const botonFondo = document.querySelector("#botonFondo");
const panelFondo = document.querySelector("#panelFondo");
const colorFondo = document.querySelector("#colorFondo");
const imagenFondo = document.querySelector("#imagenFondo");
const quitarFondo = document.querySelector("#quitarFondo");

// Aplica el fondo recibido al body.
function aplicarFondo(fondo) {
  if (!fondo || fondo.type === "color") {
    document.body.style.backgroundImage = "none";
    document.body.style.backgroundColor = fondo ? fondo.value : FONDO_POR_DEFECTO;
    document.body.classList.remove("fondoImagen");
    colorFondo.value = fondo ? fondo.value : FONDO_POR_DEFECTO;
    return;
  }

  // Oscurece un poco la imagen para que los textos claros sigan legibles.
  document.body.style.backgroundColor = FONDO_POR_DEFECTO;
  document.body.style.backgroundImage =
    `linear-gradient(rgba(33, 37, 41, 0.55), rgba(33, 37, 41, 0.55)), url("${fondo.value}")`;
  document.body.classList.add("fondoImagen");
}

// Guarda la elección. Si la imagen no cabe en localStorage, avisa.
function guardarFondo(fondo) {
  try {
    localStorage.setItem(CLAVE_FONDO, JSON.stringify(fondo));
    return true;
  } catch (error) {
    alert("La imagen es demasiado grande para guardarse. Prueba con una más pequeña.");
    return false;
  }
}

// Recupera el fondo guardado al cargar la página.
function cargarFondo() {
  const guardado = localStorage.getItem(CLAVE_FONDO);

  if (!guardado) {
    return;
  }

  try {
    aplicarFondo(JSON.parse(guardado));
  } catch (error) {
    localStorage.removeItem(CLAVE_FONDO);
  }
}

// Reduce la imagen antes de guardarla para que quepa en localStorage.
function leerImagenComprimida(archivo, maxAncho = 1920, calidad = 0.8) {
  return new Promise((resolve, reject) => {
    const lector = new FileReader();

    lector.addEventListener("error", () => reject(new Error("No se pudo leer la imagen.")));

    lector.addEventListener("load", () => {
      const imagen = new Image();

      imagen.addEventListener("error", () => reject(new Error("El archivo no es una imagen válida.")));

      imagen.addEventListener("load", () => {
        const escala = Math.min(1, maxAncho / imagen.width);
        const ancho = Math.round(imagen.width * escala);
        const alto = Math.round(imagen.height * escala);

        const lienzo = document.createElement("canvas");
        lienzo.width = ancho;
        lienzo.height = alto;
        lienzo.getContext("2d").drawImage(imagen, 0, 0, ancho, alto);

        resolve(lienzo.toDataURL("image/jpeg", calidad));
      });

      imagen.src = lector.result;
    });

    lector.readAsDataURL(archivo);
  });
}

botonFondo.addEventListener("click", () => {
  const estaAbierto = !panelFondo.hidden;
  panelFondo.hidden = estaAbierto;
  botonFondo.setAttribute("aria-expanded", String(!estaAbierto));
});

colorFondo.addEventListener("input", () => {
  const fondo = { type: "color", value: colorFondo.value };
  aplicarFondo(fondo);
  guardarFondo(fondo);
});

imagenFondo.addEventListener("change", async () => {
  const archivo = imagenFondo.files[0];

  if (!archivo) {
    return;
  }

  try {
    const dataUrl = await leerImagenComprimida(archivo);
    const fondo = { type: "image", value: dataUrl };

    if (guardarFondo(fondo)) {
      aplicarFondo(fondo);
    }
  } catch (error) {
    alert(error.message);
  }
});

quitarFondo.addEventListener("click", () => {
  localStorage.removeItem(CLAVE_FONDO);
  imagenFondo.value = "";
  aplicarFondo(null);
});

// Cierra el panel al hacer clic fuera de él.
document.addEventListener("click", (event) => {
  if (!panelFondo.hidden && !event.target.closest(".fondoControl")) {
    panelFondo.hidden = true;
    botonFondo.setAttribute("aria-expanded", "false");
  }
});

cargarFondo();
