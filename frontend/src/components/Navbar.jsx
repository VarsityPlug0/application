import { Link, useLocation, useNavigate } from 'react-router-dom'
import { FileText, PlusCircle, LayoutDashboard, LogOut, Shield, Zap } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function Navbar() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { user, logout, isAdmin } = useAuth()

  const handleLogout = () => { logout(); navigate('/login') }

  const navLink = (to, Icon, label) => {
    const active = pathname === to
    return (
      <Link
        to={to}
        className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all min-h-[40px] ${
          active
            ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/20'
            : 'text-slate-400 hover:text-slate-200 hover:bg-white/6'
        }`}
      >
        <Icon className="w-4 h-4" />
        <span className="hidden sm:inline">{label}</span>
      </Link>
    )
  }

  return (
    <nav className="sticky top-0 z-50 border-b border-white/[0.07]"
      style={{ background: 'rgba(8,13,28,0.85)', backdropFilter: 'blur(16px)' }}
    >
      <div className="max-w-6xl mx-auto px-4 flex items-center justify-between h-14">
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-glow-sm">
            <Zap className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-slate-100 hidden xs:inline group-hover:text-gradient transition-all">CV Tailor</span>
        </Link>

        <div className="flex items-center gap-1.5">
          {navLink('/', LayoutDashboard, 'Dashboard')}
          {isAdmin && navLink('/admin', Shield, 'Admin')}

          <Link
            to="/new"
            className="btn-primary text-sm min-h-[40px] ml-1"
          >
            <PlusCircle className="w-4 h-4 mr-1.5" />
            <span className="hidden sm:inline">New Application</span>
            <span className="sm:hidden">New</span>
          </Link>

          {user && (
            <div className="flex items-center gap-2 ml-2 pl-3 border-l border-white/10">
              <div className="hidden md:flex flex-col items-end">
                <span className="text-xs font-medium text-slate-200 max-w-[100px] truncate">{user.name}</span>
                {isAdmin && <span className="text-[10px] text-indigo-400">Admin</span>}
              </div>
              <button
                onClick={handleLogout}
                title="Sign out"
                className="text-slate-500 hover:text-slate-300 p-1.5 rounded-lg hover:bg-white/6 transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  )
}
