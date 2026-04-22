'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'

const ENDPOINTS = [
  { method: 'POST', path: '/v1/experiments', desc: 'Create new experiment' },
  { method: 'GET', path: '/v1/experiments/{id}', desc: 'Get experiment with full stats' },
  { method: 'GET', path: '/v1/experiments/{id}/decision', desc: 'Real-time ML decision' },
  { method: 'POST', path: '/v1/events', desc: 'Record conversion event (batch supported)' },
  { method: 'GET', path: '/v1/experiments/{id}/sample-size', desc: 'Required sample size' },
  { method: 'POST', path: '/v1/ml/predict', desc: 'Run Bayesian inference on custom data' },
  { method: 'GET', path: '/v1/analytics/overview', desc: 'Platform analytics overview' },
  { method: 'GET', path: '/v1/ml/drift', desc: 'Model drift status' },
  { method: 'DELETE', path: '/v1/experiments/{id}', desc: 'Delete experiment' },
]

const METHOD_STYLES: Record<string, string> = {
  GET: 'bg-blue-500/10 text-brand-blue',
  POST: 'bg-green-500/10 text-brand-green',
  DELETE: 'bg-red-500/10 text-brand-red',
  PATCH: 'bg-amber-500/10 text-brand-amber',
}

const CODE: Record<string, string> = {
  python: `import requests

API_KEY = "sk-abt-prod-xxxx"
BASE_URL = "https://api.abintel.io/v1"
HEADERS = {"Authorization": f"Bearer {API_KEY}"}

# Record a conversion event
resp = requests.post(f"{BASE_URL}/events", json={
    "experiment_id": "exp_001",
    "variant": "B",
    "converted": True,
    "user_id": "usr_abc123"
}, headers=HEADERS)

# Get ML decision
decision = requests.get(
    f"{BASE_URL}/experiments/exp_001/decision",
    headers=HEADERS
).json()

print(decision["decision"])         # "scale_variant_b"
print(decision["prob_b_wins"])      # 0.88
print(decision["roi_annual_estimate"])  # 485000.0`,

  javascript: `import ABIntel from '@abintel/sdk';

const client = new ABIntel({ apiKey: 'sk-abt-prod-xxxx' });

// Record event
await client.experiments.recordEvent('exp_001', {
  variant: 'B',
  converted: true,
  userId: 'usr_abc123',
});

// Get ML decision
const decision = await client.experiments.getDecision('exp_001');
console.log(decision.decision);       // "scale_variant_b"
console.log(decision.probBWins);      // 0.88
console.log(decision.roiAnnualEstimate); // 485000

// Batch events (high throughput)
await client.experiments.batchEvents('exp_001', [
  { variant: 'A', converted: false },
  { variant: 'B', converted: true },
  { variant: 'B', converted: false },
]);`,

  curl: `# Record a conversion event
curl -X POST https://api.abintel.io/v1/events \\
  -H "Authorization: Bearer sk-abt-prod-xxxx" \\
  -H "Content-Type: application/json" \\
  -d '{
    "experiment_id": "exp_001",
    "variant": "B",
    "converted": true,
    "user_id": "usr_abc123"
  }'

# Get ML decision
curl https://api.abintel.io/v1/experiments/exp_001/decision \\
  -H "Authorization: Bearer sk-abt-prod-xxxx"

# Run custom Bayesian prediction
curl -X POST https://api.abintel.io/v1/ml/predict \\
  -H "Authorization: Bearer sk-abt-prod-xxxx" \\
  -H "Content-Type: application/json" \\
  -d '{"conversions_a":645,"visitors_a":12430,"conversions_b":802,"visitors_b":12401}'`,
}

const KEYS = [
  { id: 'key1', label: 'Production', type: 'prod', masked: 'sk-abt-prod-a1b2c3d4••••••••', req: 8420, color: 'text-brand-green border-green-500/20' },
  { id: 'key2', label: 'Development', type: 'dev', masked: 'sk-abt-dev-x9y8z7w6••••••••', req: 127, color: 'text-brand-amber border-amber-500/20' },
]

export default function APIPage() {
  const [lang, setLang] = useState('python')

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <h1 className="font-display text-xl font-bold text-text">Public API</h1>
        <p className="text-xs text-text-3 mt-1">Integrate ABIntel into your applications via REST API or official SDKs</p>
      </div>

      <div className="grid grid-cols-3 gap-5">
        {/* API Keys */}
        <div className="card p-5 col-span-1">
          <h2 className="font-display font-semibold text-sm text-text mb-4">API Keys</h2>
          <div className="space-y-2 mb-4">
            {KEYS.map(k => (
              <div key={k.id} className={`border rounded-xl p-3.5 ${k.color}`}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-semibold">{k.label}</span>
                  <span className="text-[10px] text-text-3">{k.req.toLocaleString()} req/day</span>
                </div>
                <div className="font-mono text-[11px] break-all mb-2 opacity-80">{k.masked}</div>
                <button
                  onClick={() => { navigator.clipboard?.writeText(k.masked); toast.success('Copied to clipboard') }}
                  className="text-[11px] border border-current rounded px-2 py-0.5 hover:opacity-70 transition-opacity"
                >
                  Copy
                </button>
              </div>
            ))}
          </div>
          <button
            onClick={() => toast.success('New API key generated')}
            className="w-full py-2 border border-border text-text-3 hover:text-text hover:border-border-2 rounded-xl text-[12px] transition-colors"
          >
            + Generate New Key
          </button>

          <div className="mt-4 pt-4 border-t border-border">
            <div className="text-[11px] font-semibold text-text-2 mb-3">Rate Limits</div>
            {[['Requests / hour', '10,000'], ['Events / second', '500'], ['Max payload', '1 MB'], ['Concurrent WS', '50']].map(([k, v]) => (
              <div key={k} className="flex justify-between text-[12px] py-1.5 border-b border-border last:border-0">
                <span className="text-text-3">{k}</span>
                <span className="font-mono font-medium text-brand-green">{v}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Code examples */}
        <div className="card p-5 col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-semibold text-sm text-text">Quick Start</h2>
            <div className="flex gap-1 bg-bg-3 border border-border rounded-xl p-0.5">
              {['python', 'javascript', 'curl'].map(l => (
                <button
                  key={l}
                  onClick={() => setLang(l)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-medium transition-all capitalize ${lang === l ? 'bg-brand-blue text-white' : 'text-text-2 hover:text-text'}`}
                >
                  {l === 'javascript' ? 'Node.js' : l}
                </button>
              ))}
            </div>
          </div>
          <div className="relative">
            <pre className="bg-bg-3 border border-border rounded-xl p-4 text-[12px] font-mono text-text-2 leading-relaxed overflow-x-auto whitespace-pre">
              {CODE[lang]}
            </pre>
            <button
              onClick={() => { navigator.clipboard?.writeText(CODE[lang]); toast.success('Code copied!') }}
              className="absolute top-3 right-3 bg-bg-2 border border-border text-text-3 hover:text-text rounded-lg px-2.5 py-1 text-[11px] transition-colors"
            >
              Copy
            </button>
          </div>
        </div>
      </div>

      {/* Endpoints */}
      <div className="card p-5">
        <h2 className="font-display font-semibold text-sm text-text mb-4">API Reference</h2>
        <div>
          {ENDPOINTS.map((e, i) => (
            <div key={i} className="flex items-center gap-3 py-2.5 border-b border-border last:border-0">
              <span className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded w-14 text-center flex-shrink-0 ${METHOD_STYLES[e.method] || 'bg-bg-3 text-text-2'}`}>
                {e.method}
              </span>
              <span className="font-mono text-[12px] text-text-2 flex-1">{e.path}</span>
              <span className="text-[12px] text-text-3">{e.desc}</span>
              <button
                onClick={() => toast.success(`Opening ${e.path} docs`)}
                className="text-[11px] text-brand-blue hover:underline flex-shrink-0"
              >
                Docs →
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
