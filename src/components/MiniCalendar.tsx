"use client";

import { useState } from "react";
import { format, isSameDay, isToday, addMonths, subMonths } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getCalendarDays, isCurrentMonth } from "@/lib/utils";

interface MiniCalendarProps {
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
}

export default function MiniCalendar({
  selectedDate,
  onSelectDate,
}: MiniCalendarProps) {
  const [viewMonth, setViewMonth] = useState(new Date());
  const days = getCalendarDays(viewMonth);
  const dayNames = ["S", "M", "T", "W", "T", "F", "S"];

  return (
    <div className="px-3 py-2 select-none">
      {/* Month navigation */}
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold text-gray-600">
          {format(viewMonth, "MMMM yyyy")}
        </span>
        <div className="flex gap-1">
          <button
            onClick={() => setViewMonth(subMonths(viewMonth, 1))}
            className="p-0.5 rounded hover:bg-gray-200 transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5 text-gray-500" />
          </button>
          <button
            onClick={() => setViewMonth(addMonths(viewMonth, 1))}
            className="p-0.5 rounded hover:bg-gray-200 transition-colors"
          >
            <ChevronRight className="w-3.5 h-3.5 text-gray-500" />
          </button>
        </div>
      </div>

      {/* Day headers */}
      <div className="grid grid-cols-7 mb-1">
        {dayNames.map((d, i) => (
          <div
            key={i}
            className="text-center text-[10px] font-medium text-gray-400"
          >
            {d}
          </div>
        ))}
      </div>

      {/* Days grid */}
      <div className="grid grid-cols-7 gap-y-0.5">
        {days.map((day, i) => {
          const isSelected = isSameDay(day, selectedDate);
          const todayDate = isToday(day);
          const inMonth = isCurrentMonth(day, viewMonth);

          let dayClass =
            "w-6 h-6 mx-auto flex items-center justify-center rounded-full text-[11px] cursor-pointer transition-colors ";

          if (isSelected && !todayDate) {
            dayClass += "bg-blue-500 text-white font-medium";
          } else if (todayDate && isSelected) {
            dayClass += "bg-[#FF3B30] text-white font-semibold";
          } else if (todayDate) {
            dayClass += "bg-[#FF3B30] text-white font-semibold";
          } else if (inMonth) {
            dayClass += "text-gray-800 hover:bg-gray-200";
          } else {
            dayClass += "text-gray-300 hover:bg-gray-100";
          }

          return (
            <div
              key={i}
              className="flex items-center justify-center"
              onClick={() => {
                onSelectDate(day);
                setViewMonth(day);
              }}
            >
              <div className={dayClass}>{format(day, "d")}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
