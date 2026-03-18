import { Link, useLocation } from 'react-router-dom'
import { FileText, PlusCircle, LayoutDashboard } from 'lucide-react'

export default function Navbar() {
  const { pathname } = useLocation()
  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 flex items-center justify-between h-16">
        <Link to="/" className="flex items-center gap-2 font-bold text-brand-700 text-xl">
          <FileText className="w-6 h-6" />
          CV Tailor
        </Link>
        <div className="flex items-center gap-2">
          <Link
            to="/"
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
              pathname === '/'
                ? 'bg-brand-50 text-brand-700'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            Dashboard
          </Link>
          <Link
            to="/new"
            className="flex items-center gap-1.5 btn-primary text-sm"
          >
            <PlusCircle className="w-4 h-4" />
            New Application
          </Link>
        </div>
      </div>
    </nav>
  )
}
