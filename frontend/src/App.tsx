import React, { useState, useEffect } from 'react';
import {
  Dna,
  Upload,
  BarChart3,
  FileText,
  Copy,
  Check,
  AlertCircle,
  Sprout,
  Activity,
  Layers,
  Sparkles,
  ArrowRightLeft,
  Scissors,
  Download,
  TrendingUp,
} from 'lucide-react';
import type { SequenceResponse, FASTAResponse } from './types';

const API_BASE = 'http://127.0.0.1:8000';

const PRESETS = [
  {
    name: 'Rice (OsMADS50 flowering gene fragment)',
    seq: 'ATGGGCCGTGGCAAGATCGAGATCAAGCGCATCGAGAACACCACCAACCGCCAGGTCACCTTCGCCAAACGCCGCAACGGCCTCCTCAAGAAGGCCTACGAGCTCTCCGTCCTCTGCGACGCCGAGGTCGCCCTCATCGTCTTCTCCAGCCGCGGCCGCCTCTACGAGTACTCCAACAACAGCGTGAAGGGCACCATCGAGCGC',
  },
  {
    name: 'Arabidopsis FT gene coding region',
    seq: 'ATGTCTATAAATATAAGAGACCCTCTTATAGTAAGCAGAGTTGTTGGAGACGTTCTTGATCCGTTTAATAGATCAATCACTCTAAAGGTTACTTATGGCCAAAGAGAGGTGACTAATGGCTTGGATCTAAGGCCTTCTCAGGTTCAAAACAAGCCAAGAGTTGAGATTGGTGGAGAAGACCTCAGGAACTTCTATACTTTG',
  },
  {
    name: 'Maize Drought-Tolerant ORF Model',
    seq: 'ATGCGCCGCGTCCTCGCCGCCGCCCTCCTCCTCCTCGCGGCGTGCGCGGCGCAGGCGGACCCGTACGTCTTCCTCAGCTGGAACCAGTACGACTACGCCGCCGTGGCCAACGCCACCTACCCGCGCCCGCCGGCGGCGTGGCGGCGCTAG',
  },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<'single' | 'fasta'>('single');
  const [sequenceInput, setSequenceInput] = useState('');
  const [minLength, setMinLength] = useState<number>(30);
  const [loading, setLoading] = useState(false);
  const [apiOnline, setApiOnline] = useState<boolean | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [hoveredSkewPoint, setHoveredSkewPoint] = useState<{ position: number; gc_skew: number; gc_content: number } | null>(null);

  // Results
  const [singleResult, setSingleResult] = useState<SequenceResponse | null>(null);
  const [fastaResult, setFastaResult] = useState<FASTAResponse | null>(null);
  const [selectedFastaIndex, setSelectedFastaIndex] = useState<number>(0);

  // FASTA file state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // Check backend health
  useEffect(() => {
    const checkHealth = async () => {
      try {
        const res = await fetch(`${API_BASE}/`);
        if (res.ok) {
          setApiOnline(true);
        } else {
          setApiOnline(false);
        }
      } catch {
        setApiOnline(false);
      }
    };
    checkHealth();
    const interval = setInterval(checkHealth, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleExport = async (format: 'fasta' | 'csv') => {
    const seq = activeTab === 'single' ? sequenceInput.trim() : '';

    if (!seq) {
      alert('Please enter or select a sequence to export.');
      return;
    }

    try {
      const endpoint = format === 'fasta' ? 'export/orfs/fasta' : 'export/orfs/csv';
      const res = await fetch(`${API_BASE}/api/v1/sequence/${endpoint}?min_length=${minLength}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sequence: seq }),
      });

      if (!res.ok) throw new Error('Export request failed');

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cropgen_orfs.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      alert('Failed to download export file. Make sure the sequence is analyzed first.');
    }
  };

  const handleAnalyzeSingle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sequenceInput.trim()) {
      setErrorMessage('Please enter a DNA sequence');
      return;
    }

    setLoading(true);
    setErrorMessage(null);
    setSingleResult(null);

    try {
      const res = await fetch(`${API_BASE}/api/v1/sequence/analyze?min_length=${minLength}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sequence: sequenceInput }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Failed to analyze sequence');
      }
      setSingleResult(data);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('An unexpected error occurred');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyzeFasta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setErrorMessage('Please select a .fasta or .fa file to upload');
      return;
    }

    setLoading(true);
    setErrorMessage(null);
    setFastaResult(null);

    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
      const res = await fetch(`${API_BASE}/api/v1/sequence/analyze/fasta?min_length=${minLength}`, {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Failed to analyze FASTA file');
      }
      setFastaResult(data);
      setSelectedFastaIndex(0);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('An unexpected error occurred');
      }
    } finally {
      setLoading(false);
    }
  };

  const currentResult: SequenceResponse | null =
    activeTab === 'single'
      ? singleResult
      : fastaResult && fastaResult.results[selectedFastaIndex]
      ? fastaResult.results[selectedFastaIndex]
      : null;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans pb-16">
      {/* Top Navbar */}
      <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <Sprout className="h-6 w-6 text-slate-950 stroke-[2.5]" />
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 bg-clip-text text-transparent">
                CropGen
              </span>
              <span className="ml-2 px-2 py-0.5 text-xs rounded-full bg-emerald-950/80 text-emerald-400 border border-emerald-800/60 font-mono">
                v0.1.0
              </span>
              <p className="text-xs text-slate-400 hidden sm:block">
                Plant Genomic Analysis & Bioinformatics Suite
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3 text-xs">
            <div className="flex items-center space-x-2 px-3 py-1.5 rounded-full bg-slate-800/80 border border-slate-700">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  apiOnline === true
                    ? 'bg-emerald-400 animate-pulse'
                    : apiOnline === false
                    ? 'bg-rose-500'
                    : 'bg-amber-400'
                }`}
              />
              <span className="text-slate-300 font-medium">
                {apiOnline === true
                  ? 'FastAPI Online'
                  : apiOnline === false
                  ? 'FastAPI Offline (Port 8000)'
                  : 'Connecting...'}
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        {/* Navigation Tabs */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex p-1 bg-slate-900 rounded-xl border border-slate-800 w-full sm:w-auto">
            <button
              onClick={() => setActiveTab('single')}
              className={`flex-1 sm:flex-none flex items-center justify-center space-x-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'single'
                  ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Dna className="h-4 w-4" />
              <span>Single DNA Sequence</span>
            </button>
            <button
              onClick={() => setActiveTab('fasta')}
              className={`flex-1 sm:flex-none flex items-center justify-center space-x-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'fasta'
                  ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Upload className="h-4 w-4" />
              <span>FASTA Batch Upload</span>
            </button>
          </div>

          <div className="flex items-center space-x-3 w-full sm:w-auto justify-end">
            <label className="text-xs text-slate-400 flex items-center space-x-2 bg-slate-900 px-3 py-2 rounded-lg border border-slate-800">
              <span className="font-medium text-slate-300">Min ORF Length:</span>
              <input
                type="number"
                min="0"
                step="3"
                value={minLength}
                onChange={(e) => setMinLength(Math.max(0, parseInt(e.target.value) || 0))}
                className="w-16 bg-slate-800 border border-slate-700 rounded px-2 py-0.5 text-center text-emerald-400 font-mono text-xs focus:outline-none focus:border-emerald-500"
              />
              <span className="text-slate-500">nt</span>
            </label>
          </div>
        </div>

        {/* Input Forms */}
        <div className="bg-slate-900/70 border border-slate-800/80 rounded-2xl p-6 shadow-xl backdrop-blur">
          {activeTab === 'single' ? (
            <form onSubmit={handleAnalyzeSingle} className="space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                <label className="text-sm font-semibold text-slate-200 flex items-center space-x-2">
                  <Sparkles className="h-4 w-4 text-emerald-400" />
                  <span>Enter DNA Nucleotide Sequence</span>
                </label>
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="text-slate-400 self-center">Load Sample:</span>
                  {PRESETS.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSequenceInput(preset.seq)}
                      className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-emerald-300 border border-slate-700/80 transition-colors"
                    >
                      {preset.name.split(' ')[0]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative">
                <textarea
                  rows={4}
                  value={sequenceInput}
                  onChange={(e) => setSequenceInput(e.target.value.toUpperCase())}
                  placeholder="Paste nucleotide sequence (e.g. ATGCGATAA...)... Whitespace and newlines will be cleaned automatically."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 font-mono text-sm text-emerald-300 placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all uppercase tracking-wider"
                />
                {sequenceInput && (
                  <button
                    type="button"
                    onClick={() => setSequenceInput('')}
                    className="absolute top-3 right-3 text-xs bg-slate-800 hover:bg-slate-700 text-slate-400 px-2 py-1 rounded transition"
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between">
                <div className="text-xs text-slate-400 font-mono">
                  Length: <span className="text-emerald-400">{sequenceInput.replace(/[^A-Za-z]/g, '').length}</span> bp
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-slate-950 font-bold text-sm shadow-lg shadow-emerald-500/20 disabled:opacity-50 transition-all flex items-center space-x-2"
                >
                  {loading ? (
                    <>
                      <Activity className="h-4 w-4 animate-spin" />
                      <span>Analyzing...</span>
                    </>
                  ) : (
                    <>
                      <Layers className="h-4 w-4" />
                      <span>Run Genomic Analysis</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleAnalyzeFasta} className="space-y-4">
              <label className="text-sm font-semibold text-slate-200 flex items-center space-x-2">
                <FileText className="h-4 w-4 text-emerald-400" />
                <span>Upload FASTA File (.fasta, .fa)</span>
              </label>

              <div className="border-2 border-dashed border-slate-700 hover:border-emerald-500 rounded-2xl p-8 text-center transition bg-slate-950/40 cursor-pointer relative">
                <input
                  type="file"
                  accept=".fasta,.fa"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      setSelectedFile(e.target.files[0]);
                    }
                  }}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
                <div className="flex flex-col items-center space-y-3">
                  <div className="h-12 w-12 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                    <Upload className="h-6 w-6" />
                  </div>
                  {selectedFile ? (
                    <div>
                      <p className="text-sm font-semibold text-emerald-400 font-mono">{selectedFile.name}</p>
                      <p className="text-xs text-slate-400">
                        {(selectedFile.size / 1024).toFixed(1)} KB • Click or drop another to replace
                      </p>
                    </div>
                  ) : (
                    <div>
                      <p className="text-sm font-medium text-slate-200">
                        Drag & drop your FASTA file here, or browse
                      </p>
                      <p className="text-xs text-slate-500 mt-1">Supports multi-sequence plant genomics FASTA records</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={loading || !selectedFile}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-slate-950 font-bold text-sm shadow-lg shadow-emerald-500/20 disabled:opacity-50 transition-all flex items-center space-x-2"
                >
                  {loading ? (
                    <>
                      <Activity className="h-4 w-4 animate-spin" />
                      <span>Parsing & Analyzing...</span>
                    </>
                  ) : (
                    <>
                      <Layers className="h-4 w-4" />
                      <span>Analyze FASTA Batch</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {errorMessage && (
            <div className="mt-4 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm flex items-start space-x-3">
              <AlertCircle className="h-5 w-5 text-rose-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Analysis Error</p>
                <p className="text-xs text-rose-300/90 mt-0.5">{errorMessage}</p>
              </div>
            </div>
          )}
        </div>

        {/* FASTA Sequence Selector (if batch results available) */}
        {activeTab === 'fasta' && fastaResult && fastaResult.results.length > 0 && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-400 px-2">
              <span className="font-semibold text-slate-300">
                Batch Overview: {fastaResult.total_sequences} sequences parsed
              </span>
              <span>Click a record to view details</span>
            </div>
            <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto p-1">
              {fastaResult.results.map((rec, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedFastaIndex(idx)}
                  className={`px-3 py-2 rounded-xl text-xs font-mono text-left transition border ${
                    selectedFastaIndex === idx
                      ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                      : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="font-bold">{rec.id}</div>
                  <div className="text-[10px] text-slate-400 truncate max-w-[200px]">{rec.description}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Results Section */}
        {currentResult && (
          <div className="space-y-6">
            {/* Header info for FASTA record if applicable */}
            {activeTab === 'fasta' && fastaResult && fastaResult.results[selectedFastaIndex] && (
              <div className="p-4 rounded-xl bg-slate-900 border border-emerald-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-emerald-400 font-mono">
                    {fastaResult.results[selectedFastaIndex].id}
                  </h3>
                  <p className="text-xs text-slate-400">{fastaResult.results[selectedFastaIndex].description}</p>
                </div>
                <div className="text-xs font-mono text-slate-400">
                  Record {selectedFastaIndex + 1} of {fastaResult.total_sequences}
                </div>
              </div>
            )}

            {/* Quick Metrics Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
                <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Sequence Length</span>
                <div className="mt-2 text-2xl font-bold font-mono text-slate-100">
                  {currentResult.statistics.length.toLocaleString()}
                  <span className="text-xs text-slate-400 font-normal ml-1">bp</span>
                </div>
              </div>

              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">GC Content</span>
                  <span className="text-xs font-mono text-emerald-400 font-bold">
                    {currentResult.statistics.gc_content}%
                  </span>
                </div>
                <div className="mt-3 w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-teal-400 to-emerald-500 h-2 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, currentResult.statistics.gc_content)}%` }}
                  />
                </div>
              </div>

              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">AT Content</span>
                  <span className="text-xs font-mono text-cyan-400 font-bold">
                    {currentResult.statistics.at_content}%
                  </span>
                </div>
                <div className="mt-3 w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-cyan-400 to-blue-500 h-2 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, currentResult.statistics.at_content)}%` }}
                  />
                </div>
              </div>

              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
                <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">ORFs Identified</span>
                <div className="mt-2 text-2xl font-bold font-mono text-emerald-400">
                  {currentResult.orfs.length}
                  <span className="text-xs text-slate-400 font-normal ml-1">regions</span>
                </div>
              </div>
            </div>

            {/* Nucleotide Breakdown */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center space-x-2">
                <BarChart3 className="h-4 w-4 text-emerald-400" />
                <span>Nucleotide Base Composition</span>
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {['A', 'T', 'G', 'C'].map((base) => {
                  const count = currentResult.statistics.nucleotide_count[base] || 0;
                  const pct = ((count / currentResult.statistics.length) * 100).toFixed(1);
                  const colorMap: Record<string, string> = {
                    A: 'text-amber-400 bg-amber-400/10 border-amber-400/20',
                    T: 'text-rose-400 bg-rose-400/10 border-rose-400/20',
                    G: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
                    C: 'text-cyan-400 bg-cyan-400/10 border-cyan-400/20',
                  };
                  return (
                    <div
                      key={base}
                      className={`p-3 rounded-xl border ${colorMap[base]} flex items-center justify-between font-mono`}
                    >
                      <div className="flex items-center space-x-2">
                        <span className="text-lg font-black">{base}</span>
                        <span className="text-xs opacity-75">{count.toLocaleString()}</span>
                      </div>
                      <span className="text-xs font-bold">{pct}%</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Interactive GC Skew Curve Profile */}
            {currentResult.gc_skew_profile && currentResult.gc_skew_profile.length > 0 && (
              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center space-x-2">
                      <TrendingUp className="h-4 w-4 text-emerald-400" />
                      <span>GC Skew Profile (Sliding Window Analysis)</span>
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Formula: (G - C) / (G + C). Identifies strand asymmetry and replication origins (oriC).
                    </p>
                  </div>
                  {hoveredSkewPoint ? (
                    <div className="text-xs font-mono bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-800 flex items-center space-x-3 text-slate-300">
                      <span>Pos: <strong className="text-emerald-400">{hoveredSkewPoint.position} bp</strong></span>
                      <span>Skew: <strong className={hoveredSkewPoint.gc_skew >= 0 ? 'text-emerald-400' : 'text-rose-400'}>{hoveredSkewPoint.gc_skew.toFixed(3)}</strong></span>
                      <span>GC: <strong className="text-teal-400">{hoveredSkewPoint.gc_content}%</strong></span>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-500 font-mono">Hover points for coordinates</span>
                  )}
                </div>

                <div className="h-48 bg-slate-950 rounded-xl p-4 border border-slate-800 relative flex flex-col justify-between">
                  {/* Axis labels */}
                  <div className="absolute left-2 top-2 text-[10px] text-slate-500 font-mono">+1.0 (G &gt; C)</div>
                  <div className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-slate-600 font-mono">0.0 (Neutral)</div>
                  <div className="absolute left-2 bottom-2 text-[10px] text-slate-500 font-mono">-1.0 (C &gt; G)</div>

                  <svg className="w-full h-full overflow-visible" preserveAspectRatio="none" viewBox="0 0 1000 160">
                    {/* Zero-line */}
                    <line x1="0" y1="80" x2="1000" y2="80" stroke="#334155" strokeDasharray="4 4" strokeWidth="1.5" />

                    {/* Skew Area & Line */}
                    {(() => {
                      const points = currentResult.gc_skew_profile;
                      const maxPos = currentResult.statistics.length || 1;
                      const coords = points.map((p) => {
                        const x = Math.min(1000, Math.max(0, (p.position / maxPos) * 1000));
                        // Skew ranges -1 to +1 -> map to y: 160 (skew -1) to 0 (skew +1)
                        const y = 80 - p.gc_skew * 70;
                        return { x, y, p };
                      });

                      const pointsStr = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');

                      return (
                        <>
                          <polyline fill="none" stroke="#10b981" strokeWidth="2.5" points={pointsStr} />
                          {coords.map((c, i) => (
                            <circle
                              key={i}
                              cx={c.x}
                              cy={c.y}
                              r="4"
                              className="fill-emerald-400 hover:fill-teal-200 cursor-pointer transition"
                              onMouseEnter={() => setHoveredSkewPoint(c.p)}
                              onMouseLeave={() => setHoveredSkewPoint(null)}
                            />
                          ))}
                        </>
                      );
                    })()}
                  </svg>
                </div>
              </div>
            )}

            {/* Visual ORF Strand Track Map */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center space-x-2">
                  <ArrowRightLeft className="h-4 w-4 text-emerald-400" />
                  <span>6-Frame ORF Strand Map</span>
                </h3>
                <span className="text-xs text-slate-400 font-mono">0 .. {currentResult.statistics.length} bp</span>
              </div>

              {/* Forward (+) Strand Track */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                  <span className="text-emerald-400 font-bold">+ Forward Strand (5' → 3')</span>
                  <span>{currentResult.orfs.filter((o) => o.strand === '+').length} ORFs</span>
                </div>
                <div className="h-7 bg-slate-950 rounded-lg relative overflow-hidden border border-slate-800">
                  {currentResult.orfs
                    .filter((o) => o.strand === '+')
                    .map((orf, i) => {
                      const leftPct = (orf.start / currentResult.statistics.length) * 100;
                      const widthPct = Math.max(0.8, (orf.length / currentResult.statistics.length) * 100);
                      return (
                        <div
                          key={i}
                          title={`Forward Frame ${orf.frame} [${orf.start}..${orf.end} bp] Length: ${orf.length} nt`}
                          className="absolute top-1 bottom-1 bg-emerald-500/80 hover:bg-emerald-400 rounded transition cursor-pointer shadow"
                          style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                        />
                      );
                    })}
                </div>
              </div>

              {/* Reverse (-) Strand Track */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                  <span className="text-purple-400 font-bold">- Reverse Complement Strand (3' → 5')</span>
                  <span>{currentResult.orfs.filter((o) => o.strand === '-').length} ORFs</span>
                </div>
                <div className="h-7 bg-slate-950 rounded-lg relative overflow-hidden border border-slate-800">
                  {currentResult.orfs
                    .filter((o) => o.strand === '-')
                    .map((orf, i) => {
                      const leftPct = (orf.start / currentResult.statistics.length) * 100;
                      const widthPct = Math.max(0.8, (orf.length / currentResult.statistics.length) * 100);
                      return (
                        <div
                          key={i}
                          title={`Reverse Frame ${orf.frame} [${orf.start}..${orf.end} bp] Length: ${orf.length} nt`}
                          className="absolute top-1 bottom-1 bg-purple-500/80 hover:bg-purple-400 rounded transition cursor-pointer shadow"
                          style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                        />
                      );
                    })}
                </div>
              </div>
            </div>

            {/* ORF Detailed Table & Exporters */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center space-x-2">
                  <Layers className="h-4 w-4 text-emerald-400" />
                  <span>Detected Open Reading Frames (ORFs)</span>
                </h3>

                {/* 1-Click Export Buttons */}
                {currentResult.orfs.length > 0 && activeTab === 'single' && (
                  <div className="flex items-center space-x-2 text-xs">
                    <button
                      onClick={() => handleExport('fasta')}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-slate-700/80 transition flex items-center space-x-1.5 font-medium"
                      title="Download discovered ORFs as a Protein FASTA file"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Export FASTA (.fasta)</span>
                    </button>
                    <button
                      onClick={() => handleExport('csv')}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-teal-300 border border-slate-700/80 transition flex items-center space-x-1.5 font-medium"
                      title="Download ORF spreadsheet for Excel/R"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Export CSV (.csv)</span>
                    </button>
                  </div>
                )}
              </div>

              {currentResult.orfs.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">
                  No open reading frames met the minimum length threshold of {minLength} nucleotides.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className="bg-slate-950/80 text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="py-2.5 px-3">#</th>
                        <th className="py-2.5 px-3">Strand</th>
                        <th className="py-2.5 px-3">Frame</th>
                        <th className="py-2.5 px-3">Coordinates (Start..End)</th>
                        <th className="py-2.5 px-3">Length</th>
                        <th className="py-2.5 px-3">Protein Sequence</th>
                        <th className="py-2.5 px-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {currentResult.orfs.map((orf, i) => (
                        <tr key={i} className="hover:bg-slate-800/40 transition">
                          <td className="py-2.5 px-3 text-slate-500">{i + 1}</td>
                          <td className="py-2.5 px-3">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                orf.strand === '+'
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                  : 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                              }`}
                            >
                              {orf.strand} Strand
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-slate-300">Frame {orf.frame}</td>
                          <td className="py-2.5 px-3 text-slate-200">
                            {orf.start} .. {orf.end}
                          </td>
                          <td className="py-2.5 px-3 text-emerald-400 font-bold">
                            {orf.length} nt{' '}
                            <span className="text-[10px] text-slate-500 font-normal">
                              ({Math.floor(orf.length / 3)} aa)
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-slate-300 max-w-xs truncate" title={orf.protein}>
                            {orf.protein}
                          </td>
                          <td className="py-2.5 px-3 text-right space-x-2">
                            <button
                              onClick={() => handleCopy(orf.protein, `protein-${i}`)}
                              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition inline-flex items-center space-x-1"
                              title="Copy Protein"
                            >
                              {copiedKey === `protein-${i}` ? (
                                <Check className="h-3 w-3 text-emerald-400" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              )}
                              <span>Protein</span>
                            </button>
                            <button
                              onClick={() => handleCopy(orf.sequence, `dna-${i}`)}
                              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition inline-flex items-center space-x-1"
                              title="Copy ORF DNA"
                            >
                              {copiedKey === `dna-${i}` ? (
                                <Check className="h-3 w-3 text-emerald-400" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              )}
                              <span>DNA</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Restriction Enzyme Mapping (Cloning Toolkit) */}
            {currentResult.restriction_sites && currentResult.restriction_sites.length > 0 && (
              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center space-x-2">
                    <Scissors className="h-4 w-4 text-emerald-400" />
                    <span>Restriction Enzyme Mapping & Vector Cloning Sites</span>
                  </h3>
                  <div className="flex items-center space-x-3 text-[11px] font-mono text-slate-400">
                    <span className="flex items-center space-x-1">
                      <span className="h-2 w-2 rounded-full bg-emerald-400 inline-block" />
                      <span>Unique (1 cut)</span>
                    </span>
                    <span className="flex items-center space-x-1">
                      <span className="h-2 w-2 rounded-full bg-slate-500 inline-block" />
                      <span>Non-cutter (0 cuts)</span>
                    </span>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className="bg-slate-950/80 text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="py-2.5 px-3">Enzyme</th>
                        <th className="py-2.5 px-3">Recognition Site</th>
                        <th className="py-2.5 px-3">Cuts</th>
                        <th className="py-2.5 px-3">Cloning Category</th>
                        <th className="py-2.5 px-3">Cut Positions (1-based bp)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {currentResult.restriction_sites.map((site, i) => (
                        <tr key={i} className="hover:bg-slate-800/40 transition">
                          <td className="py-2.5 px-3 font-bold text-slate-200">{site.enzyme}</td>
                          <td className="py-2.5 px-3 text-emerald-400 font-semibold">{site.recognition_site}</td>
                          <td className="py-2.5 px-3 font-bold text-slate-100">{site.cut_count}</td>
                          <td className="py-2.5 px-3">
                            {site.cut_count === 1 ? (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                Unique Cutter (Ideal)
                              </span>
                            ) : site.cut_count === 0 ? (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-400 border border-slate-700">
                                Non-Cutter
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                Multi-Cutter ({site.cut_count} sites)
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-slate-400">
                            {site.cut_positions.length > 0 ? site.cut_positions.join(', ') : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Sequence Transformations Card */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center space-x-2">
                <Dna className="h-4 w-4 text-emerald-400" />
                <span>Derived Biomolecular Sequences</span>
              </h3>

              <div className="space-y-3 font-mono text-xs">
                {/* RNA */}
                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-slate-400 font-bold">RNA Transcript (5' → 3')</span>
                    <button
                      onClick={() => handleCopy(currentResult.rna_sequence, 'rna')}
                      className="text-slate-400 hover:text-emerald-400 flex items-center space-x-1 text-[11px]"
                    >
                      {copiedKey === 'rna' ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                      <span>{copiedKey === 'rna' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <div className="text-cyan-300 break-all select-all">{currentResult.rna_sequence}</div>
                </div>

                {/* Reverse Complement */}
                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-slate-400 font-bold">Reverse Complement Strand</span>
                    <button
                      onClick={() => handleCopy(currentResult.reverse_complement, 'rev')}
                      className="text-slate-400 hover:text-emerald-400 flex items-center space-x-1 text-[11px]"
                    >
                      {copiedKey === 'rev' ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                      <span>{copiedKey === 'rev' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <div className="text-emerald-300 break-all select-all">{currentResult.reverse_complement}</div>
                </div>

                {/* Full Protein Translation */}
                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-slate-400 font-bold">Full 5'→3' In-Frame Protein Translation</span>
                    <button
                      onClick={() => handleCopy(currentResult.protein_sequence, 'full-prot')}
                      className="text-slate-400 hover:text-emerald-400 flex items-center space-x-1 text-[11px]"
                    >
                      {copiedKey === 'full-prot' ? (
                        <Check className="h-3 w-3 text-emerald-400" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      <span>{copiedKey === 'full-prot' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <div className="text-amber-300 break-all select-all">{currentResult.protein_sequence}</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
