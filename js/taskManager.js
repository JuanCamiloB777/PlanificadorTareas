// Tarea 4 - Parte 1 / Tarea 5
// Clase encargada de gestionar las tareas de la aplicación.
class TaskManager {
    constructor(currentId = 0) {
        this.tasks = [];
        this.currentId = currentId;
    }

    // Registra una nueva tarea y devuelve el objeto creado.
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
}
