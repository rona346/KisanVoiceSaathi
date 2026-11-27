# Kisan Voice Saathi

A lightweight, mobile-first full-stack prototype for a voice-first agricultural assistant designed for farmers.

Built for **Wispr × Scaler** and **BUILD 2036 — Hack2skill**.

## Live Demo

- **Frontend (Vercel):** https://kisan-voice-saathi.vercel.app/
- **Backend (Render):** https://kisanvoicesaathi.onrender.com
- **Backend Health:** https://kisanvoicesaathi.onrender.com/health

## Features

- **Hindi & English Interface:** Hindi-first UI in proper Devanagari script with a **हिंदी / English** language toggle
- **Voice Input:** Browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) with a prominent **Tap to Speak** microphone button and clear fallback alerts when unsupported or when microphone permission is denied
- **Editable Textarea Fallback:** Users can type or edit their question directly in Hindi or English before submitting
- **Sample Question Chips:** Quick-fill chips for **Crop Health**, **Irrigation**, and **Weather**
- **Explicit Advisory Submission:** Questions are sent to the backend only when the user clicks **फसल सलाह देखें / Get Advisory**
- **Speech Synthesis & Playback Controls:** Automatic advisory text-to-speech playback (`window.speechSynthesis`) with **Repeat**, **Stop**, and **Ask Another Question** controls plus graceful handling if browser voices are unavailable
- **Voice Status Indicators:** Clear UI state pills for **Ready**, **Listening**, and **Speaking**
- **Session-Only Conversation History:** Preserves previous questions and advisories in React state for the current browser session
- **Unsupported / Unrelated Question Handling:** Safely detects out-of-scope queries and guides the user back to supported agricultural topics
- **Mobile-Responsive Layout:** Plain CSS layout with comfortable mobile touch targets and overflow protection

## Architecture

```mermaid
flowchart TD
    Farmer["Farmer (Browser User)"] --> Frontend["React + Vite Frontend (App.jsx)"]
    Frontend --> Input["Voice Input (Web Speech API) or Editable Textarea / Sample Chips"]
    Input -->|"Submit { question, language }"| Backend["FastAPI Backend (backend/main.py)"]
    Backend --> Service["Advisory Service (backend/advisory.py)"]
    Service -->|"If OPENROUTER_API_KEY set (12s timeout)"| OpenRouter["OpenRouter AI (/api/v1/chat/completions)"]
    Service -->|"Missing key, timeout, error, or invalid JSON"| Fallback["Deterministic Demo Fallback"]
    OpenRouter -->|"AI JSON (is_demo_data: false)"| Response["Advisory Response"]
    Fallback -->|"Demo JSON (is_demo_data: true)"| Response
    Response --> Frontend
    Frontend --> TTS["Browser SpeechSynthesis (Auto-speak, Repeat, Stop)"]
    Frontend --> History["Session Conversation History (React State)"]
```

- The frontend sends only `{ question, language }` to `POST /api/advisory`.
- Conversation history is maintained solely in frontend React state (`App.jsx`).
- Previous conversation turns are not sent to the backend; the API is stateless with respect to conversation history.

## AI Advisory & Fallback Behavior

- **`OPENROUTER_API_KEY` configured:** `backend/advisory.py` sends the farmer's question, selected language, and deterministic reference context to OpenRouter (`https://openrouter.ai/api/v1/chat/completions`) with a **12-second** bounded HTTP timeout (`OPENROUTER_TIMEOUT_SECONDS = 12.0`).
- **Valid AI response:** Returns `is_demo_data: false` along with an AI disclaimer explicitly stating that the response is generated without live weather forecasts, satellite imagery, or live soil sensor data.
- **Deterministic fallback:** If `OPENROUTER_API_KEY` is missing, or if OpenRouter times out, errors, or returns invalid JSON/schema, the backend falls back to `get_deterministic_advisory` (`is_demo_data: true`) across `crop_health`, `irrigation`, `weather`, `soil`, `general`, and `unsupported` categories.
- **Disclaimer handling:** In both `AdvisoryCard.jsx` and `ConversationHistory.jsx`, an AI-generated advisory (`is_demo_data: false`) displays the backend AI disclaimer (`advisory.disclaimer`) without a demo badge, while a deterministic fallback (`is_demo_data: true`) displays the localized demo disclaimer (`copy.demoDisclaimer`, falling back to `advisory.disclaimer`) along with the **Demo Data** badge.

## Project Structure

```text
KisanVoiceSaathi_Wispr2026/
├── .gitignore
├── .python-version                        # Pinned Python 3.11.11 for Render
├── docker-compose.yml
├── README.md
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AdvisoryCard.jsx           # Active advisory, Repeat/Stop/Ask Another, badge & disclaimer
│   │   │   ├── ConversationHistory.jsx    # Session-only previous Q&A list
│   │   │   ├── Header.jsx                 # Branding & Hindi/English toggle
│   │   │   ├── SampleChips.jsx            # Crop health, irrigation & weather chips
│   │   │   ├── TranscriptBox.jsx          # Editable question textarea & submit button
│   │   │   ├── VoiceControl.jsx           # Mic button, Ready/Listening/Speaking pill & alerts
│   │   │   └── WelcomeCard.jsx            # Welcome greeting card
│   │   ├── data/translations.js           # Hindi (Devanagari) & English UI copy + sample chips
│   │   ├── hooks/
│   │   │   ├── useSpeechRecognition.js    # Web Speech API input hook
│   │   │   └── useSpeechSynthesis.js      # Browser SpeechSynthesis playback hook
│   │   ├── services/advisoryApi.js        # POST /api/advisory client
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   ├── Dockerfile
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
└── backend/
    ├── .dockerignore
    ├── advisory.py                        # OpenRouter AI advisory + deterministic fallback
    ├── main.py                            # FastAPI app (/health, /api/advisory)
    ├── requirements.txt
    ├── test_advisory.py                   # Unit tests for classification, AI parsing & fallback
    └── Dockerfile
```

## API Endpoints

- `GET /health` — Health check returning:
  ```json
  {"status": "ok", "service": "kisan-voice-saathi-backend"}
  ```
- `POST /api/advisory` — Accepts `{"question": "...", "language": "hi" | "en"}` and returns:
  - `question`
  - `language`
  - `category` (`crop_health` | `irrigation` | `weather` | `soil` | `general` | `unsupported`)
  - `title`
  - `summary`
  - `steps`
  - `is_demo_data` (`false` for OpenRouter AI responses, `true` for deterministic fallback)
  - `disclaimer`

## Environment Variables

- `OPENROUTER_API_KEY` — API key for OpenRouter AI advisory requests (optional; without it, the backend uses deterministic demo fallback)
- `OPENROUTER_MODEL` — Optional OpenRouter model override (defaults to `openrouter/auto`)
- `VITE_API_BASE_URL` — Production backend base URL for the Vite frontend on Vercel (e.g., `https://kisanvoicesaathi.onrender.com`)

Backend secrets are loaded from `backend/.env` locally (ignored by `.gitignore`) or configured via Render environment variables in production. Never commit API keys to Git.

## Local Setup & Testing

### 1. Start the Backend (FastAPI)

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### 2. Start the Frontend (React + Vite)

In a new terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in Google Chrome or Microsoft Edge. Vite automatically proxies `/api` and `/health` requests to `http://localhost:8000`.

### 3. Run Tests & Frontend Build

```bash
# Backend unit tests (mocked OpenRouter + deterministic classification)
python -m unittest discover -s backend -p "test_*.py" -v

# Frontend production build
npm --prefix frontend run build
```

## Docker Setup

Run both services together with Docker Compose:

```bash
docker compose up --build
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:8000/health`

## Deployment

- **Frontend (Vercel):** https://kisan-voice-saathi.vercel.app/
  - Root Directory: `frontend`
  - Framework Preset: `Vite`
  - Build Command: `npm run build`
  - Output Directory: `dist`
  - Environment Variable: `VITE_API_BASE_URL=https://kisanvoicesaathi.onrender.com`
- **Backend (Render):** https://kisanvoicesaathi.onrender.com
  - Root Directory: `backend`
  - Python Runtime: `3.11.11` (pinned via `.python-version`)
  - Build Command: `pip install -r requirements.txt`
  - Start Command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
  - Health Check Path: `/health`
  - Environment Variable: `OPENROUTER_API_KEY`

## Notes & Limitations

- Conversation history is session-only (stored in React state and cleared on page refresh).
- Browser Web Speech API (`SpeechRecognition`) works best in Google Chrome or Microsoft Edge over `localhost` or `https`.
- Advisory responses may be AI-generated via OpenRouter (`is_demo_data: false`) or deterministic fallback (`is_demo_data: true`).
- This project is a hackathon prototype and does not provide live agricultural sensor, satellite, or weather monitoring data.
