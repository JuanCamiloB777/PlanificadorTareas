const taskManager = new TaskManager();

// Elementos del formulario y de la lista
const newTaskForm = document.querySelector("#newTaskForm");
const campoTarea = document.querySelector("#tarea");
const campoDescripcion = document.querySelector("#descripcion");
const campoFecha = document.querySelector("#entregaFecha");
const campoFoto = document.querySelector("#fotoTarea");
const vistaPreviaFoto = document.querySelector("#vistaPreviaFoto");
const imagenPrevia = document.querySelector("#imagenPrevia");
const quitarFoto = document.querySelector("#quitarFoto");

// Agregar rápido
const agregarRapido = document.querySelector("#agregarRapido");
const textoRapido = document.querySelector("#textoRapido");
const botonRellenar = document.querySelector("#botonRellenar");
const resultadoRapido = document.querySelector("#resultadoRapido");
const errorRapido = document.querySelector("#errorRapido");
const botonesPrioridad = document.querySelectorAll(".prioridadBoton");
const listaTarjetas = document.querySelector("#listaTarjetas");
const tituloFormulario = document.querySelector("#tituloFormulario");
const enviarFormulario = document.querySelector("#enviarFormulario");
const cancelarEdicion = document.querySelector("#cancelarEdicion");
const buscadorTareas = document.querySelector("#buscadorTareas");
const botonesFiltro = document.querySelectorAll(".filtroBoton");
const botonesPresetFecha = document.querySelectorAll(".fechaPreset");
const ordenTareas = document.querySelector("#ordenTareas");
const filtroCategoria = document.querySelector("#filtroCategoria");

// Categorías
const categoriaTarea = document.querySelector("#categoriaTarea");
const botonNuevaCategoria = document.querySelector("#nuevaCategoria");
const panelCategoria = document.querySelector("#panelCategoria");
const nombreCategoria = document.querySelector("#nombreCategoria");
const colorCategoria = document.querySelector("#colorCategoria");
const guardarCategoria = document.querySelector("#guardarCategoria");
const cancelarCategoria = document.querySelector("#cancelarCategoria");
const listaCategorias = document.querySelector("#listaCategorias");
const errorCategoria = document.querySelector("#errorCategoria");

// Apariencia y fondo
const colorAcento = document.querySelector("#colorAcento");
const coloresAcento = document.querySelector("#coloresAcento");
const densidadSelect = document.querySelector("#densidadSelect");
const opacidadFondo = document.querySelector("#opacidadFondo");
const galeriaFondos = document.querySelector("#galeriaFondos");

const errorTarea = document.querySelector("#errorTarea");
const errorDescripcion = document.querySelector("#errorDescripcion");
const errorFecha = document.querySelector("#errorFecha");
const errorFoto = document.querySelector("#errorFoto");

// Visor de fotos
const visorFoto = document.querySelector("#visorFoto");
const imagenVisor = document.querySelector("#imagenVisor");
const cerrarVisorFoto = document.querySelector("#cerrarVisorFoto");

// Estado de la interfaz.
let prioridadSeleccionada = "Media";
let idTareaEnEdicion = null;
let filtroActual = "todas";
let textoBusqueda = "";
let categoriaFiltro = "";
let fotoTareaActual = null;
let fotoEnProceso = false;
let procesoSolicitudFoto = 0;

// Tope para la foto comprimida: una data URL de ~700 KB.
// localStorage suele permitir unos 5 MB en total para todo el sitio.
const LIMITE_FOTO = 700 * 1024;

// `obtenerFechaHoyISO()` se define en taskManager.js (se carga primero),
// así ambos archivos usan la misma fecha de referencia.

// El input type="date" entrega la fecha como "YYYY-MM-DD", por lo que
// comparar como texto equivale a comparar cronológicamente.
function esFechaAnteriorAHoy(fechaISO) {
  return fechaISO < obtenerFechaHoyISO();
}

// Bloquea en el calendario los días anteriores a hoy.
// Se recalcula porque la pestaña puede quedar abierta de un día para otro.
function actualizarFechaMinima() {
  campoFecha.min = obtenerFechaHoyISO();
}

// Fecha local "YYYY-MM-DD" desplazada los días indicados.
function fechaConDias(dias) {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + Number(dias));
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");
  return `${anio}-${mes}-${dia}`;
}

// --- Agregar rápido ---

function limpiarErrorRapido() {
  textoRapido.classList.remove("is-invalid");
  errorRapido.textContent = "";
}

function limpiarResultadoRapido() {
  resultadoRapido.hidden = true;
  resultadoRapido.innerHTML = "";
}

// Deja el bloque como recién cargado.
function reiniciarAgregarRapido() {
  textoRapido.value = "";
  limpiarErrorRapido();
  limpiarResultadoRapido();
}

// Muestra como "chips" lo que se detectó en la frase.
function construirChipsRapidos(resultado) {
  const chips = [];

  if (resultado.detectado.fecha) {
    chips.push(`
      <span class="chipRapido">
        <span class="chipRapidoEtiqueta">Fecha</span>
        ${escaparHtml(formatearFecha(resultado.dueDate))}
      </span>
    `);
  }

  if (resultado.detectado.prioridad) {
    chips.push(`
      <span class="chipRapido">
        <span class="chipRapidoEtiqueta">Prioridad</span>
        ${escaparHtml(resultado.priority)}
      </span>
    `);
  }

  if (resultado.detectado.categoria) {
    const colorCategoria = esColorHexadecimal(resultado.categoryColor)
      ? resultado.categoryColor
      : "#6c757d";

    chips.push(`
      <span class="chipRapido">
        <span class="chipRapidoEtiqueta">Categoría</span>
        <span class="puntoCategoria" style="background-color: ${colorCategoria}"></span>
        ${escaparHtml(resultado.categoryName)}
      </span>
    `);
  }

  if (resultado.detectado.descripcion) {
    chips.push(`
      <span class="chipRapido">
        <span class="chipRapidoEtiqueta">Descripción</span>
        ${escaparHtml(resultado.description)}
      </span>
    `);
  }

  return chips;
}

function mostrarResultadoRapido(resultado) {
  const chips = construirChipsRapidos(resultado);
  const avisos = resultado.avisos
    .map((aviso) => `<p class="avisoRapido">${escaparHtml(aviso)}</p>`)
    .join("");

  resultadoRapido.innerHTML = `
    <p class="resumenRapido">Formulario rellenado con «${escaparHtml(resultado.name)}».</p>
    ${chips.length
      ? `<div class="chipsRapido">${chips.join("")}</div>`
      : `<p class="textoAyuda">No se detectaron fecha, prioridad ni categoría.</p>`}
    ${avisos}
  `;
  resultadoRapido.hidden = false;
}

// Interpreta la frase y rellena el formulario. No guarda nada por sí solo.
function rellenarDesdeTextoRapido() {
  limpiarErrorRapido();
  const texto = textoRapido.value.trim();

  if (!texto) {
    textoRapido.classList.add("is-invalid");
    errorRapido.textContent = "Escribe una frase para rellenar el formulario.";
    limpiarResultadoRapido();
    return;
  }

  const resultado = interpretarTextoRapido(texto, {
    categorias: taskManager.categories
  });

  if (!resultado.ok) {
    textoRapido.classList.add("is-invalid");
    errorRapido.textContent = resultado.motivo;
    limpiarResultadoRapido();
    return;
  }

  campoTarea.value = resultado.name;
  campoDescripcion.value = resultado.description;
  campoFecha.value = resultado.dueDate || "";
  seleccionarPrioridad(resultado.priority || "Media");
  categoriaTarea.value = resultado.categoryId || "";

  // La foto no se toca: el texto no puede aportarla.
  limpiarErrores();
  actualizarFechaMinima();
  textoRapido.value = "";
  mostrarResultadoRapido(resultado);
  campoTarea.focus();
}

actualizarFechaMinima();

// Marca la prioridad activa en el formulario.
function seleccionarPrioridad(prioridad) {
  prioridadSeleccionada = prioridad;

  botonesPrioridad.forEach((boton) => {
    const activo = boton.textContent.trim() === prioridad;
    boton.classList.toggle("prioridadActiva", activo);
  });
}

// Pinta la lista conservando filtro, búsqueda, categoría y orden actuales.
function renderizarTareas() {
  taskManager.render({
    filtro: filtroActual,
    busqueda: textoBusqueda,
    orden: ordenTareas.value,
    categoriaId: categoriaFiltro
  });
}

// Reabre el bloque de subtareas de una tarjeta tras volver a pintar la lista.
function abrirSubtareas(tareaId) {
  const detalles = document.querySelector(
    `[data-task-id="${tareaId}"] details.subtareas`
  );

  if (detalles) {
    detalles.open = true;
  }
}

// --- Foto de la tarea ---

function limpiarErrorFoto() {
  campoFoto.classList.remove("is-invalid");
  errorFoto.textContent = "";
}

// Muestra u oculta la vista previa de la foto cargada en el formulario.
function actualizarVistaPreviaFoto() {
  if (fotoTareaActual) {
    imagenPrevia.src = fotoTareaActual;
    vistaPreviaFoto.hidden = false;
    return;
  }

  imagenPrevia.removeAttribute("src");
  vistaPreviaFoto.hidden = true;
}

// Comprime la foto y la reduce más si sigue pesando demasiado.
async function comprimirFotoTarea(archivo) {
  let dataUrl = await leerImagenComprimida(archivo, 1280, 0.72);

  if (dataUrl.length > LIMITE_FOTO) {
    dataUrl = await leerImagenComprimida(archivo, 900, 0.6);
  }

  if (dataUrl.length > LIMITE_FOTO) {
    throw new Error("La foto es demasiado grande incluso después de comprimirla. Prueba con otra imagen.");
  }

  return dataUrl;
}

// Abre la foto ampliada en un visor modal.
function abrirVisorFoto(src, alt) {
  imagenVisor.src = src;
  imagenVisor.alt = alt || "Foto de la tarea";

  if (typeof visorFoto.showModal === "function") {
    visorFoto.showModal();
  }
}

// Limpia el formulario y vuelve al modo de creación.
function salirDeEdicion() {
  idTareaEnEdicion = null;
  procesoSolicitudFoto++;
  fotoEnProceso = false;
  fotoTareaActual = null;
  newTaskForm.reset();
  campoFoto.disabled = false;
  enviarFormulario.disabled = false;
  actualizarVistaPreviaFoto();
  tituloFormulario.textContent = "Agregar Tarea";
  enviarFormulario.textContent = "Agregar tarea";
  cancelarEdicion.hidden = true;
  limpiarErrores();
  actualizarFechaMinima();
  seleccionarPrioridad("Media");
  agregarRapido.hidden = false;
  reiniciarAgregarRapido();
}

// Carga una tarea en el formulario para editarla.
function entrarEnEdicion(tarea) {
  idTareaEnEdicion = tarea.id;
  procesoSolicitudFoto++;
  fotoEnProceso = false;
  fotoTareaActual = tarea.photo || null;
  agregarRapido.hidden = true;
  reiniciarAgregarRapido();
  campoTarea.value = tarea.name;
  campoDescripcion.value = tarea.description;
  campoFecha.value = tarea.dueDate;
  categoriaTarea.value = tarea.categoryId || "";
  campoFoto.value = "";
  campoFoto.disabled = false;
  enviarFormulario.disabled = false;
  actualizarVistaPreviaFoto();
  seleccionarPrioridad(tarea.priority || "Sin prioridad");
  tituloFormulario.textContent = "Editar tarea";
  enviarFormulario.textContent = "Guardar cambios";
  cancelarEdicion.hidden = false;
  limpiarErrores();
  actualizarFechaMinima();
  document.querySelector("#agregarTarea").scrollIntoView({ behavior: "smooth", block: "start" });
  campoTarea.focus();
}

// --- Categorías ---

function limpiarErrorCategoria() {
  nombreCategoria.classList.remove("is-invalid");
  errorCategoria.textContent = "";
}

function renderizarListaCategoriasPanel() {
  if (taskManager.categories.length === 0) {
    listaCategorias.innerHTML = `<p class="textoAyuda">Aún no hay categorías.</p>`;
    return;
  }

  listaCategorias.innerHTML = taskManager.categories.map((categoria) => `
    <span class="categoriaGestion">
      <span class="puntoCategoria" style="background-color: ${categoria.color}"></span>
      <span class="nombreCategoriaGestion">${escaparHtml(categoria.name)}</span>
      <button type="button" class="categoriaEliminar" data-categoria-id="${escaparHtml(categoria.id)}"
        aria-label="Eliminar categoría ${escaparHtml(categoria.name)}">&times;</button>
    </span>
  `).join("");
}

// Rellena el selector del formulario y el filtro de la lista.
function renderizarCategorias() {
  const valorFormulario = categoriaTarea.value;
  const valorFiltro = filtroCategoria.value;

  const opcionesFormulario = [`<option value="">Sin categoría</option>`];
  const opcionesFiltro = [`<option value="">Todas las categorías</option>`];

  taskManager.categories.forEach((categoria) => {
    const etiqueta = escaparHtml(categoria.name);
    const opcion = `<option value="${escaparHtml(categoria.id)}">${etiqueta}</option>`;
    opcionesFormulario.push(opcion);
    opcionesFiltro.push(opcion);
  });

  opcionesFiltro.push(`<option value="sin">Sin categoría</option>`);

  categoriaTarea.innerHTML = opcionesFormulario.join("");
  filtroCategoria.innerHTML = opcionesFiltro.join("");

  if (valorFormulario && taskManager.getCategoryById(valorFormulario)) {
    categoriaTarea.value = valorFormulario;
  }

  if (valorFiltro === "sin" || taskManager.getCategoryById(valorFiltro)) {
    filtroCategoria.value = valorFiltro;
  }

  categoriaFiltro = filtroCategoria.value;
  renderizarListaCategoriasPanel();
}

function crearCategoria() {
  limpiarErrorCategoria();

  const nombre = nombreCategoria.value.trim();

  if (!nombre) {
    nombreCategoria.classList.add("is-invalid");
    errorCategoria.textContent = "Escribe un nombre para la categoría.";
    return;
  }

  const categoria = taskManager.addCategory(nombre, colorCategoria.value);

  if (!categoria) {
    return;
  }

  taskManager.save();
  renderizarCategorias();
  categoriaTarea.value = categoria.id;
  nombreCategoria.value = "";
  panelCategoria.hidden = true;
  botonNuevaCategoria.setAttribute("aria-expanded", "false");
}

// --- Prioridad, fecha, filtros y búsqueda ---

// Prioridad inicial del formulario.
seleccionarPrioridad("Media");

// Quita el error en cuanto el usuario corrige la fecha.
campoFecha.addEventListener("input", () => {
  campoFecha.classList.remove("is-invalid");
  errorFecha.textContent = "";
});

// Botones rápidos de fecha (Hoy, Mañana, +7 días).
botonesPresetFecha.forEach((boton) => {
  boton.addEventListener("click", () => {
    campoFecha.value = fechaConDias(boton.dataset.dias);
    campoFecha.classList.remove("is-invalid");
    errorFecha.textContent = "";
  });
});

// Agregar rápido: rellena el formulario con una frase.
botonRellenar.addEventListener("click", rellenarDesdeTextoRapido);

textoRapido.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    rellenarDesdeTextoRapido();
  }
});

textoRapido.addEventListener("input", () => {
  limpiarErrorRapido();
  limpiarResultadoRapido();
});

// Foto de la tarea: comprimir y mostrar vista previa.
campoFoto.addEventListener("change", async () => {
  const archivo = campoFoto.files[0];

  if (!archivo) {
    return;
  }

  limpiarErrorFoto();

  if (!archivo.type.startsWith("image/")) {
    campoFoto.classList.add("is-invalid");
    errorFoto.textContent = "Selecciona un archivo de imagen.";
    campoFoto.value = "";
    return;
  }

  const solicitud = ++procesoSolicitudFoto;
  fotoEnProceso = true;
  campoFoto.disabled = true;
  enviarFormulario.disabled = true;
  const textoOriginal = enviarFormulario.textContent;
  enviarFormulario.textContent = "Procesando foto...";

  try {
    const dataUrl = await comprimirFotoTarea(archivo);

    if (solicitud !== procesoSolicitudFoto) {
      return;
    }

    fotoTareaActual = dataUrl;
    actualizarVistaPreviaFoto();
  } catch (error) {
    if (solicitud === procesoSolicitudFoto) {
      campoFoto.classList.add("is-invalid");
      errorFoto.textContent = error.message;
    }
  } finally {
    if (solicitud === procesoSolicitudFoto) {
      fotoEnProceso = false;
      campoFoto.disabled = false;
      enviarFormulario.disabled = false;
      enviarFormulario.textContent = textoOriginal;
      campoFoto.value = "";
    }
  }
});

quitarFoto.addEventListener("click", () => {
  procesoSolicitudFoto++;
  fotoEnProceso = false;
  fotoTareaActual = null;
  campoFoto.value = "";
  campoFoto.disabled = false;
  enviarFormulario.disabled = false;
  limpiarErrorFoto();
  actualizarVistaPreviaFoto();
});

// Selección de prioridad
botonesPrioridad.forEach((boton) => {
  boton.addEventListener("click", () => {
    seleccionarPrioridad(boton.textContent.trim());
  });
});

// Filtros de la lista.
botonesFiltro.forEach((boton) => {
  boton.addEventListener("click", () => {
    filtroActual = boton.dataset.filtro;

    botonesFiltro.forEach((b) => {
      const activo = b === boton;
      b.classList.toggle("filtroActivo", activo);
      b.setAttribute("aria-pressed", String(activo));
    });

    renderizarTareas();
  });
});

// Búsqueda por nombre, descripción o subtarea.
buscadorTareas.addEventListener("input", () => {
  textoBusqueda = buscadorTareas.value;
  renderizarTareas();
});

// Orden de la lista.
ordenTareas.addEventListener("change", () => {
  ajustes.orden = ordenTareas.value;
  guardarAjustes();
  renderizarTareas();
});

// Filtro por categoría.
filtroCategoria.addEventListener("change", () => {
  categoriaFiltro = filtroCategoria.value;
  renderizarTareas();
});

// Cancelar la edición en curso.
cancelarEdicion.addEventListener("click", () => {
  salirDeEdicion();
});

// --- Categorías: eventos ---

botonNuevaCategoria.addEventListener("click", () => {
  const estaAbierto = !panelCategoria.hidden;
  panelCategoria.hidden = estaAbierto;
  botonNuevaCategoria.setAttribute("aria-expanded", String(!estaAbierto));

  if (!estaAbierto) {
    limpiarErrorCategoria();
    nombreCategoria.focus();
  }
});

cancelarCategoria.addEventListener("click", () => {
  panelCategoria.hidden = true;
  botonNuevaCategoria.setAttribute("aria-expanded", "false");
  nombreCategoria.value = "";
  limpiarErrorCategoria();
});

guardarCategoria.addEventListener("click", crearCategoria);

nombreCategoria.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    crearCategoria();
  }
});

nombreCategoria.addEventListener("input", limpiarErrorCategoria);

listaCategorias.addEventListener("click", (event) => {
  const boton = event.target.closest(".categoriaEliminar");

  if (!boton) {
    return;
  }

  const categoria = taskManager.getCategoryById(boton.dataset.categoriaId);

  if (!categoria) {
    return;
  }

  const confirmado = window.confirm(
    `¿Eliminar la categoría "${categoria.name}"? Las tareas que la usan quedarán sin categoría.`
  );

  if (!confirmado) {
    return;
  }

  taskManager.deleteCategory(categoria.id);
  taskManager.save();
  renderizarCategorias();
  renderizarTareas();
});

// --- Validación ---

function marcarError(campo, contenedorError, mensaje) {
  campo.classList.add("is-invalid");
  contenedorError.textContent = mensaje;
}

function limpiarErrores() {
  [campoTarea, campoDescripcion, campoFecha, campoFoto].forEach((campo) => {
    campo.classList.remove("is-invalid");
  });
  [errorTarea, errorDescripcion, errorFecha, errorFoto].forEach((error) => {
    error.textContent = "";
  });
}

// --- Acciones sobre las tarjetas ---

listaTarjetas.addEventListener("click", (event) => {
  // ver la foto ampliada
  const botonFoto = event.target.closest(".fotoTareaBoton");

  if (botonFoto) {
    const imagen = botonFoto.querySelector("img");

    if (imagen) {
      abrirVisorFoto(imagen.src, imagen.alt);
    }

    return;
  }

  // cargar la tarea en el formulario para editarla
  const botonEditar = event.target.closest(".edit-button");

  if (botonEditar) {
    const parentTask = botonEditar.closest("[data-task-id]");

    if (!parentTask) {
      return;
    }

    const tarea = taskManager.getTaskById(Number(parentTask.dataset.taskId));

    if (tarea) {
      entrarEnEdicion(tarea);
    }

    return;
  }

  // fijar / soltar la tarea
  const botonFijar = event.target.closest(".pin-button");

  if (botonFijar) {
    const parentTask = botonFijar.closest("[data-task-id]");

    if (!parentTask) {
      return;
    }

    taskManager.togglePin(Number(parentTask.dataset.taskId));
    taskManager.save();
    renderizarTareas();
    return;
  }

  // marcar / desmarcar como completada
  const botonToggle = event.target.closest(".toggle-button");

  if (botonToggle) {
    const parentTask = botonToggle.closest("[data-task-id]");

    if (!parentTask) {
      return;
    }

    const tarea = taskManager.getTaskById(Number(parentTask.dataset.taskId));

    if (!tarea) {
      return;
    }

    tarea.status = tarea.status === "COMPLETADA" ? "PORHACER" : "COMPLETADA";

    taskManager.save();
    renderizarTareas();
    return;
  }

  // eliminar una subtarea
  const botonBorrarSubtarea = event.target.closest(".subtareaBorrar");

  if (botonBorrarSubtarea) {
    const parentTask = botonBorrarSubtarea.closest("[data-task-id]");

    if (!parentTask) {
      return;
    }

    const tareaId = Number(parentTask.dataset.taskId);
    taskManager.deleteSubtask(tareaId, botonBorrarSubtarea.dataset.subtaskId);
    taskManager.save();
    renderizarTareas();
    abrirSubtareas(tareaId);
    return;
  }

  // eliminar la tarea seleccionada
  const botonEliminar = event.target.closest(".delete-button");

  if (botonEliminar) {
    const parentTask = botonEliminar.closest("[data-task-id]");

    if (!parentTask) {
      return;
    }

    const taskId = Number(parentTask.dataset.taskId);
    const tarea = taskManager.getTaskById(taskId);

    if (!tarea) {
      return;
    }

    const confirmado = window.confirm(
      `¿Eliminar la tarea "${tarea.name}"? Esta acción no se puede deshacer.`
    );

    if (!confirmado) {
      return;
    }

    taskManager.deleteTask(taskId);

    // Si se estaba editando esa tarea, se abandona la edición.
    if (idTareaEnEdicion === taskId) {
      salirDeEdicion();
    }

    taskManager.save();
    renderizarTareas();
  }
});

// Visor de fotos: cerrar con el botón, con Escape o haciendo clic fuera.
cerrarVisorFoto.addEventListener("click", () => {
  visorFoto.close();
});

visorFoto.addEventListener("click", (event) => {
  if (event.target === visorFoto) {
    visorFoto.close();
  }
});

// Marcar / desmarcar subtareas.
listaTarjetas.addEventListener("change", (event) => {
  const check = event.target.closest(".subtask-check");

  if (!check) {
    return;
  }

  const parentTask = check.closest("[data-task-id]");

  if (!parentTask) {
    return;
  }

  const tareaId = Number(parentTask.dataset.taskId);
  taskManager.toggleSubtask(tareaId, check.dataset.subtaskId);
  taskManager.save();
  renderizarTareas();
  abrirSubtareas(tareaId);
});

// Agregar una subtarea desde el formulario de la tarjeta.
listaTarjetas.addEventListener("submit", (event) => {
  const formulario = event.target.closest(".subtask-form");

  if (!formulario) {
    return;
  }

  event.preventDefault();

  const parentTask = formulario.closest("[data-task-id]");

  if (!parentTask) {
    return;
  }

  const tareaId = Number(parentTask.dataset.taskId);
  const entrada = formulario.querySelector("input");

  if (!entrada || !entrada.value.trim()) {
    return;
  }

  taskManager.addSubtask(tareaId, entrada.value);
  taskManager.save();
  renderizarTareas();
  abrirSubtareas(tareaId);
});

// --- Formulario principal ---

newTaskForm.addEventListener("submit", (event) => {
  event.preventDefault();

  limpiarErrores();
  actualizarFechaMinima();

  if (fotoEnProceso) {
    errorFoto.textContent = "Espera a que termine de procesarse la foto.";
    return;
  }

  const name = campoTarea.value.trim();
  const description = campoDescripcion.value.trim();
  const dueDate = campoFecha.value;
  const categoryId = categoriaTarea.value || null;

  const tareaEnEdicion = idTareaEnEdicion !== null
    ? taskManager.getTaskById(idTareaEnEdicion)
    : null;
  const fechaOriginal = tareaEnEdicion ? tareaEnEdicion.dueDate : null;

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
  } else if (esFechaAnteriorAHoy(dueDate) && dueDate !== fechaOriginal) {
    // Al editar una tarea vencida se permite conservar su fecha original.
    marcarError(campoFecha, errorFecha, "La fecha de entrega no puede ser anterior a hoy.");
    esValido = false;
  }

  // Solo se guarda la tarea si la validación fue exitosa.
  if (!esValido) {
    return;
  }

  if (idTareaEnEdicion !== null) {
    taskManager.updateTask(idTareaEnEdicion, {
      name,
      description,
      dueDate,
      priority: prioridadSeleccionada || "Media",
      categoryId,
      photo: fotoTareaActual
    });
  } else {
    taskManager.addTask(
      name,
      description,
      dueDate,
      prioridadSeleccionada || "Media",
      categoryId,
      fotoTareaActual
    );
  }

  taskManager.save();
  renderizarTareas();
  salirDeEdicion();
});

// --- Ajustes de apariencia ---

const CLAVE_AJUSTES = `${CLAVE_PREFIJO}.settings.v${VERSION_ESQUEMA}`;
const AJUSTES_POR_DEFECTO = {
  acento: "#0d6efd",
  densidad: "comoda",
  orden: "creacion",
  opacidadFondo: 0.55
};

const COLORES_ACENTO = [
  { nombre: "Azul", valor: "#0d6efd" },
  { nombre: "Turquesa", valor: "#0f766e" },
  { nombre: "Verde", valor: "#198754" },
  { nombre: "Naranja", valor: "#fd7e14" },
  { nombre: "Rojo", valor: "#dc3545" },
  { nombre: "Morado", valor: "#6f42c1" }
];

let ajustes = { ...AJUSTES_POR_DEFECTO };

function guardarAjustes() {
  escribirEnStorage(CLAVE_AJUSTES, JSON.stringify(ajustes));
}

function cargarAjustes() {
  const guardados = leerJsonDeStorage(CLAVE_AJUSTES);

  if (!guardados || typeof guardados !== "object") {
    return;
  }

  if (esColorHexadecimal(guardados.acento)) {
    ajustes.acento = guardados.acento;
  }

  if (guardados.densidad === "comoda" || guardados.densidad === "compacta") {
    ajustes.densidad = guardados.densidad;
  }

  if (["creacion", "fecha", "prioridad", "nombre", "estado"].includes(guardados.orden)) {
    ajustes.orden = guardados.orden;
  }

  if (Number.isFinite(guardados.opacidadFondo)) {
    ajustes.opacidadFondo = Math.min(0.9, Math.max(0.1, guardados.opacidadFondo));
  }
}

function renderizarColoresAcento() {
  coloresAcento.innerHTML = COLORES_ACENTO.map((color) => `
    <button type="button" class="colorAcentoSwatch" data-color="${color.valor}"
      style="background-color: ${color.valor}"
      title="${color.nombre}" aria-label="Color ${color.nombre}"
      aria-pressed="false"></button>
  `).join("");
}

function actualizarColoresAcento() {
  coloresAcento.querySelectorAll(".colorAcentoSwatch").forEach((boton) => {
    const activo = boton.dataset.color.toLowerCase() === ajustes.acento.toLowerCase();
    boton.classList.toggle("activo", activo);
    boton.setAttribute("aria-pressed", String(activo));
  });
}

function aplicarAjustes() {
  document.documentElement.dataset.densidad = ajustes.densidad;
  document.documentElement.style.setProperty("--acento", ajustes.acento);

  colorAcento.value = ajustes.acento;
  densidadSelect.value = ajustes.densidad;
  opacidadFondo.value = String(ajustes.opacidadFondo);
  ordenTareas.value = ajustes.orden;

  actualizarColoresAcento();
}

colorAcento.addEventListener("input", () => {
  ajustes.acento = colorAcento.value;
  guardarAjustes();
  aplicarAjustes();
});

coloresAcento.addEventListener("click", (event) => {
  const boton = event.target.closest(".colorAcentoSwatch");

  if (!boton) {
    return;
  }

  ajustes.acento = boton.dataset.color;
  guardarAjustes();
  aplicarAjustes();
});

densidadSelect.addEventListener("change", () => {
  ajustes.densidad = densidadSelect.value;
  guardarAjustes();
  aplicarAjustes();
});

opacidadFondo.addEventListener("input", () => {
  ajustes.opacidadFondo = Number(opacidadFondo.value);

  if (fondoActual && fondoActual.type === "image") {
    aplicarFondo({ ...fondoActual, opacidad: ajustes.opacidadFondo });
  }
});

// La imagen se guarda al soltar el control, no en cada paso del deslizador.
opacidadFondo.addEventListener("change", () => {
  guardarAjustes();

  if (fondoActual && fondoActual.type === "image") {
    guardarFondo(fondoActual);
  }
});

// --- Fondo personalizado ---

const CLAVE_FONDO = `${CLAVE_PREFIJO}.background.v${VERSION_ESQUEMA}`;
const CLAVE_FONDO_ANTERIOR = "background";
const FONDO_POR_DEFECTO = "#212529";

const FONDOS_PREDEFINIDOS = [
  { id: "oceano", nombre: "Océano", value: "linear-gradient(135deg, #0f2027, #203a43, #2c5364)" },
  { id: "bosque", nombre: "Bosque", value: "linear-gradient(135deg, #134e5e, #71b280)" },
  { id: "atardecer", nombre: "Atardecer", value: "linear-gradient(135deg, #ff7e5f, #feb47b)" },
  { id: "lavanda", nombre: "Lavanda", value: "linear-gradient(135deg, #654ea3, #eaafc8)" },
  { id: "noche", nombre: "Noche", value: "linear-gradient(135deg, #0f0c29, #302b63, #24243e)" },
  { id: "cielo", nombre: "Cielo", value: "linear-gradient(135deg, #56ccf2, #2f80ed)" }
];

let fondoActual = null;

const botonFondo = document.querySelector("#botonFondo");
const panelFondo = document.querySelector("#panelFondo");
const colorFondo = document.querySelector("#colorFondo");
const imagenFondo = document.querySelector("#imagenFondo");
const quitarFondo = document.querySelector("#quitarFondo");

function renderizarGaleriaFondos() {
  galeriaFondos.innerHTML = FONDOS_PREDEFINIDOS.map((fondo) => `
    <button type="button" class="fondoSwatch" data-fondo-id="${fondo.id}"
      style="background-image: ${fondo.value}"
      title="${fondo.nombre}" aria-label="Fondo ${fondo.nombre}"></button>
  `).join("");
}

// Aplica el fondo recibido al body.
function aplicarFondo(fondo) {
  fondoActual = fondo;

  // Marca el fondo predefinido que está activo.
  document.querySelectorAll(".fondoSwatch").forEach((boton) => {
    const preset = FONDOS_PREDEFINIDOS.find((item) => item.id === boton.dataset.fondoId);
    const activo = Boolean(
      fondo &&
      fondo.type === "gradiente" &&
      preset &&
      preset.value === fondo.value
    );

    boton.classList.toggle("fondoSwatchActivo", activo);
    boton.setAttribute("aria-pressed", String(activo));
  });

  if (!fondo || fondo.type === "color") {
    document.body.style.backgroundImage = "none";
    document.body.style.backgroundColor = fondo ? fondo.value : "";
    document.body.classList.remove("fondoImagen");
    colorFondo.value = fondo ? fondo.value : FONDO_POR_DEFECTO;
    return;
  }

  if (fondo.type === "gradiente") {
    document.body.style.backgroundColor = FONDO_POR_DEFECTO;
    document.body.style.backgroundImage = fondo.value;
    document.body.classList.add("fondoImagen");
    return;
  }

  // Oscurece un poco la imagen para que los textos claros sigan legibles.
  const opacidad = Number.isFinite(fondo.opacidad)
    ? fondo.opacidad
    : ajustes.opacidadFondo;

  document.body.style.backgroundColor = FONDO_POR_DEFECTO;
  document.body.style.backgroundImage =
    `linear-gradient(rgba(17, 20, 24, ${opacidad}), rgba(17, 20, 24, ${opacidad})), url("${fondo.value}")`;
  document.body.classList.add("fondoImagen");
}

// Guarda la elección. Si la imagen no cabe en localStorage, avisa.
function guardarFondo(fondo) {
  const guardado = escribirEnStorage(CLAVE_FONDO, JSON.stringify(fondo));

  if (!guardado) {
    alert("La imagen es demasiado grande para guardarse. Prueba con una más pequeña.");
  }

  return guardado;
}

// Comprueba que el fondo guardado tenga la forma esperada.
function esFondoValido(fondo) {
  return Boolean(
    fondo &&
    typeof fondo === "object" &&
    (fondo.type === "color" || fondo.type === "image" || fondo.type === "gradiente") &&
    typeof fondo.value === "string"
  );
}

// Recupera el fondo guardado al cargar la página.
// Migra la clave antigua sin prefijo solo si el contenido es válido.
function cargarFondo() {
  let guardado = leerDeStorage(CLAVE_FONDO);

  if (!guardado) {
    const fondoAnterior = leerJsonDeStorage(CLAVE_FONDO_ANTERIOR);

    if (esFondoValido(fondoAnterior)) {
      guardado = JSON.stringify(fondoAnterior);
      escribirEnStorage(CLAVE_FONDO, guardado);
      borrarDeStorage(CLAVE_FONDO_ANTERIOR);
    }
  }

  if (!guardado) {
    return;
  }

  try {
    const fondo = JSON.parse(guardado);

    if (!esFondoValido(fondo)) {
      borrarDeStorage(CLAVE_FONDO);
      return;
    }

    aplicarFondo(fondo);
  } catch (error) {
    borrarDeStorage(CLAVE_FONDO);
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

galeriaFondos.addEventListener("click", (event) => {
  const boton = event.target.closest(".fondoSwatch");

  if (!boton) {
    return;
  }

  const preset = FONDOS_PREDEFINIDOS.find((fondo) => fondo.id === boton.dataset.fondoId);

  if (!preset) {
    return;
  }

  const fondo = { type: "gradiente", value: preset.value };

  if (guardarFondo(fondo)) {
    aplicarFondo(fondo);
  }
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
    const fondo = { type: "image", value: dataUrl, opacidad: ajustes.opacidadFondo };

    if (guardarFondo(fondo)) {
      aplicarFondo(fondo);
    }
  } catch (error) {
    alert(error.message);
  }
});

quitarFondo.addEventListener("click", () => {
  borrarDeStorage(CLAVE_FONDO);
  borrarDeStorage(CLAVE_FONDO_ANTERIOR);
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

// --- Sincronización entre pestañas ---

window.addEventListener("storage", (event) => {
  // La apariencia y el fondo también se comparten entre pestañas.
  if (event.key === CLAVE_AJUSTES) {
    cargarAjustes();
    aplicarAjustes();
    return;
  }

  if (event.key === CLAVE_FONDO) {
    cargarFondo();
    return;
  }

  const clavesDeTareas = [CLAVE_TAREAS, CLAVE_CURRENT_ID, CLAVE_CATEGORIAS];

  if (event.key !== null && !clavesDeTareas.includes(event.key)) {
    return;
  }

  taskManager.load();

  // Si la tarea en edición ya no existe (la borró otra pestaña), se sale.
  if (idTareaEnEdicion !== null && !taskManager.getTaskById(idTareaEnEdicion)) {
    salirDeEdicion();
  }

  renderizarCategorias();
  renderizarTareas();
});

// --- Arranque ---

cargarAjustes();
renderizarColoresAcento();
aplicarAjustes();
renderizarCategorias();
renderizarGaleriaFondos();
seleccionarPrioridad("Media");
cargarFondo();
renderizarTareas();

// Si la pestaña estuvo abierta de un día para otro, recalcula los estados
// al volver a ella: una tarea pendiente puede haber pasado a "Vencida".
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    actualizarFechaMinima();
    renderizarTareas();
  }
});
