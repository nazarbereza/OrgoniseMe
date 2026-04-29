"use client";

import { CalendarDays, Plus, Sparkles } from "lucide-react";

interface BottomNavProps {
  onNewEvent: () => void;
  onOpenAI: () => void;
  aiOpen: boolean;
}

export default function BottomNav({ onNewEvent, onOpenAI, aiOpen }: BottomNavProps) {
  return (
    <div
      className="flex md:hidden items-center justify-around bg-white border-t border-gray-200 flex-shrink-0"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 8px)", paddingTop: "8px" }}
    >
      {/* Calendar (decorative — already visible) */}
      <div className="flex flex-col items-center gap-1 px-6 py-1">
        <CalendarDays className="w-6 h-6 text-violet-600" />
        <span className="text-[10px] font-medium text-violet-600">Calendar</span>
      </div>

      {/* Add event — floating centre button */}
      <button
        onClick={onNewEvent}
        className="flex flex-col items-center gap-1 -mt-5"
      >
        <div className="w-14 h-14 rounded-full bg-gradient-to-br from-violet-500 to-blue-500 flex items-center justify-center shadow-lg">
          <Plus className="w-7 h-7 text-white" />
        </div>
        <span className="text-[10px] font-medium text-gray-400 mt-0.5">Add</span>
      </button>

      {/* AI Assistant */}
      <button
        onClick={onOpenAI}
        className="flex flex-col items-center gap-1 px-6 py-1"
      >
        <Sparkles className={`w-6 h-6 ${aiOpen ? "text-violet-600" : "text-gray-400"}`} />
        <span className={`text-[10px] font-medium ${aiOpen ? "text-violet-600" : "text-gray-400"}`}>
          AI
        </span>
      </button>
    </div>
  );
}
