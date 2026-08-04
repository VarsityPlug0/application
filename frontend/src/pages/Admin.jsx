import { useState, useEffect } from 'react'
import { Users, LayoutDashboard, FileText, Trash2, Shield, ShieldOff, Loader2 } from 'lucide-react'
import { adminApi } from '../api'
import ConfirmModal from '../components/ConfirmModal'

export default function Admin() {
  const [stats, setStats]   = useState(null)
  const [users, setUsers]   = useState([])
  const [loading, setLoading] = useState(true)
  const [confirm, setConfirm] = useState(null) // { type: 'delete'|'role', user, role? }

  useEffect(() => {
    Promise.all([adminApi.stats(), adminApi.users()])
      .then(([s, u]) => { setStats(s.data); setUsers(u.data) })
      .finally(() => setLoading(false))
  }, [])

  const handleRoleToggle = (user) => {
    const newRole = user.role === 'admin' ? 'user' : 'admin'
    setConfirm({ type: 'role', user, role: newRole })
  }

  const handleDelete = (user) => {
    setConfirm({ type: 'delete', user })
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
        <Loader2 className="w-8 h-8 animate-spin text-brand-600" />
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Admin Panel</h1>
        <p className="text-gray-500 text-sm">Manage users and view platform stats</p>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-3 gap-4 mb-8">
          {[
            { label: 'Users',        value: stats.userCount,  icon: Users,          color: 'text-brand-600 bg-brand-50' },
            { label: 'Applications', value: stats.appCount,   icon: LayoutDashboard, color: 'text-purple-600 bg-purple-50' },
            { label: 'CVs',          value: stats.cvCount,    icon: FileText,        color: 'text-green-600 bg-green-50' },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className={`card p-4 ${color}`}>
              <Icon className="w-5 h-5 mb-1" />
              <div className="text-2xl font-bold">{value}</div>
              <div className="text-sm">{label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Users table */}
      <div className="card p-0 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="font-semibold">Users</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
              <tr>
                <th className="px-5 py-3 text-left">User</th>
                <th className="px-5 py-3 text-left">Role</th>
                <th className="px-5 py-3 text-left">Apps</th>
                <th className="px-5 py-3 text-left">CVs</th>
                <th className="px-5 py-3 text-left">Joined</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {users.map(u => (
                <tr key={u.id} className="hover:bg-gray-50">
                  <td className="px-5 py-3">
                    <div className="font-medium">{u.name}</div>
                    <div className="text-gray-400 text-xs">{u.email}</div>
                  </td>
                  <td className="px-5 py-3">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${u.role === 'admin' ? 'bg-brand-100 text-brand-700' : 'bg-gray-100 text-gray-600'}`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-gray-600">{u._count.applications}</td>
                  <td className="px-5 py-3 text-gray-600">{u._count.cvs}</td>
                  <td className="px-5 py-3 text-gray-400">{new Date(u.createdAt).toLocaleDateString()}</td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2 justify-end">
                      <button
                        onClick={() => handleRoleToggle(u)}
                        title={u.role === 'admin' ? 'Remove admin' : 'Make admin'}
                        className="text-gray-400 hover:text-brand-600 transition-colors"
                      >
                        {u.role === 'admin' ? <ShieldOff className="w-4 h-4" /> : <Shield className="w-4 h-4" />}
                      </button>
                      <button
                        onClick={() => handleDelete(u)}
                        className="text-gray-400 hover:text-red-500 transition-colors"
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
