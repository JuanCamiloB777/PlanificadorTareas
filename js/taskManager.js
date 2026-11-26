// Claves de localStorage donde se guarda el estado del planificador.
const CLAVE_TAREAS = "tasks";
const CLAVE_CURRENT_ID = "currentId";

// Evita que el texto escrito por el usuario rompa el HTML de la tarjeta.
function escaparHtml(texto) {
    return String(texto ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

class TaskManager {
    constructor(currentId = 0) {
        this.tasks = [];
        this.currentId = currentId;
        this.load();
    }

    // Tarea 5: registra una nueva tarea y devuelve el objeto creado.
    // El estado inicial siempre es PORHACER (regla de la actividad).
    addTask(name, description, dueDate, status, priority = "Sin prioridad") {
        this.currentId++;

        const nuevaTarea = {
            id: this.currentId,
            name: name,
            description: description,
            dueDate: dueDate,
            status: "PORHACER",
            priority: priority
        };

        this.tasks.push(nuevaTarea);
        return nuevaTarea;
    }

    // Tarea 6: elimina la tarea cuyo id coincide con taskId.
    deleteTask(taskId) {
        const newTasks = [];

        for (let task of this.tasks) {
            if (task.id !== taskId) {
                newTasks.push(task);
            }
        }

        this.tasks = newTasks;
    }

    // Tarea 6: guarda las tareas y el contador en localStorage.
    save() {
        localStorage.setItem(CLAVE_TAREAS, JSON.stringify(this.tasks));
        localStorage.setItem(CLAVE_CURRENT_ID, String(this.currentId));
    }

    // Recupera el estado guardado al recargar la página.
    load() {
        const tareasGuardadas = localStorage.getItem(CLAVE_TAREAS);
        const idGuardado = localStorage.getItem(CLAVE_CURRENT_ID);

        if (tareasGuardadas) {
            this.tasks = JSON.parse(tareasGuardadas);
        }

        if (idGuardado !== null) {
            this.currentId = Number(idGuardado);
        }
    }

    // Devuelve el HTML de una tarjeta de tarea.
    createTaskHtml(task) {
        const completada = task.status === "COMPLETADA";
        const estado = completada ? "Completada" : "Pendiente";
        const textoBoton = completada ? "Marcar pendiente" : "Marcar completada";
        const fecha = task.dueDate
            ? `Fecha de entrega: ${escaparHtml(task.dueDate)}`
            : "";

        return `
            <div class="card mb-3${completada ? " tareaCompletada" : ""}" data-task-id="${task.id}">
                <div class="card-header d-flex justify-content-between align-items-center">
                    <span>${escaparHtml(task.priority || "Sin prioridad")}</span>
                    <span class="estadoTarea">${estado}</span>
                </div>
                <div class="card-body">
                    <h4 class="card-title">${escaparHtml(task.name)}</h4>
                    <p class="card-text">${escaparHtml(task.description)}</p>
                    <p class="card-text">${fecha}</p>
                    <div class="card-actions">
                        <button type="button" class="estiloBotton toggle-button">${textoBoton}</button>
                        <button type="button" class="delete-button btn btn-danger">Eliminar</button>
                    </div>
                </div>
            </div>
        `;
    }

    // Tarea 6: vuelve a pintar la lista con la información actualizada.
    render() {
        const lista = document.querySelector("#listaTarjetas");

        if (this.tasks.length === 0) {
            lista.innerHTML = '<p class="text-center">No hay tareas registradas.</p>';
            return;
        }

        let html = "";

        for (const task of this.tasks) {
            html += this.createTaskHtml(task);
        }

        lista.innerHTML = html;
    }
}
