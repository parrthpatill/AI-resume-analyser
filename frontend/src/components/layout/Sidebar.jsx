import { NavLink } from 'react-router-dom';
import { HiOutlineHome, HiOutlineDocumentText, HiOutlineCloudUpload, HiOutlineBriefcase, HiOutlineLogout, HiOutlineMenu, HiOutlineX } from 'react-icons/hi';
import { useState } from 'react';
import { useAuthStore } from '../../stores/authStore';

const navItems = [
  { to: '/', icon: HiOutlineHome, label: 'Dashboard' },
  { to: '/upload', icon: HiOutlineCloudUpload, label: 'Upload Resume' },
  { to: '/resumes', icon: HiOutlineDocumentText, label: 'My Resumes' },
  { to: '/job-match', icon: HiOutlineBriefcase, label: 'Job Matching' },
];

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);

  return (
    <>
      {/* Mobile toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 rounded-lg bg-surface border border-border shadow-sm"
      >
        {collapsed ? <HiOutlineX size={20} /> : <HiOutlineMenu size={20} />}
      </button>

      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 flex flex-col
          bg-surface border-r border-border transition-transform duration-300
          ${collapsed ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          w-64 lg:w-64`}
      >
        {/* Logo */}
        <div className="p-6 border-b border-border">
          <h1 className="text-xl font-bold text-primary">ResumeAI</h1>
          <p className="text-xs text-text-secondary mt-1">Your career companion</p>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setCollapsed(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-200
                ${isActive
                  ? 'bg-primary-light text-primary'
                  : 'text-text-secondary hover:bg-surface-alt hover:text-text'
                }`
              }
            >
              <Icon size={20} />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* User section */}
        {user && (
          <div className="p-4 border-t border-border">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 rounded-full bg-primary-light flex items-center justify-center text-primary font-medium text-sm">
                {user.full_name?.[0]?.toUpperCase() || 'U'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-text truncate">{user.full_name}</p>
                <p className="text-xs text-text-secondary truncate">{user.email}</p>
              </div>
            </div>
            <button
              onClick={logout}
              className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-sm text-text-secondary hover:bg-surface-alt hover:text-error transition-colors"
            >
              <HiOutlineLogout size={18} />
              Sign out
            </button>
          </div>
        )}
      </aside>

      {/* Mobile overlay */}
      {collapsed && (
        <div
          className="fixed inset-0 z-30 bg-black/20 lg:hidden"
          onClick={() => setCollapsed(false)}
        />
      )}
    </>
  );
}
