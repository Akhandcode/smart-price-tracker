import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  PiggyBank,
  UserCog,
  X,
} from 'lucide-react';
import Logo from './Logo';
import { useAuth } from '../context/useAuth';

export default function Navbar() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const profileMenuRef = useRef(null);

  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const userInitial = user?.email ? user.email.charAt(0).toUpperCase() : 'U';

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target)) {
        setIsProfileOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsProfileOpen(false);
        setIsMobileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleLogout = () => {
    logout();
    setIsProfileOpen(false);
    setIsMobileMenuOpen(false);
    navigate('/login');
  };

  const navLinkClass = (path) =>
    `text-sm font-medium transition-colors ${
      location.pathname === path ? 'text-brand-700' : 'text-muted hover:text-ink'
    }`;

  return (
    <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-border px-4 py-3">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <Logo />

        <div className="hidden md:flex items-center gap-6">
          {user ? (
            <>
              <Link to="/dashboard" className={navLinkClass('/dashboard')}>
                Dashboard
              </Link>
              <Link to="/trending" className={navLinkClass('/trending')}>
                Trending
              </Link>
              <Link to="/savings" className={navLinkClass('/savings')}>
                Savings
              </Link>
              <Link
                to="/settings/notifications"
                className={navLinkClass('/settings/notifications')}
              >
                Notifications
              </Link>

              <div className="relative" ref={profileMenuRef}>
                <button
                  type="button"
                  onClick={() => setIsProfileOpen((prev) => !prev)}
                  aria-expanded={isProfileOpen}
                  aria-haspopup="menu"
                  className={`inline-flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-full border transition-all ${
                    isProfileOpen
                      ? 'border-brand-700 bg-brand-50/70 ring-2 ring-brand-50'
                      : 'border-border bg-white hover:border-brand-700/40'
                  }`}
                >
                  <span className="w-7 h-7 rounded-full bg-brand-700 text-white text-xs font-bold flex items-center justify-center">
                    {userInitial}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-muted transition-transform ${
                      isProfileOpen ? 'rotate-180 text-brand-700' : ''
                    }`}
                  />
                </button>

                {isProfileOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-64 bg-white border border-border rounded-2xl shadow-lg overflow-hidden z-50"
                  >
                    <div className="px-4 py-3 bg-surface border-b border-border flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-brand-700 text-white text-sm font-bold flex items-center justify-center shrink-0">
                        {userInitial}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-ink truncate">
                          {user.email}
                        </p>
                        <p className="text-[11px] text-muted">Signed-in account</p>
                      </div>
                    </div>

                    <div className="p-1.5 flex flex-col gap-0.5">
                      <Link
                        to="/settings/profile"
                        onClick={() => setIsProfileOpen(false)}
                        role="menuitem"
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-ink hover:bg-brand-50 hover:text-brand-700 transition-colors"
                      >
                        <UserCog className="w-4 h-4 text-muted" />
                        <span>Profile &amp; Security</span>
                      </Link>

                      <Link
                        to="/settings/notifications"
                        onClick={() => setIsProfileOpen(false)}
                        role="menuitem"
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-ink hover:bg-brand-50 hover:text-brand-700 transition-colors"
                      >
                        <Bell className="w-4 h-4 text-muted" />
                        <span>Notification Channels</span>
                      </Link>

                      <Link
                        to="/savings"
                        onClick={() => setIsProfileOpen(false)}
                        role="menuitem"
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-ink hover:bg-brand-50 hover:text-brand-700 transition-colors"
                      >
                        <PiggyBank className="w-4 h-4 text-muted" />
                        <span>Savings Report</span>
                      </Link>

                      {user?.isAdmin && (
                        <Link
                          to="/admin/health"
                          onClick={() => setIsProfileOpen(false)}
                          role="menuitem"
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-ink hover:bg-brand-50 hover:text-brand-700 transition-colors"
                        >
                          <Activity className="w-4 h-4 text-muted" />
                          <span>Scraper Health</span>
                        </Link>
                      )}
                    </div>

                    <div className="p-1.5 border-t border-border">
                      <button
                        type="button"
                        onClick={handleLogout}
                        role="menuitem"
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 transition-colors text-left"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Log out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex items-center gap-3">
              <Link
                to="/login"
                className="text-sm font-semibold text-ink hover:bg-brand-50 px-4 py-2 rounded-lg transition-colors"
              >
                Log in
              </Link>
              <Link
                to="/register"
                className="text-sm font-semibold bg-brand-700 hover:bg-brand-800 text-white px-4 py-2 rounded-lg transition-colors"
              >
                Sign up
              </Link>
            </div>
          )}
        </div>

        <button
          type="button"
          aria-label="Toggle menu"
          className="md:hidden p-1.5 rounded-lg text-ink hover:bg-gray-100"
          onClick={() => setIsMobileMenuOpen((prev) => !prev)}
        >
          {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {isMobileMenuOpen && (
        <div className="md:hidden border-t border-border mt-3 pt-3 flex flex-col gap-2">
          {user ? (
            <>
              <div className="px-2 py-1.5 text-xs font-medium text-muted truncate">
                {user.email}
              </div>
              <Link
                to="/dashboard"
                onClick={() => setIsMobileMenuOpen(false)}
                className="px-2 py-1.5 text-sm font-medium text-ink hover:text-brand-700"
              >
                Dashboard
              </Link>
              <Link
                to="/trending"
                onClick={() => setIsMobileMenuOpen(false)}
                className="px-2 py-1.5 text-sm font-medium text-ink hover:text-brand-700"
              >
                Trending
              </Link>
              <Link
                to="/savings"
                onClick={() => setIsMobileMenuOpen(false)}
                className="px-2 py-1.5 text-sm font-medium text-ink hover:text-brand-700"
              >
                Savings
              </Link>
              <Link
                to="/settings/notifications"
                onClick={() => setIsMobileMenuOpen(false)}
                className="px-2 py-1.5 text-sm font-medium text-ink hover:text-brand-700"
              >
                Notification Channels
              </Link>
              <Link
                to="/settings/profile"
                onClick={() => setIsMobileMenuOpen(false)}
                className="px-2 py-1.5 text-sm font-medium text-ink hover:text-brand-700"
              >
                Profile &amp; Security
              </Link>
              {user?.isAdmin && (
                <Link
                  to="/admin/health"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="px-2 py-1.5 text-sm font-medium text-ink hover:text-brand-700"
                >
                  Scraper Health
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="px-2 py-1.5 text-sm font-medium text-red-600 text-left"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                onClick={() => setIsMobileMenuOpen(false)}
                className="px-2 py-1.5 text-sm font-semibold text-ink"
              >
                Log in
              </Link>
              <Link
                to="/register"
                onClick={() => setIsMobileMenuOpen(false)}
                className="px-2 py-1.5 text-sm font-semibold text-brand-700"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
}
