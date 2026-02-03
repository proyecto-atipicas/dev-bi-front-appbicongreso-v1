# Análisis de la documentación: @svar-ui/react-gantt

Documento de referencia basado en la documentación oficial de **SVAR React Gantt** (versión 2.5.2).

---



## 1. Resumen

- **Paquete:** `@svar-ui/react-gantt`
- **Sitio:** [svar.dev/react/gantt](https://svar.dev/react/gantt/)
- **Docs:** [docs.svar.dev/react/gantt](https://docs.svar.dev/react/gantt/getting_started/)
- **Demos:** [docs.svar.dev/react/gantt/samples](https://docs.svar.dev/react/gantt/samples/)
- **Licencia:** MIT (edición open-source) / comercial (PRO)
- **React:** 18 y 19
- **TypeScript:** soportado

Componente Gantt para React: cronograma interactivo, drag-and-drop, dependencias, columnas configurables, escalas de tiempo, temas y buen rendimiento con muchos datos.

---

## 2. Instalación y uso mínimo

```bash
npm install @svar-ui/react-gantt
```

```jsx
import { Gantt, Willow } from "@svar-ui/react-gantt";
import "@svar-ui/react-gantt/style.css";  // o "all.css" para estilos completos

// Tema recomendado: envolver con Willow
<Willow>
  <Gantt tasks={tasks} />
</Willow>
```

**Importante:** Sin tema (Willow/WillowDark) muchos elementos no se ven bien. Siempre usar un tema.

---

## 3. Estructura de datos

### 3.1 Tareas (`tasks`)

Cada tarea es un objeto con al menos:

| Campo     | Tipo     | Descripción |
|----------|----------|-------------|
| `id`     | number/string | Identificador único |
| `text`   | string   | Nombre mostrado |
| `start`  | Date     | Fecha inicio |
| `end`    | Date     | Fecha fin (o se deduce con `duration`) |
| `duration` | number | Duración (días u horas según config) |
| `progress` | number | 0–100 |
| `type`   | string   | `"task"` \| `"summary"` \| `"milestone"` |
| `parent` | number/string | ID del padre; `0` = raíz |
| `open`   | boolean  | Si la rama está expandida (por defecto suele ser true) |
| `lazy`   | boolean  | Carga bajo demanda de hijos (opcional) |

**Jerarquía:** tareas con `parent: 0` son raíz; las que tienen `parent: id` son hijas. Las de tipo `summary` agrupan hijas.

Ejemplo:

```js
const tasks = [
  { id: 47, text: "Proyecto", start: ..., end: ..., type: "summary", parent: 0, open: false },
  { id: 1, text: "Tarea 1", start: ..., end: ..., type: "task", parent: 47 },
  { id: 2, text: "Tarea 2", start: ..., end: ..., type: "task", parent: 47 },
];
```

### 3.2 Enlaces / dependencias (`links`)

Opcional. Relación entre tareas:

```js
const links = [
  { id: 1, source: 1, target: 2, type: "e2e" },  // end-to-end
];
```

Tipos: `"e2e"` (fin-inicio), `"e2s"`, `"s2e"`, `"s2s"`.

### 3.3 Escalas (`scales`)

Define la escala temporal del diagrama. Array de niveles (p. ej. mes → semana → día):

```js
const scales = [
  { unit: "month", step: 1, format: "MMMM yyyy" },
  { unit: "day", step: 1, format: "d" },
];
```

- **unit:** `"minute"` \| `"hour"` \| `"day"` \| `"week"` \| `"month"` \| `"quarter"` \| `"year"` o custom.
- **step:** cuántas unidades por celda.
- **format:** string de formato o función `(date, next?) => string`.
- **css:** clase CSS o función `(date) => string` para resaltar celdas (p. ej. fines de semana).

### 3.4 Columnas (`columns`)

Columnas de la tabla (grid) a la izquierda:

```js
const columns = [
  { id: "text", header: "Tarea", flexgrow: 2 },
  { id: "start", header: "Inicio", align: "center", flexgrow: 1 },
  { id: "end", header: "Fin", align: "center", flexgrow: 1 },
  { id: "add-task", header: "", width: 50, align: "center" },
];
```

Si no se pasan, se usan columnas por defecto (nombre, inicio, duración, botón añadir).

---

## 4. Props principales del componente Gantt

(Resumen según API y tipos.)

| Prop | Tipo | Descripción |
|------|------|-------------|
| `tasks` | ITask[] | Lista de tareas |
| `links` | ILink[] | Dependencias (opcional) |
| `scales` | IScaleConfig[] | Escala de tiempo (opcional) |
| `columns` | IColumnConfig[] | Columnas del grid (opcional); `false` para ocultar |
| `readonly` | boolean | Modo solo lectura (no editar datos) |
| `taskTemplate` | FC<{ data, api, onaction }> | Plantilla custom del contenido de la barra |
| `highlightTime` | (date: Date, unit: "day" \| "hour") => string | Clase CSS para resaltar celdas de la escala (p. ej. “hoy”) |
| `cellWidth` | number | Ancho de celda en px |
| `cellHeight` | number | Altura de fila en px |
| `cellBorders` | "column" \| "full" | Estilo de bordes de celdas |
| `start` / `end` | Date | Rango visible de la escala |
| `autoScale` | boolean | Ajustar escala al rango de tareas |
| `init` | (api: IApi) => void | Callback al montar; acceso a la API |

Eventos (camelCase): `onAddTask`, `onUpdateTask`, `onDragTask`, `onOpenTask`, `onSelectTask`, etc.

---

## 5. Temas

- **Willow** – tema claro.
- **WillowDark** – tema oscuro.
- **Material** – tema Material.

Uso:

```jsx
import { Gantt, Willow } from "@svar-ui/react-gantt";

<Willow>
  <Gantt tasks={tasks} />
</Willow>
```

---

## 6. Modo solo lectura

```jsx
<Gantt tasks={tasks} readonly={true} />
```

Desactiva edición; la interacción (arrastrar, redimensionar, editor) queda deshabilitada. Ideal para vistas de solo consulta.

---

## 7. Plantilla de barra (`taskTemplate`)

Permite definir el contenido interno de la barra (texto, progreso, iconos, etc.):

```jsx
const BarTemplate = ({ data, api, onaction }) => (
  <span>{data.text} – {data.progress}%</span>
);

<Gantt tasks={tasks} taskTemplate={BarTemplate} />
```

Recibe: `data` (tarea), `api` (IApi), `onaction` para enviar acciones al Gantt.

---

## 8. Resaltar tiempo (`highlightTime`)

Para marcar celdas de la escala (p. ej. “hoy” o fines de semana):

```jsx
const highlightTime = (date, unit) => {
  // Devolver clase CSS para esa celda
  if (isToday(date)) return "gantt-today-line";
  if (isWeekend(date)) return "wx-weekend";
  return "";
};

<Gantt tasks={tasks} highlightTime={highlightTime} />
```

La función se llama por cada unidad (día u hora según la escala mínima). Devolver `""` si no hay resaltado.

---

## 9. API (métodos y acciones)

Tras montar el Gantt se puede usar la API vía `init` o ref:

- **api.getTask(id)** – obtiene la tarea por id.
- **api.serialize()** – devuelve el array actual de tareas.
- **api.exec(action, data)** – dispara una acción (p. ej. `"open-task"`, `"update-task"`).
- **api.on(event, handler)** – suscribe a eventos internos.
- **api.getState()** / **api.getReactiveState()** – estado actual del Gantt.

Acciones documentadas (entre otras): `add-task`, `update-task`, `delete-task`, `open-task`, `drag-task`, `scroll-chart`, `request-data`, `provide-data`, etc.

---

## 10. Open-source vs PRO

| Open-source (MIT) | PRO (comercial) |
|-------------------|------------------|
| Timeline interactivo | Calendario laboral |
| Drag-and-drop | Auto-scheduling (dependencias) |
| Dependencias (links) | Ruta crítica |
| Columnas y escalas | Baselines |
| Temas, tooltips, ordenación | Split tasks, marcadores |
| TypeScript, React 18/19 | Tareas no programadas, undo/redo |
| | Export PDF/PNG/Excel, import/export MS Project |

---

## 11. Carga de datos

- **Estático:** pasar `tasks` (y `links`, `scales`, `columns`) como props.
- **Servidor:** fetch y luego `setState` con los datos; mismo formato de `tasks`/`links`.
- **Dinámico (lazy):** tareas con `lazy: true`; al expandir se dispara `request-data`; responder con `provide-data` y los hijos de esa rama.

---

## 12. Referencias rápidas

- Getting started: https://docs.svar.dev/react/gantt/getting_started/
- Carga de datos: https://docs.svar.dev/react/gantt/guides/loading_data/
- API (propiedades, acciones, métodos): https://docs.svar.dev/react/gantt/api/overview/api_overview
- Propiedad `scales`: https://docs.svar.dev/react/gantt/api/properties/scales
- Propiedad `readonly`: https://docs.svar.dev/react/gantt/api/properties/readonly
- Propiedad `highlightTime`: https://docs.svar.dev/react/gantt/api/properties/highlighttime
- Propiedad `taskTemplate`: https://docs.svar.dev/react/gantt/api/properties/tasktemplate
- Demos y muestras: https://docs.svar.dev/react/gantt/samples/
- Repositorio: https://github.com/svar-widgets/react-gantt

---

## 13. Tipos TypeScript (gantt-store)

Interfaces relevantes reexportadas desde `@svar-ui/react-gantt`:

- **ITask:** `id`, `text`, `start`, `end`, `duration`, `progress`, `type`, `parent`, `open`, `data?`, `segments?`, etc.
- **IConfig:** `tasks`, `links`, `scales`, `columns`, `start`, `end`, `cellWidth`, `cellHeight`, `readonly`, `zoom`, etc.
- **IScaleConfig:** `unit`, `step`, `format`, `css`.
- **IGanttColumn / IColumnConfig:** `id`, `header`, `width`, `flexgrow`, `align`, `cell`, etc.

El componente `Gantt` está tipado como `FC<IConfig & GanttActions & { taskTemplate?, highlightTime?, ... }>`.

---

*Documento generado a partir de readme, package.json, tipos y documentación web de @svar-ui/react-gantt v2.5.2.*
