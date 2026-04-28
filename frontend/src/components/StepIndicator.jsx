const STEPS = ['Upload', 'Verify', 'Assign', 'Summary']

export default function StepIndicator({ current }) {
  return (
    <div className="flex items-center">
      {STEPS.map((label, i) => {
        const step = i + 1
        const done = step < current
        const active = step === current
        return (
          <div key={step} className="flex items-center flex-1 last:flex-none">
            <div className="flex flex-col items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-colors ${
                done
                  ? 'bg-emerald-600 text-white'
                  : active
                  ? 'bg-emerald-600 text-white ring-4 ring-emerald-100'
                  : 'bg-slate-100 text-slate-400'
              }`}>
                {done ? '✓' : step}
              </div>
              <span className={`text-xs mt-1 whitespace-nowrap ${
                active ? 'text-emerald-600 font-medium' : 'text-slate-400'
              }`}>
                {label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div className={`flex-1 h-0.5 mx-2 mb-4 ${done ? 'bg-emerald-600' : 'bg-slate-200'}`} />
            )}
          </div>
        )
      })}
    </div>
  )
}
