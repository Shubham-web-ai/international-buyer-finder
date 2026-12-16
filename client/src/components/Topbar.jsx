import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const titles = {
  '/': { title: 'Dashboard', subtitle: 'Overview of your buyer pipeline' },
  '/dashboard': { title: 'Dashboard', subtitle: 'Overview of your buyer pipeline' },
  '/find-buyers': { title: 'Find Buyers', subtitle: 'Search potential international buyers by product and market' },
  '/buyers': { title: 'Buyer Management', subtitle: 'Search, filter, and manage buyer records' },
  '/buyers/new': { title: 'Add Buyer', subtitle: 'Create a new international buyer record' },
  '/buyers/add': { title: 'Add Buyer', subtitle: 'Create a new international buyer record' },
  '/export': { title: 'Export Data', subtitle: 'Download your buyer records' },
};

export default function Topbar({ onMenuClick }) {
  const location = useLocation();
  const { user, logout, isAuthenticated } = useAuth();
  // Handle dynamic edit route
  const meta = titles[location.pathname] || (location.pathname.includes('/edit')
    ? { title: 'Edit Buyer', subtitle: 'Update buyer details' }
    : location.pathname.startsWith('/buyers/')
      ? { title: 'Buyer Details', subtitle: 'View buyer information' }
      : { title: 'Buyer Finder', subtitle: 'International buyer management' });

  const initials = (user?.name || user?.email || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-4 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6">
      <button
        onClick={onMenuClick}
        className="rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 lg:hidden"
        aria-label="Open menu"
      >
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      <div className="min-w-0">
        <h1 className="truncate text-base font-semibold text-slate-900">{meta.title}</h1>
        <p className="hidden truncate text-xs text-slate-500 sm:block">{meta.subtitle}</p>
      </div>

      <div className="ml-auto flex items-center gap-3">
        <div className={`hidden items-center gap-2 rounded-full border px-3 py-1.5 text-xs sm:flex ${
          isAuthenticated
            ? 'border-green-200 bg-green-50 text-green-700'
            : 'border-amber-200 bg-amber-50 text-amber-700'
        }`}>
          <span className={`inline-block h-2 w-2 rounded-full ${isAuthenticated ? 'bg-green-500' : 'bg-amber-500'}`}></span>
          {isAuthenticated ? 'Secure session' : 'Public demo view'}
        </div>
        <div className="hidden sm:block text-right">
          <p className="text-xs font-medium text-slate-800 leading-tight">{user?.name || 'Guest'}</p>
          <p className="text-[11px] text-slate-500 leading-tight">{user?.email || 'Browsing demo data'}</p>
        </div>
        <div className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-semibold text-white ${isAuthenticated ? 'bg-brand-600' : 'bg-slate-500'}`} title={user?.email || 'Guest'}>
          {isAuthenticated ? initials || 'U' : 'G'}
        </div>
        {isAuthenticated ? (
          <button
            onClick={logout}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Logout
          </button>
        ) : (
          <Link
            to="/login"
            state={{ from: location, authMessage: 'Please sign in to continue.' }}
            className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-700"
          >
            Sign in
          </Link>
        )}
      </div>
    </header>
  );
}
