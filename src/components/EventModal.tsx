"use client";

import { useState, useEffect, useRef } from "react";
import { X, Trash2, Clock, AlignLeft, Tag, Calendar } from "lucide-react";
import { CalendarEvent, EventColor, EventCategory, COLOR_MAP, CalendarTag } from "@/types";
import { format, parseISO } from "date-fns";
import { generateId } from "@/lib/utils";

interface EventModalProps {
  event?: CalendarEvent | null;
  defaultDate?: Date | null;
  tags: CalendarTag[];
  onSave: (event: CalendarEvent) => void;
  onDelete?: (id: string) => void;
  onClose: () => void;
}

const COLORS: EventColor[] = [
  "red", "orange", "yellow", "green", "teal", "blue", "purple", "pink", "gray",
];

function toLocalDateTimeValue(isoString: string): string {
  return format(parseISO(isoString), "yyyy-MM-dd'T'HH:mm");
}

export default function EventModal({
  event,
  defaultDate,
  tags,
  onSave,
  onDelete,
  onClose,
}: EventModalProps) {
  const isEditing = !!event;
  const titleRef = useRef<HTMLInputElement>(null);

  const getDefaultStart = () => {
    if (event) return toLocalDateTimeValue(event.start);
    const d = defaultDate ?? new Date();
    const rounded = new Date(d);
    rounded.setMinutes(0, 0, 0);
    return format(rounded, "yyyy-MM-dd'T'HH:mm");
  };

  const getDefaultEnd = () => {
    if (event) return toLocalDateTimeValue(event.end);
    const d = defaultDate ?? new Date();
    const rounded = new Date(d);
    rounded.setHours(rounded.getHours() + 1, 0, 0, 0);
    return format(rounded, "yyyy-MM-dd'T'HH:mm");
  };

  const defaultCategory: EventCategory = tags[0]?.id ?? "personal";

  const [title, setTitle] = useState(event?.title ?? "");
  const [start, setStart] = useState(getDefaultStart());
  const [end, setEnd] = useState(getDefaultEnd());
  const [isAllDay, setIsAllDay] = useState(event?.isAllDay ?? false);
  const [color, setColor] = useState<EventColor>(event?.color ?? "blue");
  const [category, setCategory] = useState<EventCategory>(event?.category ?? defaultCategory);
  const [notes, setNotes] = useState(event?.notes ?? "");

  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  const handleSave = () => {
    if (!title.trim()) return;

    let startISO: string;
    let endISO: string;

    if (isAllDay) {
      const dateVal = start.split("T")[0];
      startISO = `${dateVal}T00:00:00`;
      endISO = `${dateVal}T23:59:00`;
    } else {
      startISO = new Date(start).toISOString().replace("Z", "").substring(0, 19);
      endISO = new Date(end).toISOString().replace("Z", "").substring(0, 19);
    }

    onSave({
      id: event?.id ?? generateId(),
      title: title.trim(),
      start: startISO,
      end: endISO,
      color,
      category,
      notes,
      isAllDay,
      isAIGenerated: event?.isAIGenerated ?? false,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: "rgba(0,0,0,0.35)" }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md fade-in overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-3">
          <h2 className="text-lg font-semibold text-gray-900">
            {isEditing ? "Edit Event" : "New Event"}
          </h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors">
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>

        <div className="px-5 pb-5 space-y-4">
          {/* Title */}
          <input
            ref={titleRef}
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Event title"
            className="w-full text-xl font-semibold placeholder-gray-300 outline-none border-b border-gray-100 pb-2"
            onKeyDown={(e) => e.key === "Enter" && handleSave()}
          />

          {/* All-day toggle */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 text-sm text-gray-600">
              <Clock className="w-4 h-4 text-gray-400" />
              All-day
            </div>
            <button
              onClick={() => setIsAllDay(!isAllDay)}
              className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                isAllDay ? "bg-blue-500" : "bg-gray-200"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                  isAllDay ? "translate-x-4" : "translate-x-0.5"
                }`}
              />
            </button>
          </div>

          {/* Date/Time */}
          <div className="flex items-start gap-3">
            <Calendar className="w-4 h-4 text-gray-400 mt-2" />
            <div className="flex-1 space-y-2">
              {isAllDay ? (
                <input
                  type="date"
                  value={start.split("T")[0]}
                  onChange={(e) =>
                    setStart(`${e.target.value}T${start.split("T")[1] ?? "00:00"}`)
                  }
                  className="w-full text-sm border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              ) : (
                <>
                  <div className="flex gap-2">
                    <div className="text-xs text-gray-400 mt-2 w-8">Start</div>
                    <input
                      type="datetime-local"
                      value={start}
                      onChange={(e) => setStart(e.target.value)}
                      className="flex-1 text-sm border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div className="flex gap-2">
                    <div className="text-xs text-gray-400 mt-2 w-8">End</div>
                    <input
                      type="datetime-local"
                      value={end}
                      onChange={(e) => setEnd(e.target.value)}
                      className="flex-1 text-sm border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Color swatches */}
          <div className="flex items-center gap-3">
            <Tag className="w-4 h-4 text-gray-400" />
            <div className="flex gap-2 flex-wrap">
              {COLORS.map((c) => (
                <button
                  key={c}
                  title={c}
                  onClick={() => setColor(c)}
                  className="w-6 h-6 rounded-full transition-transform hover:scale-110"
                  style={{
                    backgroundColor: COLOR_MAP[c].bg,
                    outline: color === c ? `2px solid ${COLOR_MAP[c].bg}` : "none",
                    outlineOffset: "2px",
                    transform: color === c ? "scale(1.25)" : undefined,
                  }}
                />
              ))}
            </div>
          </div>

          {/* Category / Tag */}
          <div className="flex items-center gap-3">
            <span className="w-4 h-4 text-gray-400 text-xs">📁</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as EventCategory)}
              className="flex-1 text-sm border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              {tags.map((tag) => (
                <option key={tag.id} value={tag.id}>
                  {tag.label}
                </option>
              ))}
              {/* Fallback if event has a category not in tags */}
              {category && !tags.find(t => t.id === category) && (
                <option value={category}>{category}</option>
              )}
            </select>
          </div>

          {/* Notes */}
          <div className="flex items-start gap-3">
            <AlignLeft className="w-4 h-4 text-gray-400 mt-1.5" />
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add notes..."
              rows={2}
              className="flex-1 text-sm border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between pt-2 border-t border-gray-100">
            {isEditing && onDelete ? (
              <button
                onClick={() => { onDelete(event!.id); onClose(); }}
                className="flex items-center gap-1.5 text-sm text-red-500 hover:text-red-600 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                Delete
              </button>
            ) : (
              <div />
            )}
            <div className="flex gap-2">
              <button
                onClick={onClose}
                className="px-4 py-1.5 text-sm text-gray-600 hover:text-gray-800 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={!title.trim()}
                className="px-4 py-1.5 text-sm font-medium bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {isEditing ? "Save" : "Add Event"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
