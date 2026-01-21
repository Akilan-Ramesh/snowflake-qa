import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function Navbar() {
  const location = useLocation()
  const { user, logout, isAdmin } = useAuth()

  const isActive = (path) => {
    if (path === '/dashboard') return location.pathname === '/dashboard'
    return location.pathname.startsWith(path)
  }

  const linkClass = (path) => `px-3 py-2 rounded-lg transition-colors text-sm ${
    isActive(path)
      ? 'bg-snowflake-blue text-white'
      : 'text-gray-600 hover:bg-gray-100'
  }`

  return (
    <nav className="bg-white shadow-sm border-b">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <Link to="/dashboard" className="flex items-center space-x-2">
            <svg className="w-8 h-8 text-snowflake-blue" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2L9.19 8.63L2 9.24L7.46 13.97L5.82 21L12 17.27L18.18 21L16.54 13.97L22 9.24L14.81 8.63L12 2Z"/>
            </svg>
            <span className="font-bold text-xl text-snowflake-dark">Snowflake Q&A</span>
          </Link>

          <div className="flex items-center space-x-1">
            {isAdmin ? (
              <>
                <Link to="/admin" className={linkClass('/admin')}>Dashboard</Link>
                <Link to="/admin/questions" className={linkClass('/admin/questions')}>Questions</Link>
              </>
            ) : (
              <>
                <Link to="/dashboard" className={linkClass('/dashboard')}>Dashboard</Link>
                <Link to="/practice" className={linkClass('/practice')}>Practice</Link>
                <Link to="/quiz" className={linkClass('/quiz')}>Quiz</Link>
                <Link to="/tags" className={linkClass('/tags')}>My Tags</Link>
              </>
            )}

            <div className="ml-3 flex items-center space-x-3 pl-3 border-l">
              <span className="text-sm text-gray-600">
                {user?.username}
                {isAdmin && <span className="ml-1 px-2 py-0.5 text-xs bg-purple-100 text-purple-700 rounded-full">Admin</span>}
              </span>
              <button
                onClick={logout}
                className="px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 rounded-lg"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>
    </nav>
  )
}

export default Navbar
