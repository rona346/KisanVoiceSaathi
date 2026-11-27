# Kisan Voice Saathi

A lightweight, mobile-first full-stack prototype for a voice-first agricultural assistant designed for farmers.

## Project Structure

```text
KisanVoiceSaathi_Wispr2026/
├── frontend/
│   ├── src/
│   │   ├── components/           # Header, WelcomeCard, VoiceControl, TranscriptBox, AdvisoryCard, SampleChips
│   │   ├── data/translations.js  # Hindi-first & English UI copy + sample chips
│   │   ├── hooks/useSpeechRecognition.js
│   │   ├── services/advisoryApi.js
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   ├── Dockerfile
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── backend/
│   ├── advisory.py               # Deterministic demo advisory engine
│   ├── main.py                   # FastAPI app (/health, /api/advisory)
│   ├── requirements.txt
│   └── Dockerfile
├── docker-compose.yml
└── README.md
```

## Features

- **Hindi-first UI** with a **Hindi / English** language toggle
- **Voice Input** via the browser's Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) and a prominent **Tap to Speak** button
- **Recognized Speech Preview** before submitting to the backend
- **Sample Question Chips** for **Crop Health**, **Irrigation**, and **Weather**
- **Clear Fallback Messages** when speech recognition is unsupported or microphone permission is denied
- **FastAPI Backend** with `/health` and `/api/advisory` endpoints returning deterministic, clearly labeled **Demo Data** responses

## API Endpoints

- `GET /health` — Health check returning `{"status": "ok", "service": "kisan-voice-saathi-backend"}`
- `POST /api/advisory` — Accepts `{"question": "...", "language": "hi" | "en"}` and returns a deterministic demo advisory (`title`, `summary`, `steps`, `category`, `is_demo_data`, `disclaimer`)

## Local Setup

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

## Docker Setup

Run both services together with Docker Compose:

```bash
docker compose up --build
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:8000/health`

## Notes

- All advisory responses are deterministic and based on clearly labeled **Demo Data** in `backend/advisory.py`.
- Browser speech recognition works best in Chrome or Edge over `localhost` or `https`.
