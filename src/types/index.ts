export type CalendarView = "month" | "week" | "day" | "year";

export type EventColor =
  | "red"
  | "orange"
  | "yellow"
  | "green"
  | "teal"
  | "blue"
  | "purple"
  | "pink"
  | "gray";

export type EventCategory = string;

export interface CalendarTag {
  id: string;
  label: string;
  color: string;
  isDefault: boolean;
}

export const DEFAULT_TAGS: CalendarTag[] = [
  { id: "academic", label: "Academic", color: "#007AFF", isDefault: true },
  { id: "personal", label: "Personal", color: "#34C759", isDefault: true },
  { id: "work",     label: "Work",     color: "#FF9500", isDefault: true },
  { id: "health",   label: "Health",   color: "#FF3B30", isDefault: true },
  { id: "social",   label: "Social",   color: "#AF52DE", isDefault: true },
];

export interface CalendarEvent {
  id: string;
  title: string;
  start: string;
  end: string;
  color: EventColor;
  category: EventCategory;
  notes?: string;
  isAllDay?: boolean;
  isAIGenerated?: boolean;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  hasGeneratedCalendar?: boolean;
  generatedEventsCount?: number;
}

export const COLOR_MAP: Record<
  EventColor,
  { bg: string; light: string; text: string; border: string }
> = {
  red:    { bg: "#FF3B30", light: "#FFF1F0", text: "#FF3B30", border: "#FF3B30" },
  orange: { bg: "#FF9500", light: "#FFF8EC", text: "#E07800", border: "#FF9500" },
  yellow: { bg: "#FFCC00", light: "#FFFDE8", text: "#9A7800", border: "#FFCC00" },
  green:  { bg: "#34C759", light: "#EDFBF1", text: "#1A8F3C", border: "#34C759" },
  teal:   { bg: "#5AC8FA", light: "#EEF9FF", text: "#007BB5", border: "#5AC8FA" },
  blue:   { bg: "#007AFF", light: "#EEF5FF", text: "#0062CC", border: "#007AFF" },
  purple: { bg: "#AF52DE", light: "#F7EEFF", text: "#8A2BBD", border: "#AF52DE" },
  pink:   { bg: "#FF2D55", light: "#FFF0F3", text: "#CC0033", border: "#FF2D55" },
  gray:   { bg: "#8E8E93", light: "#F5F5F5", text: "#636366", border: "#8E8E93" },
};

export const COLOR_LABELS: Record<EventColor, string> = {
  red: "Red", orange: "Orange", yellow: "Yellow", green: "Green",
  teal: "Teal", blue: "Blue", purple: "Purple", pink: "Pink", gray: "Gray",
};

export const CATEGORY_LABELS: Record<string, string> = {
  academic: "Academic", personal: "Personal", work: "Work",
  health: "Health", social: "Social",
};
