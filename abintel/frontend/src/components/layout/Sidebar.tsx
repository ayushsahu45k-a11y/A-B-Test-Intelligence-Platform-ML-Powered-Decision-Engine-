'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { clsx } from 'clsx'

const NAV = [
  {
    section: 'Core',
    items: [
      { href: '/dashboard', label: 'Dashboard', icon: DashIcon },
      { href: '/experiments', label: 'Experiments', icon: FlaskIcon, badge: true },
      { href: '/analytics', label: 'Analytics', icon: ChartIcon },
    ],
  },
  {
    section: 'Intelligence',
    items: [
      { href: '/ml', label: 'ML Engine', icon: BrainIcon },
      { href: '/cases', label: 'Case Studies', icon: CaseIcon },
    ],
  },
  {
    section: 'Developer',
    items: [
      { href: '/api', label: 'Public API', icon: CodeIcon },
    ],
  },
]

export function Sidebar({ experimentCount = 0 }: { experimentCount?: number }) {
  const pathname = usePathname()

  return (
    <aside className="w-[220px] bg-bg-2 border-r border-border flex flex-col fixed top-0 left-0 h-screen z-50">
      {/* Logo */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-blue to-brand-purple flex items-center justify-center text-white font-display font-bold text-sm">
            AB
          </div>
          <div>
            <div className="font-display font-bold text-[15px] text-text leading-none">ABIntel</div>
            <div className="text-[9px] font-bold tracking-wide bg-brand-blue text-white px-1.5 py-0.5 rounded mt-0.5 inline-block">
              ML PLATFORM
            </div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-2 overflow-y-auto">
        {NAV.map(({ section, items }) => (
          <div key={section} className="mb-5">
            <div className="text-[10px] font-semibold text-text-3 uppercase tracking-widest px-2 mb-1.5">{section}</div>
            {items.map(({ href, label, icon: Icon, badge }) => {
              const active = pathname.startsWith(href)
              return (
                <Link
                  key={href}
                  href={href}
                  className={clsx(
                    'flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] transition-all mb-0.5 w-full',
                    active
                      ? 'bg-blue-500/10 text-brand-blue font-medium'
                      : 'text-text-2 hover:bg-bg-3 hover:text-text'
                  )}
                >
                  <Icon className={clsx('w-4 h-4 flex-shrink-0', active ? 'opacity-100' : 'opacity-60')} />
                  <span className="flex-1">{label}</span>
                  {badge && experimentCount > 0 && (
                    <span className="bg-brand-blue text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                      {experimentCount}
                    </span>
                  )}
                </Link>
              )
            })}
          </div>
        ))}
      </nav>

      {/* User */}
      <div className="p-3 border-t border-border">
        <div className="flex items-center gap-2.5 bg-bg-3 rounded-lg p-2">
          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-brand-blue to-brand-purple flex items-center justify-center text-white text-[11px] font-bold font-display">
            NK
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[12px] font-medium text-text truncate">Nikhil Kumar</div>
            <div className="text-[9px] font-bold bg-purple-500/20 text-brand-purple px-1.5 py-0.5 rounded inline-block mt-0.5">
              ADMIN
            </div>
          </div>
        </div>
      </div>
    </aside>
  )
}

function DashIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 16 16">
      <rect x="1" y="1" width="6" height="6" rx="1.5" fill="currentColor" opacity=".5"/>
      <rect x="9" y="1" width="6" height="6" rx="1.5" fill="currentColor"/>
      <rect x="1" y="9" width="6" height="6" rx="1.5" fill="currentColor"/>
      <rect x="9" y="9" width="6" height="6" rx="1.5" fill="currentColor" opacity=".5"/>
    </svg>
  )
}
function FlaskIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 16 16">
      <path d="M6 1h4v5.5l3 5.5H3l3-5.5V1z" stroke="currentColor" strokeWidth="1.5" fill="none"/>
    </svg>
  )
}
function ChartIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 16 16">
      <path d="M1 12l4-4 3 2 4-5 3 3" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
    </svg>
  )
}
function BrainIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 16 16">
      <circle cx="8" cy="8" r="3" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M8 1v2M8 13v2M1 8h2M13 8h2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  )
}
function CaseIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 16 16">
      <path d="M2 4h12v9a1 1 0 01-1 1H3a1 1 0 01-1-1V4z" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <path d="M5 4V3a1 1 0 011-1h4a1 1 0 011 1v1" stroke="currentColor" strokeWidth="1.5" fill="none"/>
    </svg>
  )
}
function CodeIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 16 16">
      <path d="M5 5L2 8l3 3M11 5l3 3-3 3M9 4l-2 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  )
}
