# Kassenbuch backend bağlantısı

Backend'in 17 Ekim 2026 tarihinde paylaştığı sözleşme esas alınır. Kassenbuch
ayrı `/api/v1/kassenbuch` API'sini artık çağırmaz; admin rolüne açık
`/api/v1/invoices` API'sini gelir/gider kayıtları için kullanır.

- `GET /api/v1/invoices?page=N&limit=100`: bütün sayfalar okunup mevcut yıl/ay
  filtresi ekranda uygulanır. `amount` string değeri number'a çevrilir.
- `POST /api/v1/invoices`: başlık, açıklama, numara, pozitif number tutar, ISO
  para birimi, ISO tarih, PDF dosya metadata'sı gönderilir. Gelirde numara
  zorunludur. Yanıttaki S3 URL'sine credentials olmadan PDF PUT edilir; sonra
  `/confirm` çağrılır.
- `GET /api/v1/invoices/{id}/download-url`: her indirmede yeni URL alınır.
  409 (dosya bozuk) veya 404 (dosya eksik) gelirse: numaralı faturada
  "Yeniden yükle" ile dosya kurtarma açılır; numarasız faturada eski akış
  (formu ön doldurup yeniden oluşturma) korunur.
- `POST /api/v1/invoices/{id}/file` (`{ fileName, mimeType, sizeBytes }` →
  `201 { recoveryId, upload: { url, fields } }`), presigned POST ile yükleme,
  sonra `POST /api/v1/invoices/{id}/file/confirm` (`{ recoveryId }` →
  güncel fatura): yalnızca PDF değişir; id, numara, tutar ve tarih aynı kalır.
  409 (dosya sağlam / eşzamanlı kurtarma), 422 (boyut/tür uyuşmazlığı) ve 404
  hataları diyalogda gösterilir, diyalog açık kalır (AKK-302).
- `DELETE /api/v1/invoices/{id}`: soft delete. Silinen fatura numarası tekrar
  kullanılmaz; kullanıcı silmeden önce uyarılır.

PDF en fazla 10 MB'dır. Yerel IndexedDB kuyruğu ağ kesintisinde belgeyi saklar;
ekran açılınca, çevrimiçi olunca ve açıkken periyodik olarak yükleme yeniden
denenir. Eski bekleyen görseller PDF'ye dönüştürülür. Numarasız eski gelir
kayıtları backend kuralı nedeniyle otomatik aktarılamaz ve kuyrukta kalır.

Rechnung ekranı da aynı kaynağı kullanır; ayrıntılar
`docs/rechnung-backend-contract.md` dosyasındadır.
