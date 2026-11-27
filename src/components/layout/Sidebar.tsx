import { NavLink, useLocation } from 'react-router-dom';
import {
  Wind, LayoutDashboard, Calendar, Home, Car, BarChart3,
  MessageCircle, Users, Settings, ChevronLeft, ChevronRight, Leaf, Sparkles, DoorOpen
} from 'lucide-react';
import { useAppStore } from '../../store/appStore';
import clsx from 'clsx';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/plan', icon: Calendar, label: 'My Daily Plan' },
  { to: '/home-air', icon: Home, label: 'CleanAir Home' },
  { to: '/commute', icon: Car, label: 'EcoCommute' },
  { to: '/impact', icon: BarChart3, label: 'Impact Tracker' },
  { to: '/chat', icon: MessageCircle, label: 'AI Assistant' },
  { to: '/community', icon: Users, label: 'Community' },
  { to: '/settings', icon: Settings, label: 'Settings' },
  { to: '/what-if', icon: Sparkles, label: 'What If I Choose?' },
  { to: '/room-builder', icon: DoorOpen, label: 'Clean-Air Room Builder' },
];

export default function Sidebar() {
  const { sidebarOpen, setSidebarOpen } = useAppStore();
  const location = useLocation();

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={clsx(
          'sidebar fixed left-0 top-0 h-full bg-white border-r border-slate-100 z-30 flex flex-col hidden md:flex',
          sidebarOpen ? 'w-[260px]' : 'w-[72px]'
        )}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-5 border-b border-slate-100">
          <div className="flex-shrink-0 w-9 h-9 bg-gradient-to-br from-mint-400 to-forest-600 rounded-xl flex items-center justify-center shadow-glow-mint">
            <Leaf className="w-5 h-5 text-white" />
          </div>
          {sidebarOpen && (
            <div className="animate-fade-in overflow-hidden">
              <div className="font-bold text-slate-800 text-sm leading-tight">BreatheWise</div>
              <div className="text-xs text-mint-600 font-medium">AI</div>
            </div>
          )}
        </div>

        {/* Nav Items */}
        <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto">
          {navItems.map(({ to, icon: Icon, label }) => {
            const isActive = to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);
            return (
              <NavLink
                key={to}
                to={to}
                className={clsx(
                  'flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group',
                  isActive
                    ? 'bg-mint-50 text-mint-700'
                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'
                )}
                title={!sidebarOpen ? label : undefined}
              >
                <Icon className={clsx('w-5 h-5 flex-shrink-0', isActive ? 'text-mint-600' : 'text-slate-400 group-hover:text-slate-600')} />
                {sidebarOpen && (
                  <span className={clsx('text-sm font-medium animate-fade-in whitespace-nowrap', isActive ? 'font-semibold' : '')}>
                    {label}
                  </span>
                )}
                {isActive && (
                  <span className="ml-auto w-1.5 h-1.5 rounded-full bg-mint-500 flex-shrink-0" />
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="p-3 border-t border-slate-100">
          <div className={clsx(
            'flex items-center gap-3 px-2 py-2 rounded-xl bg-gradient-to-r from-mint-50 to-sky-50 border border-mint-100'
          )}>
            <Wind className="w-4 h-4 text-mint-600 flex-shrink-0" />
            {sidebarOpen && (
              <div className="text-xs text-slate-600 animate-fade-in">
                <div className="font-semibold text-slate-700">Every choice.</div>
                <div className="text-mint-600">A little cleaner air.</div>
              </div>
            )}
          </div>
        </div>

        {/* Collapse Button */}
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="absolute -right-3 top-20 w-6 h-6 bg-white border border-slate-200 rounded-full flex items-center justify-center shadow-sm hover:shadow-md transition-shadow z-10"
        >
          {sidebarOpen ? (
            <ChevronLeft className="w-3 h-3 text-slate-500" />
          ) : (
            <ChevronRight className="w-3 h-3 text-slate-500" />
          )}
        </button>
      </aside>
    </>
  );
}
