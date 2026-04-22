import { clsx } from 'clsx'

interface MetricCardProps {
  label: string
  value: string
  change?: string
  changeType?: 'up' | 'down' | 'neutral'
  accent?: 'blue' | 'green' | 'amber' | 'purple'
  loading?: boolean
  sub?: string
}

const ACCENT_STYLES = {
  blue: 'from-brand-blue to-brand-cyan',
  green: 'from-brand-green to-brand-cyan',
  amber: 'from-brand-amber to-brand-red',
  purple: 'from-brand-purple to-brand-pink',
}

export function MetricCard({ label, value, change, changeType = 'neutral', accent = 'blue', loading, sub }: MetricCardProps) {
  return (
    <div className="bg-bg-2 border border-border rounded-card p-4 relative overflow-hidden">
      {/* Top accent bar */}
      <div className={clsx('absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r', ACCENT_STYLES[accent])} />
      <div className="text-[11px] font-medium text-text-3 uppercase tracking-[0.07em] mb-2">{label}</div>
      {loading ? (
        <div className="h-7 w-20 bg-bg-3 rounded animate-pulse" />
      ) : (
        <div className="font-display text-[26px] font-bold text-text tracking-tight leading-none">{value}</div>
      )}
      {change && (
        <div className={clsx(
          'text-[11px] mt-1.5 flex items-center gap-1',
          changeType === 'up' ? 'text-brand-green' : changeType === 'down' ? 'text-brand-red' : 'text-text-3'
        )}>
          {change}
        </div>
      )}
      {sub && <div className="text-[11px] text-text-3 mt-1">{sub}</div>}
    </div>
  )
}

export function InsightCard({ icon, color, message }: { icon: string; color: string; message: string }) {
  return (
    <div className="bg-bg-3 border border-border-2 rounded-xl p-3.5 flex gap-3">
      <div className="w-8 h-8 rounded-lg flex items-center justify-center text-sm flex-shrink-0" style={{ background: color }}>
        {icon}
      </div>
      <div className="text-[13px] text-text-2 leading-relaxed">{message}</div>
    </div>
  )
}

export function LiveIndicator({ count }: { count: number }) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-brand-green animate-pulse-dot" />
        <span className="text-xs text-brand-green font-medium">{count} running</span>
      </div>
      {/* Stream bars */}
      <div className="flex gap-0.5 items-end h-3.5">
        {[5,9,13,9,5].map((h, i) => (
          <div
            key={i}
            className="w-0.5 bg-brand-green rounded-sm"
            style={{
              height: `${h}px`,
              animation: `stream-bar 1s ease infinite`,
              animationDelay: `${i * 0.15}s`,
            }}
          />
        ))}
      </div>
    </div>
  )
}

export function StatusBadge({ status }: { status: 'running' | 'paused' | 'completed' }) {
  const styles = {
    running: 'bg-green-500/10 text-brand-green',
    paused: 'bg-amber-500/10 text-brand-amber',
    completed: 'bg-blue-500/10 text-brand-blue',
  }
  const dots = {
    running: 'bg-brand-green animate-pulse-dot',
    paused: 'bg-brand-amber',
    completed: 'bg-brand-blue',
  }
  return (
    <span className={clsx('inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-semibold tracking-wide', styles[status])}>
      <span className={clsx('w-1.5 h-1.5 rounded-full', dots[status])} />
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  )
}

export function DecisionBadge({ decision }: { decision: string }) {
  if (decision.includes('scale')) return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-green-500/10 text-brand-green border border-green-500/20">
      🚀 Scale B
    </span>
  )
  if (decision.includes('stop')) return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-red-500/10 text-brand-red border border-red-500/20">
      🛑 Stop Test
    </span>
  )
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-500/10 text-brand-amber border border-amber-500/20">
      ⏱️ Continue
    </span>
  )
}

export function ConfidenceBar({ value, label }: { value: number; label?: string }) {
  const color = value >= 80 ? '#10b981' : value >= 60 ? '#f59e0b' : '#ef4444'
  return (
    <div>
      {label && (
        <div className="flex justify-between text-[11px] text-text-3 mb-1">
          <span>{label}</span>
          <span style={{ color }} className="font-mono font-medium">{value}%</span>
        </div>
      )}
      <div className="h-2 bg-border rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-1000"
          style={{ width: `${value}%`, background: `linear-gradient(90deg, ${color}99, ${color})` }}
        />
      </div>
    </div>
  )
}
