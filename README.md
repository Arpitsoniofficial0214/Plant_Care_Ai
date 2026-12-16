# 🌿 Plant Care AI — Smart Farm IQ (MERN Stack)

> **An end-to-end AI-powered Plant Pathology, Soil Intelligence, Crop Care, and Farmer Advisory platform built strictly on the MERN Stack (MongoDB, Express.js, React, Node.js).**

[![Stack](https://img.shields.io/badge/Stack-MERN-10b981.svg)](#technology-used)
[![Frontend](https://img.shields.io/badge/Frontend-React%2019%20%2B%20Vite%206-3b82f6.svg)](#technology-used)
[![Backend](https://img.shields.io/badge/Backend-Node.js%20%2B%20Express%204-22c55e.svg)](#technology-used)
[![Database](https://img.shields.io/badge/Database-MongoDB%20%2B%20Mongoose%208-16a34a.svg)](#technology-used)

---

## 📖 1. Introduction

**Plant Care AI (Smart Farm IQ)** is a full-stack agricultural and botanical intelligence platform designed to help **farmers, orchard growers, agronomists, and home gardeners** diagnose leaf diseases early, understand soil health, track plant watering/fertilizing schedules, verify government-approved chemical & organic remedies, and monitor Mandi/MSP crop prices — all from one unified web application.

Instead of relying on guesswork or disconnected spreadsheets, users can upload a leaf photo (or soil clod photo), receive instant computer-vision pathology insights, listen to treatment instructions in **Hindi or English**, download a **per-plant PDF pathology report**, chat with a **context-aware AI plant doctor**, and manage their personal garden with automated watering reminders.

---

## 🌟 2. Uniqueness of This Project

What makes **Plant Care AI** stand out from generic plant apps or basic CRUD templates:

1. **Targeted 24-Crop Selector + Auto-Detect Engine ("Exact Crop Guarantee")**
   - Supports **24 crops across 6 categories** (*Cereals & Grains, Vegetables & Greens, Fruits & Orchards, Cash Crops & Plantations, Sacred & Medicinal Plants, Flowers & Ornamentals*) with bilingual **English + Hindi** labels, or automatic visual species detection.
2. **Bilingual Voice Treatment Guide (हिंदी + English Audio)**
   - Built-in **Voice Treatment Guide** reads out disease name, severity, recommended pesticide/bio-agent, dosage, water mix ratio, application steps, and safety warnings in **Hindi (`hi-IN`)** or **English (`en-IN`)**, powered by a server-side `/api/agro/tts` endpoint with automatic browser Web Speech API fallback.
3. **CIBRC-Aligned Remedies & Genuine Govt Portal Links (Zero 404 Commercial Links)**
   - Recommends both **CIBRC-verified chemical treatments** and **organic bio-alternatives** (e.g., Neem Oil, *Trichoderma viride*), and routes **"Buy / Verify"** actions directly to **authentic Government of India agricultural portals** (CIBRC / e-NAM / Agmarknet) so farmers avoid counterfeit products and broken e-commerce links.
4. **SoilSense AI Suite (Optical Soil Clod & Agro-Climatic Zoning)**
   - Analyzes uploaded soil clod photos (`sharp` pixel/color-profile processing) paired with Indian agro-climatic zones to estimate texture, pH/moisture profile, and suitable crops.
5. **Real-Time Weather Fungal Disease Risk Banner**
   - Computes regional fungal risk (e.g., Late Blight & Powdery Mildew warnings based on temperature and humidity) right on the dashboard.
6. **Live Mandi Market & MSP Prices Tracker**
   - Displays Government MSP vs. regional Mandi modal/min/max rates and arrivals across major Indian mandis.
7. **Pure-JS Multi-Page Plant PDF Report Exporter**
   - Generates and downloads a dedicated **per-plant Pathology & Care PDF Report** (`PDF 1.4` generated cleanly in pure JavaScript) — containing only the diagnosed plant's details, severity, prescription, and safety protocol rather than generic dashboard clutter.
8. **Context-Aware AI Assistant + Auto-Rescheduling Garden Reminders**
   - Logging `"watered"` on a plant automatically updates `lastWatered` and schedules the next watering reminder in MongoDB; the AI Assistant pulls your selected plant's metadata and recent care logs before generating advice.

---

## 🎯 3. Benefits of the Project

| Who Benefits | Key Benefits |
| :--- | :--- |
| **Farmers & Growers** | Early leaf disease detection prevents yield loss; accurate dosage prevents chemical overuse; Hindi voice guidance bridges literacy/language barriers; genuine Govt portal links protect against fake pesticides. |
| **Home Gardeners** | Easy tracking of indoor/outdoor plants (`My Garden`), smart overdue/today/upcoming watering reminders, and tailored sunlight/soil recommendations. |
| **Agronomy & Extension Workers** | Downloadable per-plant PDF diagnostic reports, persistent MongoDB history for follow-ups, and region-specific SoilSense & weather risk intelligence. |
| **Developers & Learners** | Clean, modular MERN architecture with Zod validation, JWT + HTTP-only cookie authentication, rate limiting, Helmet security headers, and automated Supertest + `mongodb-memory-server` integration tests. |

---

## 🛠️ 4. Technology Used

### **MERN Core**
- **MongoDB + Mongoose (`^8.9.5`)** — NoSQL database modeling `User`, `Plant`, `CareLog`, `Reminder`, `ChatHistory`, `Diagnosis`, `SoilAnalysis`, and `ContactMessage`.
- **Express.js (`^4.21.2`) & Node.js** — Modular REST API with centralized error handling (`AppError`, `errorHandler`), clean `config / models / controllers / routes / middleware / core / utils` separation.
- **React (`^19.0.0`) + React Router DOM (`^7.1.5`) + Vite (`^6.1.0`)** — Fast SPA frontend with protected routes, React Context (`AuthContext`, `FlashContext`), and Axios (`^1.7.9`) with JWT interceptors.

### **AI, Image Processing & Agro Intelligence**
- **Sharp (`^0.33.5`)** — High-speed server-side leaf & soil image preprocessing, validation, and multi-spectral color/lesion feature extraction.
- **Server-Side AI Proxy (`AI_API_KEY`)** — Calls external LLM API safely from the backend (never exposing keys to the client) with graceful botanical fallback.
- **Voice & PDF Engine** — `/api/agro/tts` bilingual speech endpoint + Web Speech API (`speechSynthesis`) fallback, plus a zero-dependency pure-JS PDF 1.4 generator (`client/src/utils/plantReportDownload.js`).

### **Security, Validation & Dev Tooling**
- **Authentication & Hashing:** `jsonwebtoken` (`^9.0.2`, 7-day JWT + HTTP-only cookie) & `bcryptjs` (`^2.4.3`).
- **API Hardening:** `helmet` (`^8.0.0`), `cors` (`^2.8.5`), `express-rate-limit` (`^7.5.0`), `morgan` (`^1.10.0`), `cookie-parser` (`^1.4.7`).
- **Validation & File Uploads:** `zod` (`^3.24.2`) request validation & `multer` (`^2.0.1`) multipart upload handling.
- **Testing & Workflow:** `nodemon` (`^3.1.9`), `concurrently` (`^9.1.2`), Node built-in test runner (`node --test`), `supertest` (`^7.0.0`), and `mongodb-memory-server` (`^10.1.4`).

---

## 📁 5. Project Structure

```text
Plantcare Ai/
├── .env.example                 # Environment variable template (never commit real .env)
├── .gitignore                   # Excludes .env, node_modules, client/dist, logs, local DB
├── package.json                 # Root scripts (install:all, dev, build, start, test, seed)
├── demo/                        # Sample leaf images for quick testing
├── data/
│   ├── models/labels.json       # Disease class label metadata
│   └── uploads/                 # Stored leaf/soil upload samples
├── server/
│   ├── config/db.js             # Mongoose connection (logs status & exits on failure)
│   ├── config/env.js            # Centralized dotenv configuration
│   ├── models/                  # User, Plant, CareLog, Reminder, ChatHistory, Diagnosis, SoilAnalysis, ContactMessage
│   ├── controllers/             # Auth, Plant, CareLog, Reminder, AI, Agro, Legacy controllers
│   ├── routes/                  # authRoutes, plantRoutes, reminderRoutes, aiRoutes, agroRoutes, legacyRoutes
│   ├── middleware/              # protect/attachUser (JWT), validate (Zod), upload (Multer), errorHandler
│   ├── core/                    # classifier, preprocess, cropCatalog (24 crops), agroIntelligence, careRecommender, species
│   ├── utils/                   # AppError, validationSchemas, validators, logger
│   ├── tests/api.test.js        # Automated API integration test suite
│   ├── app.js                   # Express app setup (helmet, cors, morgan, rate-limit, routes)
│   ├── server.js                # HTTP server entrypoint
│   └── seed.js                  # Optional database seeder
└── client/
    ├── .env.example             # VITE_API_URL template
    ├── vite.config.js           # Vite dev server & /api proxy config
    └── src/
        ├── api/                 # axios.js (JWT interceptor) & client.js
        ├── context/             # AuthContext.jsx & FlashContext.jsx
        ├── components/          # Navbar, Footer, ProtectedRoute, WeatherBanner, VoiceTreatmentGuide, CibrcComplianceCard, CommercialRemedyCard
        ├── pages/               # HomePage, DashboardPage, SoilSensePage, RemediesPage, MspPricesPage, MyPlantsPage, RemindersPage, AiChatPage, ResultPage, PlantsPage, LoginPage, SignupPage, AboutPage, ContactPage
        ├── utils/               # plantReportDownload.js (per-plant PDF generator)
        └── styles/style.css     # Responsive UI styling
```

---

## 🚀 6. Step-by-Step Setup & Run Instructions

### 1. Clone the Repository
```bash
git clone https://github.com/Arpitsoniofficial0214/Plant_Care_Ai.git
cd Plant_Care_Ai
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` in the root folder and fill in your credentials:
```env
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/plant_care
JWT_SECRET=your-strong-jwt-secret
PORT=5000
CLIENT_URL=http://localhost:5173
AI_API_KEY=your-openai-or-gemini-api-key
```
And copy `client/.env.example` to `client/.env`:
```env
VITE_API_URL=/api
```
*(In development, Vite proxies `/api` requests to `http://127.0.0.1:5000`, or you can point `VITE_API_URL` directly to `http://localhost:5000/api`.)*

### 3. Install All Dependencies (Root, Server & Client)
```bash
npm run install:all
```

### 4. Run Both Client & Server Together (Development)
```bash
npm run dev
```
- **React Frontend:** `http://localhost:5173`
- **Express Backend API:** `http://localhost:5000` (with `nodemon`)

### 5. Run Automated API Tests
```bash
npm test
```

### 6. Production Build & Start
```bash
npm run build
npm start
```

---

## 📡 7. REST API Reference

All API responses follow a consistent JSON envelope:
`{ "success": boolean, "data": object | null, "error": string | null }`

Protected routes require `Authorization: Bearer <token>` (or the HTTP-only `plantcare_token` cookie).

### 🔐 Authentication (`/api/auth`)
- `POST /api/auth/register` — `{ name, email, password }` → hashes password with `bcryptjs`, returns `{ user, token }` (7d JWT)
- `POST /api/auth/login` — `{ email, password }` → verifies credentials, returns `{ user, token }` (7d JWT)
- `GET /api/auth/me` *(Protected)* — returns current logged-in user
- `POST /api/auth/logout` — clears auth cookie

### 🌱 Plants & Care Logs (`/api/plants`) *(Protected, user-scoped)*
- `GET /api/plants` — list current user's saved plants
- `POST /api/plants` — create a plant (`name`, `species`, `photoUrl`, `location`, `wateringFrequencyDays`, `sunlight`, `lastWatered`, `notes`) + auto-creates initial watering reminder
- `GET /api/plants/:id` — get single plant details
- `PUT /api/plants/:id` — update plant details
- `DELETE /api/plants/:id` — delete plant along with its care logs and reminders
- `GET /api/plants/:id/logs` — list care logs for a plant
- `POST /api/plants/:id/logs` — add care log (`type`: `watered` | `fertilized` | `pruned` | `repotted`, `note`, `date`). Logging `"watered"` updates `lastWatered` and auto-creates the next watering reminder.

### ⏰ Reminders (`/api/reminders`) *(Protected, user-scoped)*
- `GET /api/reminders` — returns pending reminders grouped into `{ overdue, today, upcoming, total }`
- `PATCH /api/reminders/:id/done` — marks a reminder completed (`isDone: true`)

### 🤖 AI Plant Assistant (`/api/ai`) *(Protected, user-scoped)*
- `POST /api/ai/chat` — `{ message, plantId? }` → injects plant details & recent logs as context, calls AI provider securely via server-side `AI_API_KEY`, saves conversation in `ChatHistory`, and returns `{ reply, chatId, plantId, messages }`
- `GET /api/ai/history` — fetch saved `ChatHistory` conversations (supports `?plantId=`)

### 🔬 Leaf Pathology, SoilSense, Remedies, MSP & Voice (`/api` & `/api/agro`)
- `GET /api/health` — server & MongoDB health check
- `POST /api/diagnose` — `multipart/form-data` (`image`, optional `cropKey`) leaf pathology diagnosis + CIBRC compliance & organic alternatives
- `GET /api/history`, `GET /api/history/:id`, `DELETE /api/history/:id`, `GET /api/stats` — diagnosis history & analytics
- `GET /api/classes`, `GET /api/species`, `GET /api/recommendations/:className` — supported crop catalog & pathology knowledge base
- `GET /api/agro/weather-risk` — weather fungal risk forecast
- `GET /api/agro/soilsense/zones`, `POST /api/agro/soilsense/analyze`, `GET /api/agro/soilsense/history` — SoilSense AI analysis & history
- `GET /api/agro/remedies` — CIBRC chemical/organic remedies & official Govt portal links
- `GET /api/agro/msp` — live Mandi & Government MSP crop prices
- `GET /api/agro/tts` — bilingual Hindi/English treatment audio synthesis
- `POST /api/contact` — submit contact/support inquiry

---

## 👨‍💻 Author

**Arpit Soni**  
GitHub: [@Arpitsoniofficial0214](https://github.com/Arpitsoniofficial0214/Plant_Care_Ai)

---

## 🌐 Localhost URLs (Run Locally & Open Directly)

After running `npm run dev` in the project root, open these links directly in your browser:

- **Plant Care AI App (React Frontend):** http://localhost:5173
- **Backend API Server:** http://localhost:5000
- **Backend Health Check:** http://localhost:5000/api/health
