"use client";

import React, { useMemo, useState } from 'react';
import { Check, Code2, Copy, ExternalLink, RefreshCw, Settings2, Share2, X } from 'lucide-react';

interface RateApiModalProps {
  isOpen: boolean;
  onClose: () => void;
  rate: number | null;
  bid: number | null;
  ask: number | null;
}

export default function RateApiModal({ isOpen, onClose, rate, bid, ask }: RateApiModalProps) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle');
  const [testState, setTestState] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [testMessage, setTestMessage] = useState('');
  const [apiData, setApiData] = useState<Record<string, unknown> | null>(null);

  const endpoint = typeof window === 'undefined' ? '/api/rate' : `${window.location.origin}/api/rate`;
  const preview = useMemo(() => apiData ?? {
    rate,
    bid,
    ask,
    timestamp: rate ? 'Updated from Wing Bank' : null,
    source: rate ? 'live' : 'connecting',
  }, [apiData, rate, bid, ask]);

  if (!isOpen) return null;

  const copyEndpoint = async () => {
    try {
      await navigator.clipboard.writeText(endpoint);
      setCopyState('copied');
      window.setTimeout(() => setCopyState('idle'), 1800);
    } catch {
      setCopyState('error');
    }
  };

  const shareEndpoint = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'WingRate live USD/KHR API', text: 'Live USD/KHR exchange rates detected from Wing Bank:', url: endpoint });
      } catch (error) {
        if (error instanceof Error && error.name !== 'AbortError') setCopyState('error');
      }
      return;
    }
    await copyEndpoint();
  };

  const testApi = async () => {
    setTestState('loading');
    setTestMessage('');
    try {
      const response = await fetch('/api/rate?refresh=1', { cache: 'no-store' });
      const data = await response.json();
      setApiData(data);
      if (!response.ok) throw new Error(data.error || `Request failed (HTTP ${response.status})`);
      setTestState(data.source === 'live' ? 'success' : 'error');
      setTestMessage(data.source === 'live'
        ? 'Connected — this quote was detected from Wing Bank just now.'
        : 'The API responded, but Wing Bank is unavailable; the returned rate is stored data.');
    } catch (error) {
      setTestState('error');
      setTestMessage(error instanceof Error ? error.message : 'Could not reach the rate API.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center safe-overlay bg-black/70 backdrop-blur-md animate-in fade-in duration-200"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
      onKeyDown={(event) => { if (event.key === 'Escape') onClose(); }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="rate-api-title"
        className="relative w-full max-w-lg rounded-3xl p-6 bg-slate-900 border border-white/10 shadow-2xl text-slate-100 safe-panel overflow-y-auto"
      >
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-indigo-500/20 text-indigo-400 ring-1 ring-indigo-500/30">
              <Settings2 className="h-5 w-5" />
            </div>
            <div>
              <h2 id="rate-api-title" className="text-lg font-bold text-white">Rate API & sharing</h2>
              <p className="text-xs text-slate-400">Share the live price feed detected from Wing Bank</p>
            </div>
          </div>
          <button onClick={onClose} aria-label="Close API settings" className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-white/10 transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="py-5 space-y-5">
          <div>
            <label htmlFor="rate-api-url" className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Public endpoint</label>
            <div className="flex gap-2">
              <input id="rate-api-url" readOnly value={endpoint} onFocus={(event) => event.currentTarget.select()} className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/30 px-3 py-3 text-sm text-slate-200 outline-none" />
              <button onClick={copyEndpoint} className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-indigo-500 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-400 transition-colors" aria-label="Copy API endpoint">
                {copyState === 'copied' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>{copyState === 'copied' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            {copyState === 'error' && <p className="mt-2 text-xs text-rose-300">Could not copy automatically. Select and copy the URL above.</p>}
          </div>

          <div className="flex flex-wrap gap-2">
            <button onClick={shareEndpoint} className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-white/10 transition-colors">
              <Share2 className="h-4 w-4" /> Share API
            </button>
            <a href={endpoint} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-white/10 transition-colors">
              <ExternalLink className="h-4 w-4" /> Open endpoint
            </a>
            <button onClick={testApi} disabled={testState === 'loading'} className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-400/20 bg-indigo-500/10 px-4 py-2.5 text-sm font-semibold text-indigo-200 hover:bg-indigo-500/20 disabled:opacity-60 transition-colors">
              <RefreshCw className={`h-4 w-4 ${testState === 'loading' ? 'animate-spin' : ''}`} /> Test live price
            </button>
          </div>

          {testMessage && <p role="status" aria-live="polite" className={`rounded-xl border px-3 py-2.5 text-xs ${testState === 'success' ? 'border-emerald-400/20 bg-emerald-400/5 text-emerald-300' : 'border-amber-400/20 bg-amber-400/5 text-amber-200'}`}>{testMessage}</p>}

          <div className="overflow-hidden rounded-2xl border border-white/10 bg-black/30">
            <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3 text-xs font-semibold text-slate-300">
              <Code2 className="h-4 w-4 text-indigo-400" /> Example JSON response
            </div>
            <pre className="overflow-x-auto p-4 text-xs leading-relaxed text-indigo-100" aria-label="Example API response">{JSON.stringify(preview, null, 2)}</pre>
          </div>
          <p className="text-xs leading-relaxed text-slate-400">
            This endpoint is public, requires no API key, and supports cross-origin GET requests. It returns Wing Bank bid and ask in KHR per USD, plus a timestamp and source. A stored quote may be returned temporarily if Wing Bank cannot be reached.
          </p>
        </div>
      </section>
    </div>
  );
}
