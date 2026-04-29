"use client";

import { useState } from "react";
import { format, isToday, isSameDay, parseISO } from "date-fns";
import { CalendarEvent, COLOR_MAP } from "@/types";
import { getCalendarDays, getEventsForDay, isCurrentMonth } from "@/lib/utils";

interface MonthViewProps {
  currentDate: Date;
  events: CalendarEvent[];
  selectedDate: Date | null;
  onDateClick: (date: Date) => void;
  onEventClick: (event: CalendarEvent) => void;
  onEventUpdate: (event: CalendarEvent) => void;
}

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function MonthView({
  currentDate,
  events,
  selectedDate,
  onDateClick,
  onEventClick,
  onEventUpdate,
}: MonthViewProps) {
  const days = getCalendarDays(currentDate);
  const MAX_VISIBLE = 4;
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverDay, setDragOverDay] = useState<string | null>(null);

  const handleDrop = (targetDay: Date) => {
    if (!draggingId) return;
    const ev = events.find(e => e.id === draggingId);
    if (!ev) { setDraggingId(null); setDragOverDay(null); return; }
    const origStart = parseISO(ev.start);
    const origEnd = parseISO(ev.end);
    const durationMs = origEnd.getTime() - origStart.getTime();
    const newStart = new Date(targetDay);
    newStart.setHours(origStart.getHours(), origStart.getMinutes(), 0, 0);
    const newEnd = new Date(newStart.getTime() + durationMs);
    onEventUpdate({
      ...ev,
      start: format(newStart, "yyyy-MM-dd'T'HH:mm:ss"),
      end: format(newEnd, "yyyy-MM-dd'T'HH:mm:ss"),
    });
    setDraggingId(null);
    setDragOverDay(null);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Day name headers */}
      <div className="grid grid-cols-7 border-b border-gray-200">
        {DAY_NAMES.map((name, i) => (
          <div
            key={name}
            className={`py-2 text-center text-xs font-medium tracking-wide uppercase ${
              i === 0 || i === 6 ? "text-gray-400" : "text-gray-500"
            }`}
          >
            {name}
          </div>
        ))}
      </div>

      {/* Day grid */}
      <div
        className="flex-1 grid grid-cols-7"
        style={{ gridTemplateRows: `repeat(${days.length / 7}, 1fr)` }}
      >
        {days.map((day, i) => {
          const dayEvents = getEventsForDay(events, day);
          const inMonth = isCurrentMonth(day, currentDate);
          const today = isToday(day);
          const isSelected = selectedDate ? isSameDay(day, selectedDate) : false;
          const isWeekend = i % 7 === 0 || i % 7 === 6;
          const visible = dayEvents.slice(0, MAX_VISIBLE);
          const overflow = dayEvents.length - MAX_VISIBLE;
          const dayKey = format(day, "yyyy-MM-dd");
          const isDragOver = dragOverDay === dayKey;

          return (
            <div
              key={i}
              className={`border-b border-r border-gray-200 p-1.5 overflow-hidden cursor-pointer group transition-colors
                ${inMonth ? "bg-white" : "bg-gray-50"}
                ${isWeekend && inMonth ? "bg-[#FAFAFA]" : ""}
                ${isDragOver ? "bg-violet-50" : "hover:bg-blue-50"}
              `}
              onClick={() => onDateClick(day)}
              onDragOver={(e) => { e.preventDefault(); setDragOverDay(dayKey); }}
              onDragLeave={() => setDragOverDay(null)}
              onDrop={(e) => { e.preventDefault(); handleDrop(day); }}
            >
              {/* Day number */}
              <div className="flex justify-start mb-1">
                <div
                  className={`w-6 h-6 flex items-center justify-center rounded-full text-xs font-medium transition-colors
                    ${today ? "bg-[#FF3B30] text-white font-semibold" : ""}
                    ${isSelected && !today ? "bg-blue-500 text-white" : ""}
                    ${!today && !isSelected && inMonth ? "text-gray-800" : ""}
                    ${!today && !isSelected && !inMonth ? "text-gray-300" : ""}
                  `}
                >
                  {format(day, "d")}
                </div>
              </div>

              {/* Events */}
              <div className="space-y-0.5">
                {visible.map((event) => {
                  const colors = COLOR_MAP[event.color];
                  return (
                    <div
                      key={event.id}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData("eventId", event.id);
                        setDraggingId(event.id);
                      }}
                      onDragEnd={() => { setDraggingId(null); setDragOverDay(null); }}
                      onClick={(e) => {
                        e.stopPropagation();
                        onEventClick(event);
                      }}
                      className={`truncate text-[11px] font-medium px-1.5 py-0.5 rounded-md cursor-grab hover:opacity-80 transition-opacity ${
                        draggingId === event.id ? "opacity-40" : ""
                      }`}
                      style={{
                        backgroundColor: colors.light,
                        color: colors.text,
                        borderLeft: `2.5px solid ${colors.border}`,
                      }}
                    >
                      {event.isAllDay ? "" : `${format(new Date(event.start), "h:mm")} `}
                      {event.title}
                    </div>
                  );
                })}
                {overflow > 0 && (
                  <div className="text-[10px] text-gray-500 pl-1.5 font-medium">
                    +{overflow} more
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
