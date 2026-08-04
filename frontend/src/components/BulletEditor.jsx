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

  // Sync when chat adds/updates sections from outside
  useEffect(() => {
    const updated = build(sections)
    setCurrent(updated)
    // Auto-expand any newly added sections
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
    <div className="space-y-3">
      {current.map((section, i) => (
        <div key={section.title + i} className={`border rounded-lg overflow-hidden ${section.accepted ? 'border-green-200' : 'border-gray-200'}`}>
          <div
            className={`flex items-center justify-between p-3 cursor-pointer ${section.accepted ? 'bg-green-50' : 'bg-gray-50'}`}
            onClick={() => toggle(i)}
          >
            <div>
              <span className="font-medium text-sm">{section.title}</span>
              {section.changes && (
                <p className="text-xs text-gray-500 mt-0.5">{section.changes}</p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={(e) => { e.stopPropagation(); update(i, 'accepted', !section.accepted) }}
                className={`p-1 rounded ${section.accepted ? 'text-green-600 hover:bg-green-100' : 'text-gray-400 hover:bg-gray-100'}`}
                title={section.accepted ? 'Accepted' : 'Click to accept'}
              >
                {section.accepted ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
              </button>
              {expanded[i] ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
            </div>
          </div>

          {expanded[i] && (
            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-medium text-gray-500 mb-1">Original</p>
                <div className="text-xs text-gray-600 bg-gray-50 rounded p-3 whitespace-pre-wrap min-h-[100px]">
                  {section.original || 'N/A'}
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <p className="text-xs font-medium text-gray-500">Tailored (editable)</p>
                  <button
                    onClick={() => update(i, 'edited', toStr(section.tailored))}
                    className="text-xs text-gray-400 hover:text-gray-600 flex items-center gap-1"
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
