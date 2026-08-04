import { CheckCircle2, AlertCircle, Tag } from 'lucide-react'

export default function ScoreCard({ analysis }) {
  const { score, strengths, gaps, keywords, summary } = analysis

  const scoreColor =
    score >= 75 ? { text: 'text-emerald-400', from: '#10b981', to: '#06b6d4', bg: 'bg-emerald-500/10 border-emerald-500/20' } :
    score >= 50 ? { text: 'text-amber-400',   from: '#f59e0b', to: '#f97316', bg: 'bg-amber-500/10 border-amber-500/20'   } :
                  { text: 'text-red-400',      from: '#ef4444', to: '#f97316', bg: 'bg-red-500/10 border-red-500/20'       }

  return (
    <div className="card">
      <div className="flex items-center gap-5 mb-6">
        {/* Score circle */}
        <div className="relative shrink-0">
          <svg width="72" height="72" viewBox="0 0 72 72">
            <circle cx="36" cy="36" r="30" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="6" />
            <circle
              cx="36" cy="36" r="30"
              fill="none"
              stroke="url(#scoreGrad)"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={`${2 * Math.PI * 30}`}
              strokeDashoffset={`${2 * Math.PI * 30 * (1 - score / 100)}`}
              transform="rotate(-90 36 36)"
              style={{ transition: 'stroke-dashoffset 1s ease' }}
            />
            <defs>
              <linearGradient id="scoreGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={scoreColor.from} />
                <stop offset="100%" stopColor={scoreColor.to} />
              </linearGradient>
            </defs>
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className={`text-lg font-bold ${scoreColor.text}`}>{score}%</span>
          </div>
        </div>

        <div>
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-semibold text-slate-100">Match Score</h3>
            <span className={`text-xs px-2 py-0.5 rounded-full border ${scoreColor.bg} ${scoreColor.text} font-medium`}>
              {score >= 75 ? 'Strong' : score >= 50 ? 'Moderate' : 'Weak'}
            </span>
          </div>
          <p className="text-slate-400 text-sm leading-relaxed">{summary}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Strengths
          </h4>
          <ul className="space-y-1.5">
            {(strengths || []).map((s, i) => (
              <li key={i} className="text-xs text-slate-300 bg-emerald-500/8 border border-emerald-500/15 rounded-lg px-2.5 py-1.5">{s}</li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 text-amber-400" /> Gaps
          </h4>
          <ul className="space-y-1.5">
            {(gaps || []).map((g, i) => (
              <li key={i} className="text-xs text-slate-300 bg-amber-500/8 border border-amber-500/15 rounded-lg px-2.5 py-1.5">{g}</li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <Tag className="w-3.5 h-3.5 text-indigo-400" /> Keywords
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {(keywords || []).map((k, i) => (
              <span key={i} className="text-xs bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 rounded-full px-2.5 py-0.5">{k}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
