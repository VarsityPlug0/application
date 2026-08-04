import { useState, useEffect, useRef } from 'react'
import { ChevronDown, ChevronUp, Check, X, RotateCcw } from 'lucide-react'

export default function BulletEditor({ sections, onChange }) {
  const toStr = (v) => {
    if (!v) return ''
    if (typeof v === 'string') return v
    if (Array.isArray(v)) return v.join('\n')
    return String(v)
  }

  const build = (secs) => secs.map(s => ({
    ...s,
    accepted: true, // always start accepted; toggle is session-only
    edited: toStr(s.edited || s.tailored || s.original),
  }))

  const [current, setCurrent] = useState(() => build(sections))
  const [expanded, setExpanded] = useState(() => Object.fromEntries(sections.map((_, i) => [i, true])))
  const prevLengthRef = useRef(sections.length)

  useEffect(() => {
    const updated = build(sections)
    setCurrent(updated)
    if (sections.length > prevLengthRef.current) {
      setExpanded(prev => {
        const next = { ...prev }
        for (let i = prevLengthRef.current; i < sections.length; i++) next[i] = true
        return next
      })
    }
    prevLengthRef.current = sections.length
    onChange(updated)
  }, [sections])

  const toggle = (i) => setExpanded(prev => ({ ...prev, [i]: !prev[i] }))

  const update = (i, field, value) => {
    const updated = [...current]
    updated[i] = { ...updated[i], [field]: value }
    setCurrent(updated)
    onChange(updated)
  }

  return (
    <div className="space-y-2.5">
      {current.map((section, i) => (
        <div
          key={section.title + i}
          className={`rounded-xl border overflow-hidden transition-colors ${
            section.accepted
              ? 'border-emerald-500/25 bg-emerald-500/5'
              : 'border-white/[0.06] bg-slate-900/60'
          }`}
        >
          <div
            className="flex items-center justify-between px-4 py-3 cursor-pointer"
            onClick={() => toggle(i)}
          >
            <div className="min-w-0 flex-1">
              <span className={`font-medium text-sm ${section.accepted ? 'text-slate-100' : 'text-slate-400'}`}>
                {section.title}
              </span>
              {section.changes && (
                <p className="text-xs text-slate-500 mt-0.5 truncate">{section.changes}</p>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0 ml-3">
              <button
                onClick={(e) => { e.stopPropagation(); update(i, 'accepted', !section.accepted) }}
                className={`p-1.5 rounded-lg transition-all ${
                  section.accepted
                    ? 'text-emerald-400 bg-emerald-500/15 hover:bg-emerald-500/25'
                    : 'text-slate-600 bg-white/5 hover:bg-white/10 hover:text-slate-400'
                }`}
                title={section.accepted ? 'Click to exclude' : 'Click to include'}
              >
                {section.accepted ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
              </button>
              {expanded[i]
                ? <ChevronUp className="w-4 h-4 text-slate-600" />
                : <ChevronDown className="w-4 h-4 text-slate-600" />
              }
            </div>
          </div>

          {expanded[i] && (
            <div className="px-4 pb-4 grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-white/[0.05]">
              <div className="pt-3">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Original</p>
                <div className="text-xs text-slate-400 bg-slate-800/60 border border-white/[0.05] rounded-lg p-3 whitespace-pre-wrap min-h-[100px] leading-relaxed">
                  {section.original || 'N/A'}
                </div>
              </div>
              <div className="pt-3">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Tailored (editable)</p>
                  <button
                    onClick={() => update(i, 'edited', toStr(section.tailored))}
                    className="text-xs text-slate-600 hover:text-slate-400 flex items-center gap-1 transition-colors"
                    title="Reset to AI suggestion"
                  >
                    <RotateCcw className="w-3 h-3" /> Reset
                  </button>
                </div>
                <textarea
                  className="textarea text-xs min-h-[100px]"
                  value={section.edited}
                  onChange={(e) => update(i, 'edited', e.target.value)}
                />
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
