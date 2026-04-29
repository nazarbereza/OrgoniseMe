"use client";

import { useState, useRef, useEffect } from "react";
import { X, Send, Sparkles, CalendarCheck, RotateCcw } from "lucide-react";
import { ChatMessage, CalendarEvent } from "@/types";
import { extractCalendarJson, stripCalendarJson, generateId } from "@/lib/utils";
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

function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";
  const displayContent = stripCalendarJson(message.content);

  return (
    <div
      className={`flex items-end gap-2 mb-4 fade-in ${
        isUser ? "flex-row-reverse" : ""
      }`}
    >
      {/* Avatar */}
      {!isUser && (
        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-violet-500 to-blue-500 flex items-center justify-center flex-shrink-0 mb-0.5">
          <Sparkles className="w-3.5 h-3.5 text-white" />
        </div>
      )}

      <div className={`max-w-[85%] ${isUser ? "items-end" : "items-start"} flex flex-col gap-1.5`}>
        {/* Message bubble */}
        <div
          className={`px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
            isUser
              ? "bg-blue-500 text-white rounded-2xl rounded-br-sm"
              : "bg-gray-100 text-gray-800 rounded-2xl rounded-bl-sm"
          }`}
        >
          {displayContent}
        </div>

        {/* Calendar generated card */}
        {message.hasGeneratedCalendar && (
          <div className="flex items-center gap-2 px-3 py-2 bg-green-50 border border-green-200 rounded-xl text-sm">
            <CalendarCheck className="w-4 h-4 text-green-600 flex-shrink-0" />
            <span className="text-green-700 font-medium">
              {message.generatedEventsCount} events added to your calendar!
            </span>
          </div>
        )}

        {/* Timestamp */}
        <span className="text-[10px] text-gray-400 px-1">
          {format(new Date(message.timestamp), "h:mm a")}
        </span>
      </div>
    </div>
  );
}

export default function AIChat({
  messages,
  onMessagesChange,
  onEventsGenerated,
  onClose,
}: AIChatProps) {
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const displayMessages =
    messages.length === 0 ? [WELCOME_MESSAGE] : messages;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [displayMessages, isLoading]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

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
    const assistantMsg: ChatMessage = {
      id: assistantId,
      role: "assistant",
      content: "",
      timestamp: new Date().toISOString(),
    };

    try {
      const apiMessages = history.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: apiMessages }),
      });

      if (!response.ok) {
        const err = await response.text();
        throw new Error(err);
      }

      const reader = response.body!.getReader();
      const decoder = new TextDecoder();
      let fullText = "";

      onMessagesChange([...history, assistantMsg]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        fullText += decoder.decode(value, { stream: true });

        onMessagesChange((prev: ChatMessage[]) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, content: fullText } : m
          )
        );
      }

      // Parse calendar JSON if present
      const calendarEvents = extractCalendarJson(fullText);
      let finalMsg: ChatMessage = {
        id: assistantId,
        role: "assistant",
        content: fullText,
        timestamp: new Date().toISOString(),
      };

      if (calendarEvents && calendarEvents.length > 0) {
        onEventsGenerated(calendarEvents);
        finalMsg = {
          ...finalMsg,
          hasGeneratedCalendar: true,
          generatedEventsCount: calendarEvents.length,
        };
      }

      onMessagesChange((prev: ChatMessage[]) =>
        prev.map((m) => (m.id === assistantId ? finalMsg : m))
      );
    } catch (err) {
      const errorMsg: ChatMessage = {
        id: assistantId,
        role: "assistant",
        content:
          "Sorry, something went wrong. Please check your API key in .env.local and try again.",
        timestamp: new Date().toISOString(),
      };
      onMessagesChange((prev: ChatMessage[]) =>
        prev.map((m) => (m.id === assistantId ? errorMsg : m))
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    onMessagesChange([]);
  };

  return (
    <div className="w-96 flex-shrink-0 border-l border-gray-200 flex flex-col h-full bg-white slide-in-right">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 bg-gradient-to-r from-violet-50 to-blue-50 flex-shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-blue-500 flex items-center justify-center shadow-sm">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-gray-900">
              AI Schedule Assistant
            </h2>
            <p className="text-[10px] text-gray-500">Powered by Claude</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={handleReset}
            title="Start over"
            className="p-1.5 rounded-lg hover:bg-white/60 transition-colors text-gray-500 hover:text-gray-700"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/60 transition-colors text-gray-500 hover:text-gray-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {displayMessages.map((msg) => (
          <MessageBubble key={msg.id} message={msg} />
        ))}
        {isLoading && <TypingIndicator />}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="px-4 py-3 border-t border-gray-200 flex-shrink-0 bg-white">
        <div className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
            placeholder="Tell me about your schedule..."
            rows={2}
            className="flex-1 text-sm border border-gray-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-violet-400 focus:border-transparent resize-none"
          />
          <button
            onClick={sendMessage}
            disabled={!input.trim() || isLoading}
            className="p-2.5 bg-gradient-to-r from-violet-500 to-blue-500 text-white rounded-xl hover:from-violet-600 hover:to-blue-600 transition-all disabled:opacity-40 disabled:cursor-not-allowed flex-shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
        <p className="text-[10px] text-gray-400 mt-1.5 text-center">
          Press Enter to send · Shift+Enter for new line
        </p>
      </div>
    </div>
  );
}
