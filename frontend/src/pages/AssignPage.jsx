import { useState, useEffect, useRef } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import StepIndicator from '../components/StepIndicator'

const fmt = (n) => Number(n).toFixed(2)

export default function AssignPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const [allItems, setAllItems] = useState([])
  const [people, setPeople] = useState([])
  const [assignments, setAssignments] = useState({})
  const [taxDistribution, setTaxDistribution] = useState('proportional')
  const [nameInput, setNameInput] = useState('')
  const nameRef = useRef(null)

  useEffect(() => {
    if (!location.state?.items) {
      navigate('/', { replace: true })
      return
    }
    setAllItems(location.state.items)
    // Restore assign state when coming back from Detail or Verify
    if (location.state.people) setPeople(location.state.people)
    if (location.state.assignments) setAssignments(location.state.assignments)
    if (location.state.taxDistribution) setTaxDistribution(location.state.taxDistribution)
  }, [])

  const assignableItems = allItems.filter(
    (i) => i.type === 'item' || i.type === 'discount'
  )
  const taxItems = allItems.filter(
    (i) => i.type === 'tax' || i.type === 'service_charge'
  )

  const addPerson = () => {
    const name = nameInput.trim()
    if (!name) return
    setPeople((prev) => [...prev, { id: crypto.randomUUID(), name }])
    setNameInput('')
    nameRef.current?.focus()
  }

  const removePerson = (personId) => {
    setPeople((prev) => prev.filter((p) => p.id !== personId))
    setAssignments((prev) => {
      const next = { ...prev }
      for (const itemId in next) {
        next[itemId] = next[itemId].filter((id) => id !== personId)
      }
      return next
    })
  }

  const toggleAssignment = (itemId, personId) => {
    setAssignments((prev) => {
      const current = prev[itemId] || []
      const assigned = current.includes(personId)
      return {
        ...prev,
        [itemId]: assigned
          ? current.filter((id) => id !== personId)
          : [...current, personId],
      }
    })
  }

  const assignAll = (itemId) => {
    setAssignments((prev) => ({
      ...prev,
      [itemId]: people.map((p) => p.id),
    }))
  }

  const unassignedCount = assignableItems.filter(
    (i) => !assignments[i.id]?.length
  ).length

  const canProceed = people.length >= 1

  const handleCalculate = () => {
    navigate('/detail', {
      state: { items: allItems, people, assignments, taxDistribution },
    })
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <StepIndicator current={3} />

      <h1 className="text-2xl font-bold text-slate-900 mt-8 mb-1">Assign Items</h1>
      <p className="text-slate-500 mb-6 text-sm">
        Add the people splitting this bill, then tap their name on each item.
      </p>

      {/* People */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 mb-4">
        <h2 className="text-sm font-semibold text-slate-700 mb-3">People</h2>
        <div className="flex gap-2 mb-3">
          <input
            ref={nameRef}
            type="text"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addPerson()}
            placeholder="Name"
            className="flex-1 px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-400"
          />
          <button
            onClick={addPerson}
            disabled={!nameInput.trim()}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-semibold rounded-xl transition-colors"
          >
            Add
          </button>
        </div>
        {people.length === 0 ? (
          <p className="text-slate-400 text-sm">Add at least one person to continue.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {people.map((p) => (
              <span
                key={p.id}
                className="inline-flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm rounded-full px-3 py-1"
              >
                {p.name}
                <button
                  onClick={() => removePerson(p.id)}
                  className="text-emerald-400 hover:text-red-400 leading-none transition-colors"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Tax distribution */}
      {taxItems.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 mb-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <h2 className="text-sm font-semibold text-slate-700">Tax & Service Charge</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {taxItems.map((i) => `${i.name} (${fmt(i.total)})`).join(' · ')}
              </p>
            </div>
            <select
              value={taxDistribution}
              onChange={(e) => setTaxDistribution(e.target.value)}
              className="text-sm border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-400 bg-white"
            >
              <option value="proportional">Split proportionally</option>
              <option value="equal">Split equally</option>
            </select>
          </div>
        </div>
      )}

      {/* Items */}
      <div className="space-y-3 mb-6">
        {assignableItems.length === 0 && (
          <p className="text-slate-400 text-sm text-center py-4">No assignable items found.</p>
        )}
        {assignableItems.map((item) => {
          const assignees = assignments[item.id] || []
          const isUnassigned = assignees.length === 0
          return (
            <div
              key={item.id}
              className={`bg-white rounded-2xl border p-4 shadow-sm transition-colors ${
                isUnassigned && people.length > 0
                  ? 'border-amber-200'
                  : 'border-slate-100'
              }`}
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className={`font-medium ${item.type === 'discount' ? 'text-emerald-600' : 'text-slate-800'}`}>
                    {item.name}
                    {item.type === 'discount' && (
                      <span className="ml-2 text-xs bg-emerald-100 text-emerald-600 rounded-full px-2 py-0.5">
                        discount
                      </span>
                    )}
                  </p>
                  {item.qty > 1 && (
                    <p className="text-xs text-slate-400">
                      {item.qty} × {fmt(item.unit_price)}
                    </p>
                  )}
                </div>
                <span className="font-semibold text-slate-800 ml-4 shrink-0">
                  {fmt(item.total)}
                </span>
              </div>

              {people.length > 0 ? (
                <div className="flex flex-wrap gap-2 items-center">
                  {people.map((p) => {
                    const active = assignees.includes(p.id)
                    return (
                      <button
                        key={p.id}
                        onClick={() => toggleAssignment(item.id, p.id)}
                        className={`text-sm rounded-full px-3 py-1 border font-medium transition-colors ${
                          active
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'bg-white border-slate-200 text-slate-500 hover:border-emerald-300 hover:text-emerald-600'
                        }`}
                      >
                        {p.name}
                      </button>
                    )
                  })}
                  {people.length > 1 && (
                    <button
                      onClick={() => assignAll(item.id)}
                      className="text-xs text-slate-400 hover:text-emerald-600 underline transition-colors"
                    >
                      All
                    </button>
                  )}
                  {isUnassigned && (
                    <span className="text-xs text-amber-500 font-medium">unassigned</span>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-400">Add people above to assign this item.</p>
              )}
            </div>
          )
        })}
      </div>

      {unassignedCount > 0 && people.length > 0 && (
        <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-700 text-sm">
          {unassignedCount} item{unassignedCount > 1 ? 's are' : ' is'} unassigned and will be excluded from the split.
        </div>
      )}

      <div className="flex gap-3">
        <button
          onClick={() => navigate('/verify', {
            state: {
              items: allItems,
              savedAssignState: { people, assignments, taxDistribution },
            },
          })}
          className="px-5 py-3 border border-slate-200 text-slate-600 font-medium rounded-xl hover:bg-slate-100 transition-colors"
        >
          Back
        </button>
        <button
          onClick={handleCalculate}
          disabled={!canProceed}
          className="flex-1 py-3 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-semibold rounded-xl transition-colors"
        >
          Calculate Split
        </button>
      </div>
    </div>
  )
}
