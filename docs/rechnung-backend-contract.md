# Rechnung ve Kassenbuch — güncel backend entegrasyonu

Her iki admin ekranı aynı `/api/v1/invoices` kaynağını kullanır. Rechnung ekranı
faturayı PDF olarak oluşturur; Kassenbuch ekranı gelir/gider PDF belgelerini
yükler. Gelirde `invoiceNumber` zorunlu, giderde isteğe bağlıdır. Numara backend
tarafında benzersizdir ve silinse bile yeniden kullanılamaz.

Kaydetme akışı: `POST /api/v1/invoices` ile metadata ve kısa süreli presigned
POST (`upload: { url, fields }`) alınır, PDF S3'e multipart `POST` ile yüklenir
(boyut ve tip S3 policy'si ile sınırlıdır; eski `uploadUrl`/`PUT` yolu kaldırıldı), ardından
`POST /api/v1/invoices/{id}/confirm` çağrılır. Listeleme sayfalanmış
`GET /api/v1/invoices` ile yapılır. Dosya her indirmede
`GET /api/v1/invoices/{id}/download-url` üzerinden alınır. Silme soft delete'tir.

Frontend dönüştürmeleri: `amount` API'de string döner, ekranda number olarak
kullanılır; para birimleri API'de ISO kodu, ekranda simge olarak gösterilir;
`invoiceDate` Berlin takvim gününe çevrilir. Kassenbuch toplamları farklı para
birimleri için ayrı gösterilir. Önceden cihazda bekleyen PNG/JPG belgeler PDF'ye
çevrilerek yüklenir. Numarasız eski gelir kayıtları backend kuralı gereği
otomatik aktarılamaz; yerel sırada korunur ve hata gösterilir.
