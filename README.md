# 🌿 Plant Care AI (MERN Stack)

A full-stack **Plant Care AI** web application built with **MongoDB**, **Express.js**, **React (Vite)**, and **Node.js**.

## 📁 Project Structure

```
Plantcare Ai/
├── .env                    # Environment configuration (do not commit secrets)
├── .env.example            # Required environment variables template
├── package.json            # Root scripts (concurrently runs client + server)
├── server/
│   ├── config/db.js        # MongoDB connection (exits on failure)
│   ├── config/env.js       # Centralized env config
│   ├── models/             # User, Plant, CareLog, Reminder, ChatHistory, Diagnosis, ContactMessage
│   ├── controllers/        # Auth, Plant, CareLog, Reminder, AI, Legacy controllers
│   ├── routes/             # Express route definitions
│   ├── middleware/         # JWT protect, Zod validate, upload, central errorHandler
│   ├── utils/              # AppError, validationSchemas, validators, logger
│   ├── core/               # Leaf image analysis & botanical knowledge base
│   ├── tests/              # Automated API integration tests
│   ├── app.js              # Express app (helmet, cors, morgan, rate-limit)
│   ├── server.js           # HTTP entrypoint
│   └── seed.js             # Optional sample data seeder
└── client/
    ├── .env.example        # VITE_API_URL=http://localhost:5000/api
    └── src/api/axios.js    # Axios instance with JWT request interceptor
```

## 🚀 Step-by-Step Setup & Run Instructions

1. **Configure Environment Variables**
   Copy `.env.example` to `.env` (already created) and fill in your values:
   ```env
   MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/plant_care
   JWT_SECRET=your-strong-jwt-secret
   PORT=5000
   CLIENT_URL=http://localhost:5173
   AI_API_KEY=your-openai-or-gemini-api-key
   ```
   And in `client/.env`:
   ```env
   VITE_API_URL=/api
   ```
   *(Vite proxies `/api` to `http://127.0.0.1:5000` in development, or set `VITE_API_URL=http://localhost:5000/api`.)*

2. **Install Dependencies**
   ```bash
   npm run install:all
   ```

3. **Run Both Client & Server in Development**
   ```bash
   npm run dev
   ```
   - Backend API: `http://localhost:5000` (uses `nodemon`)
   - React Frontend: `http://localhost:5173`

4. **Run Automated Tests**
   ```bash
   npm test
   ```

5. **Production Build & Start**
   ```bash
   npm run build
   npm start
   ```

---

## 📡 API Reference

All responses follow: `{ "success": boolean, "data": object | null, "error": string | null }`.
Protected routes require `Authorization: Bearer <token>` (or the HTTP-only `plantcare_token` cookie).

### Auth (`/api/auth`)
- `POST /api/auth/register` — `{ name, email, password }` → creates user (bcrypt), returns `{ user, token }` (7d JWT)
- `POST /api/auth/login` — `{ email, password }` → verifies password, returns `{ user, token }` (7d JWT)
- `GET /api/auth/me` *(Protected)* — returns current authenticated user
- `POST /api/auth/logout` — clears auth cookie

### Plants & Care Logs (`/api/plants`) *(Protected, user-scoped)*
- `GET /api/plants` — list current user's plants
- `POST /api/plants` — create plant (`name`, `species`, `photoUrl`, `location`, `wateringFrequencyDays`, `sunlight`, `lastWatered`, `notes`) + schedules initial watering reminder
- `GET /api/plants/:id` — get single plant
- `PUT /api/plants/:id` — update plant
- `DELETE /api/plants/:id` — delete plant and its logs/reminders
- `GET /api/plants/:id/logs` — list care logs for plant
- `POST /api/plants/:id/logs` — create care log (`type`: `watered` | `fertilized` | `pruned` | `repotted`, `note`, `date`). Logging `"watered"` updates `lastWatered` and auto-creates the next reminder.

### Reminders (`/api/reminders`) *(Protected, user-scoped)*
- `GET /api/reminders` — returns pending reminders grouped into `{ overdue, today, upcoming, total }`
- `PATCH /api/reminders/:id/done` — marks reminder as done (`isDone: true`)

### AI Assistant (`/api/ai`) *(Protected, user-scoped)*
- `POST /api/ai/chat` — `{ message, plantId? }` → sends plant details + recent logs as context to AI provider using server-side `AI_API_KEY`, saves conversation to `ChatHistory`, returns `{ reply, chatId, plantId, messages }`
- `GET /api/ai/history` — list user's saved `ChatHistory` conversations (optional `?plantId=`)

### Leaf Diagnosis, Knowledge Base & Contact (`/api`)
- `GET /api/health` — server & DB status
- `POST /api/diagnose` — `multipart/form-data` (`image`) leaf diagnosis
- `GET /api/history`, `GET /api/history/:id`, `DELETE /api/history/:id`, `GET /api/stats`
- `GET /api/classes`, `GET /api/species`, `GET /api/recommendations/:className`
- `POST /api/contact` — submit contact message
