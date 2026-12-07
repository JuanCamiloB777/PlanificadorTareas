# Planificador de Tareas

Aplicación web para organizar tareas: permite crearlas con nombre, descripción, prioridad y fecha de entrega, marcarlas como completadas, eliminarlas y conservar todo en el navegador mediante `localStorage`.

## Demo

https://juancamilob777.github.io/PlanificadorTareas/

## Diseño

https://www.figma.com/design/eRuqXODzDC9JhrDVMRxZI2/PlanificadorTareas?node-id=0-1&t=HCephv7PRa0e3cBb-1

## Funcionalidades

- Crear tareas desde el formulario con validación de campos.
- Asignar prioridad (Baja, Media, Alta).
- Marcar y desmarcar una tarea como completada (cambio de color, borde, tachado e indicador de estado).
- Eliminar tareas con el botón **Eliminar** de cada tarjeta.
- Persistencia en `localStorage`: las tareas y los cambios se mantienen al recargar.
- Cambiar el fondo de la aplicación por un color o una imagen (también se guarda en `localStorage`).
- Identificadores consecutivos por tarea mediante `currentId`.

## Tecnologías

- HTML5
- CSS3
- Bootstrap 5.3.3
- JavaScript (clases, objetos, arrays, eventos y `localStorage`)

## Estructura del proyecto

```
Planificador-Tareas/
├── css/
│   └── styles.css
├── js/
│   ├── index.js        # Formulario, validación y eventos de la lista
│   └── taskManager.js  # Clase TaskManager (addTask, deleteTask, save, load, render)
├── index.html
└── README.md
```

`js/taskManager.js` se carga antes que `js/index.js`, porque `index.js` utiliza la clase `TaskManager`.

## Cómo ejecutarlo

1. Clona el repositorio.
2. Abre `index.html` en el navegador (o publica el proyecto con GitHub Pages).

No requiere instalación ni dependencias locales: Bootstrap se carga desde CDN.

## Clase TaskManager

| Método | Descripción |
| --- | --- |
| `addTask(name, description, dueDate, status, priority)` | Crea la tarea, incrementa `currentId` y la agrega a `this.tasks`. |
| `deleteTask(taskId)` | Elimina la tarea cuyo `id` coincide con `taskId`. |
| `save()` | Guarda `tasks` y `currentId` en `localStorage`. |
| `load()` | Recupera el estado guardado al iniciar la aplicación. |
| `createTaskHtml(task)` | Devuelve el HTML de la tarjeta de una tarea. |
| `render()` | Pinta la lista completa en `#listaTarjetas`. |
