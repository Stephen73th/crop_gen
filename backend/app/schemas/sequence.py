from pydantic import BaseModel, Field

class SequenceRequest(BaseModel):
    sequence: str = Field(
        ...,
        min_length=1,
        description="DNA nucleotide sequence"
    )