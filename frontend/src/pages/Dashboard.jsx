import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { PlusCircle, FileText, Trash2, CheckSquare, Square, X, Zap } from 'lucide-react'
import { applicationsApi } from '../api'
import ApplicationCard from '../components/ApplicationCard'
import ConfirmModal from '../components/ConfirmModal'

export default function Dashboard() {
  const [apps, setApps]             = useState([])
  const [loading, setLoading]       = useState(true)
  const [error, setError]           = useState('')
  const [filter, setFilter]         = useState('all')
  const [selected, setSelected]     = useState(new Set())
  const [selectMode, setSelectMode] = useState(false)
  const [deleting, setDeleting]     = useState(false)
  const [confirm, setConfirm]       = useState(null)

  useEffect(() => {
    applicationsApi.list()
      .then(({ data }) => setApps(data))
      .catch(() => setError('Failed to load applications. Please refresh.'))
      .finally(() => setLoading(false))
  }, [])

  const handleStatusChange = async (id, status) => {
    const prev = apps.find(a => a.id === id)
    setApps(apps => apps.map(a => a.id === id ? { ...a, status } : a))
    try { await applicationsApi.update(id, { status }) }
    catch { setApps(apps => apps.map(a => a.id === id ? { ...a, status: prev.status } : a)) }
  }

  const handleDelete = async (id) => {
    await applicationsApi.delete(id)
    setApps(prev => prev.filter(a => a.id !== id))
    setSelected(prev => { const s = new Set(prev); s.delete(id); return s })
  }

  const handleDeleteSelected = async () => {
    setDeleting(true)
    try {
      await Promise.all([...selected].map(id => applicationsApi.delete(id)))
      setApps(prev => prev.filter(a => !selected.has(a.id)))
      setSelected(new Set())
      setSelectMode(false)
    } finally { setDeleting(false); setConfirm(null) }
  }

  const toggleSelect = (id) => setSelected(prev => {
    const s = new Set(prev); s.has(id) ? s.delete(id) : s.add(id); return s
  })

  const toggleSelectAll = () => {
    const ids = filtered.map(a => a.id)
    const all = ids.every(id => selected.has(id))
    setSelected(prev => { const s = new Set(prev); ids.forEach(id => all ? s.delete(id) : s.add(id)); return s })
  }

  const counts   = apps.reduce((acc, a) => ({ ...acc, [a.status]: (acc[a.status] || 0) + 1 }), {})
  const filtered = filter === 'all' ? apps : apps.filter(a => a.status === filter)
  const allVisibleSelected = filtered.length > 0 && filtered.every(a => selected.has(a.id))

  if (loading) return (
    <div className="flex justify-center py-24">
      <div className="w-8 h-8 rounded-full border-2 border-indigo-500/30 border-t-indigo-500 animate-spin" />
    </div>
  )

  if (error) return <div className="text-center py-20 text-red-400">{error}</div>

  const STATS = [
    { label: 'Applied',   key: 'applied',   from: '#3b82f6', to: '#6366f1' },
    { label: 'Interview', key: 'interview', from: '#8b5cf6', to: '#ec4899' },
    { label: 'Offer',     key: 'offer',     from: '#10b981', to: '#06b6d4' },
    { label: 'Rejected',  key: 'rejected',  from: '#f97316', to: '#ef4444' },
  ]

  const FILTERS = ['all', 'applied', 'interview', 'offer', 'rejected', 'draft']

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Applications</h1>
          <p className="text-slate-500 text-sm mt-0.5">{apps.length} total tracked</p>
        </div>
        <div className="flex items-center gap-2">
          {apps.length > 0 && !selectMode && (
            <button onClick={() => setSelectMode(true)} className="btn-secondary text-sm gap-1.5">
              <CheckSquare className="w-4 h-4" /> Select
            </button>
          )}
          <Link to="/new" className="btn-primary gap-2">
            <PlusCircle className="w-4 h-4" />
            <span className="hidden xs:inline">New Application</span>
            <span className="xs:hidden">New</span>
          </Link>
        </div>
      </div>

      {/* Select toolbar */}
      {selectMode && (
        <div className="flex items-center gap-3 mb-5 p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl">
          <button onClick={toggleSelectAll} className="flex items-center gap-1.5 text-sm font-medium text-indigo-400 hover:text-indigo-300">
            {allVisibleSelected ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
            {allVisibleSelected ? 'Deselect all' : 'Select all'}
          </button>
          <span className="text-sm text-slate-500">
            {selected.size > 0 ? `${selected.size} selected` : 'Click cards to select'}
          </span>
          <div className="ml-auto flex items-center gap-2">
            {selected.size > 0 && (
              <button
                onClick={() => setConfirm({ type: 'bulk' })}
                disabled={deleting}
                className="btn-danger text-sm gap-1.5 disabled:opacity-50"
              >
                <Trash2 className="w-4 h-4" />
                {deleting ? 'Deleting...' : `Delete ${selected.size}`}
              </button>
            )}
            <button onClick={() => { setSelectMode(false); setSelected(new Set()) }} className="text-slate-500 hover:text-slate-300 p-1">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Stats */}
      {apps.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          {STATS.map(({ label, key, from, to }) => (
            <div key={key} className="card-sm relative overflow-hidden">
              <div className="absolute inset-0 opacity-5 rounded-xl"
                style={{ background: `linear-gradient(135deg, ${from}, ${to})` }} />
              <div className="text-2xl font-bold" style={{ background: `linear-gradient(135deg, ${from}, ${to})`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                {counts[key] || 0}
              </div>
              <div className="text-xs font-medium text-slate-400 mt-0.5">{label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Filter tabs */}
      <div className="flex gap-1.5 mb-5 overflow-x-auto pb-1">
        {FILTERS.map(s => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
              filter === s
                ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                : 'text-slate-500 hover:text-slate-300 hover:bg-white/5 border border-transparent'
            }`}
          >
            {s === 'all' ? `All (${apps.length})` : `${s.charAt(0).toUpperCase() + s.slice(1)} (${counts[s] || 0})`}
          </button>
        ))}
      </div>

      {/* Cards */}
      {filtered.length === 0 ? (
        <div className="text-center py-20">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 mb-5">
            <Zap className="w-7 h-7 text-indigo-400" />
          </div>
          <p className="text-slate-300 font-semibold text-lg">No applications yet</p>
          <p className="text-slate-500 text-sm mt-1 mb-6">Create your first tailored application</p>
          <Link to="/new" className="btn-primary gap-2">
            <PlusCircle className="w-4 h-4" /> New Application
          </Link>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map(app => (
            <ApplicationCard
              key={app.id}
              app={app}
              selected={selected.has(app.id)}
              selectMode={selectMode}
              onSelect={toggleSelect}
              onStatusChange={handleStatusChange}
              onDelete={(id) => setConfirm({ type: 'single', id })}
            />
          ))}
        </div>
      )}

      {confirm && (
        <ConfirmModal
          message={
            confirm.type === 'bulk'
              ? `Delete ${selected.size} application${selected.size > 1 ? 's' : ''}? This cannot be undone.`
              : 'Delete this application? This cannot be undone.'
          }
          onConfirm={confirm.type === 'bulk' ? handleDeleteSelected : async () => { await handleDelete(confirm.id); setConfirm(null) }}
          onCancel={() => setConfirm(null)}
        />
      )}
    </div>
  )
}
