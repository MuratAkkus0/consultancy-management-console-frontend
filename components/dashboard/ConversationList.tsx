"use client";

import { useState } from "react";
import { MessageSquare, Search } from "lucide-react";
import { getOtherUserId } from "@/types/chat";
import type { Conversation } from "@/types/chat";

interface ConversationListProps {
  conversations: Conversation[];
  currentUserId: string;
  activeId: string | null;
  onSelect: (conversation: Conversation) => void;
  nameMap?: Record<string, string>;
  eduMap?: Record<string, string>;
  loading?: boolean;
}

function getOtherName(
  c: Conversation,
  currentUserId: string,
  nameMap?: Record<string, string>,
): string {
  const otherId = getOtherUserId(c, currentUserId);
  if (otherId && nameMap?.[otherId]) return nameMap[otherId];
  if (c.participant1?.id === currentUserId && c.participant2) {
    return `${c.participant2.firstName} ${c.participant2.lastName}`;
  }
  if (c.participant2?.id === currentUserId && c.participant1) {
    return `${c.participant1.firstName} ${c.participant1.lastName}`;
  }
  if (otherId) return otherId.slice(0, 8);
  return "Bilinmeyen";
}

function getOtherInitials(
  c: Conversation,
  currentUserId: string,
  nameMap?: Record<string, string>,
): string {
  const name = getOtherName(c, currentUserId, nameMap);
  const parts = name.split(" ");
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

function formatTime(dateStr: string): string {
  const d = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffHr = Math.floor(diffMin / 60);

  if (diffMin < 1) return "Şimdi";
  if (diffMin < 60) return `${diffMin}dk`;
  if (diffHr < 24) return `${diffHr}sa`;

  const day = d.getDate();
  const month = d.getMonth() + 1;
  return `${day}/${month}`;
}

export default function ConversationList({
  conversations,
  currentUserId,
  activeId,
  onSelect,
  nameMap,
  eduMap,
  loading = false,
}: ConversationListProps) {
  const [search, setSearch] = useState("");

  const filtered = conversations.filter((c) => {
    if (!search.trim()) return true;
    const name = getOtherName(c, currentUserId, nameMap).toLowerCase();
    return name.includes(search.toLowerCase());
  });

  return (
    <div className="flex min-h-0 flex-1 flex-col border-r border-gray-100 bg-white">
      <div className="p-4 border-b border-gray-100 max-md:p-3">
        <h2 className="text-lg font-semibold text-gray-800 mb-3 max-md:hidden">Mesajlar</h2>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Mesajlarda ara..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm bg-gray-50 rounded-xl border border-gray-200 focus:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors"
          />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {loading && (
          <div className="flex items-center justify-center py-12">
            <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {!loading && filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
            <MessageSquare className="w-10 h-10 text-gray-300 mb-3" />
            <p className="text-sm text-gray-400">
              {search ? "Sonuç bulunamadı" : "Henüz mesaj yok"}
            </p>
          </div>
        )}

        {filtered.map((c) => {
          const isActive = c.id === activeId;
          const otherName = getOtherName(c, currentUserId, nameMap);
          const initials = getOtherInitials(c, currentUserId, nameMap);
          const lastMsg = c.lastMessage;

          return (
            <button
              key={c.id}
              onClick={() => onSelect(c)}
              className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-gray-50 ${
                isActive ? "bg-primary-soft border-r-2 border-primary" : ""
              }`}
            >
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
                {initials}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`text-sm font-medium truncate ${
                        isActive ? "text-primary-dark" : "text-gray-800"
                      }`}
                    >
                      {otherName}
                    </span>
                    {eduMap && (() => {
                      const otherId = getOtherUserId(c, currentUserId);
                      const edu = otherId ? eduMap[otherId] : undefined;
                      if (!edu) return null;
                      return (
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-700 truncate flex-shrink-0">
                          {edu}
                        </span>
                      );
                    })()}
                  </div>
                  {lastMsg && (
                    <span className="text-[10px] text-gray-400 flex-shrink-0 ml-2">
                      {formatTime(lastMsg.createdAt)}
                    </span>
                  )}
                </div>
                {lastMsg && (
                  <p className="text-xs text-gray-400 truncate mt-0.5">
                    {lastMsg.senderId === currentUserId ? "Sen: " : ""}
                    {lastMsg.body}
                  </p>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
