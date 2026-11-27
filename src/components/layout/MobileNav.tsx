import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Calendar, Home, Car, BarChart3,
  MessageCircle, MoreHorizontal, Users, Sparkles, DoorOpen, Settings
} from 'lucide-react';
import clsx from 'clsx';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Home' },
  { to: '/plan', icon: Calendar, label: 'Plan' },
  { to: '/home-air', icon: Home, label: 'CleanAir' },
  { to: '/commute', icon: Car, label: 'Commute' },
  { to: '/chat', icon: MessageCircle, label: 'AI Chat' },
  { to: '/impact', icon: BarChart3, label: 'Impact' },
];

const moreItems = [
  { to: '/community', icon: Users, label: 'Community' },
  { to: '/what-if', icon: Sparkles, label: 'What If I Choose?' },
  { to: '/room-builder', icon: DoorOpen, label: 'Room Builder' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

export default function MobileNav() {
  const location = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);
  const moreActive = moreItems.some(({ to }) => location.pathname.startsWith(to));

  return (
    <nav className="mobile-nav md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-100 z-30 shadow-lg">
      {moreOpen && (
        <div className="absolute bottom-full right-2 mb-2 w-56 rounded-xl border border-slate-200 bg-white p-2 shadow-card">
          {moreItems.map(({ to, icon: Icon, label }) => (
            <NavLink key={to} to={to} onClick={() => setMoreOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-700 hover:bg-mint-50 hover:text-mint-800">
              <Icon className="h-4 w-4" />{label}
            </NavLink>
          ))}
        </div>
      )}
      <div className="flex items-center justify-between px-1 py-2">
        {navItems.map(({ to, icon: Icon, label }) => {
          const isActive = to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);
          return (
            <NavLink
              key={to}
              to={to}
              className="flex min-w-0 flex-1 flex-col items-center gap-1 px-0 py-1 rounded-xl transition-all duration-200"
            >
              <div className={clsx(
                'w-9 h-9 flex items-center justify-center rounded-xl transition-all duration-200',
                isActive ? 'bg-mint-50' : ''
              )}>
                <Icon className={clsx('w-5 h-5', isActive ? 'text-mint-600' : 'text-slate-400')} />
              </div>
              <span className={clsx(
                'whitespace-nowrap text-[9px] font-medium',
                isActive ? 'text-mint-600' : 'text-slate-400'
              )}>
                {label}
              </span>
            </NavLink>
          );
        })}
        <button type="button" aria-label="More navigation" aria-expanded={moreOpen} onClick={() => setMoreOpen((open) => !open)} className="flex min-w-0 flex-1 flex-col items-center gap-1 px-0 py-1 text-slate-500">
          <div className={clsx('flex h-9 w-9 items-center justify-center rounded-xl', (moreOpen || moreActive) && 'bg-mint-50')}>
            <MoreHorizontal className={clsx('h-5 w-5', moreActive ? 'text-mint-600' : 'text-slate-400')} />
          </div>
          <span className={clsx('whitespace-nowrap text-[9px] font-medium', moreActive ? 'text-mint-600' : 'text-slate-400')}>More</span>
        </button>
      </div>
    </nav>
  );
}
