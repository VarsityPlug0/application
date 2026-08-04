import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { PlusCircle, FileText, Trash2, CheckSquare, Square, X } from 'lucide-react'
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
  const [confirm, setConfirm]       = useState(null) // { type: 'single'|'bulk', id? }

  useEffect(() => {
    applicationsApi.list()
      .then(({ data }) => setApps(data))
      .catch(() => setError('Failed to load applications. Please refresh.'))
      .finally(() => setLoading(false))
  }, [])

  const handleStatusChange = async (id, status) => {
    const prev = apps.find(a => a.id === id)
    setApps(apps => apps.map(a => a.id === id ? { ...a, status } : a))
    try {
      await applicationsApi.update(id, { status })
    } catch {
      setApps(apps => apps.map(a => a.id === id ? { ...a, status: prev.status } : a))
    }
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
    } finally {
      setDeleting(false)
      setConfirm(null)
    }
  }

  const toggleSelect = (id) => {
    setSelected(prev => {
      const s = new Set(prev)
      s.has(id) ? s.delete(id) : s.add(id)
      return s
    })
  }

  const toggleSelectAll = () => {
    const visibleIds = filtered.map(a => a.id)
    const allSelected = visibleIds.every(id => selected.has(id))
    if (allSelected) {
      setSelected(prev => { const s = new Set(prev); visibleIds.forEach(id => s.delete(id)); return s })
    } else {
      setSelected(prev => { const s = new Set(prev); visibleIds.forEach(id => s.add(id)); return s })
    }
  }

  const exitSelectMode = () => { setSelectMode(false); setSelected(new Set()) }

  const counts   = apps.reduce((acc, a) => ({ ...acc, [a.status]: (acc[a.status] || 0) + 1 }), {})
  const filtered = filter === 'all' ? apps : apps.filter(a => a.status === filter)
  const allVisibleSelected = filtered.length > 0 && filtered.every(a => selected.has(a.id))

  if (loading) {
    return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600" /></div>
  }

  if (error) {
    return <div className="text-center py-20 text-red-500">{error}</div>
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Applications</h1>
          <p className="text-gray-500 text-sm">{apps.length} total</p>
        </div>
        <div className="flex items-center gap-2">
          {apps.length > 0 && !selectMode && (
            <button
              onClick={() => setSelectMode(true)}
              className="btn-secondary text-sm flex items-center gap-1.5"
            >
              <CheckSquare className="w-4 h-4" /> Select
            </button>
          )}
          <Link to="/new" className="btn-primary flex items-center gap-2">
            <PlusCircle className="w-4 h-4" /> New Application
          </Link>
        </div>
      </div>

      {/* Selection toolbar */}
      {selectMode && (
        <div className="flex items-center gap-3 mb-4 p-3 bg-brand-50 border border-brand-200 rounded-xl">
          <button onClick={toggleSelectAll} className="flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:text-brand-900">
            {allVisibleSelected ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
            {allVisibleSelected ? 'Deselect all' : 'Select all'}
          </button>
          <span className="text-sm text-gray-500">
            {selected.size > 0 ? `${selected.size} selected` : 'Click cards to select'}
          </span>
          <div className="ml-auto flex items-center gap-2">
            {selected.size > 0 && (
              <button
                onClick={() => setConfirm({ type: 'bulk' })}
                disabled={deleting}
                className="flex items-center gap-1.5 bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white text-sm font-medium px-3 py-1.5 rounded-lg transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                {deleting ? 'Deleting...' : `Delete ${selected.size}`}
              </button>
            )}
            <button onClick={exitSelectMode} className="text-gray-400 hover:text-gray-600 p-1">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Stats */}
      {apps.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          {[
            { label: 'Applied',   key: 'applied',   color: 'text-blue-600 bg-blue-50'    },
            { label: 'Interview', key: 'interview', color: 'text-purple-600 bg-purple-50' },
            { label: 'Offer',     key: 'offer',     color: 'text-green-600 bg-green-50'  },
            { label: 'Rejected',  key: 'rejected',  color: 'text-red-600 bg-red-50'      },
          ].map(({ label, key, color }) => (
            <div key={key} className={`card p-4 ${color}`}>
              <div className="text-2xl font-bold">{counts[key] || 0}</div>
              <div className="text-sm">{label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Filter tabs */}
      <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
        {['all', 'applied', 'interview', 'offer', 'rejected', 'draft'].map(s => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
              filter === s ? 'bg-brand-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}
          >
            {s === 'all' ? `All (${apps.length})` : `${s.charAt(0).toUpperCase() + s.slice(1)} (${counts[s] || 0})`}
          </button>
        ))}
      </div>

      {/* Cards */}
      {filtered.length === 0 ? (
        <div className="text-center py-16">
          <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 font-medium">No applications yet</p>
          <p className="text-gray-400 text-sm mb-4">Start by creating your first tailored application</p>
          <Link to="/new" className="btn-primary inline-flex items-center gap-2">
            <PlusCircle className="w-4 h-4" /> Create First Application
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
