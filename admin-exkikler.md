# Admin Panel Eksiklik Raporu

> Tarih: 2026-07-21
> **Bu konuşmayı devam ettirmek için:**
> - Son konuşmaya devam et: `opencode -c`
> - Belirli bir session'a devam et: `opencode -s <sessionID>` (session ID'yi `opencode session list` ile bul)
> - Share linki oluştur: TUI içinde `/share` komutu

---

## Sayfa Durum Özeti

| Sayfa | Veri Kaynağı | CRUD Durumu |
|---|---|---|
| **Admin Ana Sayfa** (`/admin`) | API (öğrenci/danışman sayısı) + hardcoded admin | Read-only |
| **Danışmanlar** (`/admin/danismanlar`) | Gerçek API | Çoğu çalışıyor |
| **Danışman Detay** (`/admin/danismanlar/[id]`) | Cache bağımlı | Kısmen çalışıyor |
| **Öğrenciler** (`/admin/ogrenciler`) | Gerçek API | Assign çalışıyor, silme sahte |
| **Kurslar** (`/admin/courses`) | **Tamamen mock** (in-memory) | Çalışmıyor |
| **Kurs Oluştur** (`/admin/courses/create`) | **Tamamen mock** | Çalışmıyor |
| **Kurs Detay** (`/admin/courses/[id]`) | **Tamamen mock** + öğrenci listesi gerçek API | Çalışmıyor |
| **Ödemeler** (`/admin/payments`) | **Sahte hardcoded** veri | Çalışmıyor |
| **Ödeme Gönder** (`/admin/payments/send`) | Öğrenci listesi gerçek, ödeme in-memory | Çalışmıyor |
| **Kassenbuch** (`/admin/kassenbuch`) | localStorage | Çalışıyor (sunucu senkronizasyonu yok) |

---

## Sayfa Sayfa Detaylı Analiz

### 1. Admin Ana Sayfa (`/admin`)
- **Gösterilen:** 5 stat kartı (toplam öğrenci, danışman, atanmamış öğrenci, bekleyen başvuru, yaklaşan randevu) + kazanç grafiği
- **Admin bilgisi:** Hardcoded (`Admin User`)
- **Sorun:** `mapProfileToStudentData()` her zaman `applications: []`, `appointments: []`, `payments: []` döndüğü için **tüm istatistikler sıfır** görünüyor. Kazanç grafiği de boş.

### 2. Danışmanlar (`/admin/danismanlar`)
- ✅ **Danışman oluştur** → Gerçek API (`POST /api/v1/consultants`)
- ✅ **Aktif/Pasif yap** → Gerçek API (deactivate çalışıyor)
- ❌ **Aktifleştirme butonu yok** → `activateConsultant` import edilmiş ama UI'da hiç çağrılmıyor, sadece deactivate çağrılıyor
- ❌ **Düzenleme yok** → Danışman bilgilerini düzenleme imkanı yok
- ❌ **Silme yok** → API var ama UI'da silme butonu yok
- ❌ **Form eksik** → Form `title`, `specialties`, `bio` topluyor ama API'ye sadece `firstName, lastName, email, password, phone` gönderiyor; diğerleri kayboluyor

### 3. Danışman Detay (`/admin/danismanlar/[id]`)
- ✅ **Atanmış öğrencileri görme** → Cache'den okuyor
- ✅ **Öğrenci kaldırma** → Gerçek API (`DELETE /api/v1/assignments/:id`)
- ❌ **Düzenleme yok** → Danışman bilgilerini düzenleme yok
- ❌ **Öğrenci ekleme yok** → Bu danışmana öğrenci atama imkanı yok
- ❌ **Cache sorunu** → Doğrudan bu sayfaya gidilirse cache boş olur, hiçbir şey görünmez

### 4. Öğrenciler (`/admin/ogrenciler`)
- ✅ **Öğrenci listesi** → Gerçek API
- ✅ **Danışman atama** → Gerçek API (`POST /api/v1/assignments`)
- ✅ **Danışman kaldırma** → Gerçek API
- ✅ **Arama** → Çalışıyor (client-side)
- ❌ **Öğrenci silme** → **SAHTE** → Sadece memory'den kaldırıyor, backend'de hâlâ duruyor

### 5. Kurslar (`/admin/courses`)
- ❌ **Tamamen mock** → 3 hardcoded kurs, API yok
- ❌ **Kurs oluşturma** → Memory'de kalıyor, sayfa yenileyince gidiyor
- ❌ **Kurs silme** → Memory'den kaldırıyor

### 6. Kurs Detay (`/admin/courses/[id]`)
- ✅ **Öğrenci listesi** → Gerçek API'den çekiliyor (yeniden düzenlenen hali)
- ❌ **Kurs verisi mock** → Kurs bilgileri in-memory
- ❌ **Öğrenci ekleme/kaldırma** → Memory'de kalıyor
- ❌ **Danışman atama** → Memory'de kalıyor

### 7. Ödemeler (`/admin/payments`)
- ❌ **Tamamen sahte** → `FAKE_PAYMENTS` hardcoded 6 kayıt
- ❌ **Ödeme durumu güncelleme** → Memory'de kalıyor
- ❌ **Ödeme silme** → Memory'de kalıyor

### 8. Ödeme Gönder (`/admin/payments/send`)
- ✅ **Öğrenci listesi** → Gerçek API
- ❌ **Ödeme oluşturma** → Memory'de kalıyor, gerçek bildirim gönderilmiyor

### 9. Kassenbuch (`/admin/kassenbuch`)
- ✅ **Çalışıyor** → Tüm CRUD + PDF export
- ⚠️ **Sadece localStorage** → Sunucu senkronizasyonu yok

---

## En Kritik Sorunlar

1. **`mapProfileToStudentData()`** → Her zaman boş `applications`, `appointments`, `payments` dönüyor. Dashboard istatistikleri hep sıfır.
2. **Kurslar tamamen in-memory** → Backend'te courses endpoint'i yok.
3. **Ödemeler sahte** → Backend'de ödeme verisi yok veya mapper'dan geçmiyor.
4. **Öğrenci silme sahte** → Backend'de silinmiyor.
5. **Danışman aktifleştirme butonu eksik** → UI'da sadece deactivate var.
6. **Danışman düzenleme yok** → Oluşturulan danışman bilgileri değiştirilemiyor.
