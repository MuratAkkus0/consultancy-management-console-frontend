# Android/iOS PWA ve Web Push — backend işi

## Mevcut frontend

- `app/manifest.ts` ve `public/icons/*`: ana ekrana kurulum için manifest ve ikonlar.
- `components/ServiceWorkerRegistration.tsx`: HTTPS üzerinde `/sw.js` kaydı.
- `components/dashboard/PushNotificationSetup.tsx`: öğrenci, danışman ve admin profilinde açık izin/abonelik düğmesi. iPhone'da önce Ana Ekrana Ekle yönergesi.
- `components/dashboard/PushSubscriptionSync.tsx`: giriş yapan kullanıcıya mevcut cihaz aboneliğini yeniden bağlar.
- `public/sw.js`: backend'in `url` ve `tag` alanlarını kullanarak push'u görünür bildirime çevirir. Panel verisini cache'lemez.
- Çıkışta cihaz aboneliği kullanıcı hesabından kaldırılmaya çalışılır.

Bu bir **PWA**'dır; Android ve iOS ana ekranından uygulama gibi açılır. App Store/Play Store için native paket değildir. iOS Web Push, ana ekrana eklenen web uygulamasında ve kullanıcı dokunuşuyla verilen bildirim izniyle çalışır. Tarayıcı/uygulama kapalıyken mesaj soketi çalışmaz; push'u backend göndermelidir.

## API sözleşmesi

Same-origin `/api/v1/*` yolu Next.js proxy üzerinden backend'e gider. `/api/v1/me/*` mevcut rewrite ile kapsanır. Oturum cookie'si kullanılır.

### `GET /api/v1/me/push-subscriptions/vapid-public-key`

Oturum açmış kullanıcıya `{ "publicKey": "<base64url VAPID public key>" }` döner. Sunucu VAPID private key'i yalnızca kendinde saklar. Public key tüm kurulumlarda aynı ve kalıcı olmalıdır; key rotasyonu cihazların yeniden abone olmasını gerektirir.

### `POST /api/v1/me/push-subscriptions`

Browser `PushSubscription.toJSON()` gövdesi aynen gönderilir:

```json
{
  "endpoint": "https://push.example/opaque-device-endpoint",
  "expirationTime": null,
  "keys": { "p256dh": "...", "auth": "..." }
}
```

Oturumdan kullanıcı ID'sini al; body'den kullanıcı ID'si kabul etme. `endpoint` için benzersiz kayıt tut; tekrar POST idempotent upsert olsun. Aynı tarayıcıda başka hesapla giriş yapılırsa aboneliğin sahipliğini yeni kullanıcıya taşı. Bir kullanıcının birden fazla cihaz aboneliğini destekle. Başarılı yanıt `204` veya JSON olabilir. Endpoint ve anahtarlar loglara yazılmamalı.

### `DELETE /api/v1/me/push-subscriptions`

Gövde `{ "endpoint": "..." }`. Yalnızca oturumdaki kullanıcıya ait endpoint'i kaldır; idempotent `204`. Profilde bildirim kapatma ve çıkış akışı bu yolu kullanır. Kullanıcı çıkış yaptığında sunucu tarafında da o oturuma/cihaza bağlı abonelik temizlenmeli; frontend isteği ağ hatası yüzünden ulaşmayabilir.

## Tek push altyapısı, üç olay

Başarılı veritabanı işleminden **sonra** tek bildirim kuyruğuna olay yaz. Olay başına tekrar denemede aynı `eventId` kullanılmalı; duplicate bildirim önlenmeli. Abonelik başına gönder, 404/410 dönen ölü abonelikleri temizle. Bir cihazın hatası asıl mesaj/randevu/başvuru kaydını geri almamalı.

| Olay | Tetikleyici | Alıcı | Bildirim tipi |
| --- | --- | --- | --- |
| Yeni mesaj | Mesaj kaydı tamamlandı | Konuşmanın **diğer** katılımcısı | `message` |
| Randevu atandı | Yeni randevu kaydı tamamlandı | Atanan öğrenci; işlemi başka biri yaptıysa danışman | `appointment` |
| Randevu değişti/iptal | Tarih, saat, tip veya durum değişti | İlgili öğrenci ve danışman; işlemi yapan hariç | `appointment` |
| Başvuru eklendi | Yeni başvuru kaydı tamamlandı | İlgili öğrenci | `application` |
| Başvuru durumu değişti | Durum gerçekten değişti | İlgili öğrenci | `application` |

Mesajı gönderen kullanıcıya push gönderme. Başvuru ve randevuda yalnızca yetkili/ilgili kullanıcılara gönder; endpoint bilgisi istemciye liste olarak dönmesin. Başvuru formunun açılması veya taslak değişiklik bildirim tetiklemez. Kullanıcıya açık tarayıcıdaki Socket.IO mesaj akışı mevcut olduğu gibi devam eder; push, uygulama kapalıyken uyarı içindir.

### Açık panelde anlık bildirim

Frontend `components/dashboard/ActivityNotifications.tsx` ile üç dilde köşe bildirimi gösterir. Mevcut API'leri görünür sekmede 20 saniyede bir karşılaştırarak değişiklikleri yakalar; açık sohbetin `message:new` olayı varsa mesajı hemen gösterir. **Gerçek anlık** randevu/başvuru bildirimi ve sohbet ekranı dışında da anlık mesaj için backend, mevcut Socket.IO bağlantısında kullanıcıya özel odaya `notification:new` yayını eklemeli:

```json
{
  "eventId": "stable-event-id",
  "type": "appointment",
  "action": "status_changed",
  "resourceId": "appointment-id",
  "recipientUserId": "authenticated-user-id",
  "actorUserId": "user-who-made-the-change"
}
```

`type`: `message | appointment | application`; `action`: `created | status_changed | updated`. Mesajda `resourceId` mesaj ID'si olmalı. Her olay yalnızca `recipientUserId` kullanıcısının yetkili socket'lerine yayınlanmalı; gönderen `actorUserId` kendine bildirim almamalı. Aynı `eventId`, push kuyruğunda ve socket tekrarlarında korunmalı. İstemci gelen olayı kendi diliyle gösterir, böylece backend çeviri üretmez. İlk sayfa yüklemesi bildirim çıkarmaz; uygulama kapalıyken gelen olaylar push ile gider.

### Push JSON gövdesi

```json
{
  "title": "Yeni mesajınız var",
  "body": "Danışmanınız size mesaj gönderdi.",
  "url": "/dashboard/messages",
  "tag": "conversation:stable-id"
}
```

`url` aynı origin'de `/dashboard` altında olmalıdır; diğer değerler service
worker tarafından `/dashboard` adresine düşürülür. Öğrencinin mesaj, başvuru,
randevu ve belge rotaları sırasıyla `/dashboard/messages`,
`/dashboard/applications`, `/dashboard/appointments`, `/dashboard/documents`.
Danışman mesaj rotası `/dashboard/danisman-mesajlar`.
Mesaj/evrak içeriği kilit ekranına yazılmamalıdır. `tag` aynı olay grubundaki
bildirimleri birleştirir; her push yine görünür bildirim gösterir.

## Tamamlanma ölçütleri

1. Android Chrome'da kurulu uygulamada öğrenci profili → Bildirimleri aç → mesaj, randevu ve başvuru örneklerini uygulama kapalıyken al.
2. iPhone'da Safari → Ana Ekrana Ekle → kurulu uygulamada Bildirimleri aç → aynı üç olayı uygulama kapalıyken al. iOS 16.4+ gereklidir.
3. Bildirime dokununca oturum varsa ilgili panel sayfası açılır; oturum yoksa girişten sonra kullanıcı ilgili sayfaya ulaşabilir. Backend push içeriğinde hassas veri taşımaz.
4. Birden çok cihazda her cihaz bildirim alır. Bildirimi kapatma/çıkış sonrası cihaz artık o kullanıcı için almaz. Geçersiz abonelikler silinir.
5. Yetkisiz kullanıcı başka kullanıcının aboneliğini okuyamaz/silemez; endpoint güvenilir kimlik olarak kullanılmaz.

## Bekleyen nokta

Backend bu üç endpoint'i, VAPID anahtarlarını ve olay tetikleyicilerini üretmeden kapalı uygulamaya gerçek push gönderilemez. Frontend hazır olsa bile bu otomatik olarak çalışmaz. Test için üretimle aynı origin ve geçerli HTTPS kullanılmalı; yerel HTTPS adresi cihazdan erişilebilir değilse telefonda doğrudan test edilemez.
