from fastapi import APIRouter, HTTPException, UploadFile, File, Query, Response

from app.schemas.sequence import SequenceRequest, SequenceResponse, FASTAResponse
from app.services.sequence_analysis import (
    calculate_sequence_statistics,
    reverse_complement,
    transcribe_dna,
    translate_dna,
    find_orfs,
    parse_fasta,
    find_restriction_sites,
    calculate_gc_skew,
    generate_orfs_fasta,
    generate_orfs_csv,
)

router = APIRouter(
    prefix="/api/v1/sequence",
    tags=["Sequence Analysis"],
)


@router.post("/analyze", response_model=SequenceResponse)
def analyze_sequence(
    request: SequenceRequest,
    min_length: int = Query(default=30, ge=0, description="Minimum ORF length in nucleotides"),
    window_size: int = Query(default=30, ge=0, description="Window size for Gc skew"),
    step: int = Query(default=20, ge=1, description="Step size for GC sliding window"),
    ):

    try:
        statistics = calculate_sequence_statistics(request.sequence)
        reverse = reverse_complement(request.sequence)
        rna = transcribe_dna(request.sequence)
        protein = translate_dna(request.sequence)
        orfs = find_orfs(request.sequence, min_length=min_length)
        restriction_sites = find_restriction_sites(request.sequence)
        gc_skew = calculate_gc_skew(request.sequence, window_size=window_size, step=step)

        return {
            "statistics": statistics,
            "reverse_complement": reverse,
            "rna_sequence": rna,
            "protein_sequence": protein,
            "orfs": orfs,
            "restriction_sites": restriction_sites,
            "gc_skew_profile": gc_skew,
        }

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        )


@router.post("/analyze/fasta", response_model=FASTAResponse)
async def analyze_fasta(
    file: UploadFile = File(...),
    min_length: int = Query(default=30, ge=0, description="Minimum ORF length in nucleotides"),
    ):

    # Guard clause — reject anything that isn't a .fasta or .fa file
    if not file.filename.endswith((".fasta", ".fa")):
        raise HTTPException(
            status_code=400,
            detail="Invalid file type. Please upload a .fasta or .fa file.",
        )

    try:
        # Read the raw bytes from the uploaded file
        content = await file.read()

        # Pass the bytes to our service which parses and analyses each sequence
        results = parse_fasta(content, min_length=min_length)

        # If the file was valid FASTA format but contained no sequences, reject it
        if not results:
            raise HTTPException(
                status_code=400,
                detail="No valid sequences found in the uploaded file.",
            )

        # Return the count of sequences and the full analysis results
        return {
            "total_sequences": len(results),
            "results": results,
        }

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        )

@router.post("/export/orfs/fasta")
def export_orfs_fasta(
    request: SequenceRequest,
    min_length: int = Query(default=30, ge=0, description="Minimum ORF length in nucleotides"),
):
    try:
        orfs = find_orfs(request.sequence, min_length=min_length)
        fasta_text = generate_orfs_fasta(orfs)

        return Response(
            content=fasta_text,
            media_type="text/plain",
            headers={"Content-Disposition": 'attachment; filename="cropgen_orfs.fasta"'},
        )
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))


@router.post("/export/orfs/csv")
def export_orfs_csv(
    request: SequenceRequest,
    min_length: int = Query(default=30, ge=0, description="Minimum ORF length in nucleotides"),
):
    try:
        orfs = find_orfs(request.sequence, min_length=min_length)
        csv_text = generate_orfs_csv(orfs)

        return Response(
            content=csv_text,
            media_type="text/csv",
            headers={"Content-Disposition": 'attachment; filename="cropgen_orfs.csv"'},
        )
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))