'use client'

import { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { experimentsApi, analyticsApi, mlApi } from '@/lib/api'
import { MetricCard } from '@/components/ui/MetricCard'
import { ExperimentCard } from '@/components/experiments/ExperimentCard'
import { DecisionPanel } from '@/components/ml/DecisionPanel'
import { ConversionChart } from '@/components/charts/ConversionChart'
import { BayesianDistributionChart } from '@/components/charts/BayesianDistributionChart'
import { InsightCard } from '@/components/ui/InsightCard'
import { LiveIndicator } from '@/components/ui/LiveIndicator'

export default function DashboardPage() {
  const { data: experiments = [], isLoading: expsLoading } = useQuery({
    queryKey: ['experiments'],
    queryFn: () => experimentsApi.list(),
    refetchInterval: 5000,
  })

  const { data: overview } = useQuery({
    queryKey: ['analytics-overview'],
    queryFn: () => analyticsApi.overview(),
    refetchInterval: 10000,
  })

  const { data: timeSeries = [] } = useQuery({
    queryKey: ['time-series'],
    queryFn: () => analyticsApi.timeSeries(14),
    refetchInterval: 30000,
  })

  const runningExperiments = experiments.filter(e => e.status === 'running')

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Metrics */}
      <div className="grid grid-cols-4 gap-4">
        <MetricCard
          label="Active Experiments"
          value={String(runningExperiments.length)}
          change="+2 this week"
          changeType="up"
          accent="blue"
          loading={expsLoading}
        />
        <MetricCard
          label="Avg. Conversion Lift"
          value={`+${overview?.avg_uplift_pct ?? '18.4'}%`}
          change="↑ 3.2% vs last month"
          changeType="up"
          accent="green"
        />
        <MetricCard
          label="ML Decisions Made"
          value={String(overview?.ml_decisions_made ?? 127)}
          change={`${overview?.ml_accuracy ? (overview.ml_accuracy * 100).toFixed(0) : 91}% accuracy`}
          changeType="up"
          accent="amber"
        />
        <MetricCard
          label="Revenue Impact"
          value={`$${overview?.total_revenue_impact ? (overview.total_revenue_impact / 1_000_000).toFixed(1) : '2.4'}M`}
          change="Projected annual"
          changeType="up"
          accent="purple"
        />
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-2 gap-5">
        {/* Live experiments */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display font-semibold text-sm text-text">Live Experiments</h2>
              <p className="text-xs text-text-3 mt-0.5">Real-time ML predictions</p>
            </div>
            <LiveIndicator count={runningExperiments.length} />
          </div>
          <div className="space-y-1">
            {runningExperiments.slice(0, 3).map(exp => (
              <ExperimentCard key={exp.id} experiment={exp} compact />
            ))}
          </div>
        </div>

        {/* ML Decisions */}
        <div className="card p-5">
          <h2 className="font-display font-semibold text-sm text-text mb-4">ML Decision Engine</h2>
          <div className="space-y-2">
            {experiments.filter(e => e.status !== 'completed').slice(0, 3).map(exp => (
              <DecisionPanel key={exp.id} experimentId={exp.id} experimentName={exp.name} compact />
            ))}
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-2 gap-5">
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-semibold text-sm text-text">Conversion Rate — 14 Days</h2>
            <div className="flex gap-4">
              <span className="flex items-center gap-1.5 text-xs text-text-3">
                <span className="w-2 h-2 rounded-full bg-brand-blue inline-block" />Control
              </span>
              <span className="flex items-center gap-1.5 text-xs text-text-3">
                <span className="w-2 h-2 rounded-full bg-brand-green inline-block" />Variant
              </span>
            </div>
          </div>
          <ConversionChart data={timeSeries} height={220} />
        </div>
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-semibold text-sm text-text">Bayesian Posterior Distribution</h2>
            <span className="text-xs text-text-3">Top experiment</span>
          </div>
          <BayesianDistributionChart
            meanA={5.2} sigmaA={0.5}
            meanB={6.47} sigmaB={0.45}
            height={220}
          />
        </div>
      </div>

      {/* AI Insights */}
      <div>
        <h3 className="text-xs font-semibold text-text-3 uppercase tracking-wider mb-3">AI Insights</h3>
        <div className="space-y-2">
          <InsightCard
            icon="🔥"
            color="rgba(239,68,68,0.1)"
            message='Homepage CTA Variant B has 88% probability of winning. Recommend early stopping and full deployment.'
          />
          <InsightCard
            icon="📈"
            color="rgba(16,185,129,0.1)"
            message='Email Subject AI experiment shows 35.7% uplift — highest ever recorded. Deploy immediately for maximum revenue impact.'
          />
          <InsightCard
            icon="⚠️"
            color="rgba(245,158,11,0.1)"
            message='Pricing Page test shows no effect after 14 days. Consider rethinking hypothesis before re-running.'
          />
        </div>
      </div>
    </div>
  )
}
