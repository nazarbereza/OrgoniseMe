"use client";

import { useState, useRef, useEffect } from "react";
import { X, Send, Sparkles, CalendarCheck, RotateCcw } from "lucide-react";
import { ChatMessage, CalendarEvent } from "@/types";
import { extractCalendarJson, generateId } from "@/lib/utils";
import { format } from "date-fns";

type MessagesUpdater = ChatMessage[] | ((prev: ChatMessage[]) => ChatMessage[]);

interface AIChatProps {
  messages: ChatMessage[];
  onMessagesChange: (updater: MessagesUpdater) => void;
  onEventsGenerated: (events: CalendarEvent[]) => void;
  onClose: () => void;
}

const WELCOME_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content: `Hey there! 👋 I'm your OrgoniseME AI assistant, and I'm here to help you build a realistic schedule that actually works for your life.\n\nWhether you're juggling five classes, a part-time job, and somehow trying to have a social life — I've got you.\n\nLet's start simple: **what does your week typically look like?** Tell me about your classes, work, or anything that's eating up your time right now.`,
  timestamp: new Date().toISOString(),
};

const ORGANISING_STEPS = [
  { icon: "🔍", label: "Analysing your schedule…" },
  { icon: "📅", label: "Building calendar blocks…" },
  { icon: "📚", label: "Scheduling sessions…" },
  { icon: "⚡", label: "Optimising your time…" },
  { icon: "✨", label: "Finalising your plan…" },
];

// Render **bold** and bullet lists from AI text
function renderText(text: string) {
  return text.split("\n").map((line, i) => {
    const isBullet = line.startsWith("- ") || line.startsWith("• ");
    const content = isBullet ? line.slice(2) : line;

    const parts = content.split(/\*\*(.*?)\*\*/g).map((p, j) =>
      j % 2 === 1 ? <strong key={j}>{p}</strong> : p
    );

    if (isBullet) {
      return (
        <div key={i} className="flex items-start gap-2 mt-1.5">
          <div className="w-1.5 h-1.5 rounded-full bg-violet-400 mt-[7px] flex-shrink-0" />
          <span>{parts}</span>
        </div>
      );
    }
    if (line === "") return <div key={i} className="h-2" />;
    return <p key={i}>{parts}</p>;
  });
}

function TypingIndicator() {
  return (
    <div className="flex items-end gap-2 mb-4">
      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-violet-500 to-blue-500 flex items-center justify-center flex-shrink-0">
        <Sparkles className="w-3.5 h-3.5 text-white" />
      </div>
      <div className="bg-gray-100 rounded-2xl rounded-bl-sm px-4 py-3">
        <div className="flex gap-1 items-center h-4">
          <div className="w-1.5 h-1.5 rounded-full bg-gray-400 typing-dot" />
          <div className="w-1.5 h-1.5 rounded-full bg-gray-400 typing-dot" />
          <div className="w-1.5 h-1.5 rounded-full bg-gray-400 typing-dot" />
        </div>
      </div>
    </div>
  );
}

function OrganisingCard({ step }: { step: number }) {
  return (
    <div className="flex items-end gap-2 mb-4 fade-in">
      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-violet-500 to-blue-500 flex items-center justify-center flex-shrink-0 mb-0.5">
        <Sparkles className="w-3.5 h-3.5 text-white" />
      </div>
      <div className="bg-white border border-violet-100 rounded-2xl rounded-bl-sm px-4 py-4 shadow-sm max-w-[85%]">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-2 h-2 rounded-full bg-violet-500 org-pulse" />
          <span className="text-xs font-bold text-violet-700 uppercase tracking-wide">
            Organising Your Schedule
          </span>
        </div>
        <div className="space-y-2">
          {ORGANISING_STEPS.map((s, i) => (
            <div
              key={i}
              className={`flex items-center gap-2.5 text-sm transition-all duration-500 ${
                i < step
                  ? "text-green-600"
                  : i === step
                  ? "text-violet-700 font-medium step-in"
                  : "text-gray-300"
              }`}
            >
              <span className="text-base w-5 text-center">
                {i < step ? "✓" : s.icon}
              </span>
              <span>{s.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function SuccessCard({ count }: { count: number }) {
  return (
    <div className="mt-2 bg-gradient-to-br from-violet-50 to-blue-50 border border-violet-100 rounded-2xl p-4">
      <div className="flex items-center gap-3 mb-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-blue-500 flex items-center justify-center shadow-sm">
          <CalendarCheck className="w-5 h-5 text-white" />
        </div>
        <div>
          <p className="font-semibold text-gray-900 text-sm">Your schedule is ready!</p>
          <p className="text-xs text-violet-600 font-medium">{count} events added to your calendar</p>
        </div>
      </div>
      <div className="space-y-1.5 text-xs text-gray-600">
        <div className="flex items-start gap-2"><span>📘</span><span>Classes blocked with buffers before each one</span></div>
        <div className="flex items-start gap-2"><span>📖</span><span>Study sessions placed at your peak energy times</span></div>
        <div className="flex items-start gap-2"><span>💪</span><span>Exercise locked in — no more skipping</span></div>
        <div className="flex items-start gap-2"><span>🎉</span><span>Downtime protected so you don't burn out</span></div>
      </div>
      <p className="text-xs text-gray-400 mt-3">Tap any event to edit it, or drag it to a new time.</p>
    </div>
  );
}

function MessageBubble({
  message,
  isOrganising,
  orgStep,
}: {
  message: ChatMessage;
  isOrganising: boolean;
  orgStep: number;
}) {
  const isUser = message.role === "user";

  if (!isUser && isOrganising) {
    return <OrganisingCard step={orgStep} />;
  }

  // Strip calendar JSON from display
  const displayContent = message.content
    .replace(/```calendar-json[\s\S]*?```/g, "")
    .trim();

  return (
    <div className={`flex items-end gap-2 mb-4 fade-in ${isUser ? "flex-row-reverse" : ""}`}>
      {!isUser && (
        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-violet-500 to-blue-500 flex items-center justify-center flex-shrink-0 mb-0.5">
          <Sparkles className="w-3.5 h-3.5 text-white" />
        </div>
      )}

      <div className={`max-w-[85%] flex flex-col gap-1.5 ${isUser ? "items-end" : "items-start"}`}>
        {!isUser ? (
          <div className="bg-white border border-gray-100 rounded-2xl rounded-bl-sm px-4 py-3 text-sm text-gray-800 leading-relaxed shadow-sm">
            {renderText(displayContent)}
            {message.hasGeneratedCalendar && message.generatedEventsCount && (
              <SuccessCard count={message.generatedEventsCount} />
            )}
          </div>
        ) : (
          <div className="bg-gradient-to-br from-violet-500 to-blue-500 text-white rounded-2xl rounded-br-sm px-4 py-3 text-sm leading-relaxed">
            {displayContent}
          </div>
        )}

        <span className="text-[10px] text-gray-400 px-1">
          {format(new Date(message.timestamp), "h:mm a")}
        </span>
      </div>
    </div>
  );
}

export default function AIChat({ messages, onMessagesChange, onEventsGenerated, onClose }: AIChatProps) {
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isOrganising, setIsOrganising] = useState(false);
  const [orgStep, setOrgStep] = useState(0);
  const [streamingId, setStreamingId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const orgIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const displayMessages = messages.length === 0 ? [WELCOME_MESSAGE] : messages;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [displayMessages, isLoading, isOrganising, orgStep]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Clean up interval on unmount
  useEffect(() => () => { if (orgIntervalRef.current) clearInterval(orgIntervalRef.current); }, []);

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || isLoading) return;
    setInput("");

    const userMsg: ChatMessage = {
      id: generateId(),
      role: "user",
      content: text,
      timestamp: new Date().toISOString(),
    };

    const history = messages.length === 0 ? [WELCOME_MESSAGE, userMsg] : [...messages, userMsg];
    onMessagesChange(history);
    setIsLoading(true);

    const assistantId = generateId();
    setStreamingId(assistantId);

    const assistantMsg: ChatMessage = {
      id: assistantId,
      role: "assistant",
      content: "",
      timestamp: new Date().toISOString(),
    };

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history.map(m => ({ role: m.role, content: m.content })) }),
      });

      if (!response.ok) throw new Error(await response.text());

      const reader = response.body!.getReader();
      const decoder = new TextDecoder();
      let fullText = "";
      let organisingStarted = false;

      onMessagesChange([...history, assistantMsg]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        fullText += decoder.decode(value, { stream: true });

        if (fullText.includes("```calendar-json") && !organisingStarted) {
          organisingStarted = true;
          setIsOrganising(true);
          setOrgStep(0);
          let step = 0;
          orgIntervalRef.current = setInterval(() => {
            step++;
            if (step >= ORGANISING_STEPS.length) {
              clearInterval(orgIntervalRef.current!);
            } else {
              setOrgStep(step);
            }
          }, 900);
        }

        if (!organisingStarted) {
          onMessagesChange((prev: ChatMessage[]) =>
            prev.map(m => m.id === assistantId ? { ...m, content: fullText } : m)
          );
        }
      }

      if (orgIntervalRef.current) clearInterval(orgIntervalRef.current);

      const calendarEvents = extractCalendarJson(fullText);
      let finalMsg: ChatMessage = {
        id: assistantId,
        role: "assistant",
        content: fullText,
        timestamp: new Date().toISOString(),
      };

      if (calendarEvents && calendarEvents.length > 0) {
        onEventsGenerated(calendarEvents);
        finalMsg = { ...finalMsg, hasGeneratedCalendar: true, generatedEventsCount: calendarEvents.length };
      }

      onMessagesChange((prev: ChatMessage[]) =>
        prev.map(m => m.id === assistantId ? finalMsg : m)
      );
    } catch {
      onMessagesChange((prev: ChatMessage[]) =>
        prev.map(m =>
          m.id === assistantId
            ? { ...m, content: "Something went wrong. Please try again." }
            : m
        )
      );
    } finally {
      setIsLoading(false);
      setIsOrganising(false);
      setOrgStep(0);
      setStreamingId(null);
    }
  };

  return (
    <div className="flex flex-col bg-white
      fixed inset-0 z-50
      md:relative md:inset-auto md:w-96 md:flex-shrink-0 md:border-l md:border-gray-200
      slide-in-right md:slide-up-none
    ">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 bg-gradient-to-r from-violet-50 to-blue-50 flex-shrink-0"
        style={{ paddingTop: "max(12px, env(safe-area-inset-top, 12px))" }}
      >
        <div className="flex items-center gap-2.5">
          <img src="/logo.svg" alt="" className="w-8 h-8 rounded-xl" onError={(e) => { (e.target as HTMLImageElement).style.display="none"; }} />
          <div>
            <h2 className="text-sm font-semibold text-gray-900">AI Schedule Assistant</h2>
            <p className="text-[10px] text-gray-500">Powered by OrgoniseME</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => onMessagesChange([])} title="Start over"
            className="p-2 rounded-xl hover:bg-white/60 transition-colors text-gray-500">
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button onClick={onClose}
            className="p-2 rounded-xl hover:bg-white/60 transition-colors text-gray-500">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {displayMessages.map((msg) => (
          <MessageBubble
            key={msg.id}
            message={msg}
            isOrganising={isOrganising && msg.id === streamingId}
            orgStep={orgStep}
          />
        ))}
        {isLoading && !isOrganising && <TypingIndicator />}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="px-4 py-3 border-t border-gray-200 flex-shrink-0 bg-white pb-safe">
        <div className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
            }}
            placeholder="Tell me about your schedule…"
            rows={2}
            className="flex-1 text-sm border border-gray-200 rounded-2xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-violet-400 focus:border-transparent resize-none"
          />
          <button
            onClick={sendMessage}
            disabled={!input.trim() || isLoading}
            className="p-3 bg-gradient-to-r from-violet-500 to-blue-500 text-white rounded-2xl hover:from-violet-600 hover:to-blue-600 transition-all disabled:opacity-40 disabled:cursor-not-allowed flex-shrink-0 shadow-md"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
        <p className="text-[10px] text-gray-400 mt-1.5 text-center">Enter to send · Shift+Enter for new line</p>
      </div>
    </div>
  );
}
