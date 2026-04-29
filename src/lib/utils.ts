import { CalendarEvent } from "@/types";
import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  format,
  isSameDay,
  parseISO,
} from "date-fns";

export function getCalendarDays(date: Date): Date[] {
  const monthStart = startOfMonth(date);
  const monthEnd = endOfMonth(date);
  const calStart = startOfWeek(monthStart, { weekStartsOn: 0 });
  const calEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });
  return eachDayOfInterval({ start: calStart, end: calEnd });
}

export function getWeekDays(date: Date): Date[] {
  const weekStart = startOfWeek(date, { weekStartsOn: 0 });
  const weekEnd = endOfWeek(date, { weekStartsOn: 0 });
  return eachDayOfInterval({ start: weekStart, end: weekEnd });
}

export function getEventsForDay(
  events: CalendarEvent[],
  date: Date
): CalendarEvent[] {
  return events
    .filter((event) => {
      const eventStart = parseISO(event.start);
      if (event.isAllDay) {
        const eventEnd = parseISO(event.end);
        return (
          isSameDay(eventStart, date) ||
          (eventStart <= date && eventEnd >= date)
        );
      }
      return isSameDay(eventStart, date);
    })
    .sort((a, b) => a.start.localeCompare(b.start));
}

export function formatEventTime(isoString: string): string {
  return format(parseISO(isoString), "h:mm a");
}

export function formatMonthYear(date: Date): string {
  return format(date, "MMMM yyyy");
}

export function formatWeekRange(date: Date): string {
  const start = startOfWeek(date, { weekStartsOn: 0 });
  const end = endOfWeek(date, { weekStartsOn: 0 });
  if (format(start, "MM") === format(end, "MM")) {
    return `${format(start, "MMMM d")} – ${format(end, "d, yyyy")}`;
  }
  return `${format(start, "MMM d")} – ${format(end, "MMM d, yyyy")}`;
}

export function isCurrentMonth(date: Date, currentDate: Date): boolean {
  return (
    format(date, "yyyy-MM") === format(currentDate, "yyyy-MM")
  );
}

export function generateId(): string {
  return `evt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

export const HOUR_HEIGHT = 64;

export interface ArrangedEvent extends CalendarEvent {
  column: number;
  totalColumns: number;
  top: number;
  height: number;
}

export function arrangeEventsForTimeGrid(
  events: CalendarEvent[]
): ArrangedEvent[] {
  if (!events.length) return [];

  const sorted = [...events].sort((a, b) => a.start.localeCompare(b.start));

  const arranged: ArrangedEvent[] = sorted.map((event) => {
    const start = parseISO(event.start);
    const end = parseISO(event.end);
    const startMinutes = start.getHours() * 60 + start.getMinutes();
    const endMinutes = end.getHours() * 60 + end.getMinutes();
    const duration = Math.max(endMinutes - startMinutes, 30);

    return {
      ...event,
      column: 0,
      totalColumns: 1,
      top: (startMinutes / 60) * HOUR_HEIGHT,
      height: (duration / 60) * HOUR_HEIGHT,
    };
  });

  for (let i = 0; i < arranged.length; i++) {
    const usedCols = new Set<number>();
    for (let j = 0; j < i; j++) {
      if (overlaps(arranged[i], arranged[j])) {
        usedCols.add(arranged[j].column);
      }
    }
    let col = 0;
    while (usedCols.has(col)) col++;
    arranged[i].column = col;
  }

  for (let i = 0; i < arranged.length; i++) {
    let maxCol = arranged[i].column;
    for (let j = 0; j < arranged.length; j++) {
      if (i !== j && overlaps(arranged[i], arranged[j])) {
        maxCol = Math.max(maxCol, arranged[j].column);
      }
    }
    arranged[i].totalColumns = maxCol + 1;
  }

  return arranged;
}

function overlaps(a: { start: string; end: string }, b: { start: string; end: string }): boolean {
  return a.start < b.end && a.end > b.start;
}

export const HOURS = Array.from({ length: 24 }, (_, i) => i);

export function formatHour(hour: number): string {
  if (hour === 0) return "12 AM";
  if (hour < 12) return `${hour} AM`;
  if (hour === 12) return "12 PM";
  return `${hour - 12} PM`;
}

export function extractCalendarJson(text: string): CalendarEvent[] | null {
  const match = text.match(/```calendar-json\n([\s\S]*?)\n```/);
  if (!match) return null;
  try {
    const parsed = JSON.parse(match[1]);
    return parsed.events || null;
  } catch {
    return null;
  }
}

export function stripCalendarJson(text: string): string {
  return text.replace(/```calendar-json\n[\s\S]*?\n```/, "").trim();
}
