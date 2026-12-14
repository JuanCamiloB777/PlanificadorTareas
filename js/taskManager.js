// Prefijo y versión de las claves de localStorage.
// El prefijo evita choques con otros proyectos del mismo origen
// (por ejemplo, otros repositorios publicados en GitHub Pages).
const CLAVE_PREFIJO = "planificador";
const VERSION_ESQUEMA = 1;

const CLAVE_TAREAS = `${CLAVE_PREFIJO}.tasks.v${VERSION_ESQUEMA}`;
const CLAVE_CURRENT_ID = `${CLAVE_PREFIJO}.currentId.v${VERSION_ESQUEMA}`;
const CLAVE_CATEGORIAS = `${CLAVE_PREFIJO}.categories.v${VERSION_ESQUEMA}`;

// Clave antigua sin prefijo: solo se usa para migrar datos existentes.
const CLAVE_TAREAS_ANTERIOR = "tasks";

// Acceso seguro a localStorage: puede fallar en modo privado o sin cuota.
function leerDeStorage(clave) {
    try {
        return localStorage.getItem(clave);
    } catch (error) {
        return null;
    }
}

function escribirEnStorage(clave, valor) {
    try {
        localStorage.setItem(clave, valor);
        return true;
    } catch (error) {
        return false;
    }
}

function borrarDeStorage(clave) {
    try {
        localStorage.removeItem(clave);
    } catch (error) {
        // Sin acceso a localStorage: no hay nada que borrar.
    }
}

function leerJsonDeStorage(clave) {
    const valor = leerDeStorage(clave);

    if (!valor) {
        return null;
    }

    try {
        return JSON.parse(valor);
    } catch (error) {
        return null;
    }
}

// Una tarea válida debe tener id numérico, nombre y estado.
function esTareaValida(tarea) {
    return Boolean(
        tarea &&
        typeof tarea === "object" &&
        Number.isFinite(Number(tarea.id)) &&
        typeof tarea.name === "string" &&
        typeof tarea.status === "string"
    );
}

// Una categoría válida necesita id y nombre.
function esCategoriaValida(categoria) {
    return Boolean(
        categoria &&
        typeof categoria === "object" &&
        typeof categoria.id === "string" &&
        typeof categoria.name === "string"
    );
}

// Comprueba que un color sea un hex de 6 dígitos (#rrggbb).
function esColorHexadecimal(color) {
    return /^#[0-9a-fA-F]{6}$/.test(String(color ?? ""));
}

// Devuelve un color de texto legible sobre el color de fondo recibido.
function colorTextoSobre(color) {
    if (!esColorHexadecimal(color)) {
        return "#212529";
    }

    const hex = color.slice(1);
    const rojo = parseInt(hex.slice(0, 2), 16);
    const verde = parseInt(hex.slice(2, 4), 16);
    const azul = parseInt(hex.slice(4, 6), 16);
    const luminancia = 0.299 * rojo + 0.587 * verde + 0.114 * azul;

    return luminancia > 160 ? "#212529" : "#ffffff";
}

// Genera un id único para categorías y subtareas.
function generarId() {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
        return crypto.randomUUID();
    }

    return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

// Normaliza una subtarea guardada.
function normalizarSubtarea(subtarea, indice, tareaId) {
    if (!subtarea || typeof subtarea !== "object" || typeof subtarea.text !== "string") {
        return null;
    }

    return {
        id: String(subtarea.id ?? `sub-${tareaId}-${indice}`),
        text: subtarea.text,
        completed: Boolean(subtarea.completed)
    };
}

// Normaliza una foto guardada: solo se aceptan data URLs de imagen.
function normalizarFoto(foto) {
    return typeof foto === "string" && /^data:image\//.test(foto)
        ? foto
        : null;
}

// Completa los campos nuevos en tareas guardadas con versiones anteriores.
function normalizarTarea(tarea) {
    const subtareas = Array.isArray(tarea.subtasks)
        ? tarea.subtasks
            .map((subtarea, indice) => normalizarSubtarea(subtarea, indice, tarea.id))
            .filter(Boolean)
        : [];

    return {
        ...tarea,
        categoryId: typeof tarea.categoryId === "string" ? tarea.categoryId : null,
        pinned: Boolean(tarea.pinned),
        subtasks: subtareas,
        photo: normalizarFoto(tarea.photo)
    };
}

// Diferencia en días entre una fecha "YYYY-MM-DD" y hoy (hora local).
function diferenciaEnDias(fechaISO) {
    const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(fechaISO ?? ""));

    if (!partes) {
        return null;
    }

    const fecha = new Date(Number(partes[1]), Number(partes[2]) - 1, Number(partes[3]));
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    return Math.round((fecha - hoy) / 86400000);
}

// Texto relativo de vencimiento: "Vence hoy", "Venció hace 2 días"...
function etiquetaVencimiento(fechaISO) {
    const dias = diferenciaEnDias(fechaISO);

    if (dias === null) {
        return "";
    }

    if (dias === 0) {
        return "Vence hoy";
    }

    if (dias === 1) {
        return "Vence mañana";
    }

    if (dias === -1) {
        return "Venció ayer";
    }

    if (dias > 1) {
        return `Vence en ${dias} días`;
    }

    return `Venció hace ${Math.abs(dias)} días`;
}

// Clase visual para la etiqueta de vencimiento.
// Las tareas completadas no se resaltan en rojo.
function claseVencimiento(fechaISO, completada = false) {
    const dias = diferenciaEnDias(fechaISO);

    if (dias === null || completada) {
        return "";
    }

    if (dias < 0) {
        return " vencimientoVencido";
    }

    if (dias <= 1) {
        return " vencimientoProximo";
    }

    return "";
}

const PESO_PRIORIDAD = { Alta: 0, Media: 1, Baja: 2, "Sin prioridad": 3 };

// Ordena dejando siempre las tareas fijadas arriba.
function compararTareas(a, b, orden) {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) {
        return a.pinned ? -1 : 1;
    }

    switch (orden) {
        case "fecha": {
            if (!a.dueDate && !b.dueDate) {
                break;
            }

            if (!a.dueDate) {
                return 1;
            }

            if (!b.dueDate) {
                return -1;
            }

            const porFecha = a.dueDate.localeCompare(b.dueDate);

            if (porFecha !== 0) {
                return porFecha;
            }

            break;
        }
        case "prioridad": {
            const porPrioridad =
                (PESO_PRIORIDAD[a.priority] ?? 3) - (PESO_PRIORIDAD[b.priority] ?? 3);

            if (porPrioridad !== 0) {
                return porPrioridad;
            }

            break;
        }
        case "nombre": {
            const porNombre = a.name.localeCompare(b.name, "es", { sensitivity: "base" });

            if (porNombre !== 0) {
                return porNombre;
            }

            break;
        }
        case "estado": {
            const porEstado =
                (a.status === "COMPLETADA" ? 1 : 0) - (b.status === "COMPLETADA" ? 1 : 0);

            if (porEstado !== 0) {
                return porEstado;
            }

            break;
        }
        case "creacion":
        default:
            return a.id - b.id;
    }

    return a.id - b.id;
}

// Normaliza texto para buscar sin distinguir mayúsculas ni tildes.
function normalizarTexto(texto) {
    return String(texto ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
}

// Convierte "YYYY-MM-DD" en una fecha legible, por ejemplo "20 dic 2026".
function formatearFecha(fechaISO) {
    const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(fechaISO ?? ""));

    if (!partes) {
        return String(fechaISO ?? "");
    }

    const fecha = new Date(Number(partes[1]), Number(partes[2]) - 1, Number(partes[3]));

    return new Intl.DateTimeFormat("es", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    }).format(fecha);
}

// Mensaje que se muestra cuando la lista queda vacía.
function mensajeListaVacia(filtro, busqueda, categoriaId = "") {
    if (busqueda) {
        return "No se encontraron tareas para esa búsqueda.";
    }

    if (categoriaId === "sin") {
        return "No hay tareas sin categoría para este filtro.";
    }

    if (categoriaId) {
        return "No hay tareas en esta categoría para este filtro.";
    }

    const mensajes = {
        pendientes: "No tienes tareas pendientes.",
        vencidas: "No hay tareas vencidas.",
        completadas: "Aún no has completado tareas."
    };

    return mensajes[filtro] || "No hay tareas registradas.";
}

// Evita que el texto escrito rompa el HTML de la tarjeta.
function escaparHtml(texto) {
    return String(texto ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// Devuelve la fecha de hoy como "YYYY-MM-DD" en la zona horaria local.
// No usamos toISOString() porque trabaja en UTC y podría devolver otro día.
function obtenerFechaHoyISO() {
    const hoy = new Date();
    const anio = hoy.getFullYear();
    const mes = String(hoy.getMonth() + 1).padStart(2, "0");
    const dia = String(hoy.getDate()).padStart(2, "0");
    return `${anio}-${mes}-${dia}`;
}

// --- Texto rápido: rellenar el formulario desde una frase ---
// Reglas locales, sin IA. Reconocen fechas, prioridad, categorías y descripción.

const MESES_RAPIDOS = {
    enero: 1, ene: 1,
    febrero: 2, feb: 2,
    marzo: 3, mar: 3,
    abril: 4, abr: 4,
    mayo: 5, may: 5,
    junio: 6, jun: 6,
    julio: 7, jul: 7,
    agosto: 8, ago: 8,
    septiembre: 9, setiembre: 9, sept: 9, sep: 9,
    octubre: 10, oct: 10,
    noviembre: 11, nov: 11,
    diciembre: 12, dic: 12
};

const DIAS_SEMANA_RAPIDOS = {
    domingo: 0,
    lunes: 1,
    martes: 2,
    miercoles: 3,
    jueves: 4,
    viernes: 5,
    sabado: 6
};

// Comprueba que una fecha del calendario exista (evita 31/02).
function esFechaValida(anio, mes, dia) {
    const fecha = new Date(anio, mes - 1, dia);

    return fecha.getFullYear() === anio &&
        fecha.getMonth() === mes - 1 &&
        fecha.getDate() === dia;
}

// Construye "YYYY-MM-DD" con dos dígitos por campo.
function componerFechaISO(anio, mes, dia) {
    return [
        String(anio).padStart(4, "0"),
        String(mes).padStart(2, "0"),
        String(dia).padStart(2, "0")
    ].join("-");
}

function sumarDiasAFechaISO(fechaISO, dias) {
    const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(fechaISO ?? ""));

    if (!partes) {
        return fechaISO;
    }

    const fecha = new Date(
        Number(partes[1]),
        Number(partes[2]) - 1,
        Number(partes[3]) + Number(dias)
    );

    return componerFechaISO(fecha.getFullYear(), fecha.getMonth() + 1, fecha.getDate());
}

// Si no se indicó el año y la fecha ya pasó, se entiende que es del año siguiente.
function fechaSinAnio(anio, mes, dia, hoyISO) {
    let fechaISO = componerFechaISO(anio, mes, dia);

    if (fechaISO < hoyISO) {
        fechaISO = componerFechaISO(anio + 1, mes, dia);
    }

    return fechaISO;
}

// Busca la prioridad dentro del texto y devuelve también el texto restante.
function extraerPrioridadRapida(texto) {
    const patrones = [
        {
            re: /\bprioridad\s+(alta|media|baja)\b/i,
            valor: (coincidencia) => {
                const nombres = { alta: "Alta", media: "Media", baja: "Baja" };
                return nombres[coincidencia[1].toLowerCase()];
            }
        },
        {
            re: /\b(alta|media|baja)\s+prioridad\b/i,
            valor: (coincidencia) => {
                const nombres = { alta: "Alta", media: "Media", baja: "Baja" };
                return nombres[coincidencia[1].toLowerCase()];
            }
        },
        {
            re: /\b(urgente|urgentemente)\b/i,
            valor: () => "Alta"
        },
        {
            re: /(^|\s)!(alta|media|baja)\b/i,
            valor: (coincidencia) => {
                const nombres = { alta: "Alta", media: "Media", baja: "Baja" };
                return nombres[coincidencia[2].toLowerCase()];
            }
        },
        {
            re: /(^|\s)!!(?=\s|$)/,
            valor: () => "Alta"
        },
        {
            re: /(^|\s)!(?=\s|$)/,
            valor: () => "Alta"
        }
    ];

    for (const patron of patrones) {
        const coincidencia = patron.re.exec(texto);

        if (!coincidencia) {
            continue;
        }

        const resto = texto.slice(0, coincidencia.index) +
            " " +
            texto.slice(coincidencia.index + coincidencia[0].length);

        return { prioridad: patron.valor(coincidencia), resto };
    }

    return { prioridad: null, resto: texto };
}

// La tarea solo guarda fecha: si la frase incluye una hora, se quita y se avisa.
function extraerHoraRapida(texto) {
    const patrones = [
        /\ba\s+las?\s+\d{1,2}(?::\d{2})?\s*(?:h(?:s|oras?)?)?\b/i,
        /\b\d{1,2}:\d{2}\s*(?:h(?:s|oras?)?)?\b/
    ];

    for (const re of patrones) {
        const coincidencia = re.exec(texto);

        if (!coincidencia) {
            continue;
        }

        return {
            resto: texto.slice(0, coincidencia.index) +
                " " +
                texto.slice(coincidencia.index + coincidencia[0].length),
            aviso: "La hora no se guarda: la tarea solo tiene fecha."
        };
    }

    return { resto: texto, aviso: "" };
}

// Busca una fecha en el texto y devuelve la fecha ISO y el texto restante.
function extraerFechaRapida(texto, hoyISO) {
    const patrones = [
        {
            re: /\bpasado\s+ma[nñ]ana\b/i,
            resolver: () => ({ dueDate: sumarDiasAFechaISO(hoyISO, 2) })
        },
        {
            re: /\bhoy\b/i,
            resolver: () => ({ dueDate: hoyISO })
        },
        {
            re: /\bma[nñ]ana\b/i,
            resolver: () => ({ dueDate: sumarDiasAFechaISO(hoyISO, 1) })
        },
        {
            re: /\b(?:en|dentro\s+de)\s+(\d{1,2})\s+(d[ií]as?|semanas?)\b/i,
            resolver: (coincidencia) => {
                const cantidad = Number(coincidencia[1]);
                const esSemana = normalizarTexto(coincidencia[2]).startsWith("semana");
                return { dueDate: sumarDiasAFechaISO(hoyISO, cantidad * (esSemana ? 7 : 1)) };
            }
        },
        {
            re: /\+\s*(\d{1,2})\s*d[ií]as?\b/i,
            resolver: (coincidencia) => ({ dueDate: sumarDiasAFechaISO(hoyISO, Number(coincidencia[1])) })
        },
        {
            re: /\b(?:para\s+)?(el\s+pr[oó]ximo|pr[oó]ximo|este|el)\s+(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)\b/i,
            resolver: (coincidencia) => {
                const marcador = normalizarTexto(coincidencia[1]);
                const diaSemana = DIAS_SEMANA_RAPIDOS[normalizarTexto(coincidencia[2])];
                const partesHoy = hoyISO.split("-").map(Number);
                const fechaHoy = new Date(partesHoy[0], partesHoy[1] - 1, partesHoy[2]);
                let salto = (diaSemana - fechaHoy.getDay() + 7) % 7;

                // "Próximo viernes" siempre es el de la semana siguiente si hoy ya es viernes.
                if (marcador.includes("proxim") && salto === 0) {
                    salto = 7;
                }

                return { dueDate: sumarDiasAFechaISO(hoyISO, salto) };
            }
        },
        {
            re: /(?:\bel\s+)?\b(\d{4})-(\d{1,2})-(\d{1,2})\b/i,
            resolver: (coincidencia) => {
                const anio = Number(coincidencia[1]);
                const mes = Number(coincidencia[2]);
                const dia = Number(coincidencia[3]);

                if (!esFechaValida(anio, mes, dia)) {
                    return { dueDate: null, aviso: `La fecha «${coincidencia[0]}» no existe.` };
                }

                return { dueDate: componerFechaISO(anio, mes, dia) };
            }
        },
        {
            re: /(?:\bel\s+)?\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/i,
            resolver: (coincidencia) => {
                const dia = Number(coincidencia[1]);
                const mes = Number(coincidencia[2]);
                const anioIndicado = coincidencia[3];
                const anio = anioIndicado
                    ? (anioIndicado.length === 2 ? 2000 + Number(anioIndicado) : Number(anioIndicado))
                    : Number(hoyISO.slice(0, 4));

                if (!esFechaValida(anio, mes, dia)) {
                    return { dueDate: null, aviso: `La fecha «${coincidencia[0]}» no existe.` };
                }

                const dueDate = anioIndicado
                    ? componerFechaISO(anio, mes, dia)
                    : fechaSinAnio(anio, mes, dia, hoyISO);

                return { dueDate };
            }
        },
        {
            re: /(?:\bel\s+)?\b(\d{1,2})\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre|ene|feb|mar|abr|may|jun|jul|ago|sept|sep|oct|nov|dic)\b\.?(?:\s+(?:de|del)\s+(\d{4}))?/i,
            resolver: (coincidencia) => {
                const dia = Number(coincidencia[1]);
                const mes = MESES_RAPIDOS[normalizarTexto(coincidencia[2])];
                const anioIndicado = coincidencia[3];
                const anio = anioIndicado ? Number(anioIndicado) : Number(hoyISO.slice(0, 4));

                if (!esFechaValida(anio, mes, dia)) {
                    return { dueDate: null, aviso: `La fecha «${coincidencia[0].trim()}» no existe.` };
                }

                const dueDate = anioIndicado
                    ? componerFechaISO(anio, mes, dia)
                    : fechaSinAnio(anio, mes, dia, hoyISO);

                return { dueDate };
            }
        }
    ];

    for (const patron of patrones) {
        const coincidencia = patron.re.exec(texto);

        if (!coincidencia) {
            continue;
        }

        const resto = texto.slice(0, coincidencia.index) +
            " " +
            texto.slice(coincidencia.index + coincidencia[0].length);
        const resultado = patron.resolver(coincidencia);

        return {
            dueDate: resultado.dueDate || null,
            aviso: resultado.aviso || "",
            resto
        };
    }

    return { dueDate: null, aviso: "", resto: texto };
}

// Sustituye los "#Categoría" por la categoría existente que coincida.
function extraerCategoriaRapida(texto, categorias, avisos) {
    let categoria = null;

    const resto = texto.replace(/#([\p{L}\p{N}_-]+)/gu, (etiqueta, nombre) => {
        const buscado = normalizarTexto(nombre).replace(/\s+/g, "");
        const encontrada = categorias.find(
            (item) => normalizarTexto(item.name).replace(/\s+/g, "") === buscado
        );

        if (!encontrada) {
            avisos.push(`La categoría «${nombre}» no existe; no se asignó.`);
            return " ";
        }

        categoria = encontrada;
        return " ";
    });

    return { categoria, resto };
}

// Limpia espacios y signos sueltos que quedan al quitar las palabras detectadas.
function limpiarNombreRapido(texto) {
    let limpio = String(texto ?? "")
        .replace(/\s+/g, " ")
        .replace(/^[\s,.;:¡!¿?\-–—]+/, "")
        .replace(/[\s,.;:¡!¿?\-–—]+$/, "")
        .trim();

    // Al quitar una fecha o prioridad pueden quedar conectores colgando:
    // "Pagar el 15/12" -> "Pagar el" -> "Pagar".
    const conectorFinal = /\s+(?:el|la|los|las|del|de|para|hasta|desde|con|este|esta|pr[oó]ximo|pr[oó]xima)$/i;

    while (conectorFinal.test(limpio)) {
        limpio = limpio.replace(conectorFinal, "").trim();
    }

    return limpio;
}

/**
 * Interpreta una frase para rellenar el formulario.
 *
 * Ejemplo: "Pagar la luz mañana prioridad alta #Casa : revisar la factura"
 * Devuelve nombre, descripción, fecha, prioridad y categoría detectados.
 */
function interpretarTextoRapido(texto, opciones = {}) {
    const categorias = Array.isArray(opciones.categorias) ? opciones.categorias : [];
    const hoyISO = /^\d{4}-\d{2}-\d{2}$/.test(String(opciones.hoyISO ?? ""))
        ? opciones.hoyISO
        : obtenerFechaHoyISO();
    const original = String(texto ?? "").trim();

    if (!original) {
        return {
            ok: false,
            motivo: "Escribe una frase para rellenar el formulario."
        };
    }

    // Lo que va después de ":" , "|" o " - " se toma como descripción literal.
    // El ":" entre dígitos (10:30) no separa: es una hora, no una descripción.
    let cuerpo = original;
    let descripcion = "";
    const separador = /^(.*?)(?:\s*\|\s*|\s+[-–—]\s+|(?<!\d):(?!\d))(.*)$/s.exec(original);

    if (separador) {
        cuerpo = separador[1];
        descripcion = separador[2].trim();
    }

    const avisos = [];
    const prioridad = extraerPrioridadRapida(cuerpo);
    cuerpo = prioridad.resto;

    const hora = extraerHoraRapida(cuerpo);
    cuerpo = hora.resto;

    if (hora.aviso) {
        avisos.push(hora.aviso);
    }

    const fecha = extraerFechaRapida(cuerpo, hoyISO);
    cuerpo = fecha.resto;

    if (fecha.aviso) {
        avisos.push(fecha.aviso);
    }

    const categoria = extraerCategoriaRapida(cuerpo, categorias, avisos);
    cuerpo = categoria.resto;

    let name = limpiarNombreRapido(cuerpo);

    // Si solo quedó la descripción, se usa como nombre de la tarea.
    if (!name && descripcion) {
        name = descripcion;
        descripcion = "";
    }

    if (!name) {
        return {
            ok: false,
            motivo: "No se encontró el nombre de la tarea. Escribe qué quieres hacer."
        };
    }

    return {
        ok: true,
        name,
        description: descripcion.replace(/\s+/g, " ").trim(),
        dueDate: fecha.dueDate,
        priority: prioridad.prioridad,
        categoryId: categoria.categoria ? categoria.categoria.id : null,
        categoryName: categoria.categoria ? categoria.categoria.name : null,
        categoryColor: categoria.categoria ? categoria.categoria.color : null,
        avisos,
        detectado: {
            fecha: Boolean(fecha.dueDate),
            prioridad: Boolean(prioridad.prioridad),
            categoria: Boolean(categoria.categoria),
            descripcion: Boolean(descripcion)
        }
    };
}

// Una tarea está tardía si sigue pendiente y su fecha de entrega ya pasó.
// Comparar "YYYY-MM-DD" como texto equivale a comparar fechas.
function esTareaTardia(task) {
    if (task.status === "COMPLETADA" || !task.dueDate) {
        return false;
    }

    return task.dueDate < obtenerFechaHoyISO();
}

class TaskManager {
    constructor(currentId = 0) {
        this.tasks = [];
        this.categories = [];
        this.currentId = currentId;
        this.load();
    }

    // Registra una nueva tarea y devuelve el objeto creado.
    // El estado inicial siempre es PORHACER.
    addTask(name, description, dueDate, priority = "Sin prioridad", categoryId = null, photo = null) {
        // Se calcula el máximo para no duplicar ids si otra pestaña creó tareas.
        const idMaximo = this.tasks.reduce(
            (maximo, tarea) => Math.max(maximo, Number(tarea.id)),
            0
        );

        this.currentId = Math.max(this.currentId, idMaximo) + 1;

        const nuevaTarea = {
            id: this.currentId,
            name: name,
            description: description,
            dueDate: dueDate,
            status: "PORHACER",
            priority: priority,
            categoryId: categoryId || null,
            pinned: false,
            subtasks: [],
            photo: normalizarFoto(photo)
        };

        this.tasks.push(nuevaTarea);
        return nuevaTarea;
    }

    deleteTask(taskId) {
        this.tasks = this.tasks.filter((tarea) => tarea.id !== taskId);
    }

    // Busca una tarea por id.
    getTaskById(taskId) {
        return this.tasks.find((tarea) => tarea.id === taskId);
    }

    // Actualiza los datos editables de una tarea.
    updateTask(taskId, datos) {
        const tarea = this.getTaskById(taskId);

        if (!tarea) {
            return null;
        }

        tarea.name = datos.name;
        tarea.description = datos.description;
        tarea.dueDate = datos.dueDate;
        tarea.priority = datos.priority;

        if ("categoryId" in datos) {
            tarea.categoryId = datos.categoryId || null;
        }

        if ("photo" in datos) {
            tarea.photo = normalizarFoto(datos.photo);
        }

        return tarea;
    }

    // Fija o suelta una tarea. Las fijadas siempre se muestran arriba.
    togglePin(taskId) {
        const tarea = this.getTaskById(taskId);

        if (!tarea) {
            return null;
        }

        tarea.pinned = !tarea.pinned;
        return tarea;
    }

    // --- Categorías ---

    getCategoryById(categoryId) {
        return this.categories.find((categoria) => categoria.id === categoryId);
    }

    // Crea una categoría. Si el nombre ya existe, devuelve la existente.
    addCategory(name, color) {
        const nombre = String(name ?? "").trim();

        if (!nombre) {
            return null;
        }

        const existente = this.categories.find(
            (categoria) => normalizarTexto(categoria.name) === normalizarTexto(nombre)
        );

        if (existente) {
            return existente;
        }

        const categoria = {
            id: generarId(),
            name: nombre,
            color: esColorHexadecimal(color) ? color : "#0d6efd"
        };

        this.categories.push(categoria);
        return categoria;
    }

    // Elimina una categoría y deja sin categoría a sus tareas.
    deleteCategory(categoryId) {
        this.categories = this.categories.filter((categoria) => categoria.id !== categoryId);
        this.tasks.forEach((tarea) => {
            if (tarea.categoryId === categoryId) {
                tarea.categoryId = null;
            }
        });
    }

    // --- Subtareas ---

    addSubtask(taskId, texto) {
        const tarea = this.getTaskById(taskId);
        const limpio = String(texto ?? "").trim();

        if (!tarea || !limpio) {
            return null;
        }

        if (!Array.isArray(tarea.subtasks)) {
            tarea.subtasks = [];
        }

        const subtarea = { id: generarId(), text: limpio, completed: false };
        tarea.subtasks.push(subtarea);
        return subtarea;
    }

    toggleSubtask(taskId, subtaskId) {
        const tarea = this.getTaskById(taskId);
        const subtarea = tarea && Array.isArray(tarea.subtasks)
            ? tarea.subtasks.find((item) => item.id === subtaskId)
            : null;

        if (!subtarea) {
            return null;
        }

        subtarea.completed = !subtarea.completed;
        return subtarea;
    }

    deleteSubtask(taskId, subtaskId) {
        const tarea = this.getTaskById(taskId);

        if (!tarea || !Array.isArray(tarea.subtasks)) {
            return;
        }

        tarea.subtasks = tarea.subtasks.filter((item) => item.id !== subtaskId);
    }

    // --- Consultas ---

    coincideBusqueda(tarea, texto) {
        if (!texto) {
            return true;
        }

        const subtareas = Array.isArray(tarea.subtasks) ? tarea.subtasks : [];

        return (
            normalizarTexto(tarea.name).includes(texto) ||
            normalizarTexto(tarea.description).includes(texto) ||
            subtareas.some((subtarea) => normalizarTexto(subtarea.text).includes(texto))
        );
    }

    coincideCategoria(tarea, categoriaId) {
        if (!categoriaId) {
            return true;
        }

        if (categoriaId === "sin") {
            return !tarea.categoryId;
        }

        return tarea.categoryId === categoriaId;
    }

    // Tareas que pasan la búsqueda y el filtro de categoría (sin mirar estado).
    tareasFiltradasBase(busqueda = "", categoriaId = "") {
        const texto = normalizarTexto(busqueda);

        return this.tasks.filter(
            (tarea) =>
                this.coincideCategoria(tarea, categoriaId) &&
                this.coincideBusqueda(tarea, texto)
        );
    }

    // Devuelve las tareas que cumplen el filtro, la búsqueda, la categoría y el orden.
    getTasksFiltradas(filtro = "todas", busqueda = "", opciones = {}) {
        const { orden = "creacion", categoriaId = "" } = opciones;

        const tareas = this.tareasFiltradasBase(busqueda, categoriaId).filter((tarea) => {
            const vencida = esTareaTardia(tarea);

            if (filtro === "pendientes" && (tarea.status === "COMPLETADA" || vencida)) {
                return false;
            }

            if (filtro === "vencidas" && !vencida) {
                return false;
            }

            if (filtro === "completadas" && tarea.status !== "COMPLETADA") {
                return false;
            }

            return true;
        });

        return tareas.sort((a, b) => compararTareas(a, b, orden));
    }

    // Actualiza los números que acompañan a cada botón de filtro.
    // Los contadores respetan la búsqueda y la categoría elegidas, pero no
    // el filtro de estado, para que se vea qué hay en cada pestaña.
    actualizarContadores(busqueda = "", categoriaId = "") {
        const base = this.tareasFiltradasBase(busqueda, categoriaId);
        const vencidas = base.filter(esTareaTardia).length;
        const completadas = base.filter((tarea) => tarea.status === "COMPLETADA").length;
        const contadores = {
            todas: base.length,
            pendientes: base.length - vencidas - completadas,
            vencidas,
            completadas
        };

        document.querySelectorAll("[data-contador]").forEach((elemento) => {
            const clave = elemento.dataset.contador;
            elemento.textContent = String(contadores[clave] ?? 0);
        });
    }

    // Guarda las tareas, el contador y las categorías en localStorage.
    save() {
        const guardado = escribirEnStorage(CLAVE_TAREAS, JSON.stringify(this.tasks));
        escribirEnStorage(CLAVE_CURRENT_ID, String(this.currentId));
        escribirEnStorage(CLAVE_CATEGORIAS, JSON.stringify(this.categories));

        if (!guardado) {
            alert("No se pudieron guardar los cambios: el almacenamiento del navegador está lleno o no está disponible. Si añadiste una foto, prueba con una imagen más pequeña o elimina la foto de otra tarea.");
        }

        return guardado;
    }

    // Recupera el estado guardado al recargar la página.
    // Tolera datos corruptos y migra las claves antiguas sin prefijo.
    load() {
        const tareasNuevas = leerJsonDeStorage(CLAVE_TAREAS);
        const tareasAnteriores = leerJsonDeStorage(CLAVE_TAREAS_ANTERIOR);
        const tareasGuardadas = tareasNuevas !== null ? tareasNuevas : tareasAnteriores;

        if (Array.isArray(tareasGuardadas)) {
            this.tasks = tareasGuardadas
                .filter(esTareaValida)
                .map(normalizarTarea);
        } else {
            // Sin datos válidos, la lista queda vacía (importante al
            // sincronizar entre pestañas tras un borrado o un clear()).
            this.tasks = [];
        }

        const categoriasGuardadas = leerJsonDeStorage(CLAVE_CATEGORIAS);

        if (Array.isArray(categoriasGuardadas)) {
            this.categories = categoriasGuardadas
                .filter(esCategoriaValida)
                .map((categoria) => ({
                    ...categoria,
                    color: esColorHexadecimal(categoria.color) ? categoria.color : "#0d6efd"
                }));
        } else {
            this.categories = [];
        }

        // El siguiente id se calcula también desde las tareas existentes,
        // así nunca se duplica aunque el contador guardado se pierda.
        const idGuardado = Number(leerDeStorage(CLAVE_CURRENT_ID) ?? 0);
        const idMaximo = this.tasks.reduce(
            (maximo, tarea) => Math.max(maximo, Number(tarea.id)),
            0
        );

        this.currentId = Math.max(Number.isFinite(idGuardado) ? idGuardado : 0, idMaximo);

        // Migra solo si las tareas antiguas tienen la forma de este planificador.
        const tareasAnterioresValidas =
            Array.isArray(tareasAnteriores) &&
            tareasAnteriores.every(esTareaValida);

        if (tareasNuevas === null && tareasAnterioresValidas) {
            this.save();
            borrarDeStorage(CLAVE_TAREAS_ANTERIOR);
        }
    }

    // Devuelve el HTML del bloque de subtareas de una tarea.
    createSubtasksHtml(task) {
        const subtareas = Array.isArray(task.subtasks) ? task.subtasks : [];
        const completadas = subtareas.filter((subtarea) => subtarea.completed).length;
        const total = subtareas.length;
        const porcentaje = total ? Math.round((completadas / total) * 100) : 0;

        const progreso = total
            ? `
                <div class="progress barraSubtareas" role="progressbar"
                    aria-label="Progreso de subtareas"
                    aria-valuenow="${porcentaje}" aria-valuemin="0" aria-valuemax="100">
                    <div class="progress-bar" style="width: ${porcentaje}%"></div>
                </div>
            `
            : "";

        const resumen = total ? `Subtareas (${completadas}/${total})` : "Subtareas";

        const items = subtareas.length
            ? `
                <ul class="listaSubtareas">
                    ${subtareas.map((subtarea) => `
                        <li class="subtareaItem${subtarea.completed ? " subtareaHecha" : ""}">
                            <input type="checkbox" class="form-check-input subtask-check"
                                data-subtask-id="${escaparHtml(subtarea.id)}"
                                ${subtarea.completed ? "checked" : ""}
                                aria-label="Marcar subtarea: ${escaparHtml(subtarea.text)}">
                            <span class="subtareaTexto">${escaparHtml(subtarea.text)}</span>
                            <button type="button" class="subtareaBorrar" data-subtask-id="${escaparHtml(subtarea.id)}"
                                aria-label="Eliminar subtarea: ${escaparHtml(subtarea.text)}">&times;</button>
                        </li>
                    `).join("")}
                </ul>
            `
            : "";

        return `
            <details class="subtareas">
                <summary>${resumen}</summary>
                ${progreso}
                ${items}
                <form class="subtask-form">
                    <input type="text" class="form-control form-control-sm" maxlength="120"
                        placeholder="Nueva subtarea" aria-label="Nueva subtarea">
                    <button type="submit" class="estiloBotton">Agregar</button>
                </form>
            </details>
        `;
    }

    // Devuelve el HTML de una tarjeta de tarea.
    createTaskHtml(task) {
        const completada = task.status === "COMPLETADA";
        const tardia = esTareaTardia(task);
        const estado = completada ? "Completada" : tardia ? "Vencido" : "Pendiente";
        const claseEstado = tardia ? " estadoTardia" : "";
        const textoBoton = completada ? "Marcar pendiente" : "Marcar completada";
        const textoFijar = task.pinned ? "Quitar fijado" : "Fijar";

        const categoria = task.categoryId ? this.getCategoryById(task.categoryId) : null;
        const colorCategoria = categoria && esColorHexadecimal(categoria.color)
            ? categoria.color
            : "#6c757d";
        const categoriaHtml = categoria
            ? `<span class="etiquetaCategoria"
                    style="background-color: ${colorCategoria}; color: ${colorTextoSobre(colorCategoria)}"
                >${escaparHtml(categoria.name)}</span>`
            : "";

        const fecha = task.dueDate ? formatearFecha(task.dueDate) : "";
        const etiqueta = task.dueDate ? etiquetaVencimiento(task.dueDate) : "";
        const fotoHtml = task.photo
            ? `
                <button type="button" class="fotoTareaBoton"
                    aria-label="Ver foto de ${escaparHtml(task.name)}">
                    <img class="fotoTarea" src="${escaparHtml(task.photo)}"
                        alt="Foto de ${escaparHtml(task.name)}" loading="lazy">
                </button>
            `
            : "";
        const fechaHtml = task.dueDate
            ? `
                <p class="card-text fechaEntrega${tardia ? " fechaTardia" : ""}">
                    <span class="fechaTexto">${escaparHtml(fecha)}</span>
                    <span class="etiquetaVencimiento${claseVencimiento(task.dueDate, completada)}">
                        ${escaparHtml(etiqueta)}
                    </span>
                </p>
            `
            : "";

        const claseTarjeta = [
            completada ? "tareaCompletada" : tardia ? "tareaTardia" : "",
            task.pinned ? "tareaFijada" : ""
        ].filter(Boolean).join(" ");

        return `
            <div class="card mb-3${claseTarjeta ? ` ${claseTarjeta}` : ""}" data-task-id="${task.id}">
                <div class="card-header d-flex justify-content-between align-items-center gap-2">
                    <div class="d-flex align-items-center flex-wrap gap-2">
                        ${categoriaHtml}
                        <span class="prioridadEtiqueta">${escaparHtml(task.priority || "Sin prioridad")}</span>
                    </div>
                    <span class="estadoTarea${claseEstado}">${estado}</span>
                </div>
                <div class="card-body">
                    <h4 class="card-title">${escaparHtml(task.name)}</h4>
                    <p class="card-text">${escaparHtml(task.description)}</p>
                    ${fotoHtml}
                    ${fechaHtml}
                    ${this.createSubtasksHtml(task)}
                    <div class="card-actions">
                        <button type="button" class="estiloBotton edit-button">Editar</button>
                        <button type="button" class="estiloBotton toggle-button">${textoBoton}</button>
                        <button type="button" class="estiloBotton pin-button${task.pinned ? " fijado" : ""}"
                            aria-pressed="${task.pinned ? "true" : "false"}">${textoFijar}</button>
                        <button type="button" class="delete-button btn btn-danger">Eliminar</button>
                    </div>
                </div>
            </div>
        `;
    }

    // Vuelve a pintar la lista aplicando filtro, búsqueda, categoría y orden.
    render({ filtro = "todas", busqueda = "", orden = "creacion", categoriaId = "" } = {}) {
        const lista = document.querySelector("#listaTarjetas");
        const tareas = this.getTasksFiltradas(filtro, busqueda, { orden, categoriaId });

        this.actualizarContadores(busqueda, categoriaId);

        if (tareas.length === 0) {
            const mensaje = escaparHtml(mensajeListaVacia(filtro, busqueda, categoriaId));
            lista.innerHTML = `<h5 class="text-center">${mensaje}</h5>`;
            return;
        }

        let html = "";

        for (const task of tareas) {
            html += this.createTaskHtml(task);
        }

        lista.innerHTML = html;
    }
}
