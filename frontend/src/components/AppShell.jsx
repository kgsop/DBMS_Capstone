import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3, ChevronRight, LayoutDashboard, LogOut, Menu, Settings2,
  Tags, WalletCards, X, ArrowLeftRight, Landmark,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { getErrorMessage } from '../services/api.js';

const navigation = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/income', label: 'Income', icon: ArrowLeftRight },
  { to: '/expenses', label: 'Expenses', icon: WalletCards },
  { to: '/categories', label: 'Categories', icon: Tags },
  { to: '/budgets', label: 'Budgets', icon: Landmark },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
];

export default function AppShell() {
  const { user, signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const navigate = useNavigate();

  async function handleSignOut() {
    setLogoutError('');
    try {
      await signOut();
      navigate('/login');
    } catch (error) {
      setLogoutError(getErrorMessage(error));
    }
  }

  return (
    <div className="min-h-screen bg-canvas">
      <header className="fixed inset-x-0 top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white px-4 md:hidden">
        <button className="icon-button" onClick={() => setMenuOpen(true)} aria-label="Open navigation"><Menu size={21} /></button>
        <Link to="/" className="flex items-center gap-2 font-bold tracking-tight text-ink">
          <span className="brand-mark">L</span> ledgerly
        </Link>
        <Link to="/settings" className="avatar">{user?.fullName?.[0]?.toUpperCase() || 'U'}</Link>
      </header>

      {menuOpen && <button className="fixed inset-0 z-40 bg-slate-950/30 md:hidden" onClick={() => setMenuOpen(false)} aria-label="Close navigation" />}
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="flex h-16 items-center justify-between px-6">
          <Link to="/" className="flex items-center gap-2.5 font-bold tracking-tight text-ink" onClick={() => setMenuOpen(false)}>
            <span className="brand-mark">L</span><span className="text-lg">ledgerly</span>
          </Link>
          <button className="icon-button md:hidden" onClick={() => setMenuOpen(false)} aria-label="Close navigation"><X size={19} /></button>
        </div>
        <div className="mx-4 mt-5 rounded-xl bg-slate-50 p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Personal workspace</p>
          <div className="mt-2 flex items-center gap-2.5">
            <span className="avatar">{user?.fullName?.[0]?.toUpperCase() || 'U'}</span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink">{user?.fullName}</p>
              <p className="truncate text-xs text-muted">{user?.currencyCode} account</p>
            </div>
            <ChevronRight className="ml-auto text-slate-400" size={16} />
          </div>
        </div>
        <nav className="mt-7 space-y-1 px-3">
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Overview</p>
          {navigation.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}
            >
              <Icon size={18} strokeWidth={1.9} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto border-t border-slate-100 p-3">
          {logoutError && <p className="mb-2 px-2 text-xs text-red-600">{logoutError}</p>}
          <NavLink to="/settings" onClick={() => setMenuOpen(false)} className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}>
            <Settings2 size={18} /><span>Profile & settings</span>
          </NavLink>
          <button className="nav-link w-full text-slate-500 hover:bg-red-50 hover:text-red-600" onClick={handleSignOut}>
            <LogOut size={18} /><span>Sign out</span>
          </button>
          <p className="px-3 pb-1 pt-4 text-[11px] text-slate-400">Your money, made clearer.</p>
        </div>
      </aside>

      <main className="min-h-screen pt-16 md:ml-64 md:pt-0">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-7 sm:py-9 lg:px-10">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
