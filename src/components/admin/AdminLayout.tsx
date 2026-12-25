import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ClipboardList,
  Home,
  LayoutGrid,
  UtensilsCrossed,
  Receipt,
  BarChart3,
  Users,
  Settings,
  CalendarCheck,
  UserCheck,
  Volume2,
  LogOut,
  ChevronDown,
  ExternalLink,
  Menu,
  X,
  Store,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { UserRole, RestaurantSettings as RestSettings } from '../../types/database';
import { playOrderBellChime } from '../../utils/audioAlert';
import { getRestaurantSettings, updateRestaurantSettings } from '../../lib/api';

export const AdminLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, profile, role, signOut, previewRole, setPreviewRole } = useAuth();

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isRoleDropdownOpen, setIsRoleDropdownOpen] = useState(false);
  const [restaurantSettings, setRestaurantSettings] = useState<RestSettings | null>(null);
  const [isTogglingStatus, setIsTogglingStatus] = useState(false);

  useEffect(() => {
    getRestaurantSettings().then((s) => setRestaurantSettings(s));
  }, []);

  const isKitchenOpen = restaurantSettings?.is_ordering_enabled ?? restaurantSettings?.is_open ?? true;

  const navLinks = [
    { to: '/admin', label: 'Dashboard', icon: <BarChart3 className="w-4 h-4" /> },
    { to: '/admin/orders', label: 'Live Orders', icon: <ClipboardList className="w-4 h-4" />, badge: 'Live' },
    { to: '/admin/tables', label: 'Tables', icon: <LayoutGrid className="w-4 h-4" /> },
    { to: '/admin/huts', label: 'Huts & Cabanas', icon: <Home className="w-4 h-4" /> },
    { to: '/admin/menu', label: 'Menu Catalog', icon: <UtensilsCrossed className="w-4 h-4" /> },
    { to: '/admin/reservations', label: 'Reservations', icon: <CalendarCheck className="w-4 h-4" /> },
    { to: '/admin/bills', label: 'Bills & Payments', icon: <Receipt className="w-4 h-4" /> },
    { to: '/admin/dashboard', label: 'Analytics & Reports', icon: <BarChart3 className="w-4 h-4" /> },
    { to: '/admin/customers', label: 'Customers', icon: <UserCheck className="w-4 h-4" /> },
    { to: '/admin/staff', label: 'Staff Roles', icon: <Users className="w-4 h-4" /> },
    { to: '/admin/settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  // Role permissions filtering
  const visibleNavLinks =
    role === 'kitchen'
      ? navLinks.filter((l) => l.to === '/admin' || l.to === '/admin/menu')
      : role === 'waiter'
      ? navLinks.filter((l) => ['/admin', '/admin/orders', '/admin/tables', '/admin/huts', '/admin/reservations', '/admin/bills'].includes(l.to))
      : navLinks;

  const roleLabels: Record<UserRole, { title: string; colorClass: string }> = {
    admin: { title: 'Owner (Admin)', colorClass: 'bg-[#F3EBE0] text-[#6B4A32] border-[#E8DCCB]' },
    waiter: { title: 'Dining Captain', colorClass: 'bg-[#EDF2E8] text-[#5E7242] border-[#D5E2CC]' },
    kitchen: { title: 'Kitchen Chef', colorClass: 'bg-[#FDF4DC] text-[#B88319] border-[#F3E1B5]' },
    customer: { title: 'Customer', colorClass: 'bg-stone-100 text-stone-700 border-stone-200' },
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/admin/login', { replace: true });
  };

  const handleToggleStoreStatus = async () => {
    if (!restaurantSettings || isTogglingStatus) return;
    setIsTogglingStatus(true);
    try {
      const nextOpen = !isKitchenOpen;
      const updated = await updateRestaurantSettings({
        is_ordering_enabled: nextOpen,
      });
      setRestaurantSettings(updated);
    } catch (e) {
      console.error(e);
      alert(e instanceof Error ? e.message : 'Failed to update kitchen status');
    } finally {
      setIsTogglingStatus(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#3B2A1E] flex flex-col md:flex-row">
      {/* Mobile Header Bar */}
      <div className="md:hidden sticky top-0 z-40 bg-[#FFFDF9]/95 backdrop-blur-md border-b border-[#E8DCCB] px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setIsSidebarOpen(true)}
            className="p-2 rounded-xl bg-[#F3EBE0] text-[#3B2A1E] hover:bg-[#EADBC9] transition"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <Link to="/admin" className="flex items-center gap-2 font-heading font-semibold text-sm text-[#3B2A1E]">
            <span className="w-7 h-7 rounded-full bg-[#6B4A32] text-[#FFFDF9] flex items-center justify-center font-bold text-xs shadow-warm">
              🎋
            </span>
            <span>Bamboo Bites</span>
          </Link>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={playOrderBellChime}
            className="p-2 rounded-full bg-[#F3EBE0] hover:bg-[#EADBC9] text-[#B98A5E] transition"
            title="Test Bell Chime"
          >
            <Volume2 className="w-4 h-4" />
          </button>
          <button
            onClick={() => setIsRoleDropdownOpen((o) => !o)}
            className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${roleLabels[role]?.colorClass || ''}`}
          >
            {role.toUpperCase()}
          </button>
        </div>
      </div>

      {/* Backdrop for mobile drawer */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar (Desktop fixed 260px, Mobile slide-out drawer) */}
      <aside
        className={`fixed md:sticky top-0 z-50 md:z-30 h-screen w-64 bg-[#FFFDF9] border-r border-[#E8DCCB] flex flex-col justify-between shadow-warm-lg md:shadow-none transition-transform duration-200 ease-in-out ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        {/* Brand & Workspace Header */}
        <div>
          <div className="p-4 border-b border-[#E8DCCB] flex items-center justify-between">
            <Link to="/admin" className="flex items-center gap-2.5 group">
              <span className="w-9 h-9 rounded-xl bg-[#6B4A32] text-[#FFFDF9] flex items-center justify-center font-bold text-base shadow-warm group-hover:scale-105 transition-transform">
                🎋
              </span>
              <div>
                <h1 className="font-heading font-semibold text-sm text-[#3B2A1E] leading-tight">
                  Bamboo Bites
                </h1>
                <p className="text-[11px] font-body text-[#7A6455] flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-[#7A8B5C]" />
                  <span>Operations Hub</span>
                </p>
              </div>
            </Link>

            <button
              onClick={() => setIsSidebarOpen(false)}
              className="md:hidden p-1.5 rounded-lg text-[#7A6455] hover:bg-[#F3EBE0]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Restaurant Live Status Toggle */}
          <div className="px-4 py-3 bg-[#FAF6F0] border-b border-[#E8DCCB] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  isKitchenOpen ? 'bg-[#7A8B5C] animate-pulse' : 'bg-[#C2674A]'
                }`}
              />
              <span className="text-xs font-semibold text-[#3B2A1E] font-body">
                {isKitchenOpen ? 'Restaurant Open' : 'Kitchen Closed'}
              </span>
            </div>
            {role === 'admin' && (
              <button
                onClick={handleToggleStoreStatus}
                disabled={isTogglingStatus}
                className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#FFFDF9] border border-[#E8DCCB] text-[#7A6455] hover:text-[#3B2A1E] transition disabled:opacity-50"
              >
                {isTogglingStatus ? 'Saving...' : 'Toggle'}
              </button>
            )}
          </div>

          {/* Navigation Links List */}
          <nav className="p-3 space-y-1 overflow-y-auto max-h-[calc(100vh-250px)] scrollbar-none font-body">
            <div className="px-3 py-1.5 text-[10px] font-semibold text-[#A8947F] uppercase tracking-wider">
              Management Modules
            </div>

            {visibleNavLinks.map((item) => {
              const isActive =
                item.to === '/admin'
                  ? location.pathname === '/admin'
                  : location.pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setIsSidebarOpen(false)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all min-h-[40px] ${
                    isActive
                      ? 'bg-[#6B4A32] text-[#FFFDF9] shadow-warm'
                      : 'text-[#7A6455] hover:text-[#3B2A1E] hover:bg-[#F3EBE0]'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className={isActive ? 'text-[#EADBC9]' : 'text-[#A8947F]'}>{item.icon}</span>
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.2 rounded-full ${
                        isActive ? 'bg-[#B98A5E] text-[#FFFDF9]' : 'bg-[#EDF2E8] text-[#5E7242]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Footer: User profile, quick chime test, customer storefront, sign out */}
        <div className="p-3.5 border-t border-[#E8DCCB] bg-[#FAF6F0] space-y-2 font-body text-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-full bg-[#EADBC9] text-[#6B4A32] font-semibold text-xs flex items-center justify-center shrink-0">
                {(profile?.full_name || user?.email || 'A')[0].toUpperCase()}
              </div>
              <div className="truncate">
                <p className="font-semibold text-xs text-[#3B2A1E] truncate">
                  {profile?.full_name || user?.email || 'Operations Staff'}
                </p>
                <p className="text-[10px] text-[#7A6455] truncate">{roleLabels[role]?.title}</p>
              </div>
            </div>

            <button
              onClick={playOrderBellChime}
              className="p-1.5 rounded-full bg-[#FFFDF9] border border-[#E8DCCB] text-[#B98A5E] hover:bg-[#EADBC9] transition shadow-2xs"
              title="Test Service Bell"
            >
              <Volume2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="pt-2 border-t border-[#E8DCCB]/60 flex items-center justify-between gap-2">
            <Link
              to="/"
              target="_blank"
              rel="noreferrer"
              className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg bg-[#FFFDF9] border border-[#E8DCCB] text-[#7A6455] hover:text-[#3B2A1E] text-[11px] font-medium transition"
            >
              <Store className="w-3 h-3 text-[#A8947F]" />
              <span>Storefront</span>
              <ExternalLink className="w-2.5 h-2.5 text-[#A8947F]" />
            </Link>

            <button
              onClick={handleSignOut}
              className="flex items-center justify-center gap-1 py-1.5 px-2.5 rounded-lg text-[#C2674A] hover:bg-[#F9EBE6] text-[11px] font-medium transition"
              title="Sign Out"
            >
              <LogOut className="w-3 h-3" />
              <span>Exit</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Workspace Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-16 md:pb-6">
        {/* Top Header Bar for Desktop */}
        <header className="hidden md:flex sticky top-0 z-30 bg-[#FFFDF9]/90 backdrop-blur-md border-b border-[#E8DCCB] px-6 h-16 items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-[#7A6455] font-body uppercase tracking-wider">
              {visibleNavLinks.find((l) =>
                l.to === '/admin' ? location.pathname === '/admin' : location.pathname.startsWith(l.to)
              )?.label || 'Dashboard'}
            </span>
          </div>

          <div className="flex items-center gap-3 font-body">
            {/* Chime button */}
            <button
              onClick={playOrderBellChime}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F3EBE0] hover:bg-[#EADBC9] text-[#7A6455] hover:text-[#3B2A1E] text-xs font-medium transition"
              title="Test Kitchen Service Bell"
            >
              <Volume2 className="w-3.5 h-3.5 text-[#B98A5E]" />
              <span>Sound Test</span>
            </button>

            {/* Role dropdown switcher */}
            <div className="relative">
              <button
                onClick={() => setIsRoleDropdownOpen((o) => !o)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition min-h-[34px] ${
                  roleLabels[role]?.colorClass || ''
                }`}
                aria-expanded={isRoleDropdownOpen}
              >
                <span className="font-semibold">{roleLabels[role]?.title || 'Staff'}</span>
                <ChevronDown className="w-3 h-3 opacity-70" />
              </button>

              {isRoleDropdownOpen && (
                <div className="absolute right-0 mt-2 w-52 rounded-2xl bg-[#FFFDF9] text-[#3B2A1E] shadow-warm-lg border border-[#E8DCCB] py-2 z-50 animate-fade-in text-xs font-body">
                  <div className="px-3.5 py-1 text-[11px] font-semibold text-[#A8947F] uppercase tracking-wider border-b border-[#E8DCCB] pb-1.5">
                    {user?.email || profile?.full_name || 'Staff Account'}
                  </div>

                  <div className="py-1">
                    <div className="px-3.5 py-1 text-[10px] text-[#7A6455] uppercase font-bold">
                      Switch Role Perspective
                    </div>
                    {(['admin', 'waiter', 'kitchen'] as UserRole[]).map((r) => (
                      <button
                        key={r}
                        onClick={() => {
                          setPreviewRole(r);
                          setIsRoleDropdownOpen(false);
                        }}
                        className={`w-full text-left px-3.5 py-1.5 text-xs font-medium flex items-center justify-between hover:bg-[#F3EBE0] transition ${
                          role === r ? 'font-semibold text-[#6B4A32] bg-[#EADBC9]/30' : 'text-[#7A6455]'
                        }`}
                      >
                        <span>{roleLabels[r].title}</span>
                        {role === r && <span className="text-[#6B4A32] font-bold">✓</span>}
                      </button>
                    ))}
                  </div>

                  <div className="pt-1 border-t border-[#E8DCCB]">
                    <button
                      onClick={handleSignOut}
                      className="w-full text-left px-3.5 py-2 text-xs font-medium text-[#C2674A] hover:bg-[#F9EBE6] flex items-center gap-2 transition"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Storefront Link */}
            <Link
              to="/"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F3EBE0] hover:bg-[#EADBC9] text-[#3B2A1E] text-xs font-medium transition min-h-[34px]"
            >
              <span>Storefront</span>
              <ExternalLink className="w-3 h-3 text-[#A8947F]" />
            </Link>
          </div>
        </header>

        {/* Content Body */}
        <main className="flex-1">{children}</main>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar (High Frequency Actions) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FFFDF9]/95 backdrop-blur-md border-t border-[#E8DCCB] text-[#3B2A1E] flex items-center justify-around h-16 px-1">
        {visibleNavLinks.slice(0, 5).map((item) => {
          const isActive =
            item.to === '/admin' ? location.pathname === '/admin' : location.pathname.startsWith(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex flex-col items-center justify-center flex-1 h-full py-1 text-center transition-colors min-w-[50px] ${
                isActive ? 'text-[#6B4A32] font-semibold' : 'text-[#7A6455] hover:text-[#3B2A1E]'
              }`}
            >
              <div className={`p-1 rounded-full ${isActive ? 'bg-[#F3EBE0]' : ''}`}>{item.icon}</div>
              <span className="text-[10px] font-body tracking-tight mt-0.5 whitespace-nowrap">
                {item.label.split(' ')[0]}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
};
