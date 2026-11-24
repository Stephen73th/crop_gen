import pytest
from fastapi.testclient import TestClient
from app.main import app

from app.services.sequence_analysis import (
    validate_dna_sequence,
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

client = TestClient(app)
# --- validate_dna_sequence ---

def test_validate_normalizes_lowercase():
    assert validate_dna_sequence("atgc") == "ATGC"

def test_validate_strips_whitespace():
    assert validate_dna_sequence("ATG CGT") == "ATGCGT"

def test_validate_raises_on_invalid():
    with pytest.raises(ValueError):
        validate_dna_sequence("ATGX")

def test_validate_raises_on_empty():
    with pytest.raises(ValueError):
        validate_dna_sequence("")

# --- calculate_sequence_statistics ---

def test_statistics_length():
    result = calculate_sequence_statistics("ATGC")
    assert result["length"] == 4

def test_statistics_gc_content():
    result = calculate_sequence_statistics("GGCC")
    assert result["gc_content"] == 100.0

# --- reverse_complement ---

def test_reverse_complement():
    assert reverse_complement("ATGC") == "GCAT"

# --- transcribe_dna ---

def test_transcribe_dna():
    assert transcribe_dna("ATGC") == "AUGC"

# --- translate_dna ---

def test_translate_dna():
    assert translate_dna("ATGCGATAA") == "MR*"

# --- find_orfs ---

def test_find_orfs_finds_one():
    orfs = find_orfs("ATGCGATAA")
    assert len(orfs) == 1
    assert orfs[0]["start"] == 0
    assert orfs[0]["protein"] == "MR*"

def test_find_orfs_sequence_value():
    orfs = find_orfs("ATGCGATAA")
    assert orfs[0]["sequence"] == "ATGCGATAA"

def test_find_orfs_no_orf():
    orfs = find_orfs("CCCCCCCCC")
    assert orfs == []

# --- parse_fasta ---

SAMPLE_FASTA = b">seq1 test sequence\nATGCGATAA\n>seq2 another\nGGCCATGC\n"

def test_parse_fasta_count():
    results = parse_fasta(SAMPLE_FASTA)
    assert len(results) == 2

def test_parse_fasta_ids():
    results = parse_fasta(SAMPLE_FASTA)
    assert results[0]["id"] == "seq1"
    assert results[1]["id"] == "seq2"

def test_parse_fasta_has_orfs():
    results = parse_fasta(SAMPLE_FASTA)
    assert "orfs" in results[0]
    
    
def test_fasta_endpoint_valid_file():
    # Simulate a real .fasta file with two valid sequences as raw bytes
    fasta_content = b">seq1 test\nATGCGATAA\n>seq2 test\nATGAAACGATAA\n"
    
    # Send a multipart form-data POST request — same as uploading via a form or Postman
    # The tuple is (filename, file_bytes, mime_type)
    response = client.post(
        "/api/v1/sequence/analyze/fasta",
        files={"file": ("test.fasta", fasta_content, "text/plain")},
    )
    assert response.status_code == 200
    data = response.json()
    
    # Confirm both sequences were processed
    assert data["total_sequences"] == 2
    
    # Confirm the first sequence ID was correctly parsed from the FASTA header
    assert data["results"][0]["id"] == "seq1"
    
def test_fasta_endpoint_wrong_file_type():
    # A .txt file should be rejected before any processing happens
    response = client.post(
        "/api/v1/sequence/analyze/fasta",
        files={"file": ("test.txt", b"ATGC", "text/plain")},
    )
    assert response.status_code == 400  # expect a Bad Request
    
def test_fasta_endpoint_empty_file():
    # An empty .fasta file contains no sequences — should also be rejected
    response = client.post(
        "/api/v1/sequence/analyze/fasta",
        files={"file": ("empty.fasta", b"", "text/plain")},
    )
    assert response.status_code == 400  # expect a Bad Request
    
    # --- Enhanced ORF finding ---

def test_find_orfs_includes_strand():
    # Every ORF result should now report which strand it came from
    orfs = find_orfs("ATGCGATAA")
    assert "strand" in orfs[0]

def test_find_orfs_includes_frame():
    # Every ORF result should report its reading frame (1, 2, or 3)
    orfs = find_orfs("ATGCGATAA")
    assert orfs[0]["frame"] in {1, 2, 3}

def test_find_orfs_includes_length():
    orfs = find_orfs("ATGCGATAA")
    assert orfs[0]["length"] == 9

def test_find_orfs_forward_strand_label():
    orfs = find_orfs("ATGCGATAA")
    # The ORF in the forward strand should be labelled "+"
    forward_orfs = [o for o in orfs if o["strand"] == "+"]
    assert len(forward_orfs) >= 1

def test_find_orfs_reverse_strand_detected():
    # ATGCGATAA reverse complement is TTATCGCAT
    # Manually craft a sequence where an ORF only exists on the reverse strand
    # TTATCGCATATGCGATAA → reverse comp contains ATGCGATAA → should find ORF on "-"
    orfs = find_orfs("TTATCGCATATGCGATAA")
    reverse_orfs = [o for o in orfs if o["strand"] == "-"]
    assert len(reverse_orfs) >= 1

def test_find_orfs_min_length_filters_short():
    # ATGCGATAA is 9 nucleotides — should be excluded when min_length=30
    orfs = find_orfs("ATGCGATAA", min_length=30)
    assert orfs == []

def test_find_orfs_min_length_allows_long():
    # This ORF is long enough to pass the filter
    long_seq = "ATG" + "CGT" * 10 + "TAA"  # 36 nucleotides
    orfs = find_orfs(long_seq, min_length=30)
    assert len(orfs) >= 1
    
    
# --- Restriction Enzyme Mapping ---

def test_find_restriction_sites_ecori():
    # EcoRI motif is GAATTC. GAATTC is at index 0 (1-based position 1)
    seq = "GAATTC"
    sites = find_restriction_sites(seq)
    ecori = next(s for s in sites if s["enzyme"] == "EcoRI")
    assert ecori["cut_count"] == 1
    assert ecori["cut_positions"] == [1]

def test_find_restriction_sites_multiple_cuts():
    # Two BamHI motifs: GGATCC separated by spacers
    seq = "AAAGGATCCGGGTTTGGATCC"
    sites = find_restriction_sites(seq)
    bamhi = next(s for s in sites if s["enzyme"] == "BamHI")
    assert bamhi["cut_count"] == 2
    assert bamhi["cut_positions"] == [4, 16]

def test_find_restriction_sites_no_cuts():
    # Poly-A has no restriction enzyme recognition sites
    seq = "AAAAAAAAAAAA"
    sites = find_restriction_sites(seq)
    for site in sites:
        assert site["cut_count"] == 0
        assert site["cut_positions"] == []

def test_analyze_endpoint_includes_restriction_sites():
    response = client.post(
        "/api/v1/sequence/analyze",
        json={"sequence": "GAATTCGGATCC"},
    )
    assert response.status_code == 200
    data = response.json()
    assert "restriction_sites" in data
    ecori = next(s for s in data["restriction_sites"] if s["enzyme"] == "EcoRI")
    assert ecori["cut_count"] == 1
    
    
# --- GC Skew Profile ---

def test_calculate_gc_skew_all_g():
    # All G's has max positive skew: (G - 0) / (G + 0) = +1.0
    profile = calculate_gc_skew("GGGGGGGGGG", window_size=10, step=10)
    assert len(profile) == 1
    assert profile[0]["gc_skew"] == 1.0
    assert profile[0]["gc_content"] == 100.0

def test_calculate_gc_skew_all_c():
    # All C's has max negative skew: (0 - C) / (0 + C) = -1.0
    profile = calculate_gc_skew("CCCCCCCCCC", window_size=10, step=10)
    assert len(profile) == 1
    assert profile[0]["gc_skew"] == -1.0
    assert profile[0]["gc_content"] == 100.0

def test_calculate_gc_skew_equal_gc():
    # Equal G and C yields 0.0 skew
    profile = calculate_gc_skew("GCGCGCGCGC", window_size=10, step=10)
    assert len(profile) == 1
    assert profile[0]["gc_skew"] == 0.0

def test_calculate_gc_skew_sliding_steps():
    # 30 bp sequence with window=10, step=10 should generate 3 profile points
    seq = "G" * 10 + "C" * 10 + "A" * 10
    profile = calculate_gc_skew(seq, window_size=10, step=10)
    assert len(profile) == 3
    assert profile[0]["gc_skew"] == 1.0
    assert profile[1]["gc_skew"] == -1.0
    assert profile[2]["gc_skew"] == 0.0  # No G or C

def test_analyze_endpoint_includes_gc_skew():
    response = client.post(
        "/api/v1/sequence/analyze",
        json={"sequence": "ATGCGATAAATGCGATAA"},
    )
    assert response.status_code == 200
    data = response.json()
    assert "gc_skew_profile" in data
    assert len(data["gc_skew_profile"]) >= 1
    

# --- Exporters (FASTA & CSV) ---

def test_generate_orfs_fasta_format():
    seq = "ATG" + "CGT" * 10 + "TAA"  # 36 bp ORF
    orfs = find_orfs(seq, min_length=30)
    fasta_output = generate_orfs_fasta(orfs, seq_id="test_gene")
    assert fasta_output.startswith(">test_gene_ORF_1")
    assert "strand=+" in fasta_output
    assert "MRRRRRRRRRR*" in fasta_output

def test_generate_orfs_fasta_empty():
    assert generate_orfs_fasta([]) == ""

def test_generate_orfs_csv_format():
    seq = "ATG" + "CGT" * 10 + "TAA"
    orfs = find_orfs(seq, min_length=30)
    csv_output = generate_orfs_csv(orfs)
    lines = csv_output.strip().split("\r\n") if "\r\n" in csv_output else csv_output.strip().split("\n")
    # Header + 1 ORF row
    assert len(lines) == 2
    assert "orf_number,strand,frame,start,end" in lines[0]
    assert "MRRRRRRRRRR*" in lines[1]

def test_export_fasta_endpoint():
    seq = "ATG" + "CGT" * 10 + "TAA"
    response = client.post(
        "/api/v1/sequence/export/orfs/fasta?min_length=30",
        json={"sequence": seq},
    )
    assert response.status_code == 200
    assert "text/plain" in response.headers["content-type"]
    assert "attachment; filename=\"cropgen_orfs.fasta\"" in response.headers["content-disposition"]
    assert ">cropgen_seq_ORF_1" in response.text

def test_export_csv_endpoint():
    seq = "ATG" + "CGT" * 10 + "TAA"
    response = client.post(
        "/api/v1/sequence/export/orfs/csv?min_length=30",
        json={"sequence": seq},
    )
    assert response.status_code == 200
    assert "text/csv" in response.headers["content-type"]
    assert "attachment; filename=\"cropgen_orfs.csv\"" in response.headers["content-disposition"]
    assert "orf_number,strand,frame" in response.text