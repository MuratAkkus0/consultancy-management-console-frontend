"use client";

import { useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";

/**
 * Socket.io handshake hedefi.
 *
 * Boş bırakılırsa same-origin'e bağlanılır (`/socket.io`) — prod'da beklenen
 * davranış budur: edge katmanı `/socket.io/*`'ı backend'e yönlendirir. Session
 * cookie'si yalnızca site origin'ine yazıldığı için handshake'in de aynı
 * origin'den çıkması gerekiyor; doğrudan backend host'una bağlanmak cookie'yi
 * düşürür ve sunucu handshake'i `Unauthorized.` ile reddeder.
 *
 * Dev'de edge katmanı yok, o yüzden yerel backend adresi verilir.
 */
const SOCKET_URL = (process.env.NEXT_PUBLIC_SOCKET_URL ?? "").replace(
  /\/+$/,
  "",
);

const DEBUG = process.env.NODE_ENV !== "production";

/**
 * Sunucunun handshake auth middleware'inin reddederken ürettiği mesajlar.
 * Bu hatalarda yeniden denemenin anlamı yok — oturum geçerli hale gelmeden
 * her deneme aynı sonucu verir.
 */
const AUTH_ERRORS = new Set(["Unauthorized.", "Account is not active."]);

let socketInstance: Socket | null = null;

function getSocket(): Socket {
  if (socketInstance) return socketInstance;

  socketInstance = io(SOCKET_URL || "/", {
    path: "/socket.io",
    withCredentials: true,
    autoConnect: false,
    // Long-polling kapalı: polling'in her isteği aynı backend node'una düşmek
    // zorunda (Engine.io oturumu o process'in belleğinde), yani load
    // balancer'da sticky session ister. WebSocket tek kalıcı bağlantı olduğu
    // için doğal olarak tek node'a pinlenir; node'lar arası yayını sunucudaki
    // Redis adapter hallediyor.
    transports: ["websocket"],
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 10000,
    // Deploy/kesinti sonrası tüm istemcilerin aynı anda geri dönüp backend'i
    // dalga halinde vurmasını engeller.
    randomizationFactor: 0.5,
  });

  return socketInstance;
}

/**
 * Bağlantıyı kapatır ve singleton'ı düşürür.
 *
 * Kimlik yalnızca handshake anında doğrulanıyor; bağlantı bir kez kurulduktan
 * sonra sunucu onu yeniden sorgulamıyor. Bu yüzden çıkış yapıldığında socket
 * de kapatılmalı — aksi halde oturumu kapatmış kullanıcı, socket kopana kadar
 * canlı mesaj almaya devam eder.
 */
export function resetSocket(): void {
  if (!socketInstance) return;
  socketInstance.disconnect();
  socketInstance.removeAllListeners();
  socketInstance = null;
}

export interface UseSocketReturn {
  socket: Socket;
  connected: boolean;
  /**
   * Handshake auth'u reddedildi (oturum düşmüş / hesap pasif). Otomatik
   * yeniden bağlanma durduruldu; toparlanma yeni bir girişten geçer.
   */
  authError: string | null;
}

export function useSocket(): UseSocketReturn {
  const [socket] = useState(getSocket);
  const [connected, setConnected] = useState(() => socket.connected);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    function onConnect() {
      if (DEBUG) console.log("[Socket] connected:", socket.id);
      setAuthError(null);
      setConnected(true);
    }

    function onDisconnect(reason: string) {
      if (DEBUG) console.log("[Socket] disconnected:", reason);
      setConnected(false);
    }

    function onConnectError(err: Error) {
      if (DEBUG) console.log("[Socket] connect_error:", err.message);
      if (!AUTH_ERRORS.has(err.message)) return;

      // Oturum geçersizken sonsuza kadar yeniden denemek backend'e boşuna yük
      // bindirir ve kullanıcıya sessiz bir kırık ekran bırakır.
      socket.io.opts.reconnection = false;
      setAuthError(err.message);
    }

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onConnectError);

    if (!socket.connected) {
      socket.connect();
    }

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onConnectError);
    };
  }, [socket]);

  return { socket, connected, authError };
}

export function useConversationSocket(
  conversationId: string | null,
  callbacks: {
    onNew?: (message: unknown) => void;
    onEdit?: (message: unknown) => void;
    onDelete?: (message: unknown) => void;
  },
) {
  const { socket, connected, authError } = useSocket();
  const callbacksRef = useRef(callbacks);

  useEffect(() => {
    callbacksRef.current = callbacks;
  });

  // Odaya katılma. `connected` yeniden bağlanmada da false→true geçtiği için
  // bu effect reconnect'te kendiliğinden tekrar çalışır; ayrıca bir "connect"
  // dinleyicisi tutmak gerekmiyor (ikisi birlikte çift join emit ediyordu).
  useEffect(() => {
    if (!conversationId || !connected) return;

    socket.emit(
      "conversation:join",
      conversationId,
      (res: { ok: boolean; error?: string }) => {
        if (DEBUG) console.log("[Socket] conversation:join:", res);
      },
    );

    return () => {
      // Bağlantı kopmuşsa emit zaten boşa gider; sunucu tarafında socket
      // düştüğü an odalardan da düşmüş olur.
      if (socket.connected) {
        socket.emit("conversation:leave", conversationId, () => {});
      }
    };
  }, [conversationId, connected, socket]);

  useEffect(() => {
    const onNew = (message: unknown) => callbacksRef.current.onNew?.(message);
    const onEdit = (message: unknown) => callbacksRef.current.onEdit?.(message);
    const onDelete = (message: unknown) =>
      callbacksRef.current.onDelete?.(message);

    socket.on("message:new", onNew);
    socket.on("message:edit", onEdit);
    socket.on("message:delete", onDelete);

    return () => {
      socket.off("message:new", onNew);
      socket.off("message:edit", onEdit);
      socket.off("message:delete", onDelete);
    };
  }, [socket]);

  return { socket, connected, authError };
}
