export interface NucleotideStatistics {
  length: number;
  nucleotide_count: {
    A: number;
    T: number;
    G: number;
    C: number;
    [key: string]: number;
  };
  gc_content: number;
  at_content: number;
}

export interface ORFResult {
  start: number;
  end: number;
  strand: '+' | '-';
  frame: 1 | 2 | 3;
  length: number;
  sequence: string;
  protein: string;
}

export interface RestrictionSiteResult {
  enzyme: string;
  recognition_site: string;
  cut_positions: number[];
  cut_count: number;
}

export interface GCSkewPoint {
  position: number;
  gc_skew: number;
  gc_content: number;
}

export interface SequenceResponse {
  statistics: NucleotideStatistics;
  reverse_complement: string;
  rna_sequence: string;
  protein_sequence: string;
  orfs: ORFResult[];
  restriction_sites: RestrictionSiteResult[];
  gc_skew_profile: GCSkewPoint[];
}

export interface FASTASequenceResult {
  id: string;
  description: string;
  statistics: NucleotideStatistics;
  reverse_complement: string;
  rna_sequence: string;
  protein_sequence: string;
  orfs: ORFResult[];
  restriction_sites: RestrictionSiteResult[];
  gc_skew_profile: GCSkewPoint[];
  error?: string;
}

export interface FASTAResponse {
  total_sequences: number;
  results: FASTASequenceResult[];
}
