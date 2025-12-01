# IELTS Pro 2026

🎓 Professional IELTS o'quv platformasi - AI yordamchi, video/audio/PDF materiallar, live sessiyalar.

## ✨ Xususiyatlar

- 🤖 **AI Chat** - Gemini AI bilan IELTS bo'yicha yordam
- 📝 **Mock Testlar** - Listening, Reading, Writing, Speaking
- 📂 **Materiallar** - Video, Audio, PDF yuklash (faqat owner)
- 📺 **Live Sessiyalar** - Jitsi orqali jonli darslar
- 🎟️ **Invite Kodlar** - Maxsus kirishlar uchun
- ⚙️ **Admin Panel** - Owner uchun boshqaruv

## 🎨 Dizayn

- Qora (#0a0a0f) - asosiy fon
- Kulrang (#1a1a25) - kartalar
- Ko'k (#3b82f6) - accent
- Oq (#ffffff) - yozuvlar

## 🚀 Vercel'ga Deploy

### 1. GitHub'ga yuklash
```bash
cd ieltspro2026
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/YOUR_USERNAME/ieltspro2026.git
git push -u origin main
```

### 2. Vercel'da sozlash
1. https://vercel.com ga kiring
2. "Add New Project" bosing
3. GitHub repo'ni tanlang
4. **Environment Variables** qo'shing:

| Variable | Value |
|----------|-------|
| `GEMINI_KEY` | sizning_gemini_api_kalit |
| `JWT_SECRET` | ielts-pro-secret-2026 |
| `OWNER_EMAIL` | islamettiboev@gmail.com |

### 3. Deploy!

## 🔑 API Kalitlar

### Gemini API Key:
1. https://aistudio.google.com/app/apikey
2. "Create API Key" bosing
3. Vercel Environment Variables'ga qo'shing

## 📁 Struktura

```
ieltspro2026/
├── index.html
├── app.js
├── package.json
├── vercel.json
├── README.md
└── api/
    ├── chat.js
    ├── materials.js
    ├── invite.js
    └── auth/
        ├── email.js
        └── google.js
```

## 👤 Owner

Email: `islamettiboev@gmail.com` - bu email bilan kirgan foydalanuvchi avtomatik **owner** bo'ladi.

Owner imkoniyatlari:
- ⚙️ Admin panelga kirish
- 📤 Material yuklash (video, audio, PDF)
- 🎟️ Invite kod yaratish
- 📺 Live session boshlash

## 📱 Responsive

Sayt barcha qurilmalarda ishlaydi:
- 💻 Desktop
- 📱 Mobile
- 📲 Tablet

