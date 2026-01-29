'use client';

import React, { useMemo, useRef, useState, useEffect } from 'react';
import Gantt from 'frappe-gantt';
import type { ActividadCronograma } from '@/types/actividad-cronograma';

import 'frappe-gantt/dist/frappe-gantt.css';

/** Modos de vista del Gantt (valores de frappe-gantt) */
const VIEW_MODES = ['Day', 'Week', 'Month'] as const;
type ViewMode = (typeof VIEW_MODES)[number];

function progressFromEstado(estado: string): number {
  if (!estado) return 0;
  if (estado.includes('EJECUTADA') && estado.includes('EVIDENCIA')) return 100;
  if (estado.includes('EN EJECUCIÓN')) return 50;
  return 0;
}

function toYyyyMmDd(value: string | undefined): string {
  if (value == null || value === '') return new Date().toISOString().slice(0, 10);
  const s = String(value).trim();
  return s.length >= 10 ? s.slice(0, 10) : s;
}

/** Añade un día en formato YYYY-MM-DD */
function addOneDay(dateStr: string): string {
  const d = new Date(dateStr + 'T12:00:00');
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

export interface CronogramaFrappeGanttProps {
  actividades: ActividadCronograma[];
  height?: number;
  defaultViewMode?: ViewMode;
}

interface GanttTaskPlain {
  id: string;
  name: string;
  start: string;
  end: string;
  progress: number;
  dependencies: string;
  custom_class?: string;
}

/**
 * Cronograma Gantt con frappe-gantt (API directa).
 * - Idioma: español (fechas y meses).
 * - Agrupación por componentes: cabecera por componente y actividades ordenadas debajo.
 */
export default function CronogramaFrappeGantt({
  actividades,
  height = 420,
  defaultViewMode = 'Week',
}: CronogramaFrappeGanttProps) {
  const [viewMode, setViewMode] = useState<ViewMode>(defaultViewMode);
  const containerRef = useRef<HTMLDivElement>(null);
  const ganttRef = useRef<InstanceType<typeof Gantt> | null>(null);

  const tasks = useMemo((): GanttTaskPlain[] => {
    if (!actividades.length) return [];

    const byComponent = new Map<number, { nombre: string; actividades: ActividadCronograma[] }>();
    for (const a of actividades) {
      const id = a.componenteId;
      if (!byComponent.has(id)) {
        byComponent.set(id, { nombre: a.componenteNombre ?? 'Sin componente', actividades: [] });
      }
      byComponent.get(id)!.actividades.push(a);
    }

    const sortedComponentIds = Array.from(byComponent.keys()).sort((a, b) => {
      const na = byComponent.get(a)!.nombre;
      const nb = byComponent.get(b)!.nombre;
      return na.localeCompare(nb);
    });

    const result: GanttTaskPlain[] = [];
    for (const compId of sortedComponentIds) {
      const { nombre: compNombre, actividades: compActividades } = byComponent.get(compId)!;
      const sorted = [...compActividades].sort(
        (x, y) => toYyyyMmDd(x.fechaInicio).localeCompare(toYyyyMmDd(y.fechaInicio))
      );

      const minStart = sorted.reduce(
        (min, a) => (toYyyyMmDd(a.fechaInicio) < min ? toYyyyMmDd(a.fechaInicio) : min),
        toYyyyMmDd(sorted[0]?.fechaInicio)
      );

      result.push({
        id: `componente-${compId}`,
        name: compNombre,
        start: minStart,
        end: addOneDay(minStart),
        progress: 0,
        dependencies: '',
        custom_class: 'bar-componente-header',
      });

      for (const a of sorted) {
        const name = a.actividad.length > 80 ? a.actividad.slice(0, 77) + '...' : a.actividad;
        result.push({
          id: String(a.id),
          name,
          start: toYyyyMmDd(a.fechaInicio),
          end: toYyyyMmDd(a.fechaFin),
          progress: progressFromEstado(a.estadoActividadEjecucion),
          dependencies: '',
        });
      }
    }
    return result;
  }, [actividades]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || tasks.length === 0) return;

    if (!ganttRef.current) {
      ganttRef.current = new Gantt(container, tasks, {
        language: 'es',
        view_mode: viewMode,
        header_height: 50,
        bar_height: 22,
        bar_corner_radius: 3,
        padding: 18,
        view_modes: ['Day', 'Week', 'Month'],
        date_format: 'YYYY-MM-DD',
        popup_trigger: 'click',
        on_click: () => {},
        on_date_change: () => {},
        on_progress_change: () => {},
        on_view_change: () => {},
      });
    } else {
      ganttRef.current.refresh(tasks);
      ganttRef.current.change_view_mode(viewMode);
    }
  }, [tasks, viewMode]);

  if (actividades.length === 0) {
    return (
      <p className="text-gray-500 py-8 text-center">
        No hay actividades para mostrar en el cronograma.
      </p>
    );
  }

  return (
    <div className="rounded-lg border border-gray-200 bg-white overflow-hidden w-full max-w-full">
      <div className="flex flex-wrap items-center justify-end gap-3 px-3 py-2 border-b border-gray-200 bg-blue-50/60">
        <label htmlFor="gantt-view" className="text-gray-600 text-sm font-medium">
          Vista:
        </label>
        <select
          id="gantt-view"
          value={viewMode}
          onChange={(e) => setViewMode(e.target.value as ViewMode)}
          className="px-3 py-1.5 border border-gray-300 rounded-lg bg-white text-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
        >
          <option value="Day">Días</option>
          <option value="Week">Semanas</option>
          <option value="Month">Meses</option>
        </select>
      </div>
      <div
        ref={containerRef}
        style={{ height, minHeight: 280, width: '100%' }}
        className="gantt-container cronograma-gantt"
      />
    </div>
  );
}
