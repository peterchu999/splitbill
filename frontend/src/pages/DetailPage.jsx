import { useEffect, useState, useMemo } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import StepIndicator from '../components/StepIndicator'

const fmt = (n) => Number(n).toFixed(2)

function calculateSplit(items, people, assignments, taxDistribution) {
  const assignableItems = items.filter((i) => i.type === 'item' || i.type === 'discount')
  const taxItems = items.filter((i) => i.type === 'tax' || i.type === 'service_charge')
  const totalTax = taxItems.reduce((sum, i) => sum + Number(i.total), 0)

  const result = Object.fromEntries(
    people.map((p) => [p.id, { id: p.id, name: p.name, subtotal: 0, taxShare: 0, lines: [] }])
  )

  for (const item of assignableItems) {
    const assignees = assignments[item.id] || []
    if (assignees.length === 0) continue
    const share = Number(item.total) / assignees.length
    for (const personId of assignees) {
      if (!result[personId]) continue
      result[personId].subtotal += share
      result[personId].lines.push({
        name: item.name,
        share,
        splitCount: assignees.length,
        originalTotal: Number(item.total),
      })
    }
  }

  const totalSubtotal = people.reduce((sum, p) => sum + result[p.id].subtotal, 0)

  for (const p of people) {
    const pd = result[p.id]
    if (taxDistribution === 'proportional' && totalSubtotal > 0) {
      pd.taxShare = totalTax * (pd.subtotal / totalSubtotal)
    } else {
      pd.taxShare = people.length > 0 ? totalTax / people.length : 0
    }
    pd.total = pd.subtotal + pd.taxShare
  }

  return people.map((p) => result[p.id])
}

export default function DetailPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const [expanded, setExpanded] = useState({})

  useEffect(() => {
    if (!location.state?.people) {
      navigate('/', { replace: true })
    }
  }, [])

  const state = location.state || {}
  const { items = [], people = [], assignments = {}, taxDistribution = 'proportional' } = state

  const splits = useMemo(
    () => calculateSplit(items, people, assignments, taxDistribution),
    [items, people, assignments, taxDistribution]
  )

  const grandTotal = splits.reduce((sum, p) => sum + p.total, 0)
  const hasTax = items.some((i) => i.type === 'tax' || i.type === 'service_charge')

  const toggleExpand = (id) =>
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }))

  return (
    <div className="max-w-lg mx-auto px-4 py-8">
      <StepIndicator current={4} />

      <h1 className="text-2xl font-bold text-slate-900 mt-8 mb-1">Split Summary</h1>
      <p className="text-slate-500 mb-6 text-sm">
        {hasTax
          ? `Tax/service charge split ${taxDistribution === 'proportional' ? 'proportionally' : 'equally'}.`
          : 'No tax or service charge detected.'}
      </p>

      {/* Section 1 — Summary (screenshot-friendly) */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden mb-6">
        <div className="px-5 py-4 border-b border-slate-50">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Summary</p>
        </div>
        <div className="divide-y divide-slate-50">
          {splits.map((p) => (
            <div key={p.id} className="flex items-center justify-between px-5 py-4">
              <span className="font-medium text-slate-800">{p.name}</span>
              <span className="text-xl font-bold text-slate-900">{fmt(p.total)}</span>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between px-5 py-4 bg-slate-50 border-t border-slate-100">
          <span className="text-sm font-semibold text-slate-500">Total</span>
          <span className="font-bold text-slate-700">{fmt(grandTotal)}</span>
        </div>
      </div>

      {/* Section 2 — Breakdown */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden mb-8">
        <div className="px-5 py-4 border-b border-slate-50">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Breakdown</p>
        </div>
        <div className="divide-y divide-slate-50">
          {splits.map((p) => (
            <div key={p.id}>
              <button
                className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-slate-50 transition-colors"
                onClick={() => toggleExpand(p.id)}
              >
                <span className="font-medium text-slate-800">{p.name}</span>
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-slate-700">{fmt(p.total)}</span>
                  <svg
                    className={`w-4 h-4 text-slate-400 transition-transform ${expanded[p.id] ? 'rotate-180' : ''}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </button>

              {expanded[p.id] && (
                <div className="px-5 pb-4 space-y-2">
                  {p.lines.map((line, i) => (
                    <div key={i} className="flex justify-between text-sm">
                      <span className="text-slate-600">
                        {line.name}
                        {line.splitCount > 1 && (
                          <span className="text-slate-400 ml-1">
                            (1/{line.splitCount} of {fmt(line.originalTotal)})
                          </span>
                        )}
                      </span>
                      <span className={`font-medium ${line.share < 0 ? 'text-emerald-600' : 'text-slate-800'}`}>
                        {line.share < 0 ? '-' : ''}{fmt(Math.abs(line.share))}
                      </span>
                    </div>
                  ))}

                  {hasTax && (
                    <div className="flex justify-between text-sm pt-1 border-t border-slate-100">
                      <span className="text-slate-500">
                        Tax & service charge
                        {taxDistribution === 'proportional' ? ' (proportional)' : ' (equal share)'}
                      </span>
                      <span className="text-slate-600">{fmt(p.taxShare)}</span>
                    </div>
                  )}

                  <div className="flex justify-between text-sm font-semibold pt-1 border-t border-slate-200">
                    <span className="text-slate-700">Total</span>
                    <span className="text-slate-900">{fmt(p.total)}</span>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="flex gap-3">
        <button
          onClick={() => navigate('/assign', { state: { items, people, assignments, taxDistribution } })}
          className="flex-1 py-3 px-4 border border-slate-200 text-slate-600 font-medium rounded-xl hover:bg-slate-100 transition-colors"
        >
          Back to Assign
        </button>
        <button
          onClick={() => navigate('/')}
          className="px-5 py-3 border border-slate-200 text-slate-500 font-medium rounded-xl hover:bg-slate-100 transition-colors"
        >
          Start Over
        </button>
      </div>
    </div>
  )
}
