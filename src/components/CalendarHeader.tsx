"use client";

import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { CalendarView } from "@/types";
import { formatMonthYear, formatWeekRange } from "@/lib/utils";
import { format } from "date-fns";

interface CalendarHeaderProps {
  currentDate: Date;
  view: CalendarView;
  onNavigate: (dir: "prev" | "next" | "today") => void;
  onViewChange: (v: CalendarView) => void;
  onOpenAI: () => void;
}

const VIEW_LABELS: Record<CalendarView, string> = {
  day: "Day",
  week: "Week",
  month: "Month",
  year: "Year",
};

export default function CalendarHeader({
  currentDate,
  view,
  onNavigate,
  onViewChange,
  onOpenAI,
}: CalendarHeaderProps) {
  const title =
    view === "year"  ? format(currentDate, "yyyy") :
    view === "month" ? formatMonthYear(currentDate) :
    view === "week"  ? formatWeekRange(currentDate) :
    format(currentDate, "EEEE, MMMM d, yyyy");

  return (
    <div className="flex items-center justify-between px-4 md:px-5 py-3 border-b border-gray-200 bg-white flex-shrink-0">
      {/* ── Mobile layout ── */}
      <div className="flex md:hidden items-center gap-2.5 flex-1 min-w-0">
        <img src="/logo.svg" alt="OrgoniseME" className="h-7 w-7 object-contain flex-shrink-0" />
        <div className="min-w-0">
          <span className="font-bold text-gray-900 text-sm tracking-tight block leading-tight">OrgoniseME</span>
          <span className="text-xs text-gray-400 truncate block">{title}</span>
        </div>
      </div>
      <div className="flex md:hidden items-center gap-1">
        <button onClick={() => onNavigate("prev")} className="p-2 rounded-xl hover:bg-gray-100 transition-colors">
          <ChevronLeft className="w-5 h-5 text-gray-600" />
        </button>
        <button onClick={() => onNavigate("today")} className="px-3 py-1.5 text-xs font-medium text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
          Today
        </button>
        <button onClick={() => onNavigate("next")} className="p-2 rounded-xl hover:bg-gray-100 transition-colors">
          <ChevronRight className="w-5 h-5 text-gray-600" />
        </button>
      </div>

      {/* ── Desktop layout ── */}
      <div className="hidden md:flex items-center gap-3">
        <button
          onClick={() => onNavigate("today")}
          className="px-3 py-1.5 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
        >
          Today
        </button>
        <div className="flex items-center gap-1">
          <button onClick={() => onNavigate("prev")} className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors">
            <ChevronLeft className="w-4 h-4 text-gray-600" />
          </button>
          <button onClick={() => onNavigate("next")} className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors">
            <ChevronRight className="w-4 h-4 text-gray-600" />
          </button>
        </div>
        <h1 className="text-xl font-semibold text-gray-900 tracking-tight">{title}</h1>
      </div>

      <div className="hidden md:flex items-center gap-3">
        <div className="flex bg-gray-100 rounded-lg p-0.5">
          {(["day", "week", "month", "year"] as CalendarView[]).map((v) => (
            <button
              key={v}
              onClick={() => onViewChange(v)}
              className={`px-3 py-1 text-sm font-medium rounded-md transition-all ${
                view === v
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {VIEW_LABELS[v]}
            </button>
          ))}
        </div>
        <button
          onClick={onOpenAI}
          className="flex items-center gap-2 px-4 py-1.5 bg-gradient-to-r from-violet-500 to-blue-500 text-white text-sm font-medium rounded-lg hover:from-violet-600 hover:to-blue-600 transition-all shadow-sm"
        >
          <Sparkles className="w-4 h-4" />
          AI Assistant
        </button>
      </div>
    </div>
  );
}
