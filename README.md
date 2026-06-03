# Байгууллагын нэгдсэн дашбоард — Олон файлт хувилбар

Нэг асар том HTML файлыг **олон жижиг файл** болгож задалсан хувилбар.
Google Sheets-тэй шууд холбогдох `Apps Script` backend-тэй.

---

## 📁 Файлын бүтэц

| Файл | Зориулалт | Хэн үздэг |
|------|-----------|-----------|
| **`index.html`** | Нэвтрэх хуудас | Бүгд |
| **`dashboard.html`** | Нийт тойм (home) | Зөвхөн admin |
| **`hr.html`** | Хүний нөөцийн хэлтэс | admin + hr |
| **`legal.html`** | Хуулийн хэлтэс | admin + legal |
| **`it.html`** | МТ хэлтэс | admin + it |
| **`finance.html`** | Санхүүгийн хэлтэс | admin + finance |
| **`asset.html`** | Хөрөнгийн удирдлага | admin + asset |
| **`construction.html`** | Барилгын хэлтэс | admin + construction |
| **`pm.html`** | Төслийн менежмент | admin + pm |
| **`land.html`** | Газрын менежмент | admin + land |
| **`settings.html`** | Google Sheets тохиргоо | **Зөвхөн admin** |
| **`styles.css`** | Бүх загварын файл (CSS) | — |
| **`app.js`** | Бүх JavaScript | — |
| **`Code.gs`** | Google Apps Script backend | — |

### Файлын хамаарлын бүдүүвч

```
index.html  ──login──▶  dashboard.html (admin)
                    └─▶  hr.html       (hr)
                    └─▶  finance.html  (finance)
                    └─▶  ...
     │
     └── бүх html файлууд:
           ├── styles.css  (<link rel="stylesheet">)
           ├── app.js      (<script src>)
           └── Chart.js    (CDN)
```

---

## 🔑 Нэвтрэх мэдээлэл

| Хэрэглэгч | Нууц үг | Эрх |
|-----------|---------|-----|
| `admin` | `88768092` | Бүх хуудас + Тохиргоо |
| `hr` | `1234` | Зөвхөн HR хуудас |
| `finance` | `1234` | Зөвхөн Finance |
| `it` | `1234` | Зөвхөн IT |
| `legal` | `1234` | Зөвхөн Legal |
| `construction` | `1234` | Зөвхөн Construction |

> ⚠️ Production дээр нууц үгийг сайжруулж, `app.js`-ийн `index.html`-ийн JS дотор `USERS` array-г засаарай.

---

## 🚀 Ажиллуулах (Local)

### Зүгээр харах (local preview):

```bash
cd /path/to/dashboard
python3 -m http.server 8000
```

Дараа нь browser-аас `http://localhost:8000/index.html` нээнэ.

> **Анхаар:** `file://` протоколоор нээсэн бол sessionStorage-ийн хамаарлаас болоод navigation ажиллах боловч
> зарим browser дээр `fetch` блоклогдож магадгүй. Local server ашиглах нь хамгийн тохиромжтой.

---

## 🔌 Google Sheets холболт (Live data)

### 1. Google Sheets үүсгэх

1. [sheets.google.com](https://sheets.google.com) дээр шинэ spreadsheet үүсгэнэ.
2. URL-с **Sheet ID**-г хуулна (`/d/` ба `/edit` хооронд байгаа хэсэг).

### 2. Apps Script

1. [script.google.com](https://script.google.com) нээнэ → **New project**.
2. Өгөгдмөл `Code.gs`-г устгаад энэ багцын `Code.gs`-ийг хуулж оруулна.
3. Эхний мөрийг засна:
   ```javascript
   const SHEET_ID = 'таны-sheet-id';
   const API_KEY  = 'өөрийн-нууц-үг-32+-тэмдэгт';
   ```
4. Ctrl+S хадгалах.

### 3. Sheet template автоматаар үүсгэх

1. Apps Script editor дээр function dropdown-ээс **`createAllSheets`**-г сонгоно.
2. **▷ Run** дарна → Google зөвшөөрөл асууна → өгнө.
3. Google Sheets руу буцаж очно — **9 sheet** (`Home`, `HR`, `Legal`, `IT`, `Finance`, `Asset`, `Construction`, `PM`, `Land`) бүгд үүссэн байна.

### 4. Web app болгон Deploy

1. **Deploy → New deployment** дарна.
2. ⚙ Gear → **Web app**.
3. Тохиргоо:
   - Execute as: **Me**
   - Who has access: **Anyone** (API key-ээр хамгаалагдана)
4. **Deploy** → **Web app URL** хуулна (`/exec` төгсгөлтэй).

### 5. Dashboard-д холбох

1. `index.html` нээ → `admin` / `88768092` оруул → Нэвтрэх
2. Sidebar дахь **⚙ Тохиргоо** → Google Sheets тохиргоо
3. `Apps Script web app URL` болон `API key`-г бөглөөд **Хадгалах**
4. **🧪 Холболт шалгах** → ✅ бол амжилттай

---

## 📊 Google Sheets бүтэц (нэг sheet = нэг хэлтэс)

**Өмнөх** хувилбарт 80+ sheet байсан. **Одоо**: Хэлтэс тус бүр ***нэг*** sheet-тэй, доторх өгөгдлийг **блок (`##`)** маягаар ялгана.

### Жишээ: `HR` sheet

```
┌──────────────────────────────────────────────────┐
│ ## KPI                    │ ← блок эхлэл          │
├───────────────┬───────────┤                      │
│ key           │ value     │ ← header             │
│ totalEmployees│ 247       │                      │
│ turnover      │ 4.2       │                      │
│                           │                      │
│ ## Staff                  │ ← дараагийн блок     │
├────┬──────────┬───────────┤                      │
│ id │ name     │ position  │ ← header             │
│ 01 │ Ц. Бат   │ Захирал   │                      │
│ 02 │ Д. Уянга │ Нябо      │                      │
│                           │                      │
│ ## Payroll                │                      │
│ ...                       │                      │
└──────────────────────────────────────────────────┘
```

### Sheet бүрийн агуулга

| Sheet | Блокууд |
|-------|---------|
| **Home** | `KPI`, `Depts` |
| **HR** | `KPI`, `Staff`, `Payroll`, `Training`, `Recruiting` |
| **Legal** | `KPI`, `Contracts`, `Disputes`, `Compliance` |
| **IT** | `KPI`, `Tickets`, `Systems`, `Licenses` |
| **Finance** | `KPI`, `Pnl`, `Budget`, `Transactions` |
| **Asset** | `KPI`, `Items`, `Maintenance`, `Depreciation` |
| **Construction** | `KPI`, `Objects`, `Progress`, `Contracts` |
| **PM** | `KPI`, `Projects`, `Resources`, `Risks`, `Milestones` |
| **Land** | `KPI`, `Units`, `Leases`, `Categories`, `Districts` |

### Өгөгдөл нэмэх

Sheet дотор тухайн блокын доор **шинэ мөр нэмнэ** — тухайн header-ийн дарааллаар (эхний багана `id`, хоёр дахь нь `name`, г.м.).

Cache 60 секунд тул дашбоардаас шинэчлэхдээ **🔄 Одоо татах** товч дарна.

---

## 🔒 Role-based access (дүр-д суурилсан хандалт)

### 🎯 Permission тохиргоо (шинэ!)

Одоо admin нь `settings.html` дотор **Хэрэглэгчийн эрхийн тохиргоо** хэсгээс хэрэглэгч бүрт аль хуудсыг үзэх эрх өгөхийг шууд тохируулна:

| Хэрэглэгч | Нүүр | HR | Хуулийн | МТ | Санхүү | Хөрөнгө | Барилга | Төсөл | Газар | Тохиргоо |
|-----------|------|-----|---------|------|---------|---------|---------|-------|--------|----------|
| admin | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| hr | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| finance | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| ... | | | | | | | | | | |

**Ашиглах:**
1. `admin` -ээр нэвтэрнэ (`admin` / `88768092`)
2. Sidebar дахь **⚙ Тохиргоо** → **🛡 Хэрэглэгчийн эрхийн тохиргоо** хэсэг
3. Checkbox-уудыг тэмдэглэнэ → **💾 Хадгалах**
4. Хэрэглэгч дараагийн удаа нэвтрэхэд шинэ эрхтэй болно

**Чухал:**
- Тохиргоо browser-ийн localStorage-д хадгалагдана (`user_permissions`).
- Хэрэглэгч нэвтрэхэд эрхтэй хэлтсүүд нь sidebar-д харагдана, эрхгүй бол далдлагдана.
- URL-аар шууд өөр хуудас руу орохыг оролдсон ч автоматаар блоклогдоно.
- Админ өөрийгөө "Тохиргоо" эрхээс хассан бол дахин тохируулах боломжгүй болно — анхаарч тохируул!

### Анхаарах

`app.js`-ийн `DEFAULT_PERMISSIONS` объект нь **localStorage-д утга байхгүй** тохиолдлын default утга. Хэрэв хэрэглэгч `localStorage`-ийг цэвэрлэвэл default утга руу буцна.

---

## 🛠️ Засвар хийх

### Шинэ хуудас нэмэх

1. `<new>.html` үүсгэнэ — хуулбар `hr.html`-с загвар.
2. `app.js`-ийн `PAGE_FILE` объектод нэмнэ.
3. `sidebar_block.html`-д nav item нэмнэ (эсвэл шинэ файл бүрт тусад нь).

> Одоогоор бүх HTML файлд **sidebar нь кодын давхардалтай** хэвээр суусан (build script-ээр автомат үүсдэг). Хүсвэл `app.js` дотроос dynamic sidebar render хийх боломжтой.

### Загвар өөрчлөх

`styles.css` дотор бүх стилиудыг хадгалсан. CSS variable-уудыг дээд талд нь (`:root`) олоод өнгө/radius/shadow-г солино.

---

## ✅ Шалгах жагсаалт

- [ ] `styles.css` нь бүх HTML файлд `<link>`-ээр холбогдсон
- [ ] `app.js` нь бүх HTML файлд `<script src>`-ээр холбогдсон
- [ ] `index.html` амжилттай login хийж dashboard.html руу шилжүүлж байгаа
- [ ] `admin` бус хэрэглэгч `settings.html` руу орох эрхгүй
- [ ] Sidebar дахь бусад хэлтсийн товч дарахад зөв файл руу шилжиж байгаа
- [ ] Google Sheets-ийн **createAllSheets** функц 9 sheet үүсгэсэн
