import { CheckCircle, AlertCircle, Tag } from 'lucide-react'

export default function ScoreCard({ analysis }) {
  const { score, strengths, gaps, keywords, summary } = analysis

  const color = score >= 75 ? 'green' : score >= 50 ? 'yellow' : 'red'
  const colorClasses = {
    green: { ring: 'text-green-600', bg: 'bg-green-50', border: 'border-green-200', badge: 'bg-green-100 text-green-800' },
    yellow: { ring: 'text-yellow-600', bg: 'bg-yellow-50', border: 'border-yellow-200', badge: 'bg-yellow-100 text-yellow-800' },
    red: { ring: 'text-red-600', bg: 'bg-red-50', border: 'border-red-200', badge: 'bg-red-100 text-red-800' },
  }[color]

  return (
    <div className="card">
      <div className="flex items-center gap-6 mb-6">
        <div className={`text-6xl font-bold ${colorClasses.ring}`}>{score}%</div>
        <div>
          <h3 className="font-semibold text-lg">Match Score</h3>
          <p className="text-gray-600 text-sm">{summary}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <h4 className="font-medium text-sm text-gray-700 mb-2 flex items-center gap-1">
            <CheckCircle className="w-4 h-4 text-green-500" /> Strengths
          </h4>
          <ul className="space-y-1">
            {strengths.map((s, i) => (
              <li key={i} className="text-xs text-gray-600 bg-green-50 rounded px-2 py-1">{s}</li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="font-medium text-sm text-gray-700 mb-2 flex items-center gap-1">
            <AlertCircle className="w-4 h-4 text-orange-500" /> Gaps
          </h4>
          <ul className="space-y-1">
            {gaps.map((g, i) => (
              <li key={i} className="text-xs text-gray-600 bg-orange-50 rounded px-2 py-1">{g}</li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="font-medium text-sm text-gray-700 mb-2 flex items-center gap-1">
            <Tag className="w-4 h-4 text-blue-500" /> Key Keywords
          </h4>
          <div className="flex flex-wrap gap-1">
            {keywords.map((k, i) => (
              <span key={i} className="text-xs bg-blue-50 text-blue-700 rounded px-2 py-0.5">{k}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
