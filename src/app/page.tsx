"use client";

import { useState, useEffect, useCallback } from "react";
import {
  addMonths, subMonths, addWeeks, subWeeks,
  addDays, subDays, addYears, subYears,
} from "date-fns";

import Sidebar from "@/components/Sidebar";
import CalendarHeader from "@/components/CalendarHeader";
import MonthView from "@/components/MonthView";
import WeekView from "@/components/WeekView";
import DayView from "@/components/DayView";
import YearView from "@/components/YearView";
import EventModal from "@/components/EventModal";
import AIChat from "@/components/AIChat";
import LoginPage from "@/components/LoginPage";

import { CalendarEvent, CalendarView, ChatMessage, CalendarTag, DEFAULT_TAGS } from "@/types";
import { generateId } from "@/lib/utils";
import { getCurrentUser, clearSession, User } from "@/lib/auth";
import { Sparkles } from "lucide-react";

function EmptyState({ onOpenAI }: { onOpenAI: () => void }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
      <div className="text-center px-8 py-10 max-w-sm pointer-events-auto">
        <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-violet-100 to-blue-100 flex items-center justify-center">
          <Sparkles className="w-8 h-8 text-violet-500" />
        </div>
        <h2 className="text-lg font-semibold text-gray-800 mb-2">Your calendar is empty</h2>
        <p className="text-sm text-gray-500 mb-5 leading-relaxed">
          Let the AI assistant build your personalised schedule — just tell it what you have going on.
        </p>
        <button
          onClick={onOpenAI}
          className="px-5 py-2.5 bg-gradient-to-r from-violet-500 to-blue-500 text-white text-sm font-medium rounded-xl hover:from-violet-600 hover:to-blue-600 transition-all shadow-md"
        >
          Build My Schedule with AI
        </button>
      </div>
    </div>
  );
}

export default function HomePage() {
  const [user, setUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [tags, setTags] = useState<CalendarTag[]>(DEFAULT_TAGS);
  const [view, setView] = useState<CalendarView>("month");
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [newEventDate, setNewEventDate] = useState<Date | null>(null);
  const [showEventModal, setShowEventModal] = useState(false);
  const [showAIChat, setShowAIChat] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [showToast, setShowToast] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  // Auth check on mount
  useEffect(() => {
    const u = getCurrentUser();
    setUser(u);
    setAuthChecked(true);
  }, []);

  // Load user-specific data once user is known
  useEffect(() => {
    if (!user) return;
    try {
      const ev = localStorage.getItem(`orgoniseme_events_${user.id}`);
      const ch = localStorage.getItem(`orgoniseme_chat_${user.id}`);
      const tg = localStorage.getItem(`orgoniseme_tags_${user.id}`);
      if (ev) setEvents(JSON.parse(ev));
      if (ch) setChatMessages(JSON.parse(ch));
      if (tg) setTags(JSON.parse(tg));
    } catch {}
    setHydrated(true);
  }, [user]);

  // Persist events
  useEffect(() => {
    if (!hydrated || !user) return;
    localStorage.setItem(`orgoniseme_events_${user.id}`, JSON.stringify(events));
  }, [events, hydrated, user]);

  // Persist chat
  useEffect(() => {
    if (!hydrated || !user) return;
    localStorage.setItem(`orgoniseme_chat_${user.id}`, JSON.stringify(chatMessages));
  }, [chatMessages, hydrated, user]);

  // Persist tags
  useEffect(() => {
    if (!hydrated || !user) return;
    localStorage.setItem(`orgoniseme_tags_${user.id}`, JSON.stringify(tags));
  }, [tags, hydrated, user]);

  const showToastMessage = (msg: string) => {
    setShowToast(msg);
    setTimeout(() => setShowToast(null), 3000);
  };

  const handleLogout = () => {
    clearSession();
    setUser(null);
    setHydrated(false);
    setEvents([]);
    setChatMessages([]);
    setTags(DEFAULT_TAGS);
  };

  // Navigation
  const handleNavigate = useCallback(
    (dir: "prev" | "next" | "today") => {
      if (dir === "today") { setCurrentDate(new Date()); return; }
      const delta = dir === "next" ? 1 : -1;
      setCurrentDate((prev) => {
        if (view === "year")  return delta > 0 ? addYears(prev, 1)  : subYears(prev, 1);
        if (view === "month") return delta > 0 ? addMonths(prev, 1) : subMonths(prev, 1);
        if (view === "week")  return delta > 0 ? addWeeks(prev, 1)  : subWeeks(prev, 1);
        return delta > 0 ? addDays(prev, 1) : subDays(prev, 1);
      });
    },
    [view]
  );

  // CRUD
  const handleSaveEvent = (eventData: CalendarEvent) => {
    setEvents((prev) => {
      const exists = prev.find((e) => e.id === eventData.id);
      if (exists) return prev.map((e) => (e.id === eventData.id ? eventData : e));
      return [...prev, eventData];
    });
    setShowEventModal(false);
    setEditingEvent(null);
    setNewEventDate(null);
  };

  const handleDeleteEvent = (id: string) => {
    setEvents((prev) => prev.filter((e) => e.id !== id));
    setShowEventModal(false);
    setEditingEvent(null);
  };

  const handleDateClick = (date: Date) => {
    setSelectedDate(date);
    setCurrentDate(date);
  };

  const handleTimeSlotClick = (date: Date, hour: number) => {
    const d = new Date(date);
    d.setHours(hour, 0, 0, 0);
    setNewEventDate(d);
    setEditingEvent(null);
    setShowEventModal(true);
  };

  const handleEventClick = (event: CalendarEvent) => {
    setEditingEvent(event);
    setShowEventModal(true);
  };

  const handleNewEvent = () => {
    setNewEventDate(new Date());
    setEditingEvent(null);
    setShowEventModal(true);
  };

  const handleEventsGenerated = (newEvents: CalendarEvent[]) => {
    setEvents((prev) => [
      ...prev.filter((e) => !e.isAIGenerated),
      ...newEvents.map((e) => ({
        ...e,
        id: e.id || generateId(),
        isAIGenerated: true,
      })),
    ]);
    showToastMessage(`✓ ${newEvents.length} events added to your calendar`);
  };

  const handleSelectDate = (date: Date) => {
    setCurrentDate(date);
    setSelectedDate(date);
  };

  // Year view: click a month → go to that month view
  const handleMonthClick = (date: Date) => {
    setCurrentDate(date);
    setView("month");
  };

  if (!authChecked) return null;
  if (!user) return <LoginPage onAuthenticated={setUser} />;
  if (!hydrated) return null;

  return (
    <div className="flex h-screen overflow-hidden bg-white">
      <Sidebar
        currentDate={currentDate}
        userName={user.name}
        onSelectDate={handleSelectDate}
        onNewEvent={handleNewEvent}
        onOpenAI={() => setShowAIChat(true)}
        tags={tags}
        onTagsChange={setTags}
        onLogout={handleLogout}
      />

      {/* Main calendar area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <CalendarHeader
          currentDate={currentDate}
          view={view}
          onNavigate={handleNavigate}
          onViewChange={setView}
          onOpenAI={() => setShowAIChat((v) => !v)}
        />

        <div className="flex-1 overflow-hidden relative flex">
          <div className="flex-1 overflow-hidden relative">
            {view === "month" && (
              <MonthView
                currentDate={currentDate}
                events={events}
                selectedDate={selectedDate}
                onDateClick={handleDateClick}
                onEventClick={handleEventClick}
                onEventUpdate={handleSaveEvent}
              />
            )}
            {view === "week" && (
              <WeekView
                currentDate={currentDate}
                events={events}
                onTimeSlotClick={handleTimeSlotClick}
                onEventClick={handleEventClick}
                onEventUpdate={handleSaveEvent}
              />
            )}
            {view === "day" && (
              <DayView
                currentDate={currentDate}
                events={events}
                onTimeSlotClick={handleTimeSlotClick}
                onEventClick={handleEventClick}
                onEventUpdate={handleSaveEvent}
              />
            )}
            {view === "year" && (
              <YearView
                currentDate={currentDate}
                events={events}
                onMonthClick={handleMonthClick}
              />
            )}

            {events.length === 0 && view !== "year" && (
              <EmptyState onOpenAI={() => setShowAIChat(true)} />
            )}
          </div>

          {/* AI Chat panel */}
          {showAIChat && (
            <AIChat
              messages={chatMessages}
              onMessagesChange={
                setChatMessages as (updater: ChatMessage[] | ((prev: ChatMessage[]) => ChatMessage[])) => void
              }
              onEventsGenerated={handleEventsGenerated}
              onClose={() => setShowAIChat(false)}
            />
          )}
        </div>
      </div>

      {/* Event Modal */}
      {showEventModal && (
        <EventModal
          event={editingEvent}
          defaultDate={newEventDate}
          tags={tags}
          onSave={handleSaveEvent}
          onDelete={handleDeleteEvent}
          onClose={() => {
            setShowEventModal(false);
            setEditingEvent(null);
            setNewEventDate(null);
          }}
        />
      )}

      {/* Toast */}
      {showToast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 fade-in">
          <div className="px-5 py-3 bg-gray-900 text-white text-sm font-medium rounded-xl shadow-xl">
            {showToast}
          </div>
        </div>
      )}
    </div>
  );
}
