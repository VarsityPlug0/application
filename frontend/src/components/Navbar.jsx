import { Link, useLocation, useNavigate } from 'react-router-dom'
import { FileText, PlusCircle, LayoutDashboard, LogOut, Shield } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function Navbar() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { user, logout, isAdmin } = useAuth()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 flex items-center justify-between h-16">
        <Link to="/" className="flex items-center gap-2 font-bold text-brand-700 text-xl">
          <FileText className="w-6 h-6" />
          <span className="hidden xs:inline">CV Tailor</span>
        </Link>

        <div className="flex items-center gap-2">
          <Link
            to="/"
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors min-h-[44px] ${
              pathname === '/' ? 'bg-brand-50 text-brand-700' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            <LayoutDashboard className="w-5 h-5" />
            <span className="hidden sm:inline">Dashboard</span>
          </Link>

          {isAdmin && (
            <Link
              to="/admin"
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors min-h-[44px] ${
                pathname === '/admin' ? 'bg-brand-50 text-brand-700' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              <Shield className="w-5 h-5" />
              <span className="hidden sm:inline">Admin</span>
            </Link>
          )}

          <Link to="/new" className="flex items-center gap-1.5 btn-primary text-sm min-h-[44px]">
            <PlusCircle className="w-5 h-5" />
            <span className="hidden sm:inline">New Application</span>
          </Link>

          {user && (
            <div className="flex items-center gap-2 ml-1 pl-3 border-l border-gray-200">
              <span className="hidden md:block text-sm text-gray-600 max-w-[120px] truncate">{user.name}</span>
              <button
                onClick={handleLogout}
                title="Sign out"
                className="text-gray-400 hover:text-gray-700 p-2 rounded-lg hover:bg-gray-100 transition-colors"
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
