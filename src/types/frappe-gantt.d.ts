declare module 'frappe-gantt' {
  interface GanttOptions {
    language?: string;
    view_mode?: string;
    header_height?: number;
    bar_height?: number;
    bar_corner_radius?: number;
    padding?: number;
    view_modes?: string[];
    date_format?: string;
    popup_trigger?: string;
    on_click?: (task: unknown) => void;
    on_date_change?: (task: unknown, start: Date, end: Date) => void;
    on_progress_change?: (task: unknown, progress: number) => void;
    on_view_change?: (mode: string) => void;
  }

  interface GanttTask {
    id: string;
    name: string;
    start: string;
    end: string;
    progress: number;
    dependencies?: string;
    custom_class?: string;
  }

  class Gantt {
    constructor(
      element: HTMLElement | SVGElement | string,
      tasks: GanttTask[],
      options?: GanttOptions
    );
    refresh(tasks: GanttTask[]): void;
    change_view_mode(mode: string): void;
    static VIEW_MODE: Record<string, string>;
  }

  export default Gantt;
}
