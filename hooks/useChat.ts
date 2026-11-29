"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { useConversationSocket } from "./useSocket";
import {
  getMessages as apiGetMessages,
  sendMessage as apiSendMessage,
} from "@/lib/api/conversations";
import type { Message } from "@/types/chat";

const PAGE_SIZE = 20;

/** Optimistic mesajlara verilen geçici id'nin öneki. */
const TEMP_ID_PREFIX = "temp-";

const isOptimistic = (message: Message) => message.id.startsWith(TEMP_ID_PREFIX);

/** Aynı milisaniyede gönderilen iki mesajın aynı geçici id'yi almasını önler. */
let optimisticCounter = 0;

/**
 * Sunucudan gelen gerçek mesaja karşılık gelen optimistic kopyayı listeden
 * düşürür.
 *
 * Gerçek mesaj iki ayrı yoldan gelebilir — POST'un cevabı ve socket'in
 * `message:new` yayını — ve hangisinin önce döneceği garanti değil. Eşleştirmeyi
 * id üzerinden yapamayız: optimistic kopyanın id'si daha sunucuya hiç
 * uğramadan, istemcide üretiliyor. Bu yüzden gönderen + gövde üzerinden
 * eşleştiriyoruz.
 */
function dropOptimisticTwin(list: Message[], real: Message): Message[] {
  const index = list.findIndex(
    (m) =>
      isOptimistic(m) && m.senderId === real.senderId && m.body === real.body,
  );
  if (index === -1) return list;

  const next = [...list];
  next.splice(index, 1);
  return next;
}

/**
 * Yeniden bağlanma sonrası çekilen son sayfayı mevcut listeyle birleştirir:
 * kaçırılan mesajlar eklenir, düzenlenenler güncellenir, daha önce `loadMore`
 * ile yüklenmiş eski sayfalar korunur.
 */
function mergeById(prev: Message[], latest: Message[]): Message[] {
  // Kopukluk sırasında gönderilmiş bir mesaj REST'ten gerçek haliyle geliyor
  // olabilir; optimistic kopyası hâlâ listedeyse önce onu düşür.
  const base = latest.reduce(dropOptimisticTwin, prev);

  const byId = new Map(base.map((m) => [m.id, m]));
  for (const message of latest) byId.set(message.id, message);
  return [...byId.values()].sort(
    (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt),
  );
}

interface UseChatReturn {
  messages: Message[];
  loading: boolean;
  loadingMore: boolean;
  hasMore: boolean;
  send: (text: string) => Promise<void>;
  loadMore: () => Promise<void>;
}

export function useChat(
  conversationId: string | null,
  currentUserId: string
): UseChatReturn {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const loadedRef = useRef(false);

  // Socket dinleyicileri
  const onNew = useCallback(
    (msg: unknown) => {
      const message = msg as Message;
      if (message.conversationId !== conversationId) return;
      setMessages((prev) => {
        if (prev.some((m) => m.id === message.id)) return prev;
        // Sunucu yayını odadaki herkese yapıyor — gönderen de kendi mesajını
        // geri alıyor. Id karşılaştırması bunu yakalayamaz: optimistic kopyanın
        // id'si istemcide üretildi, sunucudakiyle hiçbir zaman eşleşmez.
        return [...dropOptimisticTwin(prev, message), message];
      });
    },
    [conversationId]
  );

  const onEdit = useCallback(
    (msg: unknown) => {
      const message = msg as Message;
      if (message.conversationId !== conversationId) return;
      setMessages((prev) =>
        prev.map((m) => (m.id === message.id ? message : m))
      );
    },
    [conversationId]
  );

  const onDelete = useCallback(
    (msg: unknown) => {
      const message = msg as Message;
      if (message.conversationId !== conversationId) return;
      setMessages((prev) => prev.filter((m) => m.id !== message.id));
    },
    [conversationId]
  );

  const { connected } = useConversationSocket(conversationId, {
    onNew,
    onEdit,
    onDelete,
  });

  // Conversation değişince geçmişi yükle
  useEffect(() => {
    if (!conversationId) return;

    let cancelled = false;

    async function load() {
      setLoading(true);
      try {
        const res = await apiGetMessages(conversationId!, 1, PAGE_SIZE);
        if (cancelled) return;
        setMessages([...res.data].reverse());
        setPage(1);
        setHasMore(res.data.length === PAGE_SIZE);
        loadedRef.current = true;
      } catch {
        // hata sessizce
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();

    return () => {
      cancelled = true;
      setMessages([]);
      setPage(1);
      setHasMore(true);
      loadedRef.current = false;
    };
  }, [conversationId]);

  // Yeniden bağlanınca kaçırılanları kapat.
  // Bağlantının kopuk olduğu aralıkta gelen mesajlar socket'e düşmedi; socket
  // canlı bir kanal, kayıt kaynağı değil. Kesin liste her zaman REST'te.
  const wasConnectedRef = useRef(connected);
  useEffect(() => {
    const reconnected = !wasConnectedRef.current && connected;
    wasConnectedRef.current = connected;

    if (!reconnected || !conversationId || !loadedRef.current) return;

    let cancelled = false;

    async function refetchLatest() {
      try {
        const res = await apiGetMessages(conversationId!, 1, PAGE_SIZE);
        if (cancelled) return;
        setMessages((prev) => mergeById(prev, [...res.data].reverse()));
      } catch {
        // Sessiz: bir sonraki reconnect'te yeniden denenecek.
      }
    }

    refetchLatest();

    return () => {
      cancelled = true;
    };
  }, [connected, conversationId]);

  // Daha eski mesajları yükle
  const loadMore = useCallback(async () => {
    if (!conversationId || loadingMore || !hasMore) return;

    setLoadingMore(true);
    try {
      const nextPage = page + 1;
      const res = await apiGetMessages(conversationId, nextPage, PAGE_SIZE);
      setMessages((prev) => [...[...res.data].reverse(), ...prev]);
      setPage(nextPage);
      setHasMore(res.data.length === PAGE_SIZE);
    } catch {
      // hata sessizce
    } finally {
      setLoadingMore(false);
    }
  }, [conversationId, page, loadingMore, hasMore]);

  // Mesaj gönder (optimistic UI)
  const send = useCallback(
    async (text: string) => {
      if (!conversationId || !text.trim()) return;

      const tempId = `${TEMP_ID_PREFIX}${Date.now()}-${++optimisticCounter}`;
      const optimistic: Message = {
        id: tempId,
        conversationId,
        senderId: currentUserId,
        body: text.trim(),
        readAt: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        deletedAt: null,
      };

      // Hemen ekle (optimistic)
      setMessages((prev) => [...prev, optimistic]);

      try {
        const real = await apiSendMessage(conversationId, text.trim());
        setMessages((prev) => {
          const withoutOptimistic = prev.filter((m) => m.id !== tempId);
          // Sunucu `message:new`'i POST'un cevabını yazmadan ÖNCE, üstelik açık
          // bir WebSocket üzerinden yayınlıyor; yayın neredeyse her zaman bu
          // cevaptan önce ulaşıyor. Yani gerçek mesaj listede çoktan olabilir —
          // körlemesine eklemek aynı id'den iki kayıt bırakır.
          return withoutOptimistic.some((m) => m.id === real.id)
            ? withoutOptimistic
            : [...withoutOptimistic, real];
        });
      } catch {
        // Hata olursa optimistic mesajı kaldır
        setMessages((prev) => prev.filter((m) => m.id !== tempId));
      }
    },
    [conversationId, currentUserId]
  );

  return { messages, loading, loadingMore, hasMore, send, loadMore };
}
