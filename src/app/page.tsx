"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  addMonths, subMonths, addWeeks, subWeeks,
  addDays, subDays, addYears, subYears,
} from "date-fns";
import type { User } from "@supabase/supabase-js";

import Sidebar from "@/components/Sidebar";
import CalendarHeader from "@/components/CalendarHeader";
import MonthView from "@/components/MonthView";
import WeekView from "@/components/WeekView";
import DayView from "@/components/DayView";
import YearView from "@/components/YearView";
import EventModal from "@/components/EventModal";
import AIChat from "@/components/AIChat";
import LoginPage from "@/components/LoginPage";
import BottomNav from "@/components/BottomNav";

import { CalendarEvent, CalendarView, ChatMessage, CalendarTag, DEFAULT_TAGS, EventColor } from "@/types";
import { generateId } from "@/lib/utils";
import { supabase } from "@/lib/supabase";
import { Sparkles } from "lucide-react";

// ── DB ↔ App mappers ──────────────────────────────────────────────────────────

function rowToEvent(r: Record<string, unknown>): CalendarEvent {
  return {
    id: r.id as string,
    title: r.title as string,
    start: r.start_time as string,
    end: r.end_time as string,
    color: (r.color as EventColor) ?? "blue",
    category: (r.category as string) ?? "personal",
    notes: (r.notes as string) ?? undefined,
    isAllDay: (r.is_all_day as boolean) ?? false,
    isAIGenerated: (r.is_ai_generated as boolean) ?? false,
  };
}

function eventToRow(e: CalendarEvent, userId: string) {
  return {
    id: e.id, user_id: userId,
    title: e.title, start_time: e.start, end_time: e.end,
    color: e.color, category: e.category,
    notes: e.notes ?? null,
    is_all_day: e.isAllDay ?? false,
    is_ai_generated: e.isAIGenerated ?? false,
  };
}

function rowToTag(r: Record<string, unknown>): CalendarTag {
  return { id: r.id as string, label: r.label as string, color: r.color as string, isDefault: r.is_default as boolean };
}

function tagToRow(t: CalendarTag, userId: string) {
  return { id: t.id, user_id: userId, label: t.label, color: t.color, is_default: t.isDefault };
}

function rowToChat(r: Record<string, unknown>): ChatMessage {
  return {
    id: r.id as string, role: r.role as "user" | "assistant",
    content: r.content as string, timestamp: r.timestamp as string,
    hasGeneratedCalendar: (r.has_generated_calendar as boolean) ?? false,
    generatedEventsCount: (r.generated_events_count as number) ?? undefined,
  };
}

function chatToRow(m: ChatMessage, userId: string) {
  return {
    id: m.id, user_id: userId, role: m.role,
    content: m.content, timestamp: m.timestamp,
    has_generated_calendar: m.hasGeneratedCalendar ?? false,
    generated_events_count: m.generatedEventsCount ?? null,
  };
}

// ── Empty state ───────────────────────────────────────────────────────────────

function EmptyState({ onOpenAI }: { onOpenAI: () => void }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
      <div className="text-center px-8 py-10 max-w-sm pointer-events-auto">
        <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-violet-100 to-blue-100 flex items-center justify-center">
          <Sparkles className="w-8 h-8 text-violet-500" />
        </div>
        <h2 className="text-lg font-semibold text-gray-800 mb-2">Your calendar is empty</h2>
        <p className="text-sm text-gray-500 mb-5 leading-relaxed">
          Let the AI assistant build your personalised schedule.
        </p>
        <button
          onClick={onOpenAI}
          className="px-5 py-3 bg-gradient-to-r from-violet-500 to-blue-500 text-white text-sm font-semibold rounded-2xl hover:from-violet-600 hover:to-blue-600 transition-all shadow-lg"
        >
          Build My Schedule with AI
        </button>
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function HomePage() {
  const [user, setUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [tags, setTags] = useState<CalendarTag[]>(DEFAULT_TAGS);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  const [view, setView] = useState<CalendarView>("month");
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [newEventDate, setNewEventDate] = useState<Date | null>(null);
  const [showEventModal, setShowEventModal] = useState(false);
  const [showAIChat, setShowAIChat] = useState(false);
  const [showToast, setShowToast] = useState<string | null>(null);

  const swipeTouchX = useRef(0);
  const swipeTouchY = useRef(0);
  const chatSaveTimer = useRef<NodeJS.Timeout | null>(null);

  // Auth state listener
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setAuthChecked(true);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Load data when user is known
  useEffect(() => {
    if (!user) { setHydrated(false); return; }
    loadUserData(user.id);
  }, [user]);

  const loadUserData = async (userId: string) => {
    const [{ data: evData }, { data: tgData }, { data: chData }] = await Promise.all([
      supabase.from("events").select("*").eq("user_id", userId).order("created_at"),
      supabase.from("tags").select("*").eq("user_id", userId).order("created_at"),
      supabase.from("chat_messages").select("*").eq("user_id", userId).order("created_at"),
    ]);

    if (evData) setEvents(evData.map(rowToEvent));

    if (tgData && tgData.length > 0) {
      setTags(tgData.map(rowToTag));
    } else {
      // First login — seed default tags
      await supabase.from("tags").insert(DEFAULT_TAGS.map(t => tagToRow(t, userId)));
      setTags(DEFAULT_TAGS);
    }

    if (chData) setChatMessages(chData.map(rowToChat));

    setHydrated(true);
  };

  // Save chat to Supabase (debounced — avoids writes during streaming)
  useEffect(() => {
    if (!user || !hydrated) return;
    if (chatSaveTimer.current) clearTimeout(chatSaveTimer.current);
    chatSaveTimer.current = setTimeout(async () => {
      await supabase.from("chat_messages").delete().eq("user_id", user.id);
      if (chatMessages.length > 0) {
        await supabase.from("chat_messages").insert(chatMessages.map(m => chatToRow(m, user.id)));
      }
    }, 1500);
  }, [chatMessages, user, hydrated]);

  const showToastMessage = (msg: string) => {
    setShowToast(msg);
    setTimeout(() => setShowToast(null), 3000);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setHydrated(false);
    setEvents([]);
    setChatMessages([]);
    setTags(DEFAULT_TAGS);
  };

  const handleNavigate = useCallback(
    (dir: "prev" | "next" | "today") => {
      if (dir === "today") { setCurrentDate(new Date()); return; }
      const d = dir === "next" ? 1 : -1;
      setCurrentDate(prev => {
        if (view === "year")  return d > 0 ? addYears(prev, 1)  : subYears(prev, 1);
        if (view === "month") return d > 0 ? addMonths(prev, 1) : subMonths(prev, 1);
        if (view === "week")  return d > 0 ? addWeeks(prev, 1)  : subWeeks(prev, 1);
        return d > 0 ? addDays(prev, 1) : subDays(prev, 1);
      });
    },
    [view]
  );

  const onTouchStart = (e: React.TouchEvent) => {
    swipeTouchX.current = e.touches[0].clientX;
    swipeTouchY.current = e.touches[0].clientY;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (showAIChat) return;
    const dx = e.changedTouches[0].clientX - swipeTouchX.current;
    const dy = e.changedTouches[0].clientY - swipeTouchY.current;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5 && view !== "year") {
      handleNavigate(dx < 0 ? "next" : "prev");
    }
  };

  // CRUD — each operation updates state + Supabase immediately
  const handleSaveEvent = async (eventData: CalendarEvent) => {
    const exists = events.find(e => e.id === eventData.id);
    if (exists) {
      setEvents(prev => prev.map(e => e.id === eventData.id ? eventData : e));
      if (user) await supabase.from("events").update(eventToRow(eventData, user.id)).eq("id", eventData.id);
    } else {
      setEvents(prev => [...prev, eventData]);
      if (user) await supabase.from("events").insert(eventToRow(eventData, user.id));
    }
    setShowEventModal(false);
    setEditingEvent(null);
    setNewEventDate(null);
  };

  const handleDeleteEvent = async (id: string) => {
    setEvents(prev => prev.filter(e => e.id !== id));
    if (user) await supabase.from("events").delete().eq("id", id);
    setShowEventModal(false);
    setEditingEvent(null);
  };

  const handleTagsChange = async (newTags: CalendarTag[]) => {
    setTags(newTags);
    if (!user) return;
    await supabase.from("tags").delete().eq("user_id", user.id);
    if (newTags.length > 0) {
      await supabase.from("tags").insert(newTags.map(t => tagToRow(t, user.id)));
    }
  };

  const handleEventsGenerated = async (newEvents: CalendarEvent[]) => {
    const filtered = events.filter(e => !e.isAIGenerated);
    const mapped = newEvents.map(e => ({ ...e, id: e.id || generateId(), isAIGenerated: true }));
    setEvents([...filtered, ...mapped]);
    if (user) {
      await supabase.from("events").delete().eq("user_id", user.id).eq("is_ai_generated", true);
      await supabase.from("events").insert(mapped.map(e => eventToRow(e, user.id)));
    }
    showToastMessage(`✓ ${newEvents.length} events added to your calendar`);
  };

  if (!authChecked) return null;
  if (!user) return <LoginPage onAuthenticated={setUser} />;
  if (!hydrated) {
    return (
      <div className="flex h-[100dvh] items-center justify-center bg-white">
        <div className="flex flex-col items-center gap-3">
          <img src="/logo.svg" alt="" className="w-12 h-12 animate-pulse" />
          <p className="text-sm text-gray-400">Loading your calendar…</p>
        </div>
      </div>
    );
  }

  const userName = (user.user_metadata?.name as string) ?? user.email ?? "User";

  return (
    <div className="flex flex-col h-[100dvh] overflow-hidden bg-white">
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar — desktop only */}
        <div className="hidden md:flex">
          <Sidebar
            currentDate={currentDate}
            userName={userName}
            onSelectDate={d => { setCurrentDate(d); setSelectedDate(d); }}
            onNewEvent={() => { setNewEventDate(new Date()); setEditingEvent(null); setShowEventModal(true); }}
            onOpenAI={() => setShowAIChat(true)}
            tags={tags}
            onTagsChange={handleTagsChange}
            onLogout={handleLogout}
          />
        </div>

        {/* Main */}
        <div className="flex-1 flex flex-col overflow-hidden min-w-0">
          <CalendarHeader
            currentDate={currentDate}
            view={view}
            onNavigate={handleNavigate}
            onViewChange={setView}
            onOpenAI={() => setShowAIChat(v => !v)}
          />

          <div
            className="flex-1 overflow-hidden relative"
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
          >
            {view === "month" && (
              <MonthView
                currentDate={currentDate}
                events={events}
                selectedDate={selectedDate}
                onDateClick={d => { setSelectedDate(d); setCurrentDate(d); }}
                onEventClick={e => { setEditingEvent(e); setShowEventModal(true); }}
                onEventUpdate={handleSaveEvent}
              />
            )}
            {view === "week" && (
              <WeekView
                currentDate={currentDate}
                events={events}
                onTimeSlotClick={(date, hour) => {
                  const d = new Date(date); d.setHours(hour, 0, 0, 0);
                  setNewEventDate(d); setEditingEvent(null); setShowEventModal(true);
                }}
                onEventClick={e => { setEditingEvent(e); setShowEventModal(true); }}
                onEventUpdate={handleSaveEvent}
              />
            )}
            {view === "day" && (
              <DayView
                currentDate={currentDate}
                events={events}
                onTimeSlotClick={(date, hour) => {
                  const d = new Date(date); d.setHours(hour, 0, 0, 0);
                  setNewEventDate(d); setEditingEvent(null); setShowEventModal(true);
                }}
                onEventClick={e => { setEditingEvent(e); setShowEventModal(true); }}
                onEventUpdate={handleSaveEvent}
              />
            )}
            {view === "year" && (
              <YearView
                currentDate={currentDate}
                events={events}
                onMonthClick={d => { setCurrentDate(d); setView("month"); }}
              />
            )}
            {events.length === 0 && view !== "year" && (
              <EmptyState onOpenAI={() => setShowAIChat(true)} />
            )}
          </div>
        </div>

        {showAIChat && (
          <AIChat
            messages={chatMessages}
            onMessagesChange={setChatMessages as (u: ChatMessage[] | ((p: ChatMessage[]) => ChatMessage[])) => void}
            onEventsGenerated={handleEventsGenerated}
            onClose={() => setShowAIChat(false)}
          />
        )}
      </div>

      <BottomNav
        onNewEvent={() => { setNewEventDate(new Date()); setEditingEvent(null); setShowEventModal(true); }}
        onOpenAI={() => setShowAIChat(v => !v)}
        aiOpen={showAIChat}
      />

      {showEventModal && (
        <EventModal
          event={editingEvent}
          defaultDate={newEventDate}
          tags={tags}
          onSave={handleSaveEvent}
          onDelete={handleDeleteEvent}
          onClose={() => { setShowEventModal(false); setEditingEvent(null); setNewEventDate(null); }}
        />
      )}

      {showToast && (
        <div className="fixed bottom-24 md:bottom-6 left-1/2 -translate-x-1/2 z-50 fade-in">
          <div className="px-5 py-3 bg-gray-900 text-white text-sm font-medium rounded-2xl shadow-xl">
            {showToast}
          </div>
        </div>
      )}
    </div>
  );
}
