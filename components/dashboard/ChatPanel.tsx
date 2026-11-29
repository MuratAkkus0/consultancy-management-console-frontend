"use client";

import { useState, useRef, useEffect } from "react";
import { Send, ChevronUp, Loader2 } from "lucide-react";
import { useLocale } from "@/i18n/client";
import type { Message } from "@/types/chat";

interface ChatPanelProps {
  messages: Message[];
  currentUserId: string;
  otherName?: string;
  onSend: (text: string) => void;
  onLoadMore?: () => void;
  hasMore?: boolean;
  loadingMore?: boolean;
  loading?: boolean;
  placeholder?: string;
}

function getDateLabel(dateStr: string, locale: "tr" | "de" | "en"): string {
  const d = new Date(dateStr);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const msgDay = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diffMs = today.getTime() - msgDay.getTime();
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffDays === 0) return { tr: "Bugün", de: "Heute", en: "Today" }[locale];
  if (diffDays === 1) return { tr: "Dün", de: "Gestern", en: "Yesterday" }[locale];

  return d.toLocaleDateString({ tr: "tr-TR", de: "de-DE", en: "en-GB" }[locale], {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatTime(dateStr: string, locale: "tr" | "de" | "en"): string {
  return new Date(dateStr).toLocaleTimeString({ tr: "tr-TR", de: "de-DE", en: "en-GB" }[locale], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function groupMessagesByDate(
  messages: Message[],
  locale: "tr" | "de" | "en",
): { label: string; items: Message[] }[] {
  const groups: { label: string; items: Message[] }[] = [];
  let currentLabel = "";

  for (const msg of messages) {
    const label = getDateLabel(msg.createdAt, locale);
    if (label !== currentLabel) {
      currentLabel = label;
      groups.push({ label, items: [] });
    }
    groups[groups.length - 1].items.push(msg);
  }

  return groups;
}

export default function ChatPanel({
  messages,
  currentUserId,
  otherName,
  onSend,
  onLoadMore,
  hasMore = false,
  loadingMore = false,
  loading = false,
  placeholder = "Mesaj yaz...",
}: ChatPanelProps) {
  const { locale } = useLocale();
  const copy = {
    tr: { older: "Daha eski mesajlar", send: "Mesaj gönder" },
    de: { older: "Ältere Nachrichten", send: "Nachricht senden" },
    en: { older: "Older messages", send: "Send message" },
  }[locale];
  const [input, setInput] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 128)}px`;
    }
  }, [input]);

  const handleSend = () => {
    if (!input.trim()) return;
    onSend(input.trim());
    setInput("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleScroll = () => {
    if (!scrollRef.current || !onLoadMore || loadingMore || !hasMore) return;
    if (scrollRef.current.scrollTop === 0) {
      onLoadMore();
    }
  };

  const groups = groupMessagesByDate(messages, locale);

  if (loading) {
    return (
      <div className="flex flex-col h-full items-center justify-center bg-gradient-to-b from-gray-50 to-white">
        <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-gray-50/70"
      >
        {/* Daha fazla yükle */}
        {hasMore && onLoadMore && (
          <div className="flex justify-center py-3">
            <button
              onClick={onLoadMore}
              disabled={loadingMore}
              className="flex items-center gap-1 text-xs text-orange-500 hover:text-orange-600 disabled:opacity-50"
            >
              {loadingMore ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <ChevronUp className="w-3 h-3" />
              )}
              {copy.older}
            </button>
          </div>
        )}

        {groups.map((group, gi) => (
          <div key={gi}>
            <div className="flex items-center justify-center px-4 py-3">
              <div className="bg-gray-200/70 text-gray-500 text-xs font-medium px-3 py-1 rounded-full">
                {group.label}
              </div>
            </div>

            {group.items.map((msg) => {
              const isMe = msg.senderId === currentUserId;
              const globalIndex = messages.findIndex((m) => m.id === msg.id);
              const prevMsg = globalIndex > 0 ? messages[globalIndex - 1] : null;
              const nextMsg =
                globalIndex < messages.length - 1
                  ? messages[globalIndex + 1]
                  : null;
              const isFirstInGroup = !prevMsg || prevMsg.senderId !== msg.senderId;
              const isLastInGroup = !nextMsg || nextMsg.senderId !== msg.senderId;
              const showAvatar = isMe ? false : isFirstInGroup;

              return (
                <div
                  key={msg.id}
                  className={`group flex ${isMe ? "justify-end" : "justify-start"} ${
                    isFirstInGroup ? "mt-3" : "mt-0.5"
                  } px-4 max-md:px-3`}
                >
                  {!isMe && (
                    <div className="w-8 mr-2 flex-shrink-0 self-end">
                      {showAvatar && (
                        <div className="w-8 h-8 bg-gradient-to-br from-orange-400 to-orange-600 rounded-full flex items-center justify-center text-white text-xs font-semibold">
                          {otherName?.[0] ?? "?"}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="max-w-[70%] max-md:max-w-[82%]">
                    <div
                      className={`px-3.5 py-2 max-md:px-3 max-md:py-2 ${
                        isMe
                          ? `bg-orange-500 text-white ${
                              isFirstInGroup && isLastInGroup
                                ? "rounded-2xl"
                                : isFirstInGroup
                                ? "rounded-2xl rounded-br-md"
                                : isLastInGroup
                                ? "rounded-2xl rounded-tr-md"
                                : "rounded-xl rounded-r-md"
                            }`
                          : `bg-white text-gray-700 shadow-sm ${
                              isFirstInGroup && isLastInGroup
                                ? "rounded-2xl"
                                : isFirstInGroup
                                ? "rounded-2xl rounded-bl-md"
                                : isLastInGroup
                                ? "rounded-2xl rounded-tl-md"
                                : "rounded-xl rounded-l-md"
                            }`
                      }`}
                    >
                      <p className="text-sm break-words whitespace-pre-wrap leading-relaxed">
                        {msg.body}
                      </p>
                    </div>

                    <div
                      className={`flex items-center gap-1 mt-0.5 text-[10px] text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity ${
                        isMe ? "justify-end" : "justify-start"
                      }`}
                    >
                      <span>{formatTime(msg.createdAt, locale)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ))}

        <div ref={endRef} className="h-2" />
      </div>

      <div className="border-t border-gray-100 bg-white p-3 max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="flex items-end gap-2 rounded-2xl bg-gray-100 px-3 py-2">
          <textarea
            ref={textareaRef}
            placeholder={placeholder}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            className="min-w-0 flex-1 bg-transparent outline-none text-sm text-gray-700 placeholder:text-gray-400 resize-none max-h-32 py-1.5 leading-relaxed"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim()}
            aria-label={copy.send}
            className="p-2 bg-orange-500 text-white rounded-xl hover:bg-orange-600 transition-colors disabled:opacity-30 disabled:cursor-not-allowed flex-shrink-0 mb-0.5"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
