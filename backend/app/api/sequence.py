from fastapi import APIRouter, HTTPException

from app.schemas.sequence import SequenceRequest
from app.services.sequence_analysis import (
    calculate_sequence_statistics,
    reverse_complement,
    transcribe_dna,
)
router = APIRouter(
    prefix="/api/v1/sequence",
    tags=["Sequence Analysis"],
)

@router.post("/analyze")
def analyze_sequence(request: SequenceRequest):
    
    try:
        statistics = calculate_sequence_statistics(request.sequence)
        reverse = reverse_complement(request.sequence)
        rna = transcribe_dna(request.sequence)
        
        return {
            "statistics": statistics,
            "reverse_complement": reverse,
            "rna_sequence": rna,
        }
        
    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        )