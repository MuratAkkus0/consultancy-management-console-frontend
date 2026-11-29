# Frontend Realtime (Socket.io) Entegrasyon Rehberi

Bu doküman, uygulamadaki **canlı mesajlaşmayı** frontend tarafında bağlayacak
geliştirici için yazıldı. Socket.io'yu **ilk kez** kullanıyorsan da sorun değil —
kavramları sıfırdan anlatıyoruz, sonra adım adım kod yazıyoruz.

> Kod örnekleri framework'ten bağımsız düz JavaScript. Sonda ayrıca bir React
> örneği de var.

---

## İçindekiler

1. [Socket.io nedir, neden kullanıyoruz?](#1-socketio-nedir-neden-kullanıyoruz)
2. [Temel kavramlar (bunları bir kez okunmadan devam etme)](#2-temel-kavramlar)
3. [Bizim sistemin mimarisi: "gönder REST, dinle socket"](#3-mimari-gönder-rest-dinle-socket)
4. [Kurulum](#4-kurulum)
5. [Bağlanma ve kimlik doğrulama](#5-bağlanma-ve-kimlik-doğrulama)
6. [Bağlantı yaşam döngüsü olayları](#6-bağlantı-yaşam-döngüsü-olayları)
7. [Bir sohbeti açmak: odaya katılma](#7-bir-sohbeti-açmak-odaya-katılma)
8. [Canlı mesajları dinlemek](#8-canlı-mesajları-dinlemek)
9. [Mesaj göndermek (REST)](#9-mesaj-göndermek-rest)
10. [Geçmişi yüklemek (REST)](#10-geçmişi-yüklemek-rest)
11. [Mesaj nesnesinin şekli](#11-mesaj-nesnesinin-şekli)
12. [Çift mesaj sorunu ve optimistic UI](#12-çift-mesaj-sorunu-ve-optimistic-ui)
13. [Yeniden bağlanma ve kaçırılan mesajlar](#13-yeniden-bağlanma-ve-kaçırılan-mesajlar)
14. [Olay referansı (özet tablo)](#14-olay-referansı)
15. [Uçtan uca örnek (vanilla JS)](#15-uçtan-uca-örnek-vanilla-js)
16. [React örneği](#16-react-örneği)
17. [Hata ayıklama / troubleshooting](#17-hata-ayıklama)
18. [Sık düşülen tuzaklar](#18-sık-düşülen-tuzaklar)
19. [Sık sorulan sorular](#19-sık-sorulan-sorular)

---

## 1. Socket.io nedir, neden kullanıyoruz?

Normal bir web isteği (REST / `fetch`) şöyle çalışır: **istemci sorar, sunucu cevaplar,
bağlantı kapanır.** İstemci sormadan sunucu ona bir şey söyleyemez. Bu "sohbet" için
sorundur: karşı taraf sana mesaj attığında, sunucunun sana **kendiliğinden** haber
verebilmesi lazım — ama REST'te sunucu seni "arayamaz".

**WebSocket** bu sorunu çözer: istemci ile sunucu arasında **sürekli açık kalan** çift
yönlü bir hat kurar. Bu hat açıkken iki taraf da istediği an birbirine mesaj
gönderebilir. Yani sunucu, sen istek atmadan sana "yeni mesaj geldi" diyebilir.

**Socket.io**, WebSocket'in üzerine oturan bir kütüphanedir. Ham WebSocket'e göre
sana bedavaya şunları verir:

- **Otomatik yeniden bağlanma** (hat koparsa kendi kendine tekrar bağlanır),
- **Room (oda)** kavramı (mesajı sadece belirli bir gruba göndermek),
- **Acknowledgement (ack)** (bir olaya "aldım/işledim" cevabı almak),
- WebSocket çalışmazsa otomatik olarak başka bir yönteme düşme (fallback).

> **Kısaca:** REST "iste-cevapla"dır, tek seferliktir. Socket.io "sürekli açık hat"tır,
> iki taraf da istediği an konuşur. Sohbette yeni mesajı anında görebilmemizin sebebi budur.

---

## 2. Temel kavramlar

Bu 6 kavram oturmadan koda geçme; hepsi aşağıda tekrar tekrar geçecek.

| Kavram | Nedir | Örnek |
|---|---|---|
| **connection (bağlantı)** | İstemci ile sunucu arasındaki açık hat. Bir kullanıcı = (genelde) bir bağlantı. | `io(url)` çağırınca kurulur |
| **event (olay)** | Hat üzerinden gönderilen, **isimli** bir mesaj. İşler isimle ayrılır. | `"message:new"`, `"conversation:join"` |
| **emit / on** | `emit` = olay gönder, `on` = olay dinle. | `socket.emit("x", data)` / `socket.on("x", cb)` |
| **room (oda)** | Sunucu tarafında bir grup. Mesaj sadece o gruptakilere yayınlanır. Sen "oda" görmezsin, sadece olay alırsın. | Her sohbet bir oda |
| **ack (onay)** | Bir olaya karşılık gelen cevap callback'i. "İstek/cevap" hissi verir. | `emit("join", id, (res) => ...)` |
| **handshake** | Bağlantı kurulurken yapılan ilk el sıkışma. **Kimlik doğrulama burada olur.** | Cookie burada kontrol edilir |

> **En kritik ayrım:** `emit`in ilk argümanı her zaman bir **olay adı** (string) olur,
> ikinci argüman **veri**dir. Olay adını uydurmuyorsun — bu dokümandaki sabit isimleri
> kullanıyorsun.

---

## 3. Mimari: "gönder REST, dinle socket"

Bu, tüm entegrasyonun kalbindeki tek cümle:

> **Mesaj göndermek REST ile olur. Yeni mesajları dinlemek socket ile olur.**

Neden böyle:

1. Mesajı normal bir `POST` isteğiyle yollarsın.
2. Sunucu mesajı **veritabanına kaydeder** (kalıcı hale getirir).
3. Sunucu, o sohbetteki herkese socket üzerinden `message:new` olayını **yayınlar**.
4. Odadaki herkes (sen dahil) mesajı anında alır ve ekranına ekler.

**Veritabanı gerçeğin tek kaynağıdır; socket sadece onu anlık taşıyan bir bildirim
kanalıdır.** Socket bağlantısı her an kopabilir — bu yüzden:

- **Sohbet geçmişini her zaman REST'ten yüklersin.** (Socket geçmişi taşımaz.)
- **Socket yalnızca sen bağlıyken gelen yeni olayları getirir.**

```
                  ┌─────────────────────────────────────────┐
   mesaj gönder   │                                         │
   (REST POST) ──►│  Sunucu: DB'ye kaydet ──► odaya yayınla │──► message:new
                  │                                         │    (socket ile
   geçmiş yükle   │                                         │     herkese)
   (REST GET)  ──►│  Sunucu: DB'den oku                     │
                  └─────────────────────────────────────────┘
```

---

## 4. Kurulum

Frontend projesine socket.io'nun **client** paketini ekle. (Backend `socket.io`
kullanır; frontend onun eşi olan `socket.io-client`'ı kullanır.)

```bash
npm install socket.io-client
# veya
yarn add socket.io-client
# veya
pnpm add socket.io-client
```

Sürüm olarak `socket.io-client@4.x` kullan (backend `socket.io@4` ile uyumlu).

---

## 5. Bağlanma ve kimlik doğrulama

### Nasıl doğrulanıyoruz?

Bu API **cookie tabanlı oturum** (better-auth) kullanıyor. Kullanıcı giriş yaptığında
tarayıcıya bir oturum cookie'si yazılır. **Socket, kimliği tam da bu cookie'den, bağlantı
anında (handshake) okur.**

Bunun iki pratik sonucu var:

1. **Kullanıcı önce giriş yapmış olmalı** (cookie set edilmiş olmalı). Giriş yoksa socket
   bağlanmaz.
2. Bağlantıda **`withCredentials: true`** vermek **zorunlu** — bu, tarayıcıya "cookie'yi
   de gönder" der. Unutursan cookie gitmez ve auth başarısız olur.

### Bağlanma kodu

```js
import { io } from "socket.io-client";

// API'nin taban adresi — REST çağrılarıyla AYNI adres
const API = "https://api.senin-domainin.com";

const socket = io(API, {
  withCredentials: true, // ← oturum cookie'sini gönder (ZORUNLU)
});

socket.on("connect", () => {
  console.log("bağlandı, socket id:", socket.id);
});

// Kimlik doğrulama başarısızsa bağlantı KURULMAZ, hata buraya düşer
socket.on("connect_error", (err) => {
  console.log("bağlantı hatası:", err.message);
  // Olası mesajlar:
  //   "Unauthorized."          → kullanıcı giriş yapmamış / cookie yok
  //   "Account is not active." → hesap aktif değil
});
```

> **Not:** Bu realtime uçlarını yalnızca **consultant** ve **student** rolündeki
> kullanıcılar kullanabilir. Admin bu sohbet/mesaj API'sini kullanmaz.

### CORS / origin uyarısı

Frontend'in ile API farklı adreslerde (origin) çalışıyorsa (ki genelde öyledir):

- Frontend'inin adresi, backend'in **izinli origin listesinde** (`ALLOWED_ORIGINS`) olmalı.
  Değilse tarayıcı isteği bloklar. → Backend ekibine origin'ini bildir.
- Prod ortamında cookie'nin cross-site gidebilmesi için cookie ayarlarının (SameSite/Secure)
  doğru olması gerekir. Bu backend tarafının işi; sorun yaşarsan backend ekibiyle konuş.

---

## 6. Bağlantı yaşam döngüsü olayları

Socket.io bağlantının durumunu şu olaylarla bildirir. Bunları bir kez tanımlaman yeterli:

```js
socket.on("connect", () => {
  // Bağlandı (ilk bağlantı VEYA kopan bağlantı yeniden kurulduğunda)
});

socket.on("disconnect", (reason) => {
  // Bağlantı koptu (ağ gitti, sunucu kapandı, vs.)
  console.log("koptu:", reason);
});

socket.on("connect_error", (err) => {
  // Bağlanamadı (çoğunlukla auth reddi)
  console.log("hata:", err.message);
});
```

> **Önemli:** `connect` olayı **her yeniden bağlanmada da** tetiklenir. Bu yüzden
> "bağlanınca odalara tekrar katıl" gibi işleri buraya koyarız (bkz. Bölüm 13).

Socket.io kopan bağlantıyı **otomatik** yeniden dener; sen bir şey yapmana gerek yok.

---

## 7. Bir sohbeti açmak: odaya katılma

Bir kullanıcı bir sohbeti açtığında, o sohbetin canlı mesajlarını alabilmek için
sunucuya **"beni bu sohbetin odasına kat"** dersin. Bu `conversation:join` olayıyla olur.

```js
socket.emit("conversation:join", conversationId, (res) => {
  if (res.ok) {
    console.log("odaya katıldım, artık bu sohbetin canlı mesajlarını alacağım");
  } else {
    console.log("katılamadım:", res.error);
    // örn. "Conversation not found." → bu sohbetin üyesi değilsin
    //      "conversationId must be a valid uuid." → geçersiz id
  }
});
```

Burada üç şeye dikkat:

- **Son argüman bir callback (ack).** Sunucu işini bitirince onu `{ ok, error? }` ile
  çağırır. Böylece katılıp katılmadığını öğrenirsin.
- **Yetki kontrolü sunucuda yapılır.** Üyesi olmadığın bir sohbete katılamazsın (`ok:false`).
  Yani rastgele bir id ile başkasının sohbetini dinleyemezsin.
- **`conversationId` geçerli bir UUID olmalı.**

Kullanıcı sohbetten çıkınca (başka sohbete geçince) odadan ayrıl:

```js
socket.emit("conversation:leave", conversationId, (res) => {
  console.log("ayrıldım:", res.ok);
});
```

Ayrılmak zorunlu değil ama gereksiz yere mesaj almamak için iyi pratiktir.

---

## 8. Canlı mesajları dinlemek

Odaya katıldıktan sonra sunucu, o sohbete ait olayları sana **canlı** iter. Üç olay var:

```js
// Yeni mesaj geldi
socket.on("message:new", (message) => {
  addMessageToUI(message);
});

// Var olan bir mesaj düzenlendi
socket.on("message:edit", (message) => {
  updateMessageInUI(message); // aynı message.id'li mesajı güncelle
});

// Bir mesaj silindi
socket.on("message:delete", (message) => {
  removeMessageFromUI(message.id); // aynı id'li mesajı listeden çıkar
});
```

> **Çok önemli — dinleyicileri NEREYE koyacaksın:** Bu `socket.on(...)` çağrılarını
> **bağlantı başına bir kez** tanımla (uygulama açılışında ya da socket'i kurduğun yerde).
> Her sohbet açılışında yeniden `socket.on` çağırırsan, aynı olay için **birden çok
> dinleyici birikir** ve mesajlar 2-3 kez işlenir. React kullanıyorsan cleanup'ta
> `socket.off(...)` yapmayı unutma (bkz. Bölüm 16).

---

## 9. Mesaj göndermek (REST)

Mesajı **socket ile değil**, normal bir `POST` isteğiyle yollarsın. Sunucu kaydedip
odadaki herkese `message:new` yayınlar.

```js
async function sendMessage(conversationId, text) {
  const res = await fetch(
    `${API}/api/v1/conversations/${conversationId}/messages`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include", // ← cookie'yi gönder (ZORUNLU)
      body: JSON.stringify({ body: text }),
    },
  );

  if (!res.ok) {
    const err = await res.json();
    console.log("gönderilemedi:", res.status, err);
    return;
  }

  const message = await res.json(); // oluşturulan mesaj
  return message;
}
```

- `credentials: "include"` yine **şart** (aynı oturum cookie'si).
- Başarılı yanıt, oluşturulan **mesaj nesnesini** döndürür.
- Body kuralları: boş olamaz (en az 1 karakter).

> **Neden socket ile göndermiyoruz?** Çünkü göndermenin veritabanına yazma + yetki
> kontrolü gibi işleri var; bunlar REST tarafında zaten hazır ve güvenli. Socket'i sadece
> "yayın" için kullanıp tek bir doğru yol tutuyoruz.

---

## 10. Geçmişi yüklemek (REST)

Sohbet açılınca eski mesajları REST'ten çekersin. Yanıt **sayfalıdır** ve **en yeni
mesaj üstte** gelir (`createdAt` azalan).

```js
async function loadHistory(conversationId, page = 1, limit = 20) {
  const res = await fetch(
    `${API}/api/v1/conversations/${conversationId}/messages?page=${page}&limit=${limit}`,
    { credentials: "include" },
  );
  const json = await res.json();
  return json;
}
```

Dönen yapı:

```js
{
  data: [ /* mesaj dizisi, en yeni önce */ ],
  pagination: { page: 1, limit: 20, total: 137 }
}
```

- Daha eski mesajları yüklemek için `page`'i artırırsın (2, 3, ...) — sonsuz kaydırma.
- `total` toplam mesaj sayısıdır; kaç sayfa olduğunu buradan hesaplarsın.

> **Küçük ama önemli fark:** Geçmişteki (REST) mesajların içinde **`sender` objesi**
> (gönderenin ad/soyad bilgisi) da gelir. Ama canlı `message:new` olayındaki mesajda
> **sadece `senderId`** vardır (isim yoktur). Yani canlı gelen mesajda göndereni
> göstermek için `senderId`'yi kendi elindeki kullanıcı/katılımcı listesinden eşleştir.

---

## 11. Mesaj nesnesinin şekli

Hem socket olayları (`message:new/edit/delete`) hem REST bu şekli döndürür:

```js
{
  id: "uuid",              // mesajın kimliği (dedup için kullan)
  conversationId: "uuid",  // hangi sohbete ait
  senderId: "uuid",        // kim gönderdi
  body: "Merhaba!",        // mesaj metni
  readAt: null,            // okundu zamanı (null = henüz okunmadı)
  createdAt: "2026-08-16T10:00:00.000Z",
  updatedAt: "2026-08-16T10:00:00.000Z",
  deletedAt: null
}
```

Ek olarak **REST geçmişinde** her mesajda bir de:

```js
{
  // ...yukarıdakiler...
  sender: { id: "uuid", firstName: "Ali", lastName: "Veli" /* ... */ }
}
```

> `conversationId`'nin mesajın içinde olması önemli: kullanıcının birden çok sohbeti açık
> olabilir; gelen mesajı hangi sohbete koyacağını `message.conversationId` ile ayırt edersin.

---

## 12. Çift mesaj sorunu ve optimistic UI

**Sorun:** Mesajı gönderen kişi de o sohbetin odasında olduğu için, kendi mesajını
`message:new` ile **geri alır**. Yani hem `POST` yanıtından hem socket'ten aynı mesaj gelir
→ ekranda **iki kez** görünebilir.

**Çözüm — `message.id` ile tekilleştir (dedup):** Listeye mesaj eklerken aynı `id` zaten
varsa tekrar ekleme.

```js
function addMessageToUI(message) {
  const zatenVar = mesajlar.some((m) => m.id === message.id);
  if (zatenVar) return; // dedup
  mesajlar.push(message);
  render();
}
```

**Daha iyi kullanıcı deneyimi — optimistic UI:** Kullanıcı "gönder"e basınca, sunucudan
cevap beklemeden mesajı **hemen** ekranda göster (geçici). Sonra:

1. `POST` yanıtı gelince (ya da socket'ten `message:new` gelince) gerçek `id`'yi al.
2. Geçici mesajı, gerçek mesajla `id`'ye göre değiştir.

Böylece mesaj anında görünür (hız hissi), sonra "kesinleşir". Zaten dedup yaptığın için
socket'ten gelen kopya da sorun çıkarmaz.

---

## 13. Yeniden bağlanma ve kaçırılan mesajlar

Socket.io kopan bağlantıyı otomatik yeniden kurar. **Ama sen bağlı değilken gelen
mesajlar socket'e düşmez** (o an hat kapalıydı). Bu yüzden her (yeniden) bağlanmada iki iş yap:

1. Açık olan sohbetler için **tekrar `conversation:join`** gönder (kopunca odalardan düşersin).
2. Son mesajları **REST'ten tazele** (bağlı değilken gelenleri yakala).

```js
socket.on("connect", () => {
  // 1) açık sohbet(ler)e yeniden katıl
  acikSohbetler.forEach((id) => {
    socket.emit("conversation:join", id, () => {});
  });

  // 2) geçmişi REST'ten tazele
  acikSohbetler.forEach((id) => loadHistory(id));
});
```

> **Neden gerekli?** Socket "sadece anlık" bir kanal. Gerçek kayıt DB'de. O yüzden
> "boşlukta ne kaçırdım?" sorusunun cevabı her zaman REST'tedir.

---

## 14. Olay referansı

| Olay | Yön | Argümanlar | Açıklama |
|---|---|---|---|
| `conversation:join` | client → sunucu | `(conversationId, ack)` | Sohbet odasına katıl. `ack: { ok, error? }` |
| `conversation:leave` | client → sunucu | `(conversationId, ack)` | Odadan ayrıl. `ack: { ok, error? }` |
| `message:new` | sunucu → client | `(message)` | Yeni mesaj yayını |
| `message:edit` | sunucu → client | `(message)` | Mesaj düzenlendi |
| `message:delete` | sunucu → client | `(message)` | Mesaj silindi (`message.id` kullan) |
| `connect` | (yerel) | `()` | Bağlandı / yeniden bağlandı |
| `disconnect` | (yerel) | `(reason)` | Bağlantı koptu |
| `connect_error` | (yerel) | `(err)` | Bağlanamadı (genelde auth) — `err.message` |

**REST uçları:**

| Metot | Yol | Gövde | Döner |
|---|---|---|---|
| `POST` | `/api/v1/conversations/:conversationId/messages` | `{ body }` | oluşturulan mesaj |
| `GET` | `/api/v1/conversations/:conversationId/messages?page=&limit=` | — | `{ data, pagination }` |

Tümünde `credentials: "include"` gerekli.

---

## 15. Uçtan uca örnek (vanilla JS)

```js
import { io } from "socket.io-client";

const API = "https://api.senin-domainin.com";
const socket = io(API, { withCredentials: true });

let acikSohbetId = null;
let mesajlar = [];

// --- Dinleyiciler: bağlantı başına BİR KEZ ---
socket.on("connect", () => {
  console.log("bağlandı:", socket.id);
  // yeniden bağlanınca açık sohbete tekrar katıl + tazele
  if (acikSohbetId) {
    socket.emit("conversation:join", acikSohbetId, () => {});
    loadHistory(acikSohbetId);
  }
});

socket.on("connect_error", (err) => console.log("auth hatası:", err.message));

socket.on("message:new", (m) => addMessage(m));
socket.on("message:edit", (m) => {
  const i = mesajlar.findIndex((x) => x.id === m.id);
  if (i !== -1) mesajlar[i] = m;
  render();
});
socket.on("message:delete", (m) => {
  mesajlar = mesajlar.filter((x) => x.id !== m.id);
  render();
});

// --- Yardımcılar ---
function addMessage(m) {
  if (mesajlar.some((x) => x.id === m.id)) return; // dedup
  mesajlar.push(m);
  render();
}

async function loadHistory(conversationId, page = 1, limit = 20) {
  const res = await fetch(
    `${API}/api/v1/conversations/${conversationId}/messages?page=${page}&limit=${limit}`,
    { credentials: "include" },
  );
  const { data } = await res.json();
  mesajlar = [...data].reverse(); // en eski üstte göstermek için ters çevir
  render();
}

// --- Akış ---
async function openConversation(conversationId) {
  acikSohbetId = conversationId;
  await loadHistory(conversationId);
  socket.emit("conversation:join", conversationId, (res) => {
    if (!res.ok) console.log("join hatası:", res.error);
  });
}

async function sendMessage(text) {
  await fetch(`${API}/api/v1/conversations/${acikSohbetId}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ body: text }),
  });
  // mesaj socket'ten message:new olarak geri gelecek ve eklenecek
}

function closeConversation() {
  if (acikSohbetId) {
    socket.emit("conversation:leave", acikSohbetId, () => {});
    acikSohbetId = null;
    mesajlar = [];
  }
}

function render() {
  /* mesajlar dizisini ekrana bas */
}
```

---

## 16. React örneği

Socket'i **tek bir yerde** kurup uygulama boyunca paylaşmak en temizidir. Basit bir hook:

```jsx
import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";

const API = "https://api.senin-domainin.com";

export function useConversation(conversationId) {
  const socketRef = useRef(null);
  const [messages, setMessages] = useState([]);

  // Socket'i bir kez kur
  useEffect(() => {
    const socket = io(API, { withCredentials: true });
    socketRef.current = socket;

    socket.on("connect_error", (err) => console.log("auth:", err.message));

    return () => {
      socket.disconnect(); // component kalkınca bağlantıyı kapat
    };
  }, []);

  // Sohbet değişince: geçmişi yükle + odaya katıl + dinleyicileri bağla
  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || !conversationId) return;

    let iptal = false;

    // 1) geçmiş
    fetch(
      `${API}/api/v1/conversations/${conversationId}/messages?page=1&limit=20`,
      { credentials: "include" },
    )
      .then((r) => r.json())
      .then(({ data }) => {
        if (!iptal) setMessages([...data].reverse());
      });

    // 2) odaya katıl
    socket.emit("conversation:join", conversationId, (res) => {
      if (!res.ok) console.log("join hatası:", res.error);
    });

    // 3) dinleyiciler
    const onNew = (m) => {
      if (m.conversationId !== conversationId) return;
      setMessages((prev) =>
        prev.some((x) => x.id === m.id) ? prev : [...prev, m], // dedup
      );
    };
    const onEdit = (m) =>
      setMessages((prev) => prev.map((x) => (x.id === m.id ? m : x)));
    const onDelete = (m) =>
      setMessages((prev) => prev.filter((x) => x.id !== m.id));

    socket.on("message:new", onNew);
    socket.on("message:edit", onEdit);
    socket.on("message:delete", onDelete);

    // 4) temizlik: dinleyicileri KALDIR ve odadan ayrıl
    return () => {
      iptal = true;
      socket.emit("conversation:leave", conversationId, () => {});
      socket.off("message:new", onNew);
      socket.off("message:edit", onEdit);
      socket.off("message:delete", onDelete);
    };
  }, [conversationId]);

  async function send(text) {
    await fetch(`${API}/api/v1/conversations/${conversationId}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ body: text }),
    });
  }

  return { messages, send };
}
```

> **React'te en kritik nokta:** `useEffect`'in cleanup'ında `socket.off(...)` ile
> dinleyicileri kaldırmak. Yapmazsan her render'da yeni dinleyici birikir ve mesajlar
> katlanarak çoğalır.

---

## 17. Hata ayıklama

| Belirti | Muhtemel sebep | Çözüm |
|---|---|---|
| `connect_error: Unauthorized.` | Kullanıcı giriş yapmamış / cookie gitmiyor | Önce giriş yap; `withCredentials: true` ekle |
| Hiç bağlanmıyor, CORS hatası | Origin izinli değil | Frontend adresini backend'e `ALLOWED_ORIGINS`'e ekletin |
| `conversation:join` → `{ ok:false, "Conversation not found." }` | Bu sohbetin üyesi değilsin ya da id yanlış | Doğru `conversationId` ve doğru kullanıcı |
| Mesaj çift görünüyor | Dedup yok / dinleyici birden çok | `message.id` ile dedup; dinleyiciyi bir kez bağla |
| Bağlı değilken gelen mesajlar eksik | Normal — socket o an kapalıydı | `connect`'te REST'ten tazele (Bölüm 13) |
| Cookie prod'da gitmiyor | SameSite/Secure ayarı | Backend ekibiyle cookie ayarını netleştir |

Bir sorun bildirirken şunları ver: gördüğün `connect_error` mesajı, kullandığın
`conversationId`, ve tarayıcının **Network** sekmesinde ilgili isteğin **durum kodu**.
En hızlı böyle çözülür.

---

## 18. Sık düşülen tuzaklar

- ❌ `withCredentials` / `credentials: "include"` unutmak → auth patlar.
- ❌ Dinleyicileri (`socket.on`) her sohbet açılışında tekrar bağlamak → çift/üçlü mesaj.
- ❌ Geçmişi socket'ten beklemek → socket geçmiş taşımaz, REST'ten yükle.
- ❌ Kendi mesajını dedup etmemek → gönderen ekranında mesaj iki kez.
- ❌ Kullanıcı giriş yapmadan `io()` çağırmak → `connect_error`.
- ❌ `message:new`'de `sender` objesi beklemek → orada sadece `senderId` var.

---

## 19. Sık sorulan sorular

**S: Mesajı socket ile gönderemez miyim?**
Hayır, bu sistemde gönderme REST iledir. Socket sadece dinleme (yayın) içindir. Böylece
tek bir güvenli yazma yolu var.

**S: Her sohbet için ayrı socket bağlantısı mı açmalıyım?**
Hayır. **Tek bir socket bağlantısı** tüm sohbetler için yeter. Her sohbet için sadece
`conversation:join` gönderirsin; hepsi aynı bağlantı üstünden akar.

**S: Kullanıcı iki sekmede açıksa?**
Her sekme kendi bağlantısını kurar; ikisi de aynı odalara katılıp mesajları alır. Sorun değil.

**S: "Okundu" bilgisini nasıl yöneteceğim?**
Mesajda `readAt` alanı var ama okundu-işaretleme akışı henüz eklenmedi. Şimdilik onu
kullanma; eklenince bu doküman güncellenecek.

**S: Bildirim / okunmamış sayısı (badge) var mı?**
Henüz yok, sonraki aşamada gelecek. Şimdilik yalnızca açık sohbetteki canlı mesajlar var.

---

Sorularında backend ekibine `conversationId` + `connect_error` mesajı + Network durum
kodu ile gel. Kolay gelsin. 🔌

---

## 20. Uygulama Planı: Sohbet Entegrasyonu

### Mevcut Durum
- `ChatPanel.tsx` var ama mock `ChatMessage` tipi kullanıyor (`id: number`, `sender: "me"|"other"`)
- `types/crm.ts`'de mock `Chat` ve `ChatMessage` tipleri var
- Placeholder sayfalar: `/dashboard/messages` (student), `/dashboard/danisman-mesajlar` (advisor)
- `socket.io-client` henüz yüklenmemiş
- Conversation API modülü (`lib/api/conversations.ts`) yok
- `next.config.ts`'de conversation rewrite'ları yok

### Adım 1: Bağımlılık + Rewrite
**Dosyalar:** `package.json`, `next.config.ts`

- `socket.io-client@4.x` yükle
- `next.config.ts`'e ekle:
  ```
  /api/v1/conversations → backend
  /api/v1/conversations/:path* → backend
  ```

### Adım 2: TypeScript Tipleri
**Dosya:** `types/chat.ts` (yeni)

```ts
interface Conversation {
  id: string;
  participant1Id: string;
  participant2Id: string;
  lastActivityAt: string;
  createdAt: string;
  participant1?: { id: string; firstName: string; lastName: string; email: string };
  participant2?: { id: string; firstName: string; lastName: string; email: string };
}

interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  readAt: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  sender?: { id: string; firstName: string; lastName: string };
}

interface PaginatedResponse<T> {
  data: T[];
  pagination: { page: number; limit: number; total: number };
}
```

### Adım 3: REST API Modülü
**Dosya:** `lib/api/conversations.ts` (yeni)

Fonksiyonlar:
- `getConversations(page?, limit?)` → `GET /api/v1/conversations`
- `getConversation(id)` → `GET /api/v1/conversations/:id`
- `startConversation(otherUserId)` → `POST /api/v1/conversations`
- `getMessages(conversationId, page?, limit?)` → `GET /api/v1/conversations/:id/messages`
- `sendMessage(conversationId, body)` → `POST /api/v1/conversations/:id/messages`
- `editMessage(conversationId, messageId, body)` → `PATCH`
- `deleteMessage(conversationId, messageId)` → `DELETE`

### Adım 4: Socket Hook'u
**Dosya:** `hooks/useSocket.ts` (yeni)

- Tek bir socket bağlantısı (singleton)
- `withCredentials: true` ile bağlan
- `connect`, `disconnect`, `connect_error` olaylarını yönet
- `conversation:join` / `conversation:leave` fonksiyonları
- `message:new`, `message:edit`, `message:delete` dinleyicileri
- Yeniden bağlanınca açık odalara tekrar katıl
- Cleanup: `socket.off()` ile dinleyicileri kaldır

### Adım 5: Chat Hook'u
**Dosya:** `hooks/useChat.ts` (yeni)

Her sohbet için ayrı state yönetimi:
- `messages: Message[]` — mesaj listesi
- `loading` — geçmiş yükleniyor mu?
- `hasMore` — daha fazla sayfa var mı?
- `loadMore()` — eski mesajları yükle (sonsuz kaydırma)
- `send(text)` — REST ile mesaj gönder (optimistic UI + dedup)
- `conversationId` değişince: geçmişi yükle + odaya katıl + dinleyicileri bağla
- Cleanup: odadan ayrıl + dinleyicileri kaldır

### Adım 6: ConversationList Bileşeni
**Dosya:** `components/dashboard/ConversationList.tsx` (yeni)

Sol panelde sohbet listesi:
- `GET /api/v1/conversations` ile conversation'ları çek
- Her satırda: karşı tarafın adı, son mesaj, zaman
- Tıklanınca ilgili conversation'ı aç
- Aktif conversation vurgulu
- Loading skeleton
- Student için tek conversation (danışmanı), advisor için birden fazla (öğrencileri)

### Adım 7: ChatPanel'i Güncelleme
**Dosya:** `components/dashboard/ChatPanel.tsx` (güncelle)

Mevcut `ChatMessage` tipini gerçek `Message` tipiyle değiştir:
- `id: string` (UUID)
- `sender: "me" | "other"` → `message.senderId === currentUserId` ile hesapla
- `text: string` → `message.body`
- `timestamp: string` → `message.createdAt` formatla
- Tarih gruplaması: gerçek ISO tarihlerle ("Bugün", "Dün", tarih)
- Yükleme göstergesi (loadMore için)

### Adım 8: Sayfaları Güncelleme
**Dosyalar:**
- `app/dashboard/(member)/messages/page.tsx` (student)
- `app/dashboard/(advisor)/danisman-mesajlar/page.tsx` (advisor)

Her iki sayfa da aynı yapıyı kullanacak:
```
┌─────────────────────────────────────────────┐
│  ConversationList  │     ChatPanel          │
│  (sol panel)       │     (sağ panel)        │
│                    │                        │
│  - Danışmanım      │  [mesajlar]            │
│    (student için)  │                        │
│                    │  [mesaj yaz alanı]     │
│  - Öğrencilerim    │                        │
│    (advisor için)  │                        │
└─────────────────────────────────────────────┘
```

Student: `getMyConsultant()` ile conversation'ı bul, `useChat(conversationId)` ile chat yönet.
Advisor: Sol panelde atanan öğrencileri listele, tıklayınca conversation aç veya oluştur.

### Dosya Özeti

| Dosya | Tür | Açıklama |
|---|---|---|
| `package.json` | güncelle | `socket.io-client` ekle |
| `next.config.ts` | güncelle | Conversation rewrite ekle |
| `types/chat.ts` | yeni | Conversation, Message tipleri |
| `lib/api/conversations.ts` | yeni | REST API fonksiyonları |
| `hooks/useSocket.ts` | yeni | Socket.io bağlantısı + olaylar |
| `hooks/useChat.ts` | yeni | Mesaj state yönetimi |
| `components/dashboard/ConversationList.tsx` | yeni | Sohbet listesi paneli |
| `components/dashboard/ChatPanel.tsx` | güncelle | Gerçek tiplere geçir |
| `app/dashboard/(member)/messages/page.tsx` | güncelle | Student mesaj sayfası |
| `app/dashboard/(advisor)/danisman-mesajlar/page.tsx` | güncelle | Advisor mesaj sayfası |
