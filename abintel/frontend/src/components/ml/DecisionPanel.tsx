'use client'

import { useQuery } from '@tanstack/react-query'
import { experimentsApi } from '@/lib/api'
import { ConfidenceBar } from '@/components/ui/MetricCard'

interface DecisionPanelProps {
  experimentId: string
  experimentName: string
  compact?: boolean
}

export function DecisionPanel({ experimentId, experimentName, compact }: DecisionPanelProps) {
  const { data: decision, isLoading } = useQuery({
    queryKey: ['decision', experimentId],
    queryFn: () => experimentsApi.getDecision(experimentId),
    refetchInterval: 10000,
    staleTime: 30000,
  })

  if (isLoading) {
    return (
      <div className="flex items-center gap-3 bg-bg-2 rounded-xl border border-border p-3 animate-pulse">
        <div className="w-10 h-10 rounded-xl bg-bg-3 flex-shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-3 bg-bg-3 rounded w-32" />
          <div className="h-2 bg-bg-3 rounded w-24" />
        </div>
      </div>
    )
  }

  if (!decision) return null

  const isScale = decision.decision.includes('scale')
  const isStop = decision.decision.includes('stop')

  const iconBg = isScale ? 'bg-green-500/15' : isStop ? 'bg-red-500/15' : 'bg-amber-500/15'
  const icon = isScale ? '🚀' : isStop ? '🛑' : '⏱️'
  const actionLabel = isScale ? 'Scale Variant B' : isStop ? 'Stop Test' : 'Continue Testing'
  const actionColor = isScale ? 'text-brand-green' : isStop ? 'text-brand-red' : 'text-brand-amber'

  return (
    <div className="bg-bg-2 rounded-xl border border-border p-3 cursor-pointer hover:border-border-2 transition-colors">
      <div className="flex items-start gap-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0 ${iconBg}`}>
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-[12px] font-medium text-text-2 mb-0.5 truncate">{experimentName}</div>
          <div className={`font-display font-bold text-sm ${actionColor}`}>{actionLabel}</div>
          {!compact && (
            <div className="text-[11px] text-text-3 mt-0.5 leading-snug line-clamp-2">{decision.decision_reason}</div>
          )}
        </div>
        <div className="text-right flex-shrink-0">
          <div className={`font-mono text-[13px] font-semibold ${decision.expected_uplift_pct >= 0 ? 'text-brand-green' : 'text-brand-red'}`}>
            {decision.expected_uplift_pct >= 0 ? '+' : ''}{decision.expected_uplift_pct}%
          </div>
          <div className="text-[10px] text-text-3">uplift</div>
        </div>
      </div>
      {!compact && (
        <div className="mt-3">
          <ConfidenceBar value={Math.round(decision.decision_confidence * 100)} label="Confidence" />
        </div>
      )}
    </div>
  )
}
