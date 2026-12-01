import React, { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Bot,
  ChevronDown,
  Coins,
  Gavel,
  Home,
  LayoutDashboard,
  LineChart,
  LogIn,
  LogOut,
  Menu,
  Package,
  ShoppingBag,
  Sprout,
  Store,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useRealtimeUpdates } from '../hooks/useRealtimeUpdates';
import { apiRequest } from '../services/apiClient';
import type { AppNotification } from '../types';
import { formatDateTime } from '../utils/format';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/marketplace', label: 'Marketplace', icon: Store },
  { to: '/listings', label: 'My Listings', icon: Package },
  { to: '/bidding', label: 'Live Bidding', icon: Gavel },
  { to: '/assistant', label: 'AI Assistant', icon: Bot },
  { to: '/market', label: 'Market Intelligence', icon: LineChart },
  { to: '/rewards', label: 'Rewards', icon: Coins },
  { to: '/equipment', label: 'Equipment Store', icon: ShoppingBag },
  { to: '/wallet', label: 'Wallet', icon: Wallet },
  { to: '/profile', label: 'Profile', icon: User },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const loadNotifications = useCallback(async () => {
    if (!isAuthenticated) {
      setNotifications([]);
      return;
    }
    try {
      const data = await apiRequest<{ notifications: AppNotification[] }>('/api/notifications');
      setNotifications(data.notifications);
    } catch {
      // Non-blocking notification fetch
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  useRealtimeUpdates(isAuthenticated, () => {
    loadNotifications();
  });

  useEffect(() => {
    setMobileOpen(false);
    setNotifOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkRead = async (notif: AppNotification) => {
    try {
      if (!notif.read) {
        await apiRequest(`/api/notifications/${notif.id}/read`, { method: 'PUT' });
        setNotifications((prev) =>
          prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n))
        );
      }
      setNotifOpen(false);
      navigate(notif.link || '/');
    } catch {
      navigate(notif.link || '/');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await apiRequest('/api/notifications/read-all', { method: 'PUT' });
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch {
      // ignore
    }
  };

  const currentNav =
    NAV_ITEMS.find((item) =>
      item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to)
    ) ||
    (location.pathname.startsWith('/dashboard')
      ? { label: 'Farmer Dashboard' }
      : location.pathname.startsWith('/auth')
      ? { label: 'Account Access' }
      : { label: 'AgriDirect' });

  return (
    <div className="min-h-screen flex bg-[#F8F7F4] text-[#14221B]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-neutral-200 z-30">
        <div className="h-16 px-5 flex items-center border-b border-neutral-200">
          <Link to="/" className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <span className="w-8 h-8 rounded-lg bg-emerald-700 text-white flex items-center justify-center">
              <Sprout className="w-4 h-4" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-[#14221B]">
              AgriDirect
            </span>
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main Navigation">
          {user?.role === 'farmer' && (
            <NavLink
              to="/dashboard"
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-emerald-700 text-white'
                    : 'text-neutral-700 hover:bg-neutral-100 hover:text-[#14221B]'
                }`
              }
            >
              <LayoutDashboard className="w-4 h-4 shrink-0" />
              <span>Farmer Dashboard</span>
            </NavLink>
          )}

          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-emerald-700 text-white'
                    : 'text-neutral-700 hover:bg-neutral-100 hover:text-[#14221B]'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-neutral-200 text-xs text-neutral-600">
          {isAuthenticated && user ? (
            <div className="space-y-2">
              <div className="font-medium text-[#14221B] truncate">{user.name}</div>
              <div className="text-neutral-500 capitalize">
                {user.role} Account
              </div>
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                className="w-full flex items-center justify-center gap-2 rounded-lg border border-neutral-200 px-3 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-50 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <Link
              to="/auth"
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-medium text-white hover:bg-emerald-800 transition-colors"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In / Register</span>
            </Link>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full flex flex-col border-r border-neutral-200 z-10">
            <div className="h-16 px-5 flex items-center justify-between border-b border-neutral-200">
              <Link to="/" className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-emerald-700 text-white flex items-center justify-center">
                  <Sprout className="w-4 h-4" />
                </span>
                <span className="font-display text-lg font-bold tracking-tight text-[#14221B]">
                  AgriDirect
                </span>
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 rounded-lg text-neutral-600 hover:bg-neutral-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {user?.role === 'farmer' && (
                <NavLink
                  to="/dashboard"
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                      isActive ? 'bg-emerald-700 text-white' : 'text-neutral-700 hover:bg-neutral-100'
                    }`
                  }
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span>Farmer Dashboard</span>
                </NavLink>
              )}
              {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                      isActive ? 'bg-emerald-700 text-white' : 'text-neutral-700 hover:bg-neutral-100'
                    }`
                  }
                >
                  <Icon className="w-4 h-4" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur border-b border-neutral-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-neutral-700 hover:bg-neutral-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Link to="/" className="lg:hidden flex items-center gap-2 whitespace-nowrap shrink-0">
              <span className="w-7 h-7 rounded-lg bg-emerald-700 text-white flex items-center justify-center">
                <Sprout className="w-4 h-4" />
              </span>
              <span className="font-display text-base font-bold text-[#14221B]">AgriDirect</span>
            </Link>
            <span className="hidden lg:inline-block text-sm font-medium text-neutral-600 truncate">
              {currentNav.label}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {isAuthenticated && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((o) => !o);
                    setProfileOpen(false);
                  }}
                  aria-label="Notifications"
                  className="relative p-2 rounded-lg border border-neutral-200 text-neutral-700 hover:bg-neutral-50 transition-colors"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-700 text-white text-[10px] font-mono font-semibold flex items-center justify-center">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl bg-white border border-neutral-200 shadow-lg z-40 overflow-hidden">
                    <div className="px-4 py-3 border-b border-neutral-200 flex items-center justify-between">
                      <span className="text-sm font-semibold text-[#14221B]">Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkAllRead}
                          className="text-xs font-medium text-emerald-700 hover:text-emerald-800"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-neutral-100">
                      {notifications.length === 0 ? (
                        <div className="p-6 text-center text-sm text-neutral-500">
                          No notifications yet.
                        </div>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => handleMarkRead(n)}
                            className={`w-full text-left px-4 py-3 hover:bg-neutral-50 transition-colors ${
                              n.read ? 'bg-white' : 'bg-emerald-50/40'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#14221B]">{n.title}</span>
                              <span className="text-[11px] font-mono text-neutral-500">
                                {formatDateTime(n.createdAt)}
                              </span>
                            </div>
                            <p className="text-xs text-neutral-600 mt-1 leading-relaxed">{n.message}</p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {isAuthenticated && user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen((o) => !o);
                    setNotifOpen(false);
                  }}
                  className="flex items-center gap-2 rounded-lg border border-neutral-200 px-3 py-1.5 text-sm font-medium text-[#14221B] hover:bg-neutral-50 transition-colors whitespace-nowrap shrink-0"
                >
                  <span className="max-w-[140px] truncate">{user.name}</span>
                  <span className="text-xs text-neutral-500 capitalize hidden sm:inline">
                    · {user.role}
                  </span>
                  <ChevronDown className="w-4 h-4 text-neutral-500" />
                </button>

                {profileOpen && (
                  <div className="absolute right-0 mt-2 w-56 rounded-xl bg-white border border-neutral-200 shadow-lg py-1.5 z-40">
                    <div className="px-3.5 py-2 border-b border-neutral-100">
                      <p className="text-xs font-semibold text-[#14221B] truncate">{user.name}</p>
                      <p className="text-xs text-neutral-500 truncate">{user.email}</p>
                    </div>
                    {user.role === 'farmer' && (
                      <Link
                        to="/dashboard"
                        className="block px-3.5 py-2 text-sm text-neutral-700 hover:bg-neutral-50"
                      >
                        Farmer Dashboard
                      </Link>
                    )}
                    <Link
                      to="/profile"
                      className="block px-3.5 py-2 text-sm text-neutral-700 hover:bg-neutral-50"
                    >
                      Edit Profile
                    </Link>
                    <Link
                      to="/wallet"
                      className="block px-3.5 py-2 text-sm text-neutral-700 hover:bg-neutral-50"
                    >
                      Digital Wallet
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        navigate('/');
                      }}
                      className="w-full text-left px-3.5 py-2 text-sm text-red-700 hover:bg-red-50 border-t border-neutral-100 mt-1"
                    >
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                to="/auth"
                className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0"
              >
                Sign In
              </Link>
            )}
          </div>
        </header>

        {/* Viewport */}
        <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>

        {/* Consistent Footer */}
        <footer className="border-t border-neutral-200 bg-white mt-auto">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
              <div>
                <div className="flex items-center gap-2 font-display font-bold text-[#14221B]">
                  <Sprout className="w-4 h-4 text-emerald-700" />
                  <span>AgriDirect</span>
                </div>
                <p className="text-neutral-600 mt-2 leading-relaxed text-xs max-w-xs">
                  Empowering Farmers. Connecting Markets. Growing Futures. Direct crop trade,
                  transparent bidding, and multilingual agricultural guidance.
                </p>
              </div>
              <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-neutral-600 items-start">
                <Link to="/marketplace" className="hover:text-[#14221B]">Marketplace</Link>
                <Link to="/bidding" className="hover:text-[#14221B]">Live Bidding</Link>
                <Link to="/assistant" className="hover:text-[#14221B]">AI Assistant</Link>
                <Link to="/market" className="hover:text-[#14221B]">Market Intelligence</Link>
                <Link to="/equipment" className="hover:text-[#14221B]">Equipment Store</Link>
                <Link to="/rewards" className="hover:text-[#14221B]">Rewards</Link>
              </div>
              <div className="text-xs text-neutral-500 md:text-right">
                <p>© {new Date().getFullYear()} AgriDirect Marketplace.</p>
                <p className="mt-1">
                  Running with Express REST persistence. See README for Firebase & cloud setup.
                </p>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
