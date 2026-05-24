# 💧 Water Meter Reader

A mobile-first web app to capture and track water meter readings using your phone camera and Claude AI.

## Features

- 📷 **Camera capture** — point your phone at the meter and tap capture
- 🤖 **AI digit extraction** — Claude Sonnet 4 reads the meter display automatically  
- ✏️ **Manual entry fallback** — type readings when camera isn't available
- 📊 **History & analytics** — track usage over time per meter
- 🔧 **Multiple meters** — manage separate meters (house, garden, pool, etc.)
- 📤 **Export** — download readings as JSON or CSV
- 📱 **PWA** — installable as a home screen app on mobile
- 🔒 **Privacy-first** — data stored locally in browser, images sent only for analysis

---

## Deploy to Vercel (5 minutes)

### 1. Get your Anthropic API key
Go to [console.anthropic.com](https://console.anthropic.com) → API Keys → Create new key.

### 2. Push to GitHub
```bash
git init
git add .
git commit -m "Initial commit"
gh repo create water-meter-app --public --push
# or: git remote add origin https://github.com/YOU/water-meter-app && git push -u origin main
```

### 3. Deploy on Vercel
1. Go to [vercel.com](https://vercel.com) and click **Add New Project**
2. Import your GitHub repo
3. Under **Environment Variables**, add:
   - Key: `ANTHROPIC_API_KEY`
   - Value: `sk-ant-...` (your key from step 1)
4. Click **Deploy**

That's it! Vercel auto-detects Next.js.

---

## Local Development

```bash
# Install dependencies
npm install

# Create local env file
cp .env.example .env.local
# Edit .env.local and add your ANTHROPIC_API_KEY

# Start dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

> **Camera tip**: On mobile, the camera only works over HTTPS. Vercel preview URLs are HTTPS by default. For local dev, use `ngrok` or similar to tunnel if testing on a phone.

---

## Project Structure

```
water-meter-app/
├── app/
│   ├── api/
│   │   └── analyze/route.ts   # AI meter analysis endpoint
│   ├── history/page.tsx       # Reading history & stats
│   ├── meters/page.tsx        # Meter management
│   ├── settings/page.tsx      # Export, clear data
│   ├── layout.tsx             # Root layout + bottom nav
│   ├── page.tsx               # Capture page (home)
│   └── globals.css
├── components/
│   └── BottomNav.tsx
├── lib/
│   └── storage.ts             # localStorage helpers & types
├── public/
│   └── manifest.json          # PWA manifest
└── vercel.json
```

---

## How AI reading works

1. User captures photo via `getUserMedia` (rear camera preferred)
2. Frame is drawn to a canvas and encoded as base64 JPEG
3. Sent to `/api/analyze` (Next.js Route Handler, server-side)
4. Server calls Anthropic Claude Sonnet 4 with the image
5. Claude extracts digits and returns JSON `{ reading, confidence, meterType, notes }`
6. User can correct before saving

---

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `ANTHROPIC_API_KEY` | ✅ Yes | From [console.anthropic.com](https://console.anthropic.com) |

---

## Tech Stack

- **Next.js 14** (App Router)
- **TypeScript**
- **Tailwind CSS**
- **Anthropic SDK** (Claude Sonnet 4 vision)
- **Lucide React** (icons)
- **localStorage** (client-side persistence)
