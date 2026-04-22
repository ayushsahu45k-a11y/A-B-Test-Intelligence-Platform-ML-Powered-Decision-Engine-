'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'

const PAGE_TITLES: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/experiments': 'Experiments',
  '/analytics': 'Analytics',
  '/ml': 'ML Engine',
  '/cases': 'Case Studies',
  '/api': 'Public API',
}

export function Topbar() {
  const pathname = usePathname()
  const title = PAGE_TITLES[pathname] ?? 'ABIntel'

  return (
    <header className="h-14 bg-bg-2 border-b border-border px-6 flex items-center justify-between sticky top-0 z-40">
      <div className="flex items-center gap-3">
        <h1 className="font-display font-semibold text-[15px] text-text">{title}</h1>
      </div>
      <div className="flex items-center gap-4">
        {/* Live stream indicator */}
        <div className="flex items-center gap-2">
          <div className="flex gap-0.5 items-end h-3.5">
            {[5,9,13,9,5].map((h, i) => (
              <div key={i} className="w-0.5 bg-brand-green rounded-sm"
                style={{ height: h, animation: `stream-bar 1s ease infinite`, animationDelay: `${i * 0.15}s` }} />
            ))}
          </div>
          <span className="text-xs text-brand-green font-medium">Live stream</span>
        </div>

        {/* Status */}
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-brand-green animate-pulse-dot" />
          <span className="text-xs text-brand-green font-medium">4 running</span>
        </div>

        {/* New experiment */}
        <Link href="/experiments" className="px-3.5 py-1.5 bg-brand-blue hover:bg-blue-700 text-white rounded-lg text-[12px] font-medium transition-colors">
          + New Experiment
        </Link>
      </div>
    </header>
  )
}
