'use client'

import { useQuery } from '@tanstack/react-query'
import { experimentsApi, analyticsApi } from '@/lib/api'
import { MetricCard } from '@/components/ui/MetricCard'
import { ExperimentComparisonChart, ROIChart } from '@/components/charts/ConversionChart'
import { ConversionChart } from '@/components/charts/ConversionChart'

export default function AnalyticsPage() {
  const { data: experiments = [] } = useQuery({ queryKey: ['experiments'], queryFn: () => experimentsApi.list() })
  const { data: overview } = useQuery({ queryKey: ['analytics-overview'], queryFn: analyticsApi.overview })
  const { data: timeSeries = [] } = useQuery({ queryKey: ['time-series-30'], queryFn: () => analyticsApi.timeSeries(30) })
  const { data: funnel = [] } = useQuery({ queryKey: ['funnel'], queryFn: analyticsApi.funnel })

  const handleExport = async () => {
    const rows = [
      ['Experiment', 'Status', 'Visitors A', 'Visitors B', 'Conv A', 'Conv B', 'Rate A%', 'Rate B%'],
      ...experiments.map(e => [
        e.name, e.status, e.visitors_a, e.visitors_b, e.conversions_a, e.conversions_b,
        e.visitors_a > 0 ? (e.conversions_a/e.visitors_a*100).toFixed(2) : '0',
        e.visitors_b > 0 ? (e.conversions_b/e.visitors_b*100).toFixed(2) : '0',
      ])
    ]
    const csv = rows.map(r => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href = url; a.download = 'abintel-report.csv'; a.click()
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-xl font-bold text-text">Analytics</h1>
          <p className="text-xs text-text-3 mt-1">Compare experiments and analyze historical performance</p>
        </div>
        <button onClick={handleExport} className="px-4 py-2 border border-border text-text-2 hover:border-brand-blue hover:text-brand-blue text-sm rounded-lg transition-colors">
          ↓ Export CSV
        </button>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-4 gap-4">
        <MetricCard label="Total Experiments" value={String(overview?.total_experiments ?? 24)} accent="blue" />
        <MetricCard label="Total Conversions" value={(overview?.total_conversions ?? 47820).toLocaleString()} accent="green" />
        <MetricCard label="Time Saved" value={`${overview?.time_saved_pct ?? 43}%`} change="vs manual testing" accent="amber" />
        <MetricCard label="ML Accuracy" value={`${overview?.ml_accuracy ? (overview.ml_accuracy * 100).toFixed(1) : '91.4'}%`} accent="purple" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-2 gap-5">
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-semibold text-sm text-text">Experiment Performance</h2>
            <div className="flex gap-3 text-xs text-text-3">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-brand-blue/60 inline-block" />Control</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-brand-green/60 inline-block" />Variant</span>
            </div>
          </div>
          <ExperimentComparisonChart experiments={experiments} />
        </div>
        <div className="card p-5">
          <h2 className="font-display font-semibold text-sm text-text mb-4">ROI by Experiment ($K/yr)</h2>
          <ROIChart experiments={experiments} />
        </div>
      </div>

      {/* 30-day trend */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-semibold text-sm text-text">30-Day Conversion Trend</h2>
          <span className="text-xs text-text-3">All active experiments combined</span>
        </div>
        <ConversionChart data={timeSeries} height={240} />
      </div>

      {/* Conversion funnel */}
      <div className="card p-5">
        <h2 className="font-display font-semibold text-sm text-text mb-4">Conversion Funnel</h2>
        <div className="space-y-2">
          {funnel.map((stage: any, i: number) => (
            <div key={stage.stage} className="flex items-center gap-3">
              <div className="w-28 text-[12px] text-text-2 text-right">{stage.stage}</div>
              <div className="flex-1 h-8 bg-bg-3 rounded-lg overflow-hidden relative">
                <div
                  className="h-full bg-gradient-to-r from-brand-blue/60 to-brand-blue/40 rounded-lg transition-all"
                  style={{ width: `${stage.rate * 100}%` }}
                />
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[12px] font-mono font-medium text-text">
                  {stage.count.toLocaleString()}
                </span>
              </div>
              <div className="w-14 text-right font-mono text-[12px] text-text-2">{(stage.rate * 100).toFixed(1)}%</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
