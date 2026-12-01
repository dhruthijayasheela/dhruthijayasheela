# AgriDirect – AI-Powered Agricultural Marketplace

**Tagline:** *Empowering Farmers. Connecting Markets. Growing Futures.*

AgriDirect is a full-stack agricultural marketplace and advisory platform connecting Indian farmers and wholesale buyers with live crop bidding, multilingual Gemini AI agricultural assistance, market intelligence charts, server-verified rewards, an agricultural equipment store, and a simulated digital wallet.

---

## Architecture Overview

- **Frontend (`/src`)**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Recharts, Lucide Icons, Web Speech API (SpeechRecognition + SpeechSynthesis).
  - `src/pages/` — Connected routes (`Home`, `Marketplace`, `My Listings`, `Farmer Dashboard`, `Live Bidding`, `AI Assistant`, `Market Intelligence`, `Rewards`, `Equipment Store`, `Wallet`, `Profile`, `Auth`).
  - `src/layouts/AppShell.tsx` — Unified sidebar, top bar, real-time notification popover, user menu, and footer.
  - `src/services/apiClient.ts` — In-memory Bearer token API client.
- **Backend (`/server/src` & `/server.ts`)**: Node.js + Express REST APIs, Server-Sent Events (`/api/events/stream`) for real-time bidding/notifications, `scrypt` password hashing, HMAC-SHA256 Bearer auth, server-validated rewards/wallet logic, and `@google/genai` Gemini API proxy (`/api/ai/chat`).
- **Persistence**: Built-in persistent JSON-file store (`server/data/agridirect-db.json`) so all features run immediately out of the box. Because Firebase provisioning was skipped during setup, reference Firestore security rules are included in `firebase/firestore.rules.example` if you later attach a Firebase project.

---

## 1. Installation

```bash
npm install
```

---

## 2. Environment Configuration

Copy `.env.example` to `.env` (or configure secrets in your hosting provider / AI Studio **Settings > Secrets**):

```env
GEMINI_API_KEY="your-gemini-api-key"
PORT=3000
SESSION_SECRET="optional-random-hex-secret"
CLIENT_ORIGIN=""
```

### Configuring the Gemini API Key
1. Obtain a Gemini API key from Google AI Studio.
2. Add it as `GEMINI_API_KEY` in **Settings > Secrets** (or `.env` locally).
3. **Never** place `GEMINI_API_KEY` in `VITE_*` variables—all Gemini calls execute strictly on the Express backend (`/api/ai/chat`).

### Optional Firebase Setup
If you wish to swap persistence to your own Firebase project:
1. Create a Firebase project in the Firebase Console and enable **Email/Password** or **Google** Authentication, **Cloud Firestore**, and **Firebase Storage**.
2. Add your client config keys (`VITE_FIREBASE_*`) to `.env` and deploy `firebase/firestore.rules.example` as `firestore.rules`.
3. Add your Firebase domain to **Authentication > Settings > Authorized domains** (including `localhost` and your Vercel deployment domain).

---

## 3. Running Locally

Start the full-stack server (Express REST API + Vite middleware on port `3000`):

```bash
npm run dev
```

Open `http://localhost:3000`.

For a production build test:

```bash
npm run build
NODE_ENV=production npm start
```

---

## 4. Testing Each Major Feature

1. **Authentication & Profiles (`/auth`, `/profile`)**:
   - Click **Demo Farmer (Ramesh Gowda)** or **Demo Buyer (FreshHarvest Traders)**, or register a brand-new Farmer/Buyer account.
   - Update profile details on `/profile` to earn `+10` verified reward points.
2. **Farmer Dashboard & Listings (`/dashboard`, `/listings`)**:
   - View active listings, bids received, accepted bids, sales earnings, reward points, and the Recharts lot valuation chart.
   - Click **Add Crop Listing** to publish a new crop (`+10` points), or edit/delete existing farmer-owned lots.
3. **Marketplace & Live Bidding (`/marketplace`, `/bidding`)**:
   - Search by crop name, filter by category/location/max price, and sort by price or date.
   - Sign in as a Buyer, open any lot, and submit a bid (`+5` points).
   - Switch to the Farmer account on `/bidding` to **Accept** or **Reject** the bid with confirmation dialogs—accepting updates remaining quantity, confirms an order, settles the demo wallet, and awards `+50` points.
4. **Multilingual AI Assistant (`/assistant`)**:
   - Choose **English, Kannada, Hindi, Tamil, or Telugu**, tap the microphone button for Web Speech voice input, or click **Listen** on replies for text-to-speech playback.
5. **Market Intelligence (`/market`)**:
   - Inspect the clearly labelled **Sample / Reference Mandi Dataset**, switch crops in the 6-month trend chart, and claim the daily check-in (`+5` points).
6. **Rewards, Equipment Store & Wallet (`/rewards`, `/equipment`, `/wallet`)**:
   - Add simulated demo funds on `/wallet`, browse equipment on `/equipment`, toggle reward points redemption in the cart drawer, and complete a demo checkout.

---

## 5. Deployment (Vercel Frontend + Render Backend)

1. **Backend on Render**:
   - Create a Web Service pointing to this repository.
   - Build command: `npm install && npm run build`
   - Start command: `NODE_ENV=production npm start`
   - Environment variables: `GEMINI_API_KEY`, `SESSION_SECRET`, and `CLIENT_ORIGIN=https://your-vercel-app.vercel.app`.
2. **Frontend on Vercel**:
   - Framework preset: `Vite`, Build command: `npm run build`, Output directory: `dist`.
   - `vercel.json` is included for SPA fallback routing.
   - Set environment variable `VITE_API_BASE_URL=https://your-render-backend.onrender.com`.
