# CropGen

CropGen is a full-stack bioinformatics tool for analyzing plant DNA sequences. It provides a React-based interface for nucleotide statistics, RNA transcription, reverse complementation, translation, open reading frame detection, GC skew analysis, restriction-site mapping, FASTA batch processing, and ORF exports.

## Features

- Analyze a single DNA sequence
- Upload and analyze one or more FASTA records
- Calculate sequence length and nucleotide composition
- Calculate GC and AT content
- Generate the reverse complement
- Transcribe DNA into RNA
- Translate DNA into protein sequence
- Detect open reading frames across six reading frames
- Filter ORFs by minimum nucleotide length
- Visualize forward and reverse-strand ORFs
- Calculate GC skew with a sliding window
- Search ten common restriction-enzyme recognition sites
- Export detected ORFs as FASTA or CSV
- Copy RNA, reverse-complement, protein, DNA, and ORF sequences
- Load built-in Rice, Arabidopsis, and maize sample sequences
- Monitor backend availability from the frontend

## Tech Stack

### Frontend

- React 19
- TypeScript
- Vite
- Tailwind CSS
- Lucide React
- Native Fetch API

### Backend

- Python
- FastAPI
- Pydantic
- Biopython
- Uvicorn

## Project Structure

```text
crop_gen/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── sequence.py
│   │   ├── schemas/
│   │   │   └── sequence.py
│   │   ├── services/
│   │   │   └── sequence_analysis.py
│   │   └── main.py
│   └── tests/
│       └── test_sequence_analysis.py
├── frontend/
│   ├── public/
│   └── src/
│       ├── assets/
│       ├── App.tsx
│       ├── App.css
│       ├── index.css
│       ├── main.tsx
│       └── types.ts
├── requirements.txt
└── .gitignore