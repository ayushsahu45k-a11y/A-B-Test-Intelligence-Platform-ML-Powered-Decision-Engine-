'use client'

import { useQuery } from '@tanstack/react-query'
import { experimentsApi, type Experiment } from '@/lib/api'
import { StatusBadge, DecisionBadge, ConfidenceBar } from '@/components/ui/MetricCard'
import { ConversionChart } from '@/components/charts/ConversionChart'
import { useState } from 'react'
import type { CreateExperimentPayload } from '@/lib/api'

// ─── Experiment Row (Table) ─────────────────────────────────

export function ExperimentRow({
  experiment: exp,
  isSelected,
  onSelect,
  onDelete,
  onStatusChange,
}: {
  experiment: Experiment
  isSelected: boolean
  onSelect: () => void
  onDelete: () => void
  onStatusChange: (s: string) => void
}) {
  const rateA = exp.visitors_a > 0 ? ((exp.conversions_a / exp.visitors_a) * 100).toFixed(2) : '—'
  const rateB = exp.visitors_b > 0 ? ((exp.conversions_b / exp.visitors_b) * 100).toFixed(2) : '—'
  const uplift = exp.visitors_a > 0 && exp.visitors_b > 0
    ? (((exp.conversions_b / exp.visitors_b) - (exp.conversions_a / exp.visitors_a)) / (exp.conversions_a / exp.visitors_a) * 100).toFixed(1)
    : '—'
  const days = Math.floor((Date.now() - new Date(exp.created_at).getTime()) / 86400000)

  const { data: decision } = useQuery({
    queryKey: ['decision', exp.id],
    queryFn: () => experimentsApi.getDecision(exp.id),
    refetchInterval: exp.status === 'running' ? 10000 : false,
    staleTime: 30000,
  })

  const probB = decision?.prob_b_wins ?? 0

  return (
    <tr
      className={`border-b border-border transition-colors cursor-pointer ${isSelected ? 'bg-blue-500/5' : 'hover:bg-bg-3'}`}
      onClick={onSelect}
    >
      <td className="px-4 py-3.5">
        <div className="font-medium text-[13px] text-text">{exp.name}</div>
        <div className="text-[11px] text-text-3 mt-0.5">{exp.description}</div>
      </td>
      <td className="px-4 py-3.5">
        <StatusBadge status={exp.status} />
      </td>
      <td className="px-4 py-3.5">
        <span className="font-mono text-[13px] text-brand-blue">{rateA}%</span>
        <span className="text-text-3 mx-1">/</span>
        <span className="font-mono text-[13px] text-brand-green">{rateB}%</span>
      </td>
      <td className="px-4 py-3.5">
        {decision ? <DecisionBadge decision={decision.decision} /> : <span className="text-text-3 text-xs">Loading…</span>}
      </td>
      <td className="px-4 py-3.5">
        <span className={`font-mono text-[13px] font-semibold ${probB >= 0.8 ? 'text-brand-green' : probB >= 0.5 ? 'text-brand-amber' : 'text-brand-red'}`}>
          {decision ? `${(probB * 100).toFixed(0)}%` : '—'}
        </span>
      </td>
      <td className="px-4 py-3.5">
        <span className={`text-[13px] font-semibold ${uplift !== '—' && Number(uplift) >= 0 ? 'text-brand-green' : 'text-brand-red'}`}>
          {uplift !== '—' ? `${Number(uplift) >= 0 ? '+' : ''}${uplift}%` : '—'}
        </span>
      </td>
      <td className="px-4 py-3.5 font-mono text-[13px] text-text-2">{days}d</td>
      <td className="px-4 py-3.5" onClick={e => e.stopPropagation()}>
        <div className="flex gap-1.5">
          <button
            onClick={() => onStatusChange(exp.status === 'running' ? 'paused' : 'running')}
            className="px-2 py-1 text-[11px] border border-border rounded hover:border-brand-blue hover:text-brand-blue text-text-2 transition-colors"
          >
            {exp.status === 'running' ? 'Pause' : 'Resume'}
          </button>
          <button
            onClick={onDelete}
            className="px-2 py-1 text-[11px] border border-border rounded hover:border-brand-red hover:text-brand-red text-text-3 transition-colors"
          >
            Delete
          </button>
        </div>
      </td>
    </tr>
  )
}

// ─── Compact Experiment Card (Dashboard) ───────────────────

export function ExperimentCard({ experiment: exp, compact }: { experiment: Experiment; compact?: boolean }) {
  const rateA = exp.visitors_a > 0 ? ((exp.conversions_a / exp.visitors_a) * 100).toFixed(2) : '5.20'
  const rateB = exp.visitors_b > 0 ? ((exp.conversions_b / exp.visitors_b) * 100).toFixed(2) : '6.47'

  return (
    <div className="py-3 border-b border-border last:border-0">
      <div className="flex justify-between items-start mb-2">
        <div className="text-[13px] font-medium text-text">{exp.name}</div>
        <StatusBadge status={exp.status} />
      </div>
      <div className="flex gap-4 mb-2 text-[11px] text-text-3">
        <span>Control: <span className="text-brand-blue font-mono">{rateA}%</span></span>
        <span>Variant: <span className="text-brand-green font-mono">{rateB}%</span></span>
        <span>n={exp.visitors_a.toLocaleString()}</span>
      </div>
      {/* Probability bar */}
      <div className="flex items-center gap-2">
        <span className="text-[10px] text-text-3 w-3">A</span>
        <div className="flex-1 h-1.5 bg-border rounded-full overflow-hidden">
          <div className="h-full bg-brand-blue rounded-full" style={{ width: '12%' }} />
        </div>
        <span className="text-[10px] text-text-3 w-3">B</span>
        <div className="flex-1 h-1.5 bg-border rounded-full overflow-hidden">
          <div className="h-full bg-brand-green rounded-full" style={{ width: '88%' }} />
        </div>
      </div>
    </div>
  )
}

// ─── Full Experiment Detail ─────────────────────────────────

export function ExperimentDetail({ experiment: exp, onClose }: { experiment: Experiment; onClose: () => void }) {
  const { data: decision, isLoading } = useQuery({
    queryKey: ['decision', exp.id],
    queryFn: () => experimentsApi.getDecision(exp.id),
    staleTime: 30000,
  })

  const rateA = exp.visitors_a > 0 ? (exp.conversions_a / exp.visitors_a * 100).toFixed(3) : '5.200'
  const rateB = exp.visitors_b > 0 ? (exp.conversions_b / exp.visitors_b * 100).toFixed(3) : '6.470'
  const days = Math.floor((Date.now() - new Date(exp.created_at).getTime()) / 86400000)

  return (
    <div className="card p-6 border-brand-blue animate-fade-up">
      {/* Header */}
      <div className="flex items-start justify-between mb-5">
        <div>
          <h2 className="font-display text-xl font-bold text-text">{exp.name}</h2>
          <div className="flex gap-4 mt-2 text-[12px] text-text-3">
            <span>Category: <span className="text-text-2 font-medium">{exp.category}</span></span>
            <span>Sample: <span className="text-text-2 font-mono">{exp.visitors_a.toLocaleString()}</span></span>
            <span>Days: <span className="text-text-2 font-mono">{days}</span></span>
            <span>ID: <span className="text-text-2 font-mono text-[11px]">{exp.id}</span></span>
          </div>
        </div>
        <button onClick={onClose} className="text-text-3 hover:text-text text-lg px-2">✕</button>
      </div>

      <div className="grid grid-cols-2 gap-5 mb-5">
        {/* Variant performance */}
        <div>
          <div className="text-[11px] font-semibold text-text-3 uppercase tracking-wider mb-3">Variant Performance</div>
          {[
            { label: 'Control A', color: 'text-brand-blue', bg: 'bg-brand-blue', rate: rateA, ci: decision?.credible_interval_a, prob: decision?.prob_a_wins },
            { label: 'Variant B', color: 'text-brand-green', bg: 'bg-brand-green', rate: rateB, ci: decision?.credible_interval_b, prob: decision?.prob_b_wins },
          ].map(({ label, color, bg, rate, ci, prob }) => (
            <div key={label} className="flex items-center gap-3 py-3 border-b border-border last:border-0">
              <div className={`w-16 text-[13px] font-semibold ${color}`}>{label}</div>
              <div className="flex-1">
                <div className={`font-mono text-lg font-medium ${color}`}>{rate}%</div>
                {ci && <div className="text-[11px] text-text-3">95% CI: [{ci[0]}%, {ci[1]}%]</div>}
              </div>
              <div className="flex-[2] h-2.5 bg-border rounded-full overflow-hidden">
                <div className={`h-full rounded-full ${bg}/80`} style={{ width: `${Number(rate) * 8}%` }} />
              </div>
              <div className={`w-16 text-right font-mono text-[13px] font-semibold ${color}`}>
                {prob !== undefined ? `${(prob * 100).toFixed(0)}%` : '—'}
              </div>
            </div>
          ))}
        </div>

        {/* ML Decision */}
        <div className="bg-bg-3 border border-border-2 rounded-xl p-4">
          <div className="text-[11px] font-semibold text-text-3 uppercase tracking-wider mb-3">ML Decision Engine</div>
          {isLoading ? (
            <div className="space-y-2">
              {[...Array(3)].map((_, i) => <div key={i} className="h-4 bg-bg-2 rounded animate-pulse" />)}
            </div>
          ) : decision ? (
            <>
              <div className="flex items-center gap-3 bg-bg-2 rounded-xl border border-border p-3 mb-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0 ${
                  decision.decision.includes('scale') ? 'bg-green-500/15' :
                  decision.decision.includes('stop') ? 'bg-red-500/15' : 'bg-amber-500/15'
                }`}>
                  {decision.decision.includes('scale') ? '🚀' : decision.decision.includes('stop') ? '🛑' : '⏱️'}
                </div>
                <div>
                  <div className={`font-display font-bold text-base ${
                    decision.decision.includes('scale') ? 'text-brand-green' :
                    decision.decision.includes('stop') ? 'text-brand-red' : 'text-brand-amber'
                  }`}>
                    {decision.decision.includes('scale') ? 'Scale Variant B' :
                     decision.decision.includes('stop') ? 'Stop Test' : 'Continue Testing'}
                  </div>
                  <div className="text-[11px] text-text-2 mt-0.5 leading-snug">{decision.decision_reason}</div>
                </div>
              </div>
              <ConfidenceBar value={Math.round(decision.decision_confidence * 100)} label="Decision Confidence" />
              <div className="mt-3 space-y-1.5">
                {[
                  ['Expected Uplift', `${decision.expected_uplift_pct >= 0 ? '+' : ''}${decision.expected_uplift_pct}%`, decision.expected_uplift_pct >= 0 ? 'text-brand-green' : 'text-brand-red'],
                  ['Annual ROI', `$${(decision.roi_annual_estimate / 1000).toFixed(0)}K`, 'text-brand-green'],
                  ['P(B wins)', `${(decision.prob_b_wins * 100).toFixed(1)}%`, 'text-brand-green'],
                  ['Model', decision.model_version, 'text-brand-blue'],
                ].map(([k, v, c]) => (
                  <div key={k} className="flex justify-between text-[12px] py-1.5 border-b border-border last:border-0">
                    <span className="text-text-3">{k}</span>
                    <span className={`font-mono font-medium ${c}`}>{v}</span>
                  </div>
                ))}
              </div>
            </>
          ) : null}
        </div>
      </div>

      {/* Hypothesis */}
      {exp.hypothesis && (
        <div className="bg-bg-3 rounded-xl p-3 mb-4">
          <span className="text-[11px] font-semibold text-text-3 uppercase tracking-wider">Hypothesis: </span>
          <span className="text-[12px] text-text-2">{exp.hypothesis}</span>
        </div>
      )}
    </div>
  )
}

// ─── Create Experiment Modal ────────────────────────────────

export function CreateExperimentModal({
  onClose,
  onSubmit,
  isLoading,
}: {
  onClose: () => void
  onSubmit: (p: CreateExperimentPayload) => void
  isLoading: boolean
}) {
  const [form, setForm] = useState<CreateExperimentPayload>({
    name: '',
    description: '',
    hypothesis: '',
    category: 'UI/UX',
    baseline_rate: 0.052,
    minimum_detectable_effect: 0.005,
    expected_daily_visitors: 2000,
    baseline_revenue_per_conversion: 85,
  })

  const set = (k: keyof CreateExperimentPayload, v: any) => setForm(f => ({ ...f, [k]: v }))

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center backdrop-blur-sm">
      <div className="bg-bg-2 border border-border-2 rounded-2xl w-[560px] max-h-[90vh] overflow-y-auto animate-fade-up">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="font-display font-bold text-base text-text">New Experiment</h2>
          <button onClick={onClose} className="text-text-3 hover:text-text text-lg">×</button>
        </div>
        <div className="px-6 py-5 space-y-4">
          {[
            { label: 'Experiment Name', key: 'name', type: 'text', placeholder: 'e.g. Homepage CTA Button Color' },
            { label: 'Description', key: 'description', type: 'text', placeholder: 'Short description…' },
            { label: 'Hypothesis', key: 'hypothesis', type: 'textarea', placeholder: 'Changing X will increase Y by Z%' },
          ].map(({ label, key, type, placeholder }) => (
            <div key={key}>
              <label className="block text-[12px] font-medium text-text-2 mb-1.5">{label}</label>
              {type === 'textarea' ? (
                <textarea
                  className="w-full bg-bg-3 border border-border rounded-lg px-3 py-2 text-[13px] text-text focus:border-brand-blue outline-none resize-none h-16"
                  placeholder={placeholder}
                  value={String(form[key as keyof CreateExperimentPayload])}
                  onChange={e => set(key as keyof CreateExperimentPayload, e.target.value)}
                />
              ) : (
                <input
                  className="w-full bg-bg-3 border border-border rounded-lg px-3 py-2 text-[13px] text-text focus:border-brand-blue outline-none"
                  placeholder={placeholder}
                  value={String(form[key as keyof CreateExperimentPayload])}
                  onChange={e => set(key as keyof CreateExperimentPayload, e.target.value)}
                />
              )}
            </div>
          ))}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-text-2 mb-1.5">Category</label>
              <select
                className="w-full bg-bg-3 border border-border rounded-lg px-3 py-2 text-[13px] text-text focus:border-brand-blue outline-none"
                value={form.category}
                onChange={e => set('category', e.target.value)}
              >
                {['UI/UX', 'Pricing', 'Checkout', 'Email', 'Onboarding', 'Search', 'Recommendation'].map(c => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-text-2 mb-1.5">Daily Visitors</label>
              <input
                type="number"
                className="w-full bg-bg-3 border border-border rounded-lg px-3 py-2 text-[13px] text-text focus:border-brand-blue outline-none"
                value={form.expected_daily_visitors}
                onChange={e => set('expected_daily_visitors', +e.target.value)}
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-text-2 mb-1.5">Baseline Rate (%)</label>
              <input
                type="number"
                step="0.001"
                className="w-full bg-bg-3 border border-border rounded-lg px-3 py-2 text-[13px] text-text focus:border-brand-blue outline-none"
                value={(form.baseline_rate * 100).toFixed(1)}
                onChange={e => set('baseline_rate', +e.target.value / 100)}
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-text-2 mb-1.5">Revenue/Conversion ($)</label>
              <input
                type="number"
                className="w-full bg-bg-3 border border-border rounded-lg px-3 py-2 text-[13px] text-text focus:border-brand-blue outline-none"
                value={form.baseline_revenue_per_conversion}
                onChange={e => set('baseline_revenue_per_conversion', +e.target.value)}
              />
            </div>
          </div>
        </div>
        <div className="px-6 py-4 border-t border-border flex gap-2.5 justify-end">
          <button onClick={onClose} className="px-4 py-2 text-sm border border-border rounded-lg text-text-2 hover:text-text transition-colors">
            Cancel
          </button>
          <button
            onClick={() => onSubmit(form)}
            disabled={isLoading || !form.name || !form.hypothesis}
            className="px-4 py-2 text-sm bg-brand-blue hover:bg-blue-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
          >
            {isLoading ? 'Launching…' : 'Launch Experiment'}
          </button>
        </div>
      </div>
    </div>
  )
}
