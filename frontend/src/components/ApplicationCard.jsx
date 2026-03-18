import { useNavigate } from 'react-router-dom'
import { Building2, Calendar } from 'lucide-react'

const STATUS_STYLES = {
  draft:     'bg-gray-100 text-gray-700',
  applied:   'bg-blue-100 text-blue-700',
  interview: 'bg-purple-100 text-purple-700',
  offer:     'bg-green-100 text-green-700',
  rejected:  'bg-red-100 text-red-700',
}

export default function ApplicationCard({ app, onStatusChange, onDelete, selected, onSelect, selectMode }) {
  const navigate = useNavigate()
  const statusOptions = ['draft', 'applied', 'interview', 'offer', 'rejected']

  const handleCardClick = () => {
    if (selectMode) { onSelect(app.id); return }
    navigate(`/review/${app.id}`)
  }

  return (
    <div
      onClick={handleCardClick}
      className={`card hover:shadow-md transition-all cursor-pointer relative ${selected ? 'ring-2 ring-brand-500 bg-brand-50' : ''}`}
    >
      {/* Checkbox — shown in select mode or on hover */}
      <div
        onClick={(e) => { e.stopPropagation(); onSelect(app.id) }}
        className={`absolute top-3 right-3 w-5 h-5 rounded border-2 flex items-center justify-center transition-all
          ${selected
            ? 'bg-brand-600 border-brand-600'
            : selectMode ? 'border-gray-400 bg-white' : 'border-gray-200 bg-white opacity-0 group-hover:opacity-100'
          }`}
      >
        {selected && (
          <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        )}
      </div>

      <div className="flex items-start justify-between pr-7">
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold truncate">{app.jobTitle}</h3>
          <div className="flex items-center gap-1 text-gray-500 text-sm mt-0.5">
            <Building2 className="w-3.5 h-3.5" />
            <span className="truncate">{app.company}</span>
          </div>
        </div>
        {app.matchScore && (
          <div className={`text-sm font-bold ml-2 shrink-0 ${app.matchScore >= 75 ? 'text-green-600' : app.matchScore >= 50 ? 'text-yellow-600' : 'text-red-500'}`}>
            {app.matchScore}%
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 mt-3" onClick={(e) => e.stopPropagation()}>
        <select
          value={app.status}
          onChange={(e) => onStatusChange(app.id, e.target.value)}
          className={`text-xs font-medium px-2 py-1 rounded-full border-0 cursor-pointer ${STATUS_STYLES[app.status]}`}
        >
          {statusOptions.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
        </select>

        {app.createdAt && (
          <span className="text-xs text-gray-400 flex items-center gap-1 ml-auto">
            <Calendar className="w-3 h-3" />
            {new Date(app.createdAt).toLocaleDateString()}
          </span>
        )}

        {!selectMode && (
          <button
            onClick={(e) => { e.stopPropagation(); if (confirm('Delete this application?')) onDelete(app.id) }}
            className="text-xs text-red-400 hover:text-red-600 ml-2"
          >
            Delete
          </button>
        )}
      </div>
    </div>
  )
}
