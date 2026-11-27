from typing import Literal

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from advisory import get_advisory

app = FastAPI(
    title="Kisan Voice Saathi API",
    description="Voice-first agricultural advisory backend for Kisan Voice Saathi",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


class AdvisoryRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=500)
    language: Literal["hi", "en"] = "hi"


@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "service": "kisan-voice-saathi-backend",
    }


@app.post("/api/advisory")
def create_advisory(payload: AdvisoryRequest):
    cleaned_question = payload.question.strip()
    if not cleaned_question:
        raise HTTPException(status_code=400, detail="Question cannot be empty.")
    return get_advisory(
        question=cleaned_question,
        language=payload.language,
    )
