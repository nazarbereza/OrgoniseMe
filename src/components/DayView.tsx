"use client";

import { useRef, useEffect, useState } from "react";
import { format, isToday, parseISO } from "date-fns";
import { CalendarEvent, COLOR_MAP } from "@/types";
import {
  getEventsForDay,
  HOUR_HEIGHT,
  HOURS,
  formatHour,
  arrangeEventsForTimeGrid,
} from "@/lib/utils";

interface DayViewProps {
  currentDate: Date;
  events: CalendarEvent[];
  onTimeSlotClick: (date: Date, hour: number) => void;
  onEventClick: (event: CalendarEvent) => void;
  onEventUpdate: (event: CalendarEvent) => void;
}

interface DragState {
  event: CalendarEvent;
  originalTop: number;
  currentTop: number;
  height: number;
  clickOffsetY: number;
}

export default function DayView({
  currentDate,
  events,
  onTimeSlotClick,
  onEventClick,
  onEventUpdate,
}: DayViewProps) {
  const dayEvents = getEventsForDay(events, currentDate).filter(e => !e.isAllDay);
  const arranged = arrangeEventsForTimeGrid(dayEvents);
  const today = isToday(currentDate);
  const scrollRef = useRef<HTMLDivElement>(null);
  const columnRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState<DragState | null>(null);

  const nowTop = (new Date().getHours() * 60 + new Date().getMinutes()) / 60 * HOUR_HEIGHT;

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = Math.max(0, (new Date().getHours() - 1) * HOUR_HEIGHT);
    }
  }, []);

  useEffect(() => {
    if (!dragging) return;

    const computePos = (clientY: number) => {
      if (!columnRef.current) return;
      const rect = columnRef.current.getBoundingClientRect();
      const relY = clientY - rect.top + (scrollRef.current?.scrollTop ?? 0);
      const rawTop = relY - dragging.clickOffsetY;
      const snap = HOUR_HEIGHT / 4;
      const clamped = Math.max(0, Math.min(Math.round(rawTop / snap) * snap, HOUR_HEIGHT * 24 - dragging.height));
      setDragging(prev => prev ? { ...prev, currentTop: clamped } : null);
    };

    const onMouseMove = (e: MouseEvent) => computePos(e.clientY);
    const onTouchMove = (e: TouchEvent) => { e.preventDefault(); computePos(e.touches[0].clientY); };

    const commitDrag = () => {
      if (!dragging) return;
      const minutes = (dragging.currentTop / HOUR_HEIGHT) * 60;
      const hours = Math.floor(minutes / 60);
      const mins = Math.round(minutes % 60);
      const origStart = parseISO(dragging.event.start);
      const origEnd = parseISO(dragging.event.end);
      const durationMs = origEnd.getTime() - origStart.getTime();
      const newStart = new Date(currentDate);
      newStart.setHours(hours, mins, 0, 0);
      const newEnd = new Date(newStart.getTime() + durationMs);
      onEventUpdate({
        ...dragging.event,
        start: format(newStart, "yyyy-MM-dd'T'HH:mm:ss"),
        end: format(newEnd, "yyyy-MM-dd'T'HH:mm:ss"),
      });
      setDragging(null);
    };

    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mouseup", commitDrag);
    document.addEventListener("touchmove", onTouchMove, { passive: false });
    document.addEventListener("touchend", commitDrag);
    document.body.style.cursor = "grabbing";
    document.body.style.userSelect = "none";
    return () => {
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseup", commitDrag);
      document.removeEventListener("touchmove", onTouchMove);
      document.removeEventListener("touchend", commitDrag);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [dragging, currentDate, onEventUpdate]);

  return (
    <div className="flex flex-col h-full">
      {/* Day header */}
      <div className="flex items-center gap-3 px-6 py-3 border-b border-gray-200 bg-white flex-shrink-0">
        <div
          className={`text-3xl font-semibold w-12 h-12 flex items-center justify-center rounded-full ${
            today ? "bg-[#FF3B30] text-white" : "text-gray-900"
          }`}
        >
          {format(currentDate, "d")}
        </div>
        <div>
          <div className={`text-sm font-medium ${today ? "text-[#FF3B30]" : "text-gray-500"}`}>
            {format(currentDate, "EEEE")}
          </div>
          <div className="text-xs text-gray-400">{format(currentDate, "MMMM yyyy")}</div>
        </div>
      </div>

      {/* Scrollable time grid */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        <div className="flex" style={{ minHeight: HOUR_HEIGHT * 24 }}>
          {/* Time labels */}
          <div className="w-16 flex-shrink-0 relative">
            {HOURS.map((hour) => (
              <div
                key={hour}
                className="absolute right-3 flex items-start"
                style={{ top: hour * HOUR_HEIGHT - 8, height: HOUR_HEIGHT }}
              >
                {hour > 0 && (
                  <span className="text-[11px] text-gray-400 font-medium whitespace-nowrap">
                    {formatHour(hour)}
                  </span>
                )}
              </div>
            ))}
          </div>

          {/* Day column */}
          <div
            ref={columnRef}
            className={`flex-1 border-l border-gray-200 relative ${today ? "bg-blue-50/20" : ""}`}
            style={{ height: HOUR_HEIGHT * 24 }}
          >
            {HOURS.map((hour) => (
              <div
                key={hour}
                className="absolute left-0 right-0 border-t border-gray-100"
                style={{ top: hour * HOUR_HEIGHT }}
                onClick={() => !dragging && onTimeSlotClick(currentDate, hour)}
              />
            ))}
            {HOURS.map((hour) => (
              <div
                key={`h${hour}`}
                className="absolute left-0 right-0 border-t border-gray-50"
                style={{ top: hour * HOUR_HEIGHT + HOUR_HEIGHT / 2 }}
              />
            ))}

            {today && (
              <div className="absolute left-0 right-0 z-20 pointer-events-none" style={{ top: nowTop }}>
                <div className="flex items-center">
                  <div className="w-3 h-3 rounded-full bg-[#FF3B30] -ml-1.5 flex-shrink-0" />
                  <div className="flex-1 h-px bg-[#FF3B30]" />
                </div>
              </div>
            )}

            {/* Events (skip dragging one) */}
            {arranged
              .filter(ev => !dragging || ev.id !== dragging.event.id)
              .map((event) => {
                const colors = COLOR_MAP[event.color];
                const width = `${(1 / event.totalColumns) * 100}%`;
                const left = `${(event.column / event.totalColumns) * 100}%`;
                return (
                  <div
                    key={event.id}
                    className="absolute rounded-xl px-3 py-2 overflow-hidden cursor-grab hover:opacity-90 transition-opacity z-10"
                    style={{
                      top: event.top + 2,
                      height: Math.max(event.height - 4, 22),
                      left,
                      width,
                      backgroundColor: colors.light,
                      borderLeft: `4px solid ${colors.border}`,
                    }}
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                      setDragging({
                        event,
                        originalTop: event.top,
                        currentTop: event.top,
                        height: event.height,
                        clickOffsetY: e.clientY - rect.top,
                      });
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onEventClick(event);
                    }}
                  >
                    <div className="font-semibold text-sm truncate" style={{ color: colors.text }}>
                      {event.title}
                    </div>
                    {event.height > 40 && (
                      <div className="text-xs mt-0.5" style={{ color: colors.text, opacity: 0.75 }}>
                        {format(parseISO(event.start), "h:mm")} – {format(parseISO(event.end), "h:mm a")}
                      </div>
                    )}
                    {event.notes && event.height > 70 && (
                      <div className="text-xs mt-1 truncate" style={{ color: colors.text, opacity: 0.6 }}>
                        {event.notes}
                      </div>
                    )}
                  </div>
                );
              })}

            {/* Drag ghost */}
            {dragging && (() => {
              const colors = COLOR_MAP[dragging.event.color];
              return (
                <div
                  className="absolute rounded-xl px-3 py-2 overflow-hidden pointer-events-none z-30"
                  style={{
                    top: dragging.currentTop + 2,
                    height: Math.max(dragging.height - 4, 22),
                    left: 0,
                    right: 0,
                    backgroundColor: colors.light,
                    borderLeft: `4px solid ${colors.border}`,
                    boxShadow: "0 4px 16px rgba(0,0,0,0.18)",
                    opacity: 0.92,
                  }}
                >
                  <div className="font-semibold text-sm truncate" style={{ color: colors.text }}>
                    {dragging.event.title}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      </div>
    </div>
  );
}
