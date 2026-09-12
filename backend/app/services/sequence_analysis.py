from collections import Counter

VALID_NUCLEOTIDES = {"A", "T", "G", "C"}


def valid_dna_sequence(sequence: str) -> str:
    """_summary_
    Validate and normalize a DNA sequence.
    """
    
    
    sequence = sequence.upper().replace(" ", "").replace("\n", "")
    
    if not sequence:
        raise ValueError("DNA sequence cannot be empty.")
    
    invalid_nucleotides = set(sequence) - VALID_NUCLEOTIDES
    
    if invalid_nucleotides:
        raise ValueError(
            f"Invalid nucleotide(s): {', '.join(sorted(invalid_nucleotides))} "
        )
        
    return sequence

def calculate_sequence_statistics(sequence: str) -> dict:
    """
    Calculate basic nucleotide statistics
    """
    
    sequence = valid_dna_sequence(sequence)
    
    counts = Counter(sequence)
    
    length = len(sequence)
    
    gc_content = ((counts["G"] + counts["C"]) / length) * 100
    at_content = ((counts["A"] + counts["T"]) / length) * 100
    
    return {
        "length": length,
        "nucleotide_count": dict(counts),
        "gc_content": round(gc_content, 2),
        "at_content": round(at_content, 2)
    }
    
    
def reverse_complement(sequence: str) -> str:
    """
    Return the reverse complement of a DNA sequence.
    """
    
    sequence = valid_dna_sequence(sequence)
    
    complement = {
        "A": "T",
        "T": "A",
        "G": "C",
        "C": "G",
    }
    
    return "".join(
        complement[nucleotide]
        for nucleotide in reversed(sequence)
    )
    
def transcribe_dna(sequence: str) -> str:
    """
    Transcribe DNA to RNA.
    """
    
    sequence = valid_dna_sequence(sequence)
    
    return sequence.replace("T", "U")