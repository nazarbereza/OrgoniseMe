"use client";

import { useState } from "react";
import { Plus, Sparkles, LogOut, Pencil, Trash2, Check, X } from "lucide-react";
import MiniCalendar from "./MiniCalendar";
import { CalendarTag } from "@/types";

interface SidebarProps {
  currentDate: Date;
  userName: string;
  onSelectDate: (date: Date) => void;
  onNewEvent: () => void;
  onOpenAI: () => void;
  tags: CalendarTag[];
  onTagsChange: (tags: CalendarTag[]) => void;
  onLogout: () => void;
}

const TAG_PALETTE = [
  "#007AFF", "#34C759", "#FF9500", "#FF3B30", "#AF52DE",
  "#5AC8FA", "#FF2D55", "#8E8E93", "#FFCC00", "#FF6B35",
];

export default function Sidebar({
  currentDate,
  userName,
  onSelectDate,
  onNewEvent,
  onOpenAI,
  tags,
  onTagsChange,
  onLogout,
}: SidebarProps) {
  const [logoError, setLogoError] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [addingNew, setAddingNew] = useState(false);
  const [newLabel, setNewLabel] = useState("");
  const [newColor, setNewColor] = useState(TAG_PALETTE[5]);
  const [colorPickerFor, setColorPickerFor] = useState<string | null>(null);

  const startEdit = (tag: CalendarTag) => {
    setEditingId(tag.id);
    setEditLabel(tag.label);
    setColorPickerFor(null);
  };

  const commitEdit = (id: string) => {
    if (editLabel.trim()) {
      onTagsChange(tags.map(t => t.id === id ? { ...t, label: editLabel.trim() } : t));
    }
    setEditingId(null);
  };

  const deleteTag = (id: string) => {
    onTagsChange(tags.filter(t => t.id !== id));
  };

  const changeColor = (id: string, color: string) => {
    onTagsChange(tags.map(t => t.id === id ? { ...t, color } : t));
    setColorPickerFor(null);
  };

  const addTag = () => {
    if (!newLabel.trim()) { setAddingNew(false); return; }
    const tag: CalendarTag = {
      id: `tag_${Date.now()}`,
      label: newLabel.trim(),
      color: newColor,
      isDefault: false,
    };
    onTagsChange([...tags, tag]);
    setNewLabel("");
    setNewColor(TAG_PALETTE[5]);
    setAddingNew(false);
    setColorPickerFor(null);
  };

  const ColorPicker = ({ activeColor, onPick }: { activeColor: string; onPick: (c: string) => void }) => (
    <div className="mt-1 mb-1 p-2 bg-white rounded-xl shadow-lg border border-gray-200 z-20 relative">
      <div className="grid grid-cols-5 gap-1.5">
        {TAG_PALETTE.map(c => (
          <button
            key={c}
            className="w-5 h-5 rounded-full transition-transform hover:scale-110"
            style={{
              backgroundColor: c,
              outline: activeColor === c ? `2px solid ${c}` : "none",
              outlineOffset: "2px",
            }}
            onClick={() => onPick(c)}
          />
        ))}
      </div>
    </div>
  );

  return (
    <div className="w-56 flex-shrink-0 border-r border-gray-200 bg-[#F7F7F8] flex flex-col h-full">
      {/* Logo */}
      <div className="px-4 pt-5 pb-3">
        <div className="flex items-center gap-2.5 mb-4">
          {!logoError ? (
            <img
              src="/logo.svg"
              alt="OrgoniseME"
              className="h-8 w-8 object-contain rounded-xl"
              onError={() => setLogoError(true)}
            />
          ) : (
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-blue-500 flex items-center justify-center shadow-sm flex-shrink-0">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
          )}
          <span className="font-bold text-gray-900 text-base tracking-tight">OrgoniseME</span>
        </div>

        <button
          onClick={onNewEvent}
          className="flex items-center gap-2 w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4 text-gray-500" />
          New Event
        </button>
      </div>

      <MiniCalendar selectedDate={currentDate} onSelectDate={onSelectDate} />

      <div className="mx-3 my-2 border-t border-gray-200" />

      {/* Tags / Calendars */}
      <div className="px-4 flex-1 overflow-y-auto min-h-0">
        <div className="flex items-center justify-between mb-2">
          <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">
            My Calendars
          </p>
          <button
            onClick={() => { setAddingNew(true); setColorPickerFor(null); }}
            className="p-0.5 rounded hover:bg-gray-200 transition-colors"
            title="Add calendar"
          >
            <Plus className="w-3 h-3 text-gray-400" />
          </button>
        </div>

        <div className="space-y-0.5">
          {tags.map((tag) => (
            <div key={tag.id}>
              {editingId === tag.id ? (
                <>
                  <div className="flex items-center gap-1 py-0.5">
                    <button
                      className="w-3 h-3 rounded-sm flex-shrink-0"
                      style={{ backgroundColor: tag.color }}
                      onClick={() => setColorPickerFor(colorPickerFor === tag.id ? null : tag.id)}
                    />
                    <input
                      autoFocus
                      value={editLabel}
                      onChange={e => setEditLabel(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === "Enter") commitEdit(tag.id);
                        if (e.key === "Escape") setEditingId(null);
                      }}
                      className="flex-1 text-xs border border-violet-300 rounded px-1.5 py-0.5 outline-none focus:ring-1 focus:ring-violet-400 min-w-0"
                    />
                    <button onClick={() => commitEdit(tag.id)}>
                      <Check className="w-3 h-3 text-green-500" />
                    </button>
                    <button onClick={() => setEditingId(null)}>
                      <X className="w-3 h-3 text-gray-400" />
                    </button>
                  </div>
                  {colorPickerFor === tag.id && (
                    <ColorPicker activeColor={tag.color} onPick={c => changeColor(tag.id, c)} />
                  )}
                </>
              ) : (
                <>
                  <div className="flex items-center gap-2 py-1 group/tag cursor-pointer">
                    <button
                      className="w-3 h-3 rounded-sm flex-shrink-0 hover:scale-110 transition-transform"
                      style={{ backgroundColor: tag.color }}
                      onClick={() => setColorPickerFor(colorPickerFor === tag.id ? null : tag.id)}
                      title="Change colour"
                    />
                    <span className="text-sm text-gray-700 group-hover/tag:text-gray-900 flex-1 transition-colors truncate">
                      {tag.label}
                    </span>
                    <div className="hidden group-hover/tag:flex items-center gap-0.5">
                      <button
                        onClick={() => startEdit(tag)}
                        className="p-0.5 hover:bg-gray-200 rounded"
                      >
                        <Pencil className="w-2.5 h-2.5 text-gray-400" />
                      </button>
                      {!tag.isDefault && (
                        <button
                          onClick={() => deleteTag(tag.id)}
                          className="p-0.5 hover:bg-gray-200 rounded"
                        >
                          <Trash2 className="w-2.5 h-2.5 text-red-400" />
                        </button>
                      )}
                    </div>
                  </div>
                  {colorPickerFor === tag.id && (
                    <ColorPicker activeColor={tag.color} onPick={c => changeColor(tag.id, c)} />
                  )}
                </>
              )}
            </div>
          ))}

          {/* Add new tag */}
          {addingNew && (
            <div>
              <div className="flex items-center gap-1 py-0.5 mt-1">
                <button
                  className="w-3 h-3 rounded-sm flex-shrink-0"
                  style={{ backgroundColor: newColor }}
                  onClick={() => setColorPickerFor(colorPickerFor === "new" ? null : "new")}
                />
                <input
                  autoFocus
                  value={newLabel}
                  onChange={e => setNewLabel(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === "Enter") addTag();
                    if (e.key === "Escape") setAddingNew(false);
                  }}
                  placeholder="Calendar name"
                  className="flex-1 text-xs border border-violet-300 rounded px-1.5 py-0.5 outline-none focus:ring-1 focus:ring-violet-400 min-w-0"
                />
                <button onClick={addTag}><Check className="w-3 h-3 text-green-500" /></button>
                <button onClick={() => setAddingNew(false)}><X className="w-3 h-3 text-gray-400" /></button>
              </div>
              {colorPickerFor === "new" && (
                <ColorPicker
                  activeColor={newColor}
                  onPick={c => { setNewColor(c); setColorPickerFor(null); }}
                />
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom */}
      <div className="p-3 border-t border-gray-200 space-y-2">
        <button
          onClick={onOpenAI}
          className="flex items-center gap-2.5 w-full px-3 py-2.5 bg-gradient-to-r from-violet-500 to-blue-500 text-white rounded-xl text-sm font-medium hover:from-violet-600 hover:to-blue-600 transition-all shadow-sm"
        >
          <Sparkles className="w-4 h-4" />
          Build My Schedule
        </button>
        <div className="flex items-center justify-between px-1">
          <span className="text-xs text-gray-400 truncate">{userName}</span>
          <button
            onClick={onLogout}
            className="flex items-center gap-1 text-xs text-gray-400 hover:text-gray-600 transition-colors ml-2"
            title="Sign out"
          >
            <LogOut className="w-3 h-3" />
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}
