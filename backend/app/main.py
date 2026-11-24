from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.sequence import router as sequence_router

app = FastAPI(
    title="CropGen API",
    description="Bioinformatics platform for plant genomic analysis",
    version="0.1.0",
)

# Allow frontend requests from Vite dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(sequence_router)

@app.get("/")
def root():
    return {
        "message": "Welcome to CropGen",
        "status": "online",
    }