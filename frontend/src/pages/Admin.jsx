import { useState, useEffect } from 'react'
import { Users, LayoutDashboard, FileText, Trash2, Shield, ShieldOff, Loader2 } from 'lucide-react'
import { adminApi } from '../api'
import ConfirmModal from '../components/ConfirmModal'

export default function Admin() {
  const [stats, setStats]     = useState(null)
  const [users, setUsers]     = useState([])
  const [loading, setLoading] = useState(true)
  const [confirm, setConfirm] = useState(null)

  useEffect(() => {
    Promise.all([adminApi.stats(), adminApi.users()])
      .then(([s, u]) => { setStats(s.data); setUsers(u.data) })
      .finally(() => setLoading(false))
  }, [])

  const handleRoleToggle = (user) => {
    const newRole = user.role === 'admin' ? 'user' : 'admin'
    setConfirm({ type: 'role', user, role: newRole })
  }

  const executeConfirm = async () => {
    if (!confirm) return
    try {
      if (confirm.type === 'role') {
        await adminApi.updateRole(confirm.user.id, confirm.role)
        setUsers(prev => prev.map(u => u.id === confirm.user.id ? { ...u, role: confirm.role } : u))
      } else {
        await adminApi.deleteUser(confirm.user.id)
        setUsers(prev => prev.filter(u => u.id !== confirm.user.id))
      }
    } catch (err) {
      alert(err.response?.data?.error || 'Action failed')
    } finally {
      setConfirm(null)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-8 h-8 rounded-full border-2 border-indigo-500/30 border-t-indigo-500 animate-spin" />
      </div>
    )
  }

  const STAT_CARDS = [
    { label: 'Users',        value: stats?.userCount, icon: Users,          from: '#6366f1', to: '#8b5cf6' },
    { label: 'Applications', value: stats?.appCount,  icon: LayoutDashboard, from: '#8b5cf6', to: '#ec4899' },
    { label: 'CVs',          value: stats?.cvCount,   icon: FileText,        from: '#10b981', to: '#06b6d4' },
  ]

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-100">Admin Panel</h1>
        <p className="text-slate-500 text-sm mt-0.5">Manage users and view platform stats</p>
      </div>

      {stats && (
        <div className="grid grid-cols-3 gap-4 mb-8">
          {STAT_CARDS.map(({ label, value, icon: Icon, from, to }) => (
            <div key={label} className="card-sm relative overflow-hidden">
              <div className="absolute inset-0 opacity-5 rounded-xl" style={{ background: `linear-gradient(135deg, ${from}, ${to})` }} />
              <Icon className="w-4 h-4 mb-2" style={{ color: from }} />
              <div
                className="text-2xl font-bold"
                style={{ background: `linear-gradient(135deg, ${from}, ${to})`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}
              >
                {value ?? 0}
              </div>
              <div className="text-xs font-medium text-slate-500 mt-0.5">{label}</div>
            </div>
          ))}
        </div>
      )}

      <div className="card p-0 overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.06]">
          <h2 className="font-semibold text-slate-100">Users</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/[0.06]">
                {['User', 'Role', 'Apps', 'CVs', 'Joined', ''].map(h => (
                  <th key={h} className={`px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider bg-slate-900/40 ${h ? 'text-left' : ''}`}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {users.map(u => (
                <tr key={u.id} className="hover:bg-white/[0.02] transition-colors">
                  <td className="px-5 py-3.5">
                    <div className="font-medium text-slate-200">{u.name}</div>
                    <div className="text-slate-600 text-xs mt-0.5">{u.email}</div>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                      u.role === 'admin'
                        ? 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/20'
                        : 'bg-slate-700/60 text-slate-400 border border-white/[0.06]'
                    }`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-slate-400">{u._count.applications}</td>
                  <td className="px-5 py-3.5 text-slate-400">{u._count.cvs}</td>
                  <td className="px-5 py-3.5 text-slate-600 text-xs">{new Date(u.createdAt).toLocaleDateString()}</td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2 justify-end">
                      <button
                        onClick={() => handleRoleToggle(u)}
                        title={u.role === 'admin' ? 'Remove admin' : 'Make admin'}
                        className="text-slate-600 hover:text-indigo-400 transition-colors p-1"
                      >
                        {u.role === 'admin' ? <ShieldOff className="w-4 h-4" /> : <Shield className="w-4 h-4" />}
                      </button>
                      <button
                        onClick={() => setConfirm({ type: 'delete', user: u })}
                        className="text-slate-600 hover:text-red-400 transition-colors p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {confirm && (
        <ConfirmModal
          message={
            confirm.type === 'delete'
              ? `Delete ${confirm.user.name} (${confirm.user.email}) and all their data?`
              : confirm.role === 'admin'
              ? `Make ${confirm.user.name} an admin?`
              : `Remove admin from ${confirm.user.name}?`
          }
          confirmLabel={confirm.type === 'delete' ? 'Delete' : 'Confirm'}
          danger={confirm.type === 'delete'}
          onConfirm={executeConfirm}
          onCancel={() => setConfirm(null)}
        />
      )}
    </div>
  )
}
