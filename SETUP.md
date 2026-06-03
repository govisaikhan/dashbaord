# Setup Guide

## Нууц мэдээллийг тохируулах

Доорх файлуудад `CHANGE_ME` болон `YOUR_API_KEY_HERE` гэж тэмдэглэсэн утгуудыг өөрийн мэдээллээр солино уу.

### 1. `Code.gs` — Google Apps Script
```js
const SHEET_ID = 'YOUR_SHEET_ID_HERE';   // Google Sheet-ийн ID
const API_KEY  = 'YOUR_API_KEY_HERE';    // Нууц API түлхүүр
```

### 2. `app.js` — Frontend
```js
const DEFAULT_API_KEY = 'YOUR_API_KEY_HERE';  // Code.gs-тэй нэг байх ёстой
```

### 3. `index.html` — Хэрэглэгчдийн нууц үг
```js
{ username: 'admin', password: 'CHANGE_ME', ... }
```
Бүх хэрэглэгчдийн `password` талбарыг хүссэн нууц үгээр солино уу.

## Суулгах

```bash
npm install
npm start
```
