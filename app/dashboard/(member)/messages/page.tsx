"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, MessageSquare } from "lucide-react";
import Link from "next/link";
import PageTitle from "@/app/dashboard/_component/PageTitle";
import { useLocale } from "@/i18n/client";
import { useSession } from "@/lib/auth-client";
import { getMyConsultant } from "@/lib/api/me";
import { startConversation, getConversations } from "@/lib/api/conversations";
import ChatPanel from "@/components/dashboard/ChatPanel";
import { useChat } from "@/hooks/useChat";
import { getOtherUserId } from "@/types/chat";
import type { Conversation } from "@/types/chat";

export default function MessagesPage() {
  const { locale } = useLocale();
  const copy = {
    tr: { messages: "Mesajlar", advisor: "Danışman", empty: "Henüz danışmanınızla bir konuşma başlatılmadı.", placeholder: "Mesajınızı yazın...", back: "Panele dön" },
    de: { messages: "Nachrichten", advisor: "Beratung", empty: "Es gibt noch keine Unterhaltung mit Ihrer Beratung.", placeholder: "Nachricht schreiben...", back: "Zur Übersicht" },
    en: { messages: "Messages", advisor: "Advisor", empty: "No conversation with your advisor has started yet.", placeholder: "Write a message...", back: "Back to dashboard" },
  }[locale];
  const { data: session } = useSession();
  const userId = session?.user?.id as string | undefined;

  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);
  const [consultantName, setConsultantName] = useState<string>("");
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;

    async function init() {
      try {
        const [existing, consultantRes] = await Promise.all([
          getConversations(1, 50),
          getMyConsultant().catch(() => null),
        ]);
        if (cancelled) return;

        const consultant = consultantRes?.consultant;
        if (consultant) {
          setConsultantName(`${consultant.firstName} ${consultant.lastName}`);
        }

        const myConvo = existing.data.find(
          (c) => getOtherUserId(c, userId!) !== undefined
        );

        if (myConvo) {
          setActiveConversation(myConvo);
        } else if (consultant) {
          try {
            const newConvo = await startConversation(consultant.userId);
            if (!cancelled) {
              setActiveConversation(newConvo);
            }
          } catch {
            if (!cancelled && existing.data.length > 0) {
              setActiveConversation(existing.data[0]);
            }
          }
        } else if (!cancelled && existing.data.length > 0) {
          setActiveConversation(existing.data[0]);
        }
      } catch {
        // hata sessizce
      } finally {
        if (!cancelled) setInitializing(false);
      }
    }

    init();
    return () => { cancelled = true; };
  }, [userId]);

  const {
    messages,
    loading,
    loadingMore,
    hasMore,
    send,
    loadMore,
  } = useChat(activeConversation?.id ?? null, userId ?? "");

  if (!userId) return null;

  return (
    <div data-message-page className="space-y-6 max-md:space-y-0">
      <div className="max-md:hidden"><PageTitle title={copy.messages} helpKey="memberMessages" /></div>

      <div
        className="flex h-[calc(100vh-200px)] flex-col bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden max-md:h-dvh max-md:rounded-none max-md:border-0 max-md:pt-[env(safe-area-inset-top)] max-md:shadow-none"
      >
        <div className="hidden max-md:flex min-h-14 shrink-0 items-center gap-3 border-b border-gray-100 px-4 bg-white">
          <Link href="/dashboard" aria-label={copy.back} className="-ml-2 flex h-10 w-10 items-center justify-center rounded-full text-gray-700 hover:bg-gray-100"><ArrowLeft size={22} /></Link>
          {consultantName && <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-100 text-sm font-semibold text-orange-700">{consultantName[0]}</div>}
          <div className="min-w-0"><p className="truncate text-sm font-semibold text-gray-900">{consultantName || copy.messages}</p>{consultantName && <p className="text-xs text-gray-500">{copy.advisor}</p>}</div>
        </div>
        {initializing ? (
          <div className="flex flex-1 items-center justify-center">
            <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : !activeConversation ? (
          <div className="flex flex-1 flex-col items-center justify-center text-center px-4">
            <MessageSquare className="w-12 h-12 text-gray-300 mb-3" />
            <p className="text-gray-500 text-sm">
              {copy.empty}
            </p>
          </div>
        ) : (
          <div className="flex flex-1 min-h-0 flex-col">
            {consultantName && (
              <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-100 bg-white max-md:hidden">
                <div className="w-9 h-9 bg-gradient-to-br from-orange-400 to-orange-600 rounded-full flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
                  {consultantName[0]}
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-800">{consultantName}</p>
                  <p className="text-xs text-gray-400">{copy.advisor}</p>
                </div>
              </div>
            )}
            <div className="flex-1 min-h-0">
              <ChatPanel
                messages={messages}
                currentUserId={userId}
                otherName={consultantName || undefined}
                onSend={send}
                onLoadMore={loadMore}
                hasMore={hasMore}
                loadingMore={loadingMore}
                loading={loading}
                placeholder={copy.placeholder}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
