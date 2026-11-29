"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, MessageSquare } from "lucide-react";
import Link from "next/link";
import PageTitle from "@/app/dashboard/_component/PageTitle";
import { useLocale, useTranslations } from "@/i18n/client";
import { useSession } from "@/lib/auth-client";
import { getMyAssignments } from "@/lib/api/assignments";
import { getConversations, startConversation } from "@/lib/api/conversations";
import { getStudentById } from "@/lib/api/students";
import ConversationList from "@/components/dashboard/ConversationList";
import ChatPanel from "@/components/dashboard/ChatPanel";
import { useChat } from "@/hooks/useChat";
import { getOtherUserId } from "@/types/chat";
import type { Conversation } from "@/types/chat";

interface StudentInfo {
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
}

const REVERSE_TARGET_MAP: Record<string, string> = {
  associate: "almanca_kursu_b1_b2",
  bachelor: "lisans",
  master: "yuksek_lisans",
  apprentice: "berufskolleg_ausbildung",
  secondary: "almanca_kursu_a1_a2",
};

const COURSE_LABELS = {
  tr: { almanca_kursu_a1_a2: "A1-A2 kursu", almanca_kursu_b1_b2: "B1-B2 kursu" },
  de: { almanca_kursu_a1_a2: "A1-A2 Kurs", almanca_kursu_b1_b2: "B1-B2 Kurs" },
  en: { almanca_kursu_a1_a2: "A1-A2 course", almanca_kursu_b1_b2: "B1-B2 course" },
} as const;

export default function AdvisorMessages() {
  const { locale } = useLocale();
  const copy = {
    tr: { messages: "Mesajlar", empty: "Henüz atanmış öğrenciniz yok.", chat: "Sohbet", select: "Bir öğrenci seçin", placeholder: "Mesajınızı yazın...", back: "Panele dön", backToList: "Konuşmalara dön" },
    de: { messages: "Nachrichten", empty: "Ihnen sind noch keine Studierenden zugewiesen.", chat: "Chat", select: "Studierende auswählen", placeholder: "Nachricht schreiben...", back: "Zur Übersicht", backToList: "Zurück zu den Chats" },
    en: { messages: "Messages", empty: "No students have been assigned yet.", chat: "Chat", select: "Select a student", placeholder: "Write a message...", back: "Back to dashboard", backToList: "Back to conversations" },
  }[locale];
  const { data: session } = useSession();
  const userId = session?.user?.id as string | undefined;
  const tPi = useTranslations("onboarding");

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);
  const [studentNames, setStudentNames] = useState<Record<string, string>>({});
  const [eduMap, setEduMap] = useState<Record<string, string>>({});
  const [initializing, setInitializing] = useState(true);
  const [mobileShowChat, setMobileShowChat] = useState(false);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;

    async function init() {
      try {
        const [assignments, existingConvos] = await Promise.all([
          getMyAssignments(),
          getConversations(1, 50),
        ]);
        if (cancelled) return;

        const students: StudentInfo[] = assignments
          .filter((a) => a.student)
          .map((a) => ({
            userId: a.student!.userId ?? a.studentId,
            firstName: a.student!.firstName,
            lastName: a.student!.lastName,
            email: a.student!.email,
          }));

        const studentNameMap: Record<string, string> = {};
        for (const s of students) {
          studentNameMap[s.userId] = `${s.firstName} ${s.lastName}`;
        }

        const educationMap: Record<string, string> = {};
        const profiles = await Promise.allSettled(
          students.map((s) => getStudentById(s.userId))
        );
        for (let i = 0; i < profiles.length; i++) {
          const res = profiles[i];
          if (res.status === "fulfilled") {
            const nestedLevel = res.value.studentProfile?.targetEducationLevel;
            const raw = typeof nestedLevel === "string"
              ? nestedLevel
              : res.value.targetEducationLevel;
            if (raw) educationMap[students[i].userId] = REVERSE_TARGET_MAP[raw] ?? raw;
          }
        }
        const matchedConvos = new Map<string, Conversation>();
        const unmatchedConvos: Conversation[] = [];

        for (const c of existingConvos.data) {
          const otherId = getOtherUserId(c, userId!);
          if (otherId) {
            matchedConvos.set(otherId, c);
          } else {
            unmatchedConvos.push(c);
          }
        }

        const convos: Conversation[] = [];
        for (const student of students) {
          const existing = matchedConvos.get(student.userId);
          if (existing) {
            convos.push(existing);
          } else {
            try {
              const newConvo = await startConversation(student.userId);
              convos.push(newConvo);
            } catch {
              const fallback = unmatchedConvos.shift();
              if (fallback) convos.push(fallback);
            }
          }
        }

        if (!cancelled) {
          setStudentNames(studentNameMap);
          setEduMap(educationMap);
          setConversations(convos);
          if (convos.length > 0) setActiveConversation(convos[0]);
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

  const nameMap = useMemo(() => {
    return { ...studentNames };
  }, [studentNames]);

  const translatedEduMap = useMemo(() => {
    const map: Record<string, string> = {};
    const courseLabels = COURSE_LABELS[locale];
    for (const [uid, key] of Object.entries(eduMap)) {
      if (key in courseLabels) {
        map[uid] = courseLabels[key as keyof typeof courseLabels];
      } else {
        const translationKey = `targetEducationOptions.${key}`;
        const label = tPi(translationKey);
        if (label !== `onboarding.${translationKey}`) map[uid] = label;
      }
    }
    return map;
  }, [eduMap, locale, tPi]);

  const otherName = (() => {
    if (!activeConversation || !userId) return undefined;
    const otherId = getOtherUserId(activeConversation, userId);
    if (otherId && nameMap[otherId]) return nameMap[otherId];
    return undefined;
  })();
  const activeStudentId = activeConversation ? getOtherUserId(activeConversation, userId ?? "") : null;
  const activeEducation = activeStudentId ? translatedEduMap[activeStudentId] : undefined;

  if (!userId) return null;

  return (
    <div data-message-page className="space-y-6 max-md:space-y-0">
      <div className="max-md:hidden"><PageTitle title={copy.messages} /></div>

      <div
        className="flex h-[calc(100vh-200px)] flex-col bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden max-md:h-dvh max-md:rounded-none max-md:border-0 max-md:pt-[env(safe-area-inset-top)] max-md:shadow-none"
      >
        {!mobileShowChat && <div className="hidden min-h-14 shrink-0 items-center gap-2 border-b border-gray-100 px-4 max-md:flex">
          <Link href="/dashboard/danisman" aria-label={copy.back} className="-ml-2 flex h-10 w-10 items-center justify-center rounded-full text-gray-700 hover:bg-gray-100"><ArrowLeft size={22} /></Link>
          <h1 className="text-base font-semibold text-gray-900">{copy.messages}</h1>
        </div>}
        {initializing ? (
          <div className="flex flex-1 items-center justify-center">
            <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : conversations.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center text-center px-4">
            <MessageSquare className="w-12 h-12 text-gray-300 mb-3" />
            <p className="text-gray-500 text-sm">
              {copy.empty}
            </p>
          </div>
        ) : (
          <div className="flex min-h-0 flex-1">
            <div className="w-72 flex-shrink-0 hidden md:block">
              <ConversationList
                conversations={conversations}
                currentUserId={userId}
                activeId={activeConversation?.id ?? null}
                onSelect={setActiveConversation}
                nameMap={nameMap}
                eduMap={translatedEduMap}
              />
            </div>

            <div className="md:hidden flex-1 min-w-0 min-h-0">
              {!mobileShowChat ? (
                <div className="flex h-full min-h-0 flex-col">
                  <ConversationList
                    conversations={conversations}
                    currentUserId={userId}
                    activeId={activeConversation?.id ?? null}
                    onSelect={(c) => {
                      setActiveConversation(c);
                      setMobileShowChat(true);
                    }}
                    nameMap={nameMap}
                    eduMap={translatedEduMap}
                  />
                </div>
              ) : (
                <div className="flex flex-col h-full">
                  <div className="flex min-h-14 shrink-0 items-center gap-2 px-3 border-b border-gray-100 bg-white">
                    <button
                      onClick={() => setMobileShowChat(false)}
                      aria-label={copy.backToList}
                      className="flex h-10 w-10 items-center justify-center hover:bg-gray-100 rounded-full text-gray-700"
                    >
                      <ArrowLeft size={22} />
                    </button>
                    <span className="min-w-0 truncate text-sm font-semibold text-gray-800">
                      {otherName || copy.chat}
                    </span>
                    {activeEducation && <span className="shrink-0 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-medium text-blue-700">{activeEducation}</span>}
                  </div>
                  <div className="flex-1 min-h-0">
                    {activeConversation && (
                      <ChatPanel
                        messages={messages}
                        currentUserId={userId}
                        otherName={otherName}
                        onSend={send}
                        onLoadMore={loadMore}
                        hasMore={hasMore}
                        loadingMore={loadingMore}
                        loading={loading}
                        placeholder={copy.placeholder}
                      />
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="hidden md:block flex-1 min-w-0">
              {activeConversation ? (
                <ChatPanel
                  messages={messages}
                  currentUserId={userId}
                  otherName={otherName}
                  onSend={send}
                  onLoadMore={loadMore}
                  hasMore={hasMore}
                  loadingMore={loadingMore}
                  loading={loading}
                  placeholder={copy.placeholder}
                />
              ) : (
                <div className="flex items-center justify-center h-full text-gray-400 text-sm">
                  {copy.select}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
