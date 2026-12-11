# API Referansı

**Base URL (prod):** `https://edu-danisman-backend-production-b139.up.railway.app`
**Base URL (dev):** `http://localhost:3001`

**Auth modeli:** better-auth **cookie-based session**. Önce login olun; tarayıcı session cookie'sini taşır. `fetch` çağrılarında **`credentials: "include"`** **zorunlu**, yoksa cookie gitmez → `401`.

> Login: `POST /api/auth/sign-in/email` (better-auth). Tarayıcıdan çağrıldığı için `Origin` header'ı otomatik gider; sorun olmaz.

Tüm hata cevapları: `{ "error": "...mesaj..." }` (validation hatalarında ayrıca `issues` dizisi).

**Education level enum değerleri:** `primary` · `secondary` · `high_school` · `associate` · `apprentice` · `bachelor` · `master` · `doctorate`

**Payment method enum değerleri:** `cash` · `bank_transfer` · `credit_card` · `other`

---

## 0) Auth

### POST `/api/auth/sign-in/email`

Email + şifre ile giriş. Session cookie'si tarayıcıya set edilir.

- **Yetki:** yok (herkes)
- **Body:**

| Alan | Tip | Zorunlu | Not |
|---|---|---|---|
| `email` | string | ✅ | |
| `password` | string | ✅ | |
| `rememberMe` | boolean | – | |
| `callbackURL` | string | – | |

**Yanıt:** `200` → session cookie set edilir · `401` → email/şifre hatalı

---

### POST `/api/auth/sign-out`

Session cookie'sini temizler (çıkış yapar).

- **Yetki:** yok (herkes)
- **Body:** yok

**Yanıt:** `200` → çıkış başarılı, session cookie temizlendi

---

## 1) POST `/api/v1/onboarding`

Giriş yapmış **student** kendi profilini oluşturur.

- **Yetki:** login + rol `student`
- **Body** (`application/json`):

| Alan | Tip | Zorunlu | Not |
|---|---|---|---|
| `nationality` | string | ✅ | |
| `currentEducationLevel` | enum | ✅ | education level değerleri |
| `targetEducationLevel` | enum | ✅ | |
| `countryOfResidence` | string | ✅ | |
| `isDataProcessingAccepted` | `true` | ✅ | **tam olarak `true`** olmalı |
| `hasGreenPassport` | boolean | – | |
| `passportNumber` | string | – | yalnızca yazma; yanıtlarda `passportNumberLast4` + `passportNumberSet` döner, tam numara `GET /students/:id/passport-number` ile (öğrenci ve atanmış danışman) |
| `lastGraduatedEducationLevel` | enum | – | |
| `currentSchool` | string | – | |
| `currentFieldOfStudy` | string | – | |
| `graduationYear` | int | – | |
| `gpa` | number | – | 0–4 arası, 2 ondalık |
| `targetPrograms` | TargetProgram[] | – | default `[]`, şekil aşağıda |
| `preferedStartDate` | string | – | ISO tarih `"2026-09-01"` |
| `financeSource` | string | – | |
| `budgetRange` | string (≤50) | – | |
| `appliedVisaBefore` | boolean | – | |
| `currentlyInVisaProcess` | boolean | – | |
| `cityOfResidence` | string | – | |
| `additionalInfo` | string | – | |

**`TargetProgram` şekli:**

```ts
{
  country: string;              // zorunlu
  university: string;           // zorunlu
  program: string;              // zorunlu
  degreeLevel: EducationLevel;  // zorunlu (education level enum)
  intakeTerm: string;           // zorunlu
  state?: string;
  city?: string;
  priority?: number;
  estimatedDeadline?: string;   // ISO tarih
  estimatedTuition?: { amount: number; currency: string };
  websiteUrl?: string;          // geçerli URL
  notes?: string;
}
```

**Yanıtlar:**

- `201` → oluşturulan profil objesi
- `400` → validation hatası (`{ error, issues }`)
- `401` → login yok · `403` → rol `student` değil

**Örnek:**

```js
await fetch("http://localhost:3001/api/v1/onboarding", {
  method: "POST",
  credentials: "include",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    nationality: "TR",
    currentEducationLevel: "bachelor",
    targetEducationLevel: "master",
    countryOfResidence: "TR",
    isDataProcessingAccepted: true,
    gpa: 3.45,
    targetPrograms: [{
      country: "DE", university: "TUM", program: "Informatics",
      degreeLevel: "master", intakeTerm: "2026 Winter",
    }],
  }),
});
```

---

## 2) GET `/api/v1/students`

Öğrenci listesi (sayfalı).

- **Yetki:** login + rol `admin` **veya** `consultant`
- **Query params:**
  - `page` — int ≥1, default `1`
  - `limit` — int ≥1, **maks 100**, default `20`

**Yanıt `200`:**

```json
{
  "data": [
    {
      "id": "uuid",
      "userId": "uuid",
      "nationality": "TR",
      "...": "diğer profil alanları",
      "user": {
        "id": "uuid",
        "firstName": "Ali",
        "lastName": "Veli",
        "email": "ali@example.com",
        "status": "active"
      }
    }
  ],
  "pagination": { "page": 1, "limit": 20, "total": 42 }
}
```

- `400` → geçersiz query · `401`/`403` → yetki

**Örnek (sayfalama):**

```js
// 2. sayfa, sayfa başına 10 kayıt
await fetch("http://localhost:3001/api/v1/students?page=2&limit=10", {
  credentials: "include",
});
```

**Tekrar kullanılabilir fonksiyon:**

```js
async function getStudents(page = 1, limit = 20) {
  const params = new URLSearchParams({ page, limit });
  const res = await fetch(
    `http://localhost:3001/api/v1/students?${params}`,
    { credentials: "include" }
  );
  if (!res.ok) throw new Error(`Students fetch failed: ${res.status}`);
  return res.json(); // { data, pagination: { page, limit, total } }
}

const { data, pagination } = await getStudents(2, 10);
```

**Toplam sayfa / ileri-geri:**

```js
const totalPages = Math.ceil(pagination.total / pagination.limit);
const hasNextPage = pagination.page < totalPages;
const hasPrevPage = pagination.page > 1;
```

> Liste item'ındaki `id`, profil id'sidir → detay çağrısında bunu kullan.

---

## 3) GET `/api/v1/students/:id`

Tek öğrenci detayı (ilişkilerle).

- **Yetki:** login + rol `admin` veya `consultant`
- **Param:** `:id` = **profil id'si** (UUID — listedeki `data[].id`). Geçersiz UUID → `400`.

**Yanıt `200`:** profilin tüm alanları +

- `user`: `{ id, firstName, lastName, email, status }`
- `targetCountries`: her biri ilişkili `country` ile
- `languages`: her biri ilişkili `language` ile

- `404` → o id'de profil yok · `401`/`403` → yetki

**Örnek:**

```js
async function getStudentById(id) {
  const res = await fetch(`http://localhost:3001/api/v1/students/${id}`, {
    credentials: "include",
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Student fetch failed: ${res.status}`);
  return res.json();
}

const student = await getStudentById("a1b2c3d4-...");
```

---

## 4) GET `/api/v1/consultants`

Danışman listesi (sayfalı).

- **Yetki:** login + rol `admin`
- **Query params:**
  - `page` — int ≥1, default `1`
  - `limit` — int ≥1, default `20`

**Yanıt `200`:**

```json
{
  "data": [
    {
      "id": "uuid",
      "userId": "uuid",
      "firstName": "Ayşe",
      "lastName": "Demir",
      "email": "ayse@example.com",
      "phone": "+905321234567",
      "maxActiveStudents": 10,
      "isActive": true,
      "user": { "id": "uuid", "firstName": "Ayşe", "lastName": "Demir", "email": "...", "status": "active" }
    }
  ],
  "pagination": { "page": 1, "limit": 20, "total": 5 }
}
```

- `401` → login yok · `403` → admin değil

---

## 5) POST `/api/v1/consultants`

Yeni danışman oluşturur.

- **Yetki:** login + rol `admin`
- **Body:**

| Alan | Tip | Zorunlu | Not |
|---|---|---|---|
| `firstName` | string (1–40) | ✅ | |
| `lastName` | string (1–40) | ✅ | |
| `email` | string (email formatı) | ✅ | |
| `password` | string (12–100) | ✅ | |
| `phone` | string (≤20) | – | |
| `maxActiveStudents` | int (1–100) | – | default `5` |

**Yanıtlar:**

- `201` → oluşturulan danışman
- `400` → validation hatası
- `401` → login yok · `403` → admin değil

---

## 6) GET `/api/v1/consultants/:id`

Tek danışman detayı.

- **Yetki:** login + rol `admin`
- **Param:** `:id` = UUID

**Yanıtlar:**

- `200` → danışman objesi (user + consultantProfile dahil)
- `401` → login yok · `403` → admin değil · `404` → bulunamadı

---

## 7) PATCH `/api/v1/consultants/:id`

Danışman bilgilerini güncelle.

- **Yetki:** login + rol `admin`
- **Param:** `:id` = UUID
- **Body:**

```json
{
  "user": {
    "firstName": "string (1–40)",
    "lastName": "string (1–40)",
    "email": "string (email)",
    "phone": "string (≤20)",
    "image": "string",
    "birthDate": "2026-07-21T20:17:23.168Z",
    "gender": "male | female | prefer_not_to_say",
    "preferredLanguage": "string"
  },
  "consultantProfile": {
    "maxActiveStudents": 5,
    "bio": "string",
    "yearsOfExperience": 5,
    "specializations": ["Almanya", "Vize"],
    "languagesSpoken": ["Türkçe", "İngilizce"],
    "education": "string",
    "certifications": [
      {
        "name": "string",
        "description": "string",
        "certifyingAuthority": "string",
        "dateOfIssuance": "2026-07-21"
      }
    ],
    "isAvailable": true
  }
}
```

**Yanıtlar:**

- `200` → güncellenen danışman
- `401` → login yok · `403` → admin değil · `404` → bulunamadı

---

## 8) DELETE `/api/v1/consultants/:id`

Danışmanı soft-delete yapar.

- **Yetki:** login + rol `admin` **veya** danışmanın kendisi
- **Param:** `:id` = UUID

**Yanıtlar:**

- `200` → soft-delete başarılı
- `401` → login yok · `403` → yetki yok · `404` → bulunamadı

---

## 9) DELETE `/api/v1/consultants/:id/permanent`

Danışmanı kalıcı olarak siler.

- **Yetki:** login + rol `admin`
- **Param:** `:id` = UUID

**Yanıtlar:**

- `200` → kalıcı silme başarılı
- `401` → login yok · `403` → admin değil · `404` → bulunamadı

---

## 10) POST `/api/v1/consultants/:id/deactivate`

Danışmanı pasifleştirir.

- **Yetki:** login + rol `admin`
- **Param:** `:id` = UUID

**Yanıtlar:**

- `200` → pasifleştirme başarılı
- `401` → login yok · `403` → admin değil · `404` → bulunamadı

---

## 11) POST `/api/v1/consultants/:id/activate`

Danışmanı aktifleştirir.

- **Yetki:** login + rol `admin`
- **Param:** `:id` = UUID

**Yanıtlar:**

- `200` → aktifleştirme başarılı
- `401` → login yok · `403` → admin değil · `404` → bulunamadı

---

## 12) POST `/api/v1/assignments`

Öğrenciyi danışmana ata.

- **Yetki:** login + rol `admin`
- **Body:**

| Alan | Tip | Zorunlu | Not |
|---|---|---|---|
| `consultantId` | uuid | ✅ | |
| `studentId` | uuid | ✅ | |
| `studentFeedback` | string | – | |
| `adminNotes` | string | – | |

**Yanıtlar:**

- `201` → atama oluşturuldu
- `400` → validation hatası
- `401` → login yok · `403` → admin değil

---

## 13) GET `/api/v1/assignments`

Atama listesi. Tam olarak bir tane `consultantId` **veya** `studentId` gönderilmeli.

- **Yetki:** login + rol `admin`
- **Query params:**
  - `consultantId` — uuid (opsiyonel)
  - `studentId` — uuid (opsiyonel)

**Yanıt `200`:** atama listesi

- `401` → login yok · `403` → admin değil

---

## 14) PATCH `/api/v1/assignments/:id`

Atamayı düzenle.

- **Yetki:** login + rol `admin`
- **Param:** `:id` = UUID
- **Body:**

| Alan | Tip | Zorunlu |
|---|---|---|
| `studentFeedback` | string | – |
| `adminNotes` | string | – |

**Yanıtlar:**

- `200` → güncellendi
- `401` → login yok · `403` → admin değil · `404` → bulunamadı

---

## 15) DELETE `/api/v1/assignments/:id`

Atamayı soft-delete yapar.

- **Yetki:** login + rol `admin`
- **Param:** `:id` = UUID

**Yanıtlar:**

- `200` → soft-delete başarılı
- `401` → login yok · `403` → admin değil · `404` → bulunamadı

---

## 16) DELETE `/api/v1/assignments/:id/permanent`

Atamayı kalıcı olarak siler.

- **Yetki:** login + rol `admin`
- **Param:** `:id` = UUID

**Yanıtlar:**

- `200` → kalıcı silme başarılı
- `401` → login yok · `403` → admin değil · `404` → bulunamadı

---

## 17) POST `/api/v1/courses`

Yeni kurs oluşturur.

- **Yetki:** login + rol `admin`
- **Body:**

| Alan | Tip | Zorunlu | Not |
|---|---|---|---|
| `courseName` | string (1–200) | ✅ | |
| `consultantId` | uuid | – | |
| `courseDescription` | string | – | |
| `startDate` | string (date) | – | ISO tarih |
| `endDate` | string (date) | – | ISO tarih |
| `schedule` | string | – | |
| `level` | string | – | |

**Yanıtlar:**

- `201` → kurs oluşturuldu
- `400` → validation hatası
- `401` → login yok · `403` → admin değil
- `404` → consultant bulunamadı

---

## 18) GET `/api/v1/courses`

Kurs listesi (sayfalı). Opsiyonel olarak `consultantId` ile filtrelenir.

- **Yetki:** login + rol `admin`
- **Query params:**
  - `page` — int ≥1, default `1`
  - `limit` — int ≥1, **maks 100**, default `20`
  - `consultantId` — uuid (opsiyonel)

**Yanıt `200`:** kurs listesi

```json
{
  "data": [
    {
      "id": "uuid",
      "courseName": "Almanca A1",
      "courseDescription": "...",
      "consultantId": "uuid",
      "startDate": "2026-09-01",
      "endDate": "2026-12-15",
      "schedule": "Pazartesi-Cuma 18:00-20:00",
      "level": "A1",
      "...": "diğer alanlar"
    }
  ],
  "pagination": { "page": 1, "limit": 20, "total": 10 }
}
```

- `401` → login yok · `403` → admin değil

---

## 19) GET `/api/v1/courses/:id`

Tek kurs detayı (consultant ve aktif enrollment'larla birlikte).

- **Yetki:** login + rol `admin` **veya** `consultant` (consultant sadece kendi kursunu görebilir)
- **Param:** `:id` = UUID

**Yanıtlar:**

- `200` → kurs objesi (consultant + enrollments dahil)
- `401` → login yok · `403` → yetki yok · `404` → bulunamadı

---

## 20) PATCH `/api/v1/courses/:id`

Kursu düzenle.

- **Yetki:** login + rol `admin` **veya** `consultant`
  - **Admin:** tüm alanları düzenleyebilir
  - **Consultant:** sadece kendi kursunda `meetingLink` ve `consultantNotes` düzenleyebilir
- **Param:** `:id` = UUID
- **Body:**

| Alan | Tip | Zorunlu | Not |
|---|---|---|---|
| `courseName` | string (1–200) | – | |
| `courseDescription` | string | – | |
| `consultantId` | uuid | – | |
| `startDate` | string (date) | – | |
| `endDate` | string (date) | – | |
| `schedule` | string | – | |
| `level` | string | – | |
| `consultantNotes` | string | – | |
| `meetingLink` | string | – | |

**Yanıtlar:**

- `200` → güncellendi
- `400` → validation hatası
- `401` → login yok · `403` → yetki yok · `404` → bulunamadı

---

## 21) DELETE `/api/v1/courses/:id`

Kursu soft-delete yapar.

- **Yetki:** login + rol `admin`
- **Param:** `:id` = UUID

**Yanıtlar:**

- `200` → soft-delete başarılı
- `401` → login yok · `403` → admin değil · `404` → bulunamadı

---

## 22) DELETE `/api/v1/courses/:id/permanent`

Kursu kalıcı olarak siler. Enrollment'lar da cascade olarak silinir.

- **Yetki:** login + rol `admin`
- **Param:** `:id` = UUID

**Yanıtlar:**

- `200` → kalıcı silme başarılı
- `401` → login yok · `403` → admin değil · `404` → bulunamadı

---

## 23) POST `/api/v1/courses/:id/enrollments`

Öğrenciyi kursa kaydet.

- **Yetki:** login + rol `admin`
- **Param:** `:id` = UUID (kurs id'si)
- **Body:**

| Alan | Tip | Zorunlu | Not |
|---|---|---|---|
| `studentId` | uuid | ✅ | |

**Yanıtlar:**

- `201` → öğrenci kursa kaydedildi
- `400` → validation hatası
- `401` → login yok · `403` → admin değil
- `404` → kurs veya öğrenci bulunamadı
- `409` → öğrenci zaten bu kursta kayıtlı

---

## 24) DELETE `/api/v1/courses/:id/enrollments/:studentId`

Öğrenciyi kurstan çıkar.

- **Yetki:** login + rol `admin`
- **Param:** `:id` = UUID (kurs id'si), `:studentId` = UUID

**Yanıtlar:**

- `200` → öğrenci kurstan çıkarıldı
- `401` → login yok · `403` → admin değil
- `404` → enrollment bulunamadı

---

## 25) POST `/api/v1/payments`

Ödeme kaydet (admin tarafından manuel).

- **Yetki:** login + rol `admin`
- **Body:**

| Alan | Tip | Zorunlu | Not |
|---|---|---|---|
| `studentId` | uuid | ✅ | |
| `amount` | number (>0, ≤99999999) | ✅ | |
| `currency` | string (3 karakter) | – | |
| `method` | enum | – | `cash` · `bank_transfer` · `credit_card` · `other` |
| `note` | string (≤1000) | – | |
| `paidAt` | string (date-time) | – | ISO tarih |

**Yanıtlar:**

- `201` → ödeme kaydedildi
- `400` → validation hatası
- `401` → login yok · `403` → admin değil
- `404` → öğrenci bulunamadı

---

## 26) GET `/api/v1/payments`

Ödeme listesi (sayfalı). Opsiyonel olarak `studentId` ile filtrelenir; `sortBy` ve `order` ile sıralanır.

- **Yetki:** login + rol `admin`
- **Query params:**
  - `page` — int ≥1, default `1`
  - `limit` — int ≥1, **maks 100**, default `20`
  - `studentId` — uuid (opsiyonel)
  - `sortBy` — `paidAt` | `amount` | `createdAt`, default `paidAt`
  - `order` — `asc` | `desc`, default `desc`

**Yanıt `200`:**

```json
{
  "data": [
    {
      "id": "uuid",
      "studentId": "uuid",
      "amount": 500,
      "currency": "EUR",
      "method": "bank_transfer",
      "note": "...",
      "paidAt": "2026-07-21T00:00:00.000Z",
      "createdAt": "2026-07-21T10:00:00.000Z"
    }
  ],
  "pagination": { "page": 1, "limit": 20, "total": 15 }
}
```

- `401` → login yok · `403` → admin değil

---

## 27) GET `/api/v1/payments/revenue`

Gelir aggregated (aylık veya yıllık toplamlar). Opsiyonel olarak tek bir yıla filtrelenir.

- **Yetki:** login + rol `admin`
- **Query params:**
  - `period` — `month` | `year`, default `month`
  - `year` — int (2000–2100, opsiyonel)

**Yanıt `200`:**

```json
{
  "data": [
    {
      "period": "2026-07",
      "totalRevenue": 15000,
      "paymentCount": 30
    }
  ]
}
```

- `401` → login yok · `403` → admin değil

---

## 28) GET `/api/v1/payments/:id`

Tek ödeme detayı.

- **Yetki:** login + rol `admin`
- **Param:** `:id` = UUID

**Yanıtlar:**

- `200` → ödeme objesi
- `401` → login yok · `403` → admin değil · `404` → bulunamadı

---

## 29) PATCH `/api/v1/payments/:id`

Ödemeyi düzenle.

- **Yetki:** login + rol `admin`
- **Param:** `:id` = UUID
- **Body:**

| Alan | Tip | Zorunlu | Not |
|---|---|---|---|
| `amount` | number (>0, ≤99999999) | – | |
| `currency` | string (3 karakter) | – | |
| `method` | enum | – | `cash` · `bank_transfer` · `credit_card` · `other` |
| `note` | string (≤1000) | – | |
| `paidAt` | string (date-time) | – | |

**Yanıtlar:**

- `200` → güncellendi
- `400` → validation hatası
- `401` → login yok · `403` → admin değil · `404` → bulunamadı

---

## 30) DELETE `/api/v1/payments/:id`

Ödemeyi soft-delete yapar.

- **Yetki:** login + rol `admin`
- **Param:** `:id` = UUID

**Yanıtlar:**

- `200` → soft-delete başarılı
- `401` → login yok · `403` → admin değil · `404` → bulunamadı

---

## 31) GET `/api/v1/me`

Oturum açmış kullanıcının profilini getirir. Kullanıcının rolüne göre ilgili profil objesini (student/consultant/admin) döner.

- **Yetki:** login (herhangi bir rol)
- **Body:** yok

**Yanıt `200`:**

```json
{
  "id": "uuid",
  "email": "user@example.com",
  "firstName": "Ali",
  "lastName": "Veli",
  "role": "student",
  "studentProfile": { "...": "tüm profil alanları" }
}
```

**Yanıtlar:**

- `200` → profil objesi
- `401` → login yok
- `404` → kullanıcı bulunamadı

---

## 32) PATCH `/api/v1/me`

Kendi profilini güncelle. Rol bazlı alan seti geçerlidir; email, rol ve status **düzenlenemez**.

- **Yetki:** login (herhangi bir rol)
- **Body:**

```json
{
  "user": {
    "firstName": "string (1–40)",
    "lastName": "string (1–40)",
    "phone": "string (≤20)",
    "image": "string (URL)",
    "birthDate": "2026-07-21T20:17:23.168Z",
    "gender": "male | female | prefer_not_to_say",
    "preferredLanguage": "string (≤10)",
    "timezone": "string (≤50)"
  },
  "studentProfile": {
    "nationality": "string (≤50)",
    "hasGreenPassport": true,
    "passportNumber": "string (≤50)",
    "currentEducationLevel": "bachelor",
    "lastGraduatedEducationLevel": "bachelor",
    "currentSchool": "string (≤200)",
    "currentFieldOfStudy": "string",
    "graduationYear": 2024,
    "gpa": 3.5,
    "targetPrograms": [{ "...": "TargetProgram shape" }],
    "targetEducationLevel": "master",
    "preferedStartDate": "2026-09-01",
    "financeSource": "string",
    "budgetRange": "string (≤50)",
    "appliedVisaBefore": false,
    "currentlyInVisaProcess": false,
    "countryOfResidence": "TR",
    "cityOfResidence": "İstanbul",
    "additionalInfo": "string"
  }
}
```

> Not: `studentProfile` sadece rol `student` ise gönderilebilir. Consultant ve admin kendi profile alanlarına sahiptir.

**Yanıtlar:**

- `200` → güncellenen profil
- `400` → validation hatası
- `401` → login yok

---

## 33) GET `/api/v1/me/courses`

Kurslarımı listele.

- **Yetki:** login + rol `student` veya `consultant`
  - **Student:** kayıtlı olduğu kursları döner
  - **Consultant:** sahip olduğu kursları döner
- **Query params:**
  - `page` — int ≥1, default `1`
  - `limit` — int ≥1, **maks 100**, default `20`

**Yanıt `200`:**

```json
{
  "data": [
    {
      "id": "uuid",
      "courseName": "Almanca A1",
      "...": "diğer kurs alanları"
    }
  ],
  "pagination": { "page": 1, "limit": 20, "total": 5 }
}
```

**Yanıtlar:**

- `200` → kurs listesi
- `401` → login yok · `403` → student veya consultant değil

---

## 34) GET `/api/v1/me/payments`

Kendi ödemelerimi listele (sadece student).

- **Yetki:** login + rol `student`
- **Query params:**
  - `page` — int ≥1, default `1`
  - `limit` — int ≥1, **maks 100**, default `20`
  - `sortBy` — `paidAt` | `amount` | `createdAt`, default `paidAt`
  - `order` — `asc` | `desc`, default `desc`

**Yanıt `200`:**

```json
{
  "data": [
    {
      "id": "uuid",
      "amount": 500,
      "currency": "EUR",
      "method": "bank_transfer",
      "paidAt": "2026-07-21T00:00:00.000Z"
    }
  ],
  "pagination": { "page": 1, "limit": 20, "total": 8 }
}
```

**Yanıtlar:**

- `200` → ödeme listesi
- `401` → login yok · `403` → student değil

---

## Genel notlar (frontend için)

- Her korumalı çağrıda **`credentials: "include"`** şart (cookie).
- `401` → tekrar login'e yönlendir; `403` → yetki yok (rol uymuyor); `400` → form/validation; `409` → zaten var.
- Liste item'ındaki `id` profil id'sidir → detay çağrısında onu kullan.
- Backend Base URL: `https://edu-danisman-backend-production-b139.up.railway.app`
- Sayfalama: tüm list endpoint'lerinde `page` ve `limit` query parametreleri desteklenir.
- Soft-delete: `DELETE` endpoint'leri soft-delete yapar; kalıcı silme için `/:id/permanent` kullanılır.

## Saklama süresi ve otomatik silme (AKK-813)

| Endpoint | Rol | Açıklama |
|---|---|---|
| `POST /students/:id/close-case` | admin, atanmış danışman | Dosyayı kapatır; silme sayacı başlar |
| `POST /students/:id/reopen-case` | admin, atanmış danışman | Silme iptal; belgeler silindiyse 409 |
| `POST /students/:id/keep-open` | admin, atanmış danışman | Hareketsizlik bildirimine yanıt |
| `PUT /students/:id/retention-hold` | admin | Yasal bekletme (`until` tarihi veya `null`) |
| `GET/PUT /admin/retention/settings` | admin | Süreler; `null` = kapalı, `confirmDisable: true` gerekir |
| `GET /admin/retention/upcoming` | admin | 14 gün içinde silinecek öğrenciler |
| `GET /admin/retention/status` | admin | Ayarlar ve son çalışma raporları (sadece sayılar) |
