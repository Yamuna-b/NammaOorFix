import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  if (!user) return null;

  const isOfficer = (user.role === 'official' && user.isVerified) || user.role === 'admin';
  const isAdmin = user.role === 'admin';

  const navItems = [
    { to: '/user-view', label: 'Citizen Feed', show: true },
    { to: '/report', label: 'Report Issue', show: true },
    { to: '/my-issues', label: 'My Issues', show: true },
    { to: '/feed', label: 'Public Feed', show: true },
    { to: '/official-view', label: 'Officer Dashboard', show: isOfficer },
    { to: '/admin/dashboard', label: 'Admin Dashboard', show: isAdmin },
    { to: '/profile', label: 'Profile', show: true },
  ].filter((item) => item.show);

  const roleBadgeLabel = isAdmin
    ? 'Admin'
    : user.role === 'official'
    ? user.department
      ? `Officer • ${user.department}`
      : 'Officer'
    : 'Citizen';

  const roleBadgeClass = isAdmin
    ? 'bg-purple-100 text-purple-800'
    : user.role === 'official'
    ? 'bg-blue-100 text-blue-800'
    : 'bg-green-100 text-green-800';

  return (
    <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link to={isAdmin ? '/admin/dashboard' : isOfficer ? '/official-view' : '/user-view'} className="text-xl font-bold text-gray-900 flex items-center gap-1.5">
              <span className="text-red-600">Namma</span>OorFix
            </Link>

            <nav className="hidden lg:flex items-center space-x-5" aria-label="Primary Navigation">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `text-sm font-medium transition-colors ${
                      isActive ? 'text-red-600' : 'text-gray-600 hover:text-red-600'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <span className={`hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${roleBadgeClass}`}>
              {roleBadgeLabel}
            </span>
            <div className="flex items-center gap-2">
              <span className="hidden sm:inline text-sm text-gray-700 font-medium">{user.name}</span>
              <div className="w-8 h-8 bg-gradient-to-r from-red-500 to-yellow-500 rounded-full flex items-center justify-center text-white text-sm font-semibold shadow-sm">
                {user.name.charAt(0).toUpperCase()}
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="px-3 py-1.5 bg-gray-50 hover:bg-red-50 hover:text-red-600 text-gray-700 rounded-lg text-sm font-medium transition-colors border border-gray-200 cursor-pointer"
            >
              Logout
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="lg:hidden p-2 rounded-md text-gray-600 hover:bg-gray-100"
              aria-label="Toggle navigation menu"
            >
              ☰
            </button>
          </div>
        </div>

        {mobileOpen && (
          <nav className="lg:hidden mt-3 pt-3 border-t border-gray-100 flex flex-col space-y-2">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `px-2 py-1.5 rounded text-sm font-medium ${
                    isActive ? 'bg-red-50 text-red-600' : 'text-gray-700 hover:bg-gray-50'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        )}
      </div>
    </header>
  );
}
