import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import StepIndicator from '../components/StepIndicator'

const TYPE_OPTIONS = [
  { value: 'item', label: 'Item' },
  { value: 'tax', label: 'Tax' },
  { value: 'service_charge', label: 'Service Charge' },
  { value: 'discount', label: 'Discount' },
  { value: 'total', label: 'Total' },
]

const VALID_TYPES = new Set(TYPE_OPTIONS.map((o) => o.value))

const blankItem = () => ({
  id: crypto.randomUUID(),
  name: '',
  qty: 1,
  unit_price: 0,
  total: 0,
  type: 'item',
})

export default function VerifyPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const [items, setItems] = useState([])
  const [savedAssignState, setSavedAssignState] = useState(null)

  useEffect(() => {
    if (!location.state?.items) {
      navigate('/', { replace: true })
      return
    }
    setItems(
      location.state.items.map((item) => {
        const qty = Number(item.qty) || 1
        const total = Number(item.total) || 0
        const unit_price = Number(item.unit_price) || (qty > 0 ? total / qty : total)
        const type = VALID_TYPES.has(item.type) ? item.type : 'item'
        return { ...item, id: crypto.randomUUID(), qty, unit_price, type }
      })
    )
    // Preserve assign state when coming back from Assign page
    if (location.state.savedAssignState) {
      setSavedAssignState(location.state.savedAssignState)
    }
  }, [])

  const update = (id, field, value) =>
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    )

  const remove = (id) => setItems((prev) => prev.filter((item) => item.id !== id))

  const addRow = () => setItems((prev) => [...prev, blankItem()])

  const handleContinue = () => {
    const cleaned = items
      .filter((i) => i.name.trim() !== '')
      .map((i) => ({ ...i, total: Number(i.qty) * Number(i.unit_price) }))
    navigate('/assign', { state: { items: cleaned, ...(savedAssignState || {}) } })
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <StepIndicator current={2} />

      <h1 className="text-2xl font-bold text-slate-900 mt-8 mb-1">Verify Extracted Items</h1>
      <p className="text-slate-500 mb-6 text-sm">
        Check that names, prices, and types look right. Edit anything that's off.
      </p>

      {items.length === 0 ? (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-amber-700 text-sm mb-4">
          No items were extracted. Add them manually below.
        </div>
      ) : null}

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-slate-500 text-left">
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium w-16 text-center">Qty</th>
                <th className="px-4 py-3 font-medium w-28 text-right">Unit Price</th>
                <th className="px-4 py-3 font-medium w-28 text-right">Total <span className="text-slate-300 font-normal text-xs">(auto)</span></th>
                <th className="px-4 py-3 font-medium w-36">Type</th>
                <th className="px-4 py-3 w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2">
                    <input
                      type="text"
                      value={item.name}
                      onChange={(e) => update(item.id, 'name', e.target.value)}
                      className="w-full bg-transparent border-b border-transparent hover:border-slate-200 focus:border-emerald-400 focus:outline-none py-0.5 text-slate-800"
                      placeholder="Item name"
                    />
                  </td>
                  <td className="px-4 py-2">
                    <input
                      type="number"
                      value={item.qty}
                      min={1}
                      onChange={(e) => update(item.id, 'qty', Number(e.target.value))}
                      className="w-full bg-transparent border-b border-transparent hover:border-slate-200 focus:border-emerald-400 focus:outline-none py-0.5 text-center text-slate-800"
                    />
                  </td>
                  <td className="px-4 py-2">
                    <input
                      type="number"
                      value={item.unit_price}
                      step="0.01"
                      onChange={(e) => update(item.id, 'unit_price', Number(e.target.value))}
                      className="w-full bg-transparent border-b border-transparent hover:border-slate-200 focus:border-emerald-400 focus:outline-none py-0.5 text-right text-slate-800"
                    />
                  </td>
                  <td className="px-4 py-2 text-right text-slate-800 font-medium">
                    {(Number(item.qty) * Number(item.unit_price)).toFixed(2)}
                  </td>
                  <td className="px-4 py-2">
                    <select
                      value={item.type}
                      onChange={(e) => update(item.id, 'type', e.target.value)}
                      className={`text-xs rounded-full px-2 py-1 border font-medium focus:outline-none cursor-pointer ${
                        item.type === 'item'
                          ? 'bg-slate-50 border-slate-200 text-slate-600'
                          : item.type === 'tax' || item.type === 'service_charge'
                          ? 'bg-amber-50 border-amber-200 text-amber-700'
                          : item.type === 'discount'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                          : 'bg-blue-50 border-blue-200 text-blue-700'
                      }`}
                    >
                      {TYPE_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-2 text-center">
                    <button
                      onClick={() => remove(item.id)}
                      className="text-slate-300 hover:text-red-400 transition-colors text-lg leading-none"
                      title="Remove row"
                    >
                      ×
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 border-t border-slate-100">
          <button
            onClick={addRow}
            className="text-sm text-emerald-600 hover:text-emerald-700 font-medium"
          >
            + Add row
          </button>
        </div>
      </div>

      <div className="flex gap-3 mt-6">
        <button
          onClick={() => navigate(-1)}
          className="px-5 py-3 border border-slate-200 text-slate-600 font-medium rounded-xl hover:bg-slate-100 transition-colors"
        >
          Back
        </button>
        <button
          onClick={handleContinue}
          disabled={items.length === 0}
          className="flex-1 py-3 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-semibold rounded-xl transition-colors"
        >
          Continue to Assign
        </button>
      </div>
    </div>
  )
}
