import { useNavigate } from 'react-router-dom'
import { Building2, Calendar, Trash2 } from 'lucide-react'

const STATUS = {
  draft:     { cls: 'bg-slate-700/60 text-slate-400',        label: 'Draft'     },
  applied:   { cls: 'bg-blue-500/15 text-blue-400',          label: 'Applied'   },
  interview: { cls: 'bg-violet-500/15 text-violet-400',      label: 'Interview' },
  offer:     { cls: 'bg-emerald-500/15 text-emerald-400',    label: 'Offer'     },
  rejected:  { cls: 'bg-red-500/15 text-red-400',            label: 'Rejected'  },
}

const SCORE_COLOR = (n) =>
  n >= 75 ? 'text-emerald-400' : n >= 50 ? 'text-amber-400' : 'text-red-400'

export default function ApplicationCard({ app, onStatusChange, onDelete, selected, onSelect, selectMode }) {
  const navigate = useNavigate()

  const handleCardClick = () => {
    if (selectMode) { onSelect(app.id); return }
    navigate(`/review/${app.id}`)
  }

  return (
    <div
      onClick={handleCardClick}
      className={`relative rounded-2xl border p-5 cursor-pointer transition-all duration-200 group
        ${selected
          ? 'bg-indigo-500/10 border-indigo-500/40 shadow-glow-sm'
          : 'bg-slate-900/80 border-white/[0.07] hover:border-white/15 hover:bg-slate-900'
        }`}
      style={{ backdropFilter: 'blur(8px)', boxShadow: selected ? undefined : '0 1px 2px rgba(0,0,0,0.4), 0 4px 12px rgba(0,0,0,0.25)' }}
    >
      {/* Checkbox */}
      <div
        onClick={e => { e.stopPropagation(); onSelect(app.id) }}
        className={`absolute top-4 right-4 w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all
          ${selected ? 'bg-indigo-500 border-indigo-500' : `border-slate-600 bg-transparent ${selectMode ? 'opacity-100' : 'opacity-0 group-hover:opacity-60'}`}`}
      >
        {selected && (
          <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        )}
      </div>

      {/* Title */}
      <div className="flex items-start gap-2 pr-7 mb-3">
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-slate-100 truncate text-sm">{app.jobTitle}</h3>
          <div className="flex items-center gap-1 text-slate-500 text-xs mt-0.5">
            <Building2 className="w-3 h-3 shrink-0" />
            <span className="truncate">{app.company}</span>
          </div>
        </div>
        {app.matchScore != null && (
          <span className={`text-sm font-bold shrink-0 ${SCORE_COLOR(app.matchScore)}`}>
            {app.matchScore}%
          </span>
        )}
      </div>

      {/* Bottom row */}
      <div className="flex items-center gap-2" onClick={e => e.stopPropagation()}>
        <select
          value={app.status}
          onChange={e => onStatusChange(app.id, e.target.value)}
          className={`text-xs font-medium px-2.5 py-1 rounded-full border-0 cursor-pointer focus:outline-none focus:ring-1 focus:ring-indigo-500/40 ${STATUS[app.status]?.cls || STATUS.draft.cls}`}
        >
          {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>

        {app.createdAt && (
          <span className="text-[11px] text-slate-600 flex items-center gap-1 ml-auto">
            <Calendar className="w-3 h-3" />
            {new Date(app.createdAt).toLocaleDateString()}
          </span>
        )}

        {!selectMode && (
          <button
            onClick={e => { e.stopPropagation(); onDelete(app.id) }}
            className="text-slate-600 hover:text-red-400 transition-colors p-0.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  )
}
