'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { Gantt, Willow } from '@svar-ui/react-gantt';
import '@svar-ui/react-gantt/style.css';
import type { ActividadCronograma } from '@/types/actividad-cronograma';

const COMPONENT_ID_OFFSET = 500000;

function progressFromEstado(estado: string): number {
  if (!estado) return 0;
  const e = estado.toUpperCase().trim();
  if (e === 'APROBADO') return 100;
  if (e === 'EVIDENCIA EN AJUSTE') return 85;
  if (e === 'EVIDENCIA EN REVISION') return 70;
  if (e === 'EVIDENCIA PENDIENTE') return 50;
  if (e === 'EN EJECUCIÓN') return 25;
  return 0; // NO EJECUTADA u otro
}

function parseDate(value: string | undefined): Date {
  if (value == null || value === '') return new Date();
  const s = String(value).trim().slice(0, 10);
  if (!s) return new Date();
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

/** Duración en días entre dos fechas (inclusive). */
function daysBetween(start: Date, end: Date): number {
  const ms = end.getTime() - start.getTime();
  return Math.max(0, Math.ceil(ms / (24 * 60 * 60 * 1000))) + 1;
}

/** Número de semana del año (1-53) para una fecha. */
function getWeekNumber(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7; // Lunes = 1, Domingo = 7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
}

/** Formatea mes y año en siglas (ej. "Ene 2025", "Dic 2026"). */
function formatMonthYear(date: Date): string {
  const s = date.toLocaleDateString('es-CO', { month: 'short', year: 'numeric' });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Formatea semana en siglas (ej. "S5" = Semana 5). */
function formatWeekLabel(date: Date): string {
  return `S${getWeekNumber(date)}`;
}

/** Formatea día (ej. "15"). */
function formatDayLabel(date: Date): string {
  return String(date.getDate());
}

/** Lunes 00:00 de la semana de una fecha (lunes = inicio de semana). */
function getMonday(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  const day = x.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  x.setDate(x.getDate() + diff);
  return x;
}

/** Mínimo de días para mostrar etiqueta dentro de la barra; si es más corta solo se ve en tooltip. */
const MIN_DAYS_TO_SHOW_LABEL = 5;

/** Plantilla de barra: duración compacta ("Xd") cuando la barra es ancha; si no, solo tooltip al pasar el ratón. */
function BarLabelDuration({
  data,
}: {
  data: { start?: Date; end?: Date; duration?: number; type?: string };
}) {
  const days =
    data.duration ??
    (data.start && data.end ? daysBetween(data.start, data.end) : 0);
  const label = `${days}d`;
  const fullText = `${days} día${days !== 1 ? 's' : ''}`;
  const showLabel = days >= MIN_DAYS_TO_SHOW_LABEL;
  return (
    <span title={fullText} className="gantt-bar-duration">
      {showLabel ? label : '\u00A0'}
    </span>
  );
}

export interface SvarTask {
  id: number | string;
  text: string;
  start: Date;
  end: Date;
  duration?: number;
  progress: number;
  type: 'task' | 'summary';
  parent: number;
  open?: boolean;
}

export interface CronogramaSvarGanttProps {
  actividades: ActividadCronograma[];
  height?: number;
  /** Escala por defecto: 'day' | 'week' | 'month' */
  defaultScale?: 'day' | 'week' | 'month';
}

/**
 * Cronograma Gantt con SVAR React Gantt.
 * Agrupa actividades por componente (summary) y muestra tareas con fechas y progreso.
 * @see https://svar.dev/react/gantt/
 */
export default function CronogramaSvarGantt({
  actividades,
  height = 420,
  defaultScale = 'week',
}: CronogramaSvarGanttProps) {
  const [scaleUnit, setScaleUnit] = useState<'day' | 'week' | 'month'>(defaultScale);

  /** Línea roja de "hoy": una sola celda según la escala (día = hoy, semana = semana actual, mes = mes actual). */
  const highlightTime = useCallback(
    (date: Date, _unit: 'day' | 'hour'): string => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const d = new Date(date);
      d.setHours(0, 0, 0, 0);

      if (scaleUnit === 'day') {
        if (d.getTime() === today.getTime()) return 'gantt-today-line';
      } else if (scaleUnit === 'week') {
        if (getMonday(d).getTime() === getMonday(today).getTime()) return 'gantt-today-line';
      } else {
        if (
          d.getDate() === 1 &&
          d.getFullYear() === today.getFullYear() &&
          d.getMonth() === today.getMonth()
        ) {
          return 'gantt-today-line';
        }
      }
      return '';
    },
    [scaleUnit]
  );

  const { tasks, scales } = useMemo(() => {
    if (!actividades.length) {
      return {
        tasks: [] as SvarTask[],
        scales: [
          { unit: 'month' as const, step: 1, format: 'MMMM yyyy' },
          { unit: scaleUnit, step: scaleUnit === 'month' ? 1 : 1, format: scaleUnit === 'day' ? 'd' : scaleUnit === 'week' ? 'w' : 'd' },
        ],
      };
    }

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

    const taskList: SvarTask[] = [];

    for (const compId of sortedComponentIds) {
      const { nombre: compNombre, actividades: compActividades } = byComponent.get(compId)!;
      const sorted = [...compActividades].sort(
        (x, y) => (x.fechaInicio || '').localeCompare(y.fechaInicio || '')
      );

      const summaryId = COMPONENT_ID_OFFSET + compId;
      let minStart: Date | null = null;
      let maxEnd: Date | null = null;
      const childTasks: SvarTask[] = [];

      for (const a of sorted) {
        const start = parseDate(a.fechaInicio);
        const end = parseDate(a.fechaFin);
        if (!minStart || start < minStart) minStart = start;
        if (!maxEnd || end > maxEnd) maxEnd = end;

        const name = a.actividad.length > 80 ? a.actividad.slice(0, 77) + '...' : a.actividad;
        const durationDays = daysBetween(start, end);
        childTasks.push({
          id: a.id,
          text: name,
          start,
          end,
          duration: durationDays,
          progress: progressFromEstado(a.estadoActividadEjecucion),
          type: 'task',
          parent: summaryId,
        });
      }

      if (minStart && maxEnd) {
        const summaryDuration = daysBetween(minStart, maxEnd);
        taskList.push({
          id: summaryId,
          text: compNombre,
          start: minStart,
          end: maxEnd,
          duration: summaryDuration,
          progress: 0,
          type: 'summary',
          parent: 0,
          open: false,
        });
        taskList.push(...childTasks);
      }
    }

    const scalesConfig = [
      { unit: 'month' as const, step: 1, format: formatMonthYear },
      {
        unit: scaleUnit,
        step: 1,
        format:
          scaleUnit === 'day'
            ? formatDayLabel
            : scaleUnit === 'week'
              ? formatWeekLabel
              : formatDayLabel,
      },
    ];

    return { tasks: taskList, scales: scalesConfig };
  }, [actividades, scaleUnit]);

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
        <label htmlFor="svar-gantt-view" className="text-gray-600 text-sm font-medium">
          Vista:
        </label>
        <select
          id="svar-gantt-view"
          value={scaleUnit}
          onChange={(e) => setScaleUnit(e.target.value as 'day' | 'week' | 'month')}
          className="px-3 py-1.5 border border-gray-300 rounded-lg bg-white text-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
        >
          <option value="day">Días</option>
          <option value="week">Semanas</option>
          <option value="month">Meses</option>
        </select>
      </div>
      <div
        className="min-w-0 cronograma-gantt-readonly"
        style={{ height, minHeight: 280, width: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
      >
        <Willow>
          <Gantt
            tasks={tasks}
            scales={scales}
            taskTemplate={BarLabelDuration}
            highlightTime={highlightTime}
            readonly={true}
            cellWidth={scaleUnit === 'month' ? 100 : 35}
            columns={[
              { id: 'text', header: 'Actividad', flexgrow: 2, sort: true },
              { id: 'start', header: 'Fecha inicio', align: 'center', sort: true },
              { id: 'end', header: 'Fecha de finalización', align: 'center', sort: true },
            ]}
          />
        </Willow>
      </div>
    </div>
  );
}
