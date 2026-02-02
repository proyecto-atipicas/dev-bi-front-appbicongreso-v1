# Validación de botones CRUD

Este documento resume la validación de los botones **Ver**, **Crear**, **Editar**, **Eliminar**, **Guardar / Actualizar** y **Cancelar** en las páginas del frontend.

---

## Resumen por página

| Página | Ver | Crear | Editar | Eliminar | Guardar/Actualizar | Cancelar |
|--------|-----|-------|--------|----------|--------------------|----------|
| **Usuarios** | — | ✓ Nuevo usuario | ✓ (icono) | ✓ + ConfirmDialog | ✓ Actualizar / Crear | ✓ (modal y diálogo) |
| **Roles** | — | — (solo editar) | ✓ (icono) | — | ✓ Guardar | ✓ |
| **Componentes** | — | ✓ Nuevo Componente | ✓ | ✓ + Toggle activo | ✓ Actualizar / Crear | ✓ |
| **Cortes contractuales** | — | ✓ Nuevo corte | ✓ | ✓ + Toggle | ✓ Actualizar / Crear | ✓ |
| **KPIs** | — | ✓ Nuevo KPI | ✓ | ✓ + Toggle | ✓ Actualizar / Crear | ✓ |
| **Seguimiento KPIs (Reportes)** | ✓ Ver detalle (link) | ✓ Crear reporte (modal) | ✓ (en detalle) | ✓ + ConfirmDialog | ✓ Guardar Reporte / Guardar | ✓ |
| **Reportes detalle [id]** | — | ✓ Crear reporte (modal) | ✓ (modal) | ✓ + ConfirmDialog | ✓ Guardar | ✓ Cancelar |
| **Cronograma actividades** | — | ✓ Crear (modal) | ✓ (modal actividad) | ✓ + ConfirmDialog | ✓ Crear / Guardar / Guardar reporte | ✓ |
| **Cronograma-cliente actividades** | — | ✓ Crear | ✓ | ✓ | ✓ Crear / Guardar reporte | ✓ |
| **Registros medios** | — | ✓ Nuevo registro | ✓ | ✓ | ✓ Actualizar / Crear | ✓ |
| **Registros prensa** | — | ✓ Nuevo registro | ✓ | ✓ | ✓ Actualizar / Crear | ✓ |

---

## Componentes reutilizables

- **Modal** (`components/Modal.tsx`): footer opcional para botones (ej. Guardar, Cancelar). Botón X para cerrar.
- **ConfirmDialog** (`components/ConfirmDialog.tsx`): botones **Cancelar** y **Confirmar** (por defecto "Confirmar"; en eliminar suele usarse "Eliminar"). Soporta `loading`.
- **ActionIconButton** (`components/ActionIconButton.tsx`): variantes `edit`, `delete`, `view`, `toggle` con íconos y `onClick`.
- **DetailButton** (`components/DetailButton.tsx`): "Ver detalle", con `href` o `onClick`.

---

## Enlace formulario–botón (Modal)

En los modales, el botón de envío suele estar en el **footer** del `Modal`, fuera del `<form>`. Para que envíe el formulario correctamente se usa el atributo **`form="id-del-form"`** en el botón y **`id="id-del-form"`** en el `<form>`:

- **Componentes**: `form="form-componente"` ↔ `id="form-componente"`
- **Cortes**: `form="form-corte"` ↔ `id="form-corte"`
- **KPIs**: `form="form-kpi"` ↔ `id="form-kpi"`
- **Roles**: `form="form-role"` ↔ `id="form-role"`
- **Reportes**: `form="form-reporte-kpi"` en listado; en detalle `form="form-crear-reporte-detalle"`
- **Cronograma actividades**: `form="form-nueva-actividad"`, `form="form-reporte-avance"` (modal reporte)

En **Usuarios**, **Registros medios** y **Registros prensa** el modal es un `<div>` propio y los botones **Guardar/Actualizar/Crear** y **Cancelar** están **dentro** del `<form>`, por lo que `type="submit"` y `type="button"` son suficientes.

---

## Confirmación de eliminación

Todas las pantallas que permiten eliminar usan **ConfirmDialog** con:

- **Eliminar** (confirmar).
- **Cancelar** (cerrar sin eliminar).
- Estado `loading` durante la petición.

---

## Conclusión

- **Ver**: implementado donde aplica (Seguimiento KPIs → "Ver detalle" a `/reportes/detalle/[id]`).
- **Crear**: botón principal (Nuevo X / Crear) que abre modal; botón "Guardar"/"Crear" en el modal enlazado al formulario.
- **Editar**: acción por fila que abre el mismo modal en modo edición; botón "Actualizar"/"Guardar" en el modal.
- **Eliminar**: acción por fila que abre ConfirmDialog con Eliminar y Cancelar.
- **Guardar / Actualizar**: en el footer del modal, con `form="..."` o dentro del form según la página.
- **Cancelar**: en el mismo footer (cierra modal) y en ConfirmDialog (cierra sin confirmar).

Todos los botones revisados están creados y conectados a sus handlers (`handleSubmit`, `handleCloseModal`, `handleDeleteConfirm`, etc.).
