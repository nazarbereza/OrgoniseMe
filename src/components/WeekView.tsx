"use client";

import { useRef, useEffect, useState } from "react";
import { format, isToday, parseISO } from "date-fns";
import { CalendarEvent, COLOR_MAP } from "@/types";
import {
  getWeekDays,
  getEventsForDay,
  HOUR_HEIGHT,
  HOURS,
  formatHour,
  arrangeEventsForTimeGrid,
} from "@/lib/utils";

interface WeekViewProps {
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
  startClientY: number;
  dayIdx: number;
  currentDayIdx: number;
  clickOffsetY: number;
}

function CurrentTimeLine() {
  const now = new Date();
  const top = (now.getHours() * 60 + now.getMinutes()) / 60 * HOUR_HEIGHT;
  return (
    <div className="absolute left-0 right-0 z-20 pointer-events-none" style={{ top }}>
      <div className="flex items-center">
        <div className="w-2.5 h-2.5 rounded-full bg-[#FF3B30] -ml-1.5 flex-shrink-0" />
        <div className="flex-1 h-px bg-[#FF3B30]" />
      </div>
    </div>
  );
}

export default function WeekView({
  currentDate,
  events,
  onTimeSlotClick,
  onEventClick,
  onEventUpdate,
}: WeekViewProps) {
  const weekDays = getWeekDays(currentDate);
  const scrollRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState<DragState | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      const now = new Date();
      scrollRef.current.scrollTop = Math.max(0, (now.getHours() - 1) * HOUR_HEIGHT);
    }
  }, []);

  useEffect(() => {
    if (!dragging) return;

    const computePosition = (clientX: number, clientY: number) => {
      if (!gridRef.current) return;
      const gridRect = gridRef.current.getBoundingClientRect();
      const colWidth = gridRect.width / weekDays.length;
      const relX = clientX - gridRect.left;
      const newDayIdx = Math.min(Math.max(Math.floor(relX / colWidth), 0), weekDays.length - 1);
      const relY = clientY - gridRect.top + (scrollRef.current?.scrollTop ?? 0);
      const rawTop = relY - dragging.clickOffsetY;
      const snap = HOUR_HEIGHT / 4;
      const snappedTop = Math.round(rawTop / snap) * snap;
      const clampedTop = Math.max(0, Math.min(snappedTop, HOUR_HEIGHT * 24 - dragging.height));
      setDragging(prev => prev ? { ...prev, currentTop: clampedTop, currentDayIdx: newDayIdx } : null);
    };

    const onMouseMove = (e: MouseEvent) => computePosition(e.clientX, e.clientY);
    const onTouchMove = (e: TouchEvent) => { e.preventDefault(); computePosition(e.touches[0].clientX, e.touches[0].clientY); };

    const commitDrag = () => {
      if (!dragging) return;
      const minutes = (dragging.currentTop / HOUR_HEIGHT) * 60;
      const hours = Math.floor(minutes / 60);
      const mins = Math.round(minutes % 60);
      const origStart = parseISO(dragging.event.start);
      const origEnd = parseISO(dragging.event.end);
      const durationMs = origEnd.getTime() - origStart.getTime();
      const targetDay = weekDays[dragging.currentDayIdx];
      const newStart = new Date(targetDay);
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
  }, [dragging, weekDays, onEventUpdate]);

  return (
    <div className="flex flex-col h-full">
      {/* Day headers */}
      <div className="flex border-b border-gray-200 bg-white flex-shrink-0">
        <div className="w-14 flex-shrink-0" />
        {weekDays.map((day, i) => {
          const today = isToday(day);
          return (
            <div key={i} className="flex-1 text-center py-2 border-l border-gray-200">
              <div className={`text-xs font-medium uppercase tracking-wide ${today ? "text-[#FF3B30]" : "text-gray-500"}`}>
                {format(day, "EEE")}
              </div>
              <div
                className={`text-xl font-semibold mx-auto w-9 h-9 flex items-center justify-center rounded-full ${
                  today ? "bg-[#FF3B30] text-white" : "text-gray-900 hover:bg-gray-100"
                }`}
              >
                {format(day, "d")}
              </div>
            </div>
          );
        })}
      </div>

      {/* Scrollable time grid */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        <div ref={gridRef} className="flex" style={{ minHeight: HOUR_HEIGHT * 24 }}>
          {/* Time labels */}
          <div className="w-14 flex-shrink-0 relative">
            {HOURS.map((hour) => (
              <div
                key={hour}
                className="absolute right-2 flex items-start"
                style={{ top: hour * HOUR_HEIGHT - 8, height: HOUR_HEIGHT }}
              >
                {hour > 0 && (
                  <span className="text-[10px] text-gray-400 font-medium whitespace-nowrap">
                    {formatHour(hour)}
                  </span>
                )}
              </div>
            ))}
          </div>

          {/* Day columns */}
          {weekDays.map((day, di) => {
            const dayEvents = getEventsForDay(events, day).filter(e => !e.isAllDay);
            const arranged = arrangeEventsForTimeGrid(dayEvents);
            const today = isToday(day);
            const isDragTarget = dragging?.currentDayIdx === di;
            const dragColors = dragging ? COLOR_MAP[dragging.event.color] : null;

            return (
              <div
                key={di}
                className={`flex-1 border-l border-gray-200 relative ${today ? "bg-blue-50/30" : ""} ${isDragTarget ? "bg-violet-50/20" : ""}`}
                style={{ height: HOUR_HEIGHT * 24 }}
              >
                {HOURS.map((hour) => (
                  <div
                    key={hour}
                    className="absolute left-0 right-0 border-t border-gray-100"
                    style={{ top: hour * HOUR_HEIGHT }}
                    onClick={() => !dragging && onTimeSlotClick(day, hour)}
                  />
                ))}
                {HOURS.map((hour) => (
                  <div
                    key={`h${hour}`}
                    className="absolute left-0 right-0 border-t border-gray-50"
                    style={{ top: hour * HOUR_HEIGHT + HOUR_HEIGHT / 2 }}
                  />
                ))}

                {today && <CurrentTimeLine />}

                {/* Events (skip the one being dragged) */}
                {arranged
                  .filter(ev => !dragging || ev.id !== dragging.event.id)
                  .map((event) => {
                    const colors = COLOR_MAP[event.color];
                    const width = `${(1 / event.totalColumns) * 100}%`;
                    const left = `${(event.column / event.totalColumns) * 100}%`;
                    return (
                      <div
                        key={event.id}
                        className="absolute rounded-lg px-1.5 py-1 overflow-hidden cursor-grab hover:opacity-90 transition-opacity z-10"
                        style={{
                          top: event.top + 1,
                          height: Math.max(event.height - 2, 18),
                          left,
                          width,
                          backgroundColor: colors.light,
                          borderLeft: `3px solid ${colors.border}`,
                        }}
                        onMouseDown={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                          const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                          const scrollTop = scrollRef.current?.scrollTop ?? 0;
                          setDragging({
                            event,
                            originalTop: event.top,
                            currentTop: event.top,
                            height: event.height,
                            startClientY: e.clientY,
                            dayIdx: di,
                            currentDayIdx: di,
                            clickOffsetY: e.clientY - rect.top,
                          });
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onEventClick(event);
                        }}
                      >
                        <div className="text-[11px] font-semibold truncate leading-tight" style={{ color: colors.text }}>
                          {event.title}
                        </div>
                        {event.height > 36 && (
                          <div className="text-[10px] truncate" style={{ color: colors.text, opacity: 0.75 }}>
                            {format(parseISO(event.start), "h:mm")} – {format(parseISO(event.end), "h:mm a")}
                          </div>
                        )}
                      </div>
                    );
                  })}

                {/* Drag ghost */}
                {dragging && isDragTarget && dragColors && (
                  <div
                    className="absolute rounded-lg px-1.5 py-1 overflow-hidden pointer-events-none z-30"
                    style={{
                      top: dragging.currentTop + 1,
                      height: Math.max(dragging.height - 2, 18),
                      left: 0,
                      right: 0,
                      backgroundColor: dragColors.light,
                      borderLeft: `3px solid ${dragColors.border}`,
                      boxShadow: "0 4px 16px rgba(0,0,0,0.18)",
                      opacity: 0.9,
                    }}
                  >
                    <div className="text-[11px] font-semibold truncate leading-tight" style={{ color: dragColors.text }}>
                      {dragging.event.title}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
