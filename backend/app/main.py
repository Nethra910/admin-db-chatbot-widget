from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.routes import router
from app.config import ALLOWED_ORIGINS

app = FastAPI(title="Admin DB Chatbot")

# Supports single URL or comma-separated URLs, and removes accidental trailing slashes
origins = [
    origin.strip().rstrip("/")
    for origin in ALLOWED_ORIGINS.split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router)
