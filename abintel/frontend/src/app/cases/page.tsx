'use client'

import { useState } from 'react'

const CASES = {
  netflix: {
    logo: 'NETFLIX', color: '#e50914', key: 'netflix',
    tagline: 'Thumbnail Personalization Engine',
    scenario: 'Netflix tested ML-selected thumbnails vs manually curated editorial artwork for content cards on the homepage. The algorithm selects the thumbnail most likely to drive a click based on a user\'s viewing history.',
    variantA: { name: 'Control: Editorial thumbnails', rate: '3.20%', desc: 'Human-curated artwork selected by marketing and content teams' },
    variantB: { name: 'Variant: ML-personalized', rate: '4.32%', desc: 'Algorithm selects thumbnail most likely to resonate with each user profile' },
    uplift: 35, probB: 0.97, confidence: 97, roi: 1200000000,
    insight: 'ML model learned that users who watch action films respond better to close-up character shots, while drama viewers prefer scenic, atmospheric thumbnails. Personalization drives a 35% CTR increase at massive scale.',
    nextSteps: ['Deploy ML thumbnails to 100% of users globally', 'Expand to email recommendation thumbnails', 'Train a generative model to create thumbnails for each user segment automatically'],
    metric1: '+35%', metric1Label: 'Click-through rate',
    metric2: '$1.2B', metric2Label: 'Annual impact',
    metric3: '3 days', metric3Label: 'Decision time',
  },
  airbnb: {
    logo: 'Airbnb', color: '#ff5a5f', key: 'airbnb',
    tagline: 'Search Result Ranking Optimization',
    scenario: 'Airbnb tested price-forward (cheapest first) vs reviews-first listing sort for new users entering a market for the first time, hypothesizing that trust signals outweigh price sensitivity for first-time bookers.',
    variantA: { name: 'Control: Price-forward sort', rate: '6.10%', desc: 'Listings sorted by price ascending — most affordable properties first' },
    variantB: { name: 'Variant: Reviews-first sort', rate: '7.45%', desc: 'Listings sorted by review score descending — highest quality first' },
    uplift: 22, probB: 0.89, confidence: 89, roi: 480000000,
    insight: 'New users showed 22% higher booking completion when seeing high-quality, well-reviewed listings first. Trust signals reduce decision paralysis and outweigh price sensitivity for users with no prior experience on the platform.',
    nextSteps: ['Deploy reviews-first to all users with fewer than 2 bookings', 'A/B test review count vs review score as the primary ranking signal', 'Personalize sort based on inferred price sensitivity from browsing patterns'],
    metric1: '+22%', metric1Label: 'Booking rate',
    metric2: '$480M', metric2Label: 'Annual impact',
    metric3: '5 days', metric3Label: 'Decision time',
  },
  amazon: {
    logo: 'amazon', color: '#ff9900', key: 'amazon',
    tagline: 'One-Click Mobile Checkout',
    scenario: 'Amazon tested reducing checkout steps from 3 (cart → shipping → payment pages) to a single-page inline overlay for Prime members on mobile, where shipping address and payment are pre-filled.',
    variantA: { name: 'Control: 3-step checkout', rate: '8.40%', desc: 'Traditional flow: cart page, then shipping details page, then payment confirmation page' },
    variantB: { name: 'Variant: One-click overlay', rate: '9.91%', desc: 'Single overlay on the product page — Prime address pre-filled, saved card auto-selected' },
    uplift: 18, probB: 0.98, confidence: 98, roi: 3100000000,
    insight: 'Every additional step in checkout loses ~4% of potential buyers. Removing friction for Prime members — who already have verified payment and shipping info — yields massive conversion gains at Amazon\'s scale.',
    nextSteps: ['Deploy to all Prime mobile users immediately', 'Extend to desktop with a keyboard shortcut (Alt+B)', 'Test one-click for non-Prime users with a streamlined inline sign-up flow'],
    metric1: '+18%', metric1Label: 'Conversion rate',
    metric2: '$3.1B', metric2Label: 'Annual impact',
    metric3: '7 days', metric3Label: 'Decision time',
  },
}

export default function CasesPage() {
  const [active, setActive] = useState<string | null>(null)
  const activeCase = active ? CASES[active as keyof typeof CASES] : null

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <h1 className="font-display text-xl font-bold text-text">Case Study Mode</h1>
        <p className="text-xs text-text-3 mt-1">Simulate real-world A/B testing scenarios from top tech companies</p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {Object.values(CASES).map(c => (
          <button
            key={c.key}
            onClick={() => setActive(active === c.key ? null : c.key)}
            className={`text-left bg-bg-3 border rounded-2xl p-5 cursor-pointer transition-all hover:border-border-2 ${active === c.key ? 'border-2' : 'border-border'}`}
            style={active === c.key ? { borderColor: c.color + '66' } : {}}
          >
            <div className="font-display font-extrabold text-lg mb-1" style={{ color: c.color }}>{c.logo}</div>
            <div className="font-display font-semibold text-sm text-text mb-2">{c.tagline}</div>
            <p className="text-[12px] text-text-2 leading-relaxed line-clamp-3">{c.scenario}</p>
            <div className="mt-4 pt-4 border-t border-border grid grid-cols-3 gap-2">
              {[c.metric1, c.metric2, c.metric3].map((m, i) => (
                <div key={i}>
                  <div className="font-display font-bold text-sm text-text">{m}</div>
                  <div className="text-[10px] text-text-3 mt-0.5">{[c.metric1Label, c.metric2Label, c.metric3Label][i]}</div>
                </div>
              ))}
            </div>
          </button>
        ))}
      </div>

      {activeCase && (
        <div className="card p-6 animate-fade-up" style={{ borderColor: activeCase.color + '33' }}>
          <div className="flex items-start justify-between mb-5">
            <div>
              <div className="font-display font-extrabold text-xl mb-0.5" style={{ color: activeCase.color }}>{activeCase.logo}</div>
              <div className="font-display font-bold text-base text-text">{activeCase.tagline}</div>
              <p className="text-[12px] text-text-2 mt-2 max-w-2xl leading-relaxed">{activeCase.scenario}</p>
            </div>
            <span className="bg-green-500/10 text-brand-green text-[11px] font-bold px-3 py-1 rounded-lg">
              P(B wins): {activeCase.probB * 100}%
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-5">
            <div className="bg-bg-3 border border-border-2 rounded-xl p-4">
              <div className="text-[11px] font-bold text-brand-blue uppercase tracking-wider mb-2">CONTROL A</div>
              <div className="font-semibold text-sm text-text mb-1">{activeCase.variantA.name}</div>
              <div className="text-[11px] text-text-3 mb-3">{activeCase.variantA.desc}</div>
              <div className="font-mono text-xl font-bold text-brand-blue">{activeCase.variantA.rate}</div>
              <div className="text-[10px] text-text-3">conversion rate</div>
            </div>
            <div className="relative bg-bg-3 rounded-xl p-4" style={{ border: `2px solid ${activeCase.color}33` }}>
              <div className="absolute -top-3 left-4 bg-brand-green text-white text-[10px] font-bold px-2 py-0.5 rounded">WINNER</div>
              <div className="text-[11px] font-bold text-brand-green uppercase tracking-wider mb-2">VARIANT B</div>
              <div className="font-semibold text-sm text-text mb-1">{activeCase.variantB.name}</div>
              <div className="text-[11px] text-text-3 mb-3">{activeCase.variantB.desc}</div>
              <div className="font-mono text-xl font-bold text-brand-green">{activeCase.variantB.rate}</div>
              <div className="text-[10px] text-text-3">conversion rate</div>
            </div>
          </div>

          <div className="bg-bg-3 border border-border-2 rounded-xl p-4 mb-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-[11px] font-bold text-brand-green uppercase tracking-wider mb-3">🚀 ML Decision: Scale Variant B</div>
                <div className="space-y-2">
                  {[
                    ['Expected Uplift', `+${activeCase.uplift}%`, 'text-brand-green'],
                    ['Decision Confidence', `${activeCase.confidence}%`, 'text-brand-blue'],
                    ['Annual Revenue Impact', `$${(activeCase.roi / 1_000_000).toFixed(0)}M`, 'text-brand-green'],
                    ['P(B wins)', `${activeCase.probB * 100}%`, 'text-brand-green'],
                  ].map(([k, v, c]) => (
                    <div key={k} className="flex justify-between text-[12px] py-1.5 border-b border-border last:border-0">
                      <span className="text-text-3">{k}</span>
                      <span className={`font-mono font-semibold ${c}`}>{v}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-bold text-text-3 uppercase tracking-wider mb-2">ML Insight</div>
                <p className="text-[12px] text-text-2 leading-relaxed">{activeCase.insight}</p>
              </div>
            </div>
          </div>

          <div>
            <div className="text-[11px] font-bold text-text-3 uppercase tracking-wider mb-3">What Should {activeCase.logo} Do Next?</div>
            {activeCase.nextSteps.map((step, i) => (
              <div key={i} className="flex gap-3 py-2.5 border-b border-border last:border-0 text-[13px] text-text-2">
                <span className="font-mono font-bold flex-shrink-0" style={{ color: activeCase.color }}>0{i + 1}</span>
                {step}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
