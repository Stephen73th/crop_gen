from fastapi import FastAPI

from app.api.sequence import router as sequence_router

app = FastAPI(
    title="CropGen API",
    description="Bioinformatics platform for plant genomic analysis",
    version="0.1.0",
)

app.include_router(sequence_router)

@app.get("/")
def root():
    return {
        "message": "Welcome to CropGen",
        "status" : "online",
    }