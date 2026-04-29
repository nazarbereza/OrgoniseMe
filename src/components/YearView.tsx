"use client";

import {
  format,
  startOfYear,
  endOfYear,
  eachMonthOfInterval,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isToday,
  isSameMonth,
} from "date-fns";
import { CalendarEvent } from "@/types";
import { getEventsForDay } from "@/lib/utils";

interface YearViewProps {
  currentDate: Date;
  events: CalendarEvent[];
  onMonthClick: (date: Date) => void;
}

const SHORT_DAYS = ["S", "M", "T", "W", "T", "F", "S"];

function MiniMonth({
  month,
  events,
  onClick,
}: {
  month: Date;
  events: CalendarEvent[];
  onClick: () => void;
}) {
  const gridStart = startOfWeek(startOfMonth(month), { weekStartsOn: 0 });
  const gridEnd = endOfWeek(endOfMonth(month), { weekStartsOn: 0 });
  const days = eachDayOfInterval({ start: gridStart, end: gridEnd });
  const isThisMonth = isSameMonth(month, new Date());

  return (
    <div
      onClick={onClick}
      className="bg-white rounded-2xl p-4 cursor-pointer hover:shadow-md transition-all hover:scale-[1.01] border border-gray-100 select-none"
    >
      <div
        className={`text-sm font-semibold mb-3 ${
          isThisMonth ? "text-violet-600" : "text-gray-800"
        }`}
      >
        {format(month, "MMMM")}
      </div>

      <div className="grid grid-cols-7">
        {SHORT_DAYS.map((d, i) => (
          <div key={i} className="text-[9px] text-gray-400 text-center pb-1 font-medium">
            {d}
          </div>
        ))}
        {days.map((day, i) => {
          const inMonth = isSameMonth(day, month);
          const today = isToday(day);
          const hasEvents = inMonth && getEventsForDay(events, day).length > 0;

          return (
            <div key={i} className="flex flex-col items-center py-px">
              <div
                className={`w-5 h-5 flex items-center justify-center rounded-full text-[10px] font-medium
                  ${today ? "bg-[#FF3B30] text-white" : ""}
                  ${!today && inMonth ? "text-gray-700" : "text-gray-300"}
                `}
              >
                {format(day, "d")}
              </div>
              {hasEvents && !today && (
                <div className="w-1 h-1 rounded-full bg-violet-400 mt-px" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function YearView({ currentDate, events, onMonthClick }: YearViewProps) {
  const months = eachMonthOfInterval({
    start: startOfYear(currentDate),
    end: endOfYear(currentDate),
  });

  return (
    <div className="flex-1 overflow-y-auto p-6 bg-gray-50">
      <div className="grid grid-cols-3 gap-4 max-w-4xl mx-auto xl:grid-cols-4">
        {months.map((month) => (
          <MiniMonth
            key={month.toISOString()}
            month={month}
            events={events}
            onClick={() => onMonthClick(month)}
          />
        ))}
      </div>
    </div>
  );
}
