from collections import Counter
from Bio.Seq import Seq
import io
import csv

VALID_NUCLEOTIDES = {"A", "T", "G", "C"}

RESTRICTION_ENZYMES = {
    "EcoRI": "GAATTC",
    "BamHI": "GGATCC",
    "HindIII": "AAGCTT",
    "NotI": "GCGGCCGC",
    "XhoI": "CTCGAG",
    "PstI": "CTGCAG",
    "KpnI": "GGTACC",
    "SmaI": "CCCGGG",
    "XbaI": "TCTAGA",
    "SacI": "GAGCTC",
}


def validate_dna_sequence(sequence: str) -> str:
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
    
    sequence = validate_dna_sequence(sequence)
    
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
    
    sequence = validate_dna_sequence(sequence)
    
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
    
    sequence = validate_dna_sequence(sequence)
    
    return sequence.replace("T", "U")

def translate_dna(sequence: str) -> str:
    """
    Translate a DNA sequence into a protein sequence.
    """
    
    sequence = validate_dna_sequence(sequence)
    
    dna = Seq(sequence)
    
    protein = dna.translate()
    
    return str(protein)

def find_orfs(sequence: str, min_length: int = 0) -> list[dict]:
    """
    Find all Open Reading Frames across all 6 reading frames
    (3 on the forward strand, 3 on the reverse complement strand).
    min_length filters out ORFs shorter than the given nucleotide count.
    """

    # Validate and normalise the sequence
    sequence = validate_dna_sequence(sequence)

    start_codon = "ATG"
    stop_codons = {"TAA", "TAG", "TGA"}
    orfs = []

    # Search both strands — forward (+) and reverse complement (-)
    strands = [
        (sequence, "+"),
        (reverse_complement(sequence), "-"),
    ]

    for strand_seq, strand_label in strands:

        # Scan every position for a start codon
        for start in range(len(strand_seq) - 2):

            if strand_seq[start:start + 3] == start_codon:

                # Step through codons after the start codon
                for position in range(start + 3, len(strand_seq) - 2, 3):

                    codon = strand_seq[position:position + 3]

                    if codon in stop_codons:

                        orf_sequence = strand_seq[start:position + 3]

                        # Skip ORFs shorter than the minimum length threshold
                        if len(orf_sequence) >= min_length:
                            protein_sequence = str(Seq(orf_sequence).translate())

                            orfs.append({
                                "start": start,
                                "end": position + 3,
                                "strand": strand_label,
                                # frame is determined by where the start codon sits
                                "frame": (start % 3) + 1,
                                "length": len(orf_sequence),
                                "sequence": orf_sequence,
                                "protein": protein_sequence,
                            })

                        # Move on after finding the first stop codon
                        break

    return orfs

def parse_fasta(file_content: bytes, min_length: int = 0) -> list[dict]:
    """
    Parse a FASTA file and run full analysis on each sequence.
    """
    results = []
    text = file_content.decode("utf-8")
    
    # Parse FASTA records
    current_header = None
    current_seq_parts = []
    records = []

    for line in text.splitlines():
        line = line.strip()
        if not line:
            continue
        if line.startswith(">"):
            if current_header is not None:
                header_text = current_header[1:].strip()
                seq_id = header_text.split()[0] if header_text else ""
                records.append((seq_id, header_text, "".join(current_seq_parts)))
                current_seq_parts = []
            current_header = line
        else:
            current_seq_parts.append(line)

    if current_header is not None:
        header_text = current_header[1:].strip()
        seq_id = header_text.split()[0] if header_text else ""
        records.append((seq_id, header_text, "".join(current_seq_parts)))

    for record_id, record_desc, sequence in records:
        try:
            results.append({
                "id": record_id,
                "description": record_desc,
                "statistics": calculate_sequence_statistics(sequence),
                "reverse_complement": reverse_complement(sequence),
                "rna_sequence": transcribe_dna(sequence),
                "protein_sequence": translate_dna(sequence),
                "orfs": find_orfs(sequence, min_length=min_length),
                "restriction_sites": find_restriction_sites(sequence),
                "gc_skew_profile": calculate_gc_skew(sequence),
            })
        except ValueError as error:
            results.append({
                "id": record_id,
                "description": record_desc,
                "error": str(error),
            })

    return results

def find_restriction_sites(sequence: str) -> list[dict]:
    """
    Scan a DNA sequence for recognition sites of common restriction enzymes.
    Returns cut positions and frequency for each enzyme.
    """
    sequence = validate_dna_sequence(sequence)
    results = []

    for enzyme, motif in RESTRICTION_ENZYMES.items():
        motif_len = len(motif)
        cut_positions = []

        # Slide through sequence looking for motif matches
        start = 0
        while True:
            pos = sequence.find(motif, start)
            if pos == -1:
                break
            # 1-based indexing for standard biological reporting
            cut_positions.append(pos + 1)
            # Move ahead 1 base to allow finding overlapping motifs
            start = pos + 1

        results.append({
            "enzyme": enzyme,
            "recognition_site": motif,
            "cut_positions": cut_positions,
            "cut_count": len(cut_positions),
        })

    return results


def calculate_gc_skew(
    sequence: str,
    window_size: int = 100,
    step: int = 20,
) -> list[dict]:
    """
    Calculate GC skew and GC content across the sequence using a sliding window.
    Formula: (G - C) / (G + C). Skew ranges from -1.0 to +1.0.
    """
    sequence = validate_dna_sequence(sequence)
    seq_len = len(sequence)

    # If sequence is shorter than window_size, use the whole sequence as one window
    effective_window = min(window_size, seq_len)
    effective_step = max(1, step)

    profile = []

    for start in range(0, seq_len - effective_window + 1, effective_step):
        end = start + effective_window
        window = sequence[start:end]

        g = window.count("G")
        c = window.count("C")

        # Avoid division by zero if a window has no G or C
        skew = (g - c) / (g + c) if (g + c) > 0 else 0.0
        gc_content = ((g + c) / len(window)) * 100

        # Center point coordinate of the window (1-based)
        midpoint = start + (effective_window // 2) + 1

        profile.append({
            "position": midpoint,
            "gc_skew": round(skew, 4),
            "gc_content": round(gc_content, 2),
        })

    return profile


def generate_orfs_fasta(orfs: list[dict], seq_id: str = "cropgen_seq") -> str:
    """
    Format discovered ORFs into standard protein FASTA text.
    """
    fasta_lines = []
    for i, orf in enumerate(orfs, 1):
        header = (
            f">{seq_id}_ORF_{i} strand={orf['strand']} frame={orf['frame']} "
            f"loc={orf['start']}..{orf['end']} len_nt={orf['length']} "
            f"len_aa={len(orf['protein'])}"
        )
        fasta_lines.append(header)
        fasta_lines.append(orf["protein"])

    return "\n".join(fasta_lines) + "\n" if fasta_lines else ""


def generate_orfs_csv(orfs: list[dict]) -> str:
    """
    Format discovered ORFs into CSV text.
    """
    output = io.StringIO()
    writer = csv.writer(output)

    # Header row
    writer.writerow([
        "orf_number",
        "strand",
        "frame",
        "start",
        "end",
        "length_nt",
        "length_aa",
        "protein_sequence",
        "dna_sequence",
    ])

    for i, orf in enumerate(orfs, 1):
        writer.writerow([
            i,
            orf["strand"],
            orf["frame"],
            orf["start"],
            orf["end"],
            orf["length"],
            len(orf["protein"]),
            orf["protein"],
            orf["sequence"],
        ])

    return output.getvalue()