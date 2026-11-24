from pydantic import BaseModel, Field

class SequenceRequest(BaseModel):
    sequence: str = Field(
        ...,
        min_length=1,
        description="DNA nucleotide sequence"
    )
    
class NucleotideStatistics(BaseModel):
    length: int
    nucleotide_count: dict[str, int]
    gc_content: float
    at_content: float
    
class ORFResult(BaseModel):
    start: int
    end: int
    strand: str
    frame: int
    length: int
    sequence: str
    protein: str
    
class RestrictionSiteResult(BaseModel):
    enzyme: str
    recognition_site: str
    cut_positions: list[int]
    cut_count: int
    
class GCSkewPoint(BaseModel):
    position: int
    gc_skew: float
    gc_content: float
    
class SequenceResponse(BaseModel):
    statistics: NucleotideStatistics
    reverse_complement: str
    rna_sequence: str
    protein_sequence: str
    orfs: list[ORFResult]
    restriction_sites: list[RestrictionSiteResult]
    gc_skew_profile: list[GCSkewPoint]
    
    
class FASTASequenceResult(BaseModel):
    id: str
    description : str
    statistics: NucleotideStatistics
    reverse_complement: str
    rna_sequence: str 
    protein_sequence : str
    orfs: list[ORFResult]
    restriction_sites: list[RestrictionSiteResult] = []
    gc_skew_profile: list[GCSkewPoint] = []
    
class FASTAResponse(BaseModel):
    total_sequences: int
    results: list[FASTASequenceResult]
    
