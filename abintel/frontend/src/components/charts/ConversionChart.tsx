'use client'

import {
  LineChart, Line, AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  ReferenceLine, ScatterChart, Scatter,
} from 'recharts'

// ─── Custom Tooltip ────────────────────────────────────────

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-bg-2 border border-border rounded-lg px-3 py-2 text-[12px]">
      <div className="text-text-3 mb-1">{label}</div>
      {payload.map((p: any) => (
        <div key={p.name} className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full inline-block" style={{ background: p.color }} />
          <span className="text-text-2">{p.name}: </span>
          <span className="font-mono font-medium text-text">{typeof p.value === 'number' ? p.value.toFixed(2) : p.value}%</span>
        </div>
      ))}
    </div>
  )
}

// ─── Conversion Rate Time Series ───────────────────────────

export function ConversionChart({ data, height = 220 }: { data: any[]; height?: number }) {
  if (!data.length) {
    // Fallback demo data
    data = Array.from({ length: 14 }, (_, i) => ({
      date: `Day ${i + 1}`,
      rate_a: +(4.9 + Math.sin(i * 0.5) * 0.2).toFixed(2),
      rate_b: +(5.2 + i * 0.09 + Math.sin(i * 0.4) * 0.1).toFixed(2),
    }))
  }

  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 5, right: 5, bottom: 0, left: 0 }}>
        <defs>
          <linearGradient id="gradA" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.15} />
            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="gradB" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#10b981" stopOpacity={0.15} />
            <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e2d40" />
        <XAxis dataKey="date" tick={{ fill: '#4a5568', fontSize: 10 }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fill: '#4a5568', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={v => `${v}%`} />
        <Tooltip content={<CustomTooltip />} />
        <Area type="monotone" dataKey="rate_a" name="Control A" stroke="#3b82f6" fill="url(#gradA)" strokeWidth={2} dot={false} />
        <Area type="monotone" dataKey="rate_b" name="Variant B" stroke="#10b981" fill="url(#gradB)" strokeWidth={2} dot={false} />
      </AreaChart>
    </ResponsiveContainer>
  )
}

// ─── Bayesian Posterior Distribution ──────────────────────

export function BayesianDistributionChart({
  meanA = 5.2, sigmaA = 0.5,
  meanB = 6.47, sigmaB = 0.45,
  height = 220,
}: {
  meanA?: number; sigmaA?: number
  meanB?: number; sigmaB?: number
  height?: number
}) {
  const data = []
  const norm = (x: number, mu: number, sig: number) =>
    Math.exp(-0.5 * ((x - mu) / sig) ** 2) / (sig * Math.sqrt(2 * Math.PI))

  for (let x = meanA - 3.5 * sigmaA; x <= meanB + 3.5 * sigmaB; x += 0.05) {
    data.push({
      x: +x.toFixed(2),
      pA: +norm(x, meanA, sigmaA).toFixed(4),
      pB: +norm(x, meanB, sigmaB).toFixed(4),
    })
  }

  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 5, right: 5, bottom: 0, left: 0 }}>
        <defs>
          <linearGradient id="gradPA" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.02} />
          </linearGradient>
          <linearGradient id="gradPB" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
            <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e2d40" />
        <XAxis dataKey="x" tick={{ fill: '#4a5568', fontSize: 9 }} axisLine={false} tickLine={false} tickFormatter={v => `${v}%`} interval={9} />
        <YAxis hide />
        <Tooltip content={<CustomTooltip />} />
        <Area type="monotone" dataKey="pA" name="P(A)" stroke="#3b82f6" fill="url(#gradPA)" strokeWidth={2} dot={false} />
        <Area type="monotone" dataKey="pB" name="P(B)" stroke="#10b981" fill="url(#gradPB)" strokeWidth={2} dot={false} />
      </AreaChart>
    </ResponsiveContainer>
  )
}

// ─── Experiments Comparison Bar Chart ─────────────────────

export function ExperimentComparisonChart({ experiments }: { experiments: any[] }) {
  const data = experiments.map(e => ({
    name: e.name.split(' ').slice(0, 2).join(' '),
    'Control A': e.visitors_a > 0 ? +(e.conversions_a / e.visitors_a * 100).toFixed(2) : 5.2,
    'Variant B': e.visitors_b > 0 ? +(e.conversions_b / e.visitors_b * 100).toFixed(2) : 6.47,
  }))

  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} margin={{ top: 5, right: 5, bottom: 0, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e2d40" />
        <XAxis dataKey="name" tick={{ fill: '#4a5568', fontSize: 10 }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fill: '#4a5568', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={v => `${v}%`} />
        <Tooltip content={<CustomTooltip />} />
        <Bar dataKey="Control A" fill="#3b82f680" radius={[3, 3, 0, 0]} />
        <Bar dataKey="Variant B" fill="#10b98180" radius={[3, 3, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}

// ─── ROI Chart ─────────────────────────────────────────────

export function ROIChart({ experiments }: { experiments: any[] }) {
  const data = experiments.map(e => ({
    name: e.name.split(' ').slice(0, 2).join(' '),
    roi: Math.floor(Math.random() * 900 + 100), // Would come from ML decision
  })).sort((a, b) => b.roi - a.roi)

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6']

  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} layout="vertical" margin={{ top: 5, right: 40, bottom: 0, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e2d40" horizontal={false} />
        <XAxis type="number" tick={{ fill: '#4a5568', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={v => `$${v}K`} />
        <YAxis type="category" dataKey="name" tick={{ fill: '#8b9cb8', fontSize: 11 }} axisLine={false} tickLine={false} width={80} />
        <Tooltip content={<CustomTooltip />} />
        <Bar dataKey="roi" radius={[0, 3, 3, 0]}>
          {data.map((_, i) => (
            <rect key={i} fill={COLORS[i % COLORS.length] + '99'} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

// ─── Drift Chart ───────────────────────────────────────────

export function DriftChart({ data }: { data: any[] }) {
  if (!data.length) return null
  return (
    <ResponsiveContainer width="100%" height={200}>
      <AreaChart data={data} margin={{ top: 5, right: 5, bottom: 0, left: 0 }}>
        <defs>
          <linearGradient id="gradDrift" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.15} />
            <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e2d40" />
        <XAxis dataKey="date" tick={{ fill: '#4a5568', fontSize: 9 }} axisLine={false} tickLine={false} interval={4} />
        <YAxis tick={{ fill: '#4a5568', fontSize: 10 }} axisLine={false} tickLine={false} domain={[0, 0.15]} />
        <Tooltip content={<CustomTooltip />} />
        <ReferenceLine y={0.10} stroke="#ef444488" strokeDasharray="4 4" label={{ value: 'Threshold', fill: '#ef4444', fontSize: 10 }} />
        <Area type="monotone" dataKey="drift_score" name="Drift" stroke="#8b5cf6" fill="url(#gradDrift)" strokeWidth={2} dot={false} />
      </AreaChart>
    </ResponsiveContainer>
  )
}
