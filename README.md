# Planificador de Tareas

Aplicación web para organizar tareas: permite crearlas con nombre, descripción, prioridad y fecha de entrega, marcarlas como completadas, eliminarlas y conservar todo en el navegador mediante `localStorage`.

## Demo

https://juancamilob777.github.io/PlanificadorTareas/

## Diseño

https://www.figma.com/design/eRuqXODzDC9JhrDVMRxZI2/PlanificadorTareas?node-id=0-1&t=HCephv7PRa0e3cBb-1

## Funcionalidades

- Crear tareas desde el formulario con validación de campos.
- **Agregar rápido**: escribe una frase como `Pagar la luz mañana prioridad alta #Casa` y el formulario se rellena con el nombre, la fecha, la prioridad, la categoría y la descripción. No guarda nada hasta pulsar **Agregar tarea**.
- Editar el nombre, la descripción, la prioridad, la categoría y la fecha de una tarea existente.
- Asignar prioridad (Baja, Media, Alta), con **Media** como valor por defecto.
- Organizar con **categorías de color**: crearlas, asignarlas, filtrar por ellas y eliminarlas.
- Añadir **subtareas** con casilla y barra de progreso dentro de cada tarjeta.
- Adjuntar **una foto por tarea** desde el formulario, verla en la tarjeta y ampliarla al hacer clic. La imagen se comprime antes de guardarse.
- **Fijar** tareas para que se queden arriba en la lista.
- **Ordenar** por creación, fecha de entrega, prioridad, nombre o estado.
- Filtrar por Todas, Pendientes, Vencidas o Completadas, con contadores, y buscar por nombre, descripción o subtarea.
- Ver la fecha en formato legible (`20 dic 2026`) y una etiqueta relativa (**Vence hoy**, **Venció ayer**, **Vence en 3 días**).
- Elegir la fecha con atajos: **Hoy**, **Mañana** y **+7 días**.
- Marcar y desmarcar una tarea como completada (color, borde, tachado e indicador de estado).
- Eliminar tareas con confirmación; si se edita una tarea vencida sin cambiar su fecha, se permite guardar.
- **Color de botones y detalles** (6 colores predefinidos o uno personalizado) y **espaciado amplio o compacto**. La página usa siempre el tema oscuro.
- Cambiar el fondo con colores, **fondos predefinidos**, una imagen propia y control de opacidad.
- **Sincronización entre pestañas**: los cambios de tareas, categorías, apariencia y fondo se reflejan sin recargar.
- Persistencia en `localStorage` con claves prefijadas y versionadas (`planificador.*.v1`), que migran los datos antiguos automáticamente.
- Identificadores consecutivos por tarea mediante `currentId`.

## Tecnologías

- HTML5
- CSS3 (variables de color, `data-*` para el espaciado)
- Bootstrap 5.3.3
- JavaScript (clases, objetos, arrays, eventos y `localStorage`)

## Estructura del proyecto

```
Planificador-Tareas/
├── css/
│   └── styles.css
├── js/
│   ├── index.js        # Formulario, filtros, categorías, apariencia y eventos
│   └── taskManager.js  # Clase TaskManager, utilidades y parser de "Agregar rápido"
├── index.html
└── README.md
```

`js/taskManager.js` se carga antes que `js/index.js`, porque `index.js` utiliza la clase `TaskManager`.

## Cómo ejecutarlo

1. Clona el repositorio.
2. Abre `index.html` en el navegador (o publica el proyecto con GitHub Pages).

No requiere instalación ni dependencias locales: Bootstrap se carga desde CDN.

## Agregar rápido

Escribe una frase en **Agregar rápido** y pulsa **Rellenar** (o Enter): el formulario se completa para que lo revises antes de guardar. Todo se interpreta con reglas locales, sin IA y sin enviar datos a ningún servicio.

| Elemento | Ejemplos |
| --- | --- |
| Fecha | `hoy`, `mañana`, `pasado mañana`, `en 3 días`, `en 2 semanas`, `+7 días`, `el viernes`, `próximo lunes`, `15/12`, `15/12/2027`, `15 de diciembre`, `15 de dic. de 2027`, `2026-12-15` |
| Prioridad | `prioridad alta`, `prioridad media`, `prioridad baja`, `urgente`, `!alta`, `!!` |
| Categoría | `#Casa` (debe existir; no se crean categorías automáticamente) |
| Descripción | Después de `:` , `\|` o ` - ` (lo que sigue se toma literal) |
| Hora | Se elimina del nombre con un aviso: las tareas solo guardan fecha |

Ejemplo: `Pagar la luz mañana prioridad alta #Casa : revisar la factura`.

Si una fecha no existe, o la categoría no está creada, se avisa y el campo correspondiente queda sin rellenar. El bloque se oculta mientras editas una tarea.

## Clase TaskManager

| Método | Descripción |
| --- | --- |
| `addTask(name, description, dueDate, priority, categoryId, photo)` | Crea la tarea, calcula el siguiente id y la agrega a `this.tasks`. |
| `deleteTask(taskId)` | Elimina la tarea cuyo `id` coincide con `taskId`. |
| `getTaskById(taskId)` | Devuelve la tarea con ese `id`, o `undefined` si no existe. |
| `updateTask(taskId, datos)` | Actualiza nombre, descripción, fecha, prioridad, categoría y foto. |
| `togglePin(taskId)` | Fija o suelta una tarea; las fijadas se ordenan primero. |
| `addCategory(name, color)` | Crea una categoría (o devuelve la existente si el nombre se repite). |
| `getCategoryById(categoryId)` | Devuelve la categoría con ese `id`, o `undefined`. |
| `deleteCategory(categoryId)` | Elimina la categoría y deja sus tareas sin categoría. |
| `addSubtask(taskId, texto)` | Agrega una subtarea a una tarea. |
| `toggleSubtask(taskId, subtaskId)` | Marca o desmarca una subtarea como completada. |
| `deleteSubtask(taskId, subtaskId)` | Elimina una subtarea. |
| `getTasksFiltradas(filtro, busqueda, opciones)` | Devuelve las tareas según estado, búsqueda, categoría y orden (`orden`, `categoriaId`). |
| `save()` | Guarda tareas, `currentId` y categorías en `localStorage`. |
| `load()` | Recupera el estado guardado, tolera datos corruptos, completa campos nuevos y migra las claves antiguas. |
| `createTaskHtml(task)` | Devuelve el HTML de la tarjeta de una tarea. |
| `render({ filtro, busqueda, orden, categoriaId })` | Pinta la lista y actualiza los contadores. |

Además, `interpretarTextoRapido(texto, { categorias, hoyISO })` interpreta una frase de **Agregar rápido** y devuelve el nombre, la descripción, la fecha, la prioridad y la categoría detectados, junto con los avisos. Es una función independiente de la clase, para poder probarla sin navegador.

## Claves de almacenamiento

| Clave | Contenido |
| --- | --- |
| `planificador.tasks.v1` | Array de tareas. |
| `planificador.currentId.v1` | Último id numérico usado. |
| `planificador.categories.v1` | Array de categorías (`id`, `name`, `color`). |
| `planificador.settings.v1` | Acento, espaciado, orden y opacidad del fondo. |
| `planificador.background.v1` | Fondo elegido (color, degradado o imagen). |

Las tareas guardadas completan con valores por defecto los campos que no existían en versiones anteriores: `categoryId`, `pinned`, `subtasks` y `photo`.

La foto se guarda dentro de la tarea como data URL comprimida (~700 KB como máximo). `localStorage` suele permitir unos 5 MB por sitio, así que conviene usar una sola foto por tarea y evitar imágenes muy pesadas; si el espacio se llena, la aplicación lo avisa al guardar.
