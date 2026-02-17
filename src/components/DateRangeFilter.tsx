'use client';

import { useCallback } from 'react';
import { FiCalendar, FiX } from 'react-icons/fi';

export interface DateRange {
  from: string;
  to: string;
}

interface DateRangeFilterProps {
  value: DateRange;
  onChange: (range: DateRange) => void;
  label?: string;
}

export default function DateRangeFilter({
  value,
  onChange,
  label = 'Rango de fechas',
}: DateRangeFilterProps) {
  const handleFromChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const from = e.target.value;
      onChange({
        from,
        to: value.to && from && value.to < from ? from : value.to,
      });
    },
    [value.to, onChange]
  );

  const handleToChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const to = e.target.value;
      onChange({
        from: value.from && to && value.from > to ? to : value.from,
        to,
      });
    },
    [value.from, onChange]
  );

  const handleClear = useCallback(() => {
    onChange({ from: '', to: '' });
  }, [onChange]);

  const hasValue = value.from || value.to;

  return (
    <div className="flex flex-col gap-1">
      <label className="block text-xs font-medium text-gray-600">{label}</label>
      <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap">
        <div className="relative flex-1 min-w-[130px]">
          <FiCalendar
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
            size={14}
          />
          <input
            type="date"
            value={value.from}
            onChange={handleFromChange}
            max={value.to || undefined}
            className="w-full pl-8 pr-2 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            title="Fecha inicial"
          />
        </div>
        <span className="text-xs text-gray-400 select-none shrink-0">—</span>
        <div className="relative flex-1 min-w-[130px]">
          <FiCalendar
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
            size={14}
          />
          <input
            type="date"
            value={value.to}
            onChange={handleToChange}
            min={value.from || undefined}
            className="w-full pl-8 pr-2 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            title="Fecha final"
          />
        </div>
        {hasValue && (
          <button
            type="button"
            onClick={handleClear}
            className="p-1.5 text-gray-400 hover:text-gray-600 shrink-0"
            title="Limpiar rango"
          >
            <FiX size={16} />
          </button>
        )}
      </div>
    </div>
  );
}
