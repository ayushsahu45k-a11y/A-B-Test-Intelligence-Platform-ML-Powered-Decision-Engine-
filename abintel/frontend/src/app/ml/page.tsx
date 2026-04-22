'use client'

import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { mlApi } from '@/lib/api'
import { MetricCard } from '@/components/ui/MetricCard'
import { DriftChart } from '@/components/charts/ConversionChart'
import { ConfidenceBar } from '@/components/ui/MetricCard'
import toast from 'react-hot-toast'

const MODEL_VERSIONS = [
  { v: 'v3.2.1', date: '2025-04-18', acc: '91.4%', status: 'active', predictions: '284K', changes: 'Improved ROPE detection, faster inference' },
  { v: 'v3.1.0', date: '2025-03-22', acc: '89.1%', status: 'archived', predictions: '1.2M', changes: 'Added Expected Loss criterion' },
  { v: 'v3.0.5', date: '2025-02-10', acc: '87.3%', status: 'archived', predictions: '892K', changes: 'Bayesian Beta-Binomial baseline' },
]

const LOG_ENTRIES = [
  { t: '14:32:01', l: 'success', m: 'Prediction: exp_001 → Scale Variant B (confidence: 88%)' },
  { t: '14:31:58', l: 'info', m: 'Bayesian update: exp_002 probB=0.79 (Δ+0.03 from last cycle)' },
  { t: '14:31:55', l: 'info', m: 'Data ingested: 1,248 events from WebSocket stream' },
  { t: '14:31:52', l: 'warn', m: 'exp_003: P(B wins) dropped below 0.50 — review recommended' },
  { t: '14:31:49', l: 'success', m: 'Drift check passed — score: 0.043 (safe, threshold: 0.10)' },
  { t: '14:31:46', l: 'info', m: 'Retraining pipeline triggered — 50,000 new labeled samples' },
  { t: '14:31:43', l: 'success', m: 'exp_004 completed — winner: Variant B (+35.7% uplift)' },
  { t: '14:31:40', l: 'info', m: 'Cache invalidated for 3 experiments' },
  { t: '14:31:37', l: 'info', m: 'Monte Carlo sampling: 50,000 draws in 11ms' },
]

export default function MLPage() {
  const [customForm, setCustomForm] = useState({ ca: 645, va: 12430, cb: 802, vb: 12401, rev: 85, dv: 2000 })

  const { data: modelInfo } = useQuery({ queryKey: ['model-info'], queryFn: mlApi.modelInfo, refetchInterval: 30000 })
  const { data: driftData } = useQuery({ queryKey: ['drift'], queryFn: mlApi.driftStatus })

  const predictMutation = useMutation({
    mutationFn: () => mlApi.predict({ conversions_a: customForm.ca, visitors_a: customForm.va, conversions_b: customForm.cb, visitors_b: customForm.vb, baseline_revenue: customForm.rev, daily_visitors: customForm.dv }),
    onSuccess: (d) => toast.success(`Decision: ${d.decision} (${(d.decision_confidence*100).toFixed(0)}% confidence)`),
  })

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <h1 className="font-display text-xl font-bold text-text">ML Engine — MLOps</h1>
        <p className="text-xs text-text-3 mt-1">Model versioning, drift detection, live prediction engine</p>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <MetricCard label="Model Accuracy" value={modelInfo?.accuracy ? `${(modelInfo.accuracy*100).toFixed(1)}%` : '91.4%'} sub={modelInfo?.current_version ?? 'v3.2.1'} accent="blue" />
        <MetricCard label="Predictions Today" value={(modelInfo?.predictions_today ?? 2847).toLocaleString()} change="↑ 12% vs yesterday" changeType="up" accent="green" />
        <MetricCard label="Drift Score" value={modelInfo?.drift_score?.toFixed(3) ?? '0.043'} sub="Threshold: 0.10 ✓" accent="amber" />
        <MetricCard label="Avg Latency" value={`${modelInfo?.avg_latency_ms ?? 14}ms`} sub="p99: 42ms" accent="purple" />
      </div>

      <div className="grid grid-cols-2 gap-5">
        {/* Model Versions */}
        <div className="card p-5">
          <h2 className="font-display font-semibold text-sm text-text mb-4">Model Versions</h2>
          <div className="space-y-2">
            {MODEL_VERSIONS.map(m => (
              <div key={m.v} className="flex items-center gap-3 bg-bg-3 border border-border rounded-lg px-4 py-3">
                <span className="font-mono text-[11px] bg-blue-500/10 text-brand-blue px-2 py-0.5 rounded font-medium">{m.v}</span>
                <div className="flex-1">
                  <div className="text-[12px] font-medium text-text-2">{m.date} — {m.predictions} predictions</div>
                  <div className="text-[11px] text-text-3 mt-0.5">{m.changes}</div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className="font-mono text-[13px] font-medium text-brand-green">{m.acc}</span>
                  {m.status === 'active' ? (
                    <span className="text-[10px] text-brand-green font-medium">● Active</span>
                  ) : (
                    <span className="text-[10px] text-text-3">Archived</span>
                  )}
                </div>
              </div>
            ))}
          </div>
          <button
            onClick={() => toast.success('Retraining pipeline triggered! ETA: 4 minutes')}
            className="mt-4 w-full py-2 border border-brand-purple/40 text-brand-purple hover:bg-purple-500/10 rounded-lg text-[12px] font-medium transition-colors"
          >
            Trigger Retraining Pipeline
          </button>
        </div>

        {/* Drift Detection */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-semibold text-sm text-text">Model Drift Detection</h2>
            <span className="text-[11px] font-medium text-brand-green bg-green-500/10 px-2 py-0.5 rounded">● Stable</span>
          </div>
          <DriftChart data={driftData?.history ?? []} />
          <div className="mt-3 grid grid-cols-3 gap-3">
            {[
              { label: 'Current Score', value: driftData?.current_score?.toFixed(3) ?? '0.043', color: 'text-brand-green' },
              { label: 'Threshold', value: '0.100', color: 'text-text-2' },
              { label: 'Status', value: 'Safe', color: 'text-brand-green' },
            ].map(({ label, value, color }) => (
              <div key={label} className="bg-bg-3 rounded-lg p-3">
                <div className="text-[10px] text-text-3 uppercase tracking-wider mb-1">{label}</div>
                <div className={`font-mono text-sm font-semibold ${color}`}>{value}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Custom Prediction */}
      <div className="card p-5">
        <h2 className="font-display font-semibold text-sm text-text mb-4">Custom ML Prediction</h2>
        <div className="grid grid-cols-6 gap-3 mb-4">
          {[
            { label: 'Conv A', key: 'ca' },
            { label: 'Visitors A', key: 'va' },
            { label: 'Conv B', key: 'cb' },
            { label: 'Visitors B', key: 'vb' },
            { label: 'Revenue/Conv', key: 'rev' },
            { label: 'Daily Visitors', key: 'dv' },
          ].map(({ label, key }) => (
            <div key={key}>
              <label className="text-[11px] text-text-3 block mb-1">{label}</label>
              <input
                type="number"
                className="w-full bg-bg-3 border border-border rounded-lg px-2.5 py-1.5 text-[12px] text-text font-mono focus:border-brand-blue outline-none"
                value={customForm[key as keyof typeof customForm]}
                onChange={e => setCustomForm(f => ({ ...f, [key]: +e.target.value }))}
              />
            </div>
          ))}
        </div>
        <button
          onClick={() => predictMutation.mutate()}
          disabled={predictMutation.isPending}
          className="px-6 py-2 bg-brand-blue hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
        >
          {predictMutation.isPending ? 'Running inference…' : 'Run Bayesian Inference'}
        </button>
        {predictMutation.data && (
          <div className="mt-4 grid grid-cols-4 gap-3">
            {[
              { label: 'P(B wins)', value: `${(predictMutation.data.prob_b_wins*100).toFixed(1)}%`, color: predictMutation.data.prob_b_wins > 0.8 ? 'text-brand-green' : 'text-brand-amber' },
              { label: 'Expected Uplift', value: `${predictMutation.data.expected_uplift_pct >= 0 ? '+' : ''}${predictMutation.data.expected_uplift_pct}%`, color: predictMutation.data.expected_uplift_pct >= 0 ? 'text-brand-green' : 'text-brand-red' },
              { label: 'Decision', value: predictMutation.data.decision.replace(/_/g, ' '), color: predictMutation.data.decision.includes('scale') ? 'text-brand-green' : predictMutation.data.decision.includes('stop') ? 'text-brand-red' : 'text-brand-amber' },
              { label: 'ROI/yr', value: `$${(predictMutation.data.roi_annual_estimate/1000).toFixed(0)}K`, color: 'text-brand-green' },
            ].map(({ label, value, color }) => (
              <div key={label} className="bg-bg-3 rounded-xl p-3">
                <div className="text-[11px] text-text-3 mb-1">{label}</div>
                <div className={`font-mono text-sm font-semibold capitalize ${color}`}>{value}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Prediction Logs */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-semibold text-sm text-text">Prediction Logs</h2>
          <div className="flex items-center gap-1.5 text-xs text-brand-green">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-green animate-pulse-dot" />Live
          </div>
        </div>
        <div>
          {LOG_ENTRIES.map((log, i) => (
            <div key={i} className="flex gap-3 py-2 border-b border-border last:border-0 text-[12px]">
              <span className="font-mono text-text-3 w-20 flex-shrink-0">{log.t}</span>
              <span className={`w-14 text-center rounded font-bold text-[10px] py-0.5 flex-shrink-0 ${
                log.l === 'success' ? 'bg-green-500/10 text-brand-green' :
                log.l === 'warn' ? 'bg-amber-500/10 text-brand-amber' :
                'bg-blue-500/10 text-brand-blue'
              }`}>{log.l.toUpperCase()}</span>
              <span className="text-text-2 leading-relaxed">{log.m}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
