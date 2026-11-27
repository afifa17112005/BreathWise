import { Bell, MapPin, User, Leaf, Menu } from 'lucide-react';
import { useAppStore } from '../../store/appStore';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  if (hour < 20) return 'Good evening';
  return 'Good night';
}

export default function Header() {
  const { userProfile, aqiData, setSidebarOpen, sidebarOpen } = useAppStore();
  const [greeting, setGreeting] = useState(getGreeting());

  useEffect(() => {
    const interval = setInterval(() => setGreeting(getGreeting()), 60000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="sticky top-0 z-20 bg-white/80 backdrop-blur-md border-b border-slate-100 px-4 md:px-6 py-3">
      <div className="flex items-center justify-between gap-4">
        {/* Left: Mobile logo + hamburger | Desktop: Greeting */}
        <div className="flex items-center gap-3">
          {/* Mobile logo */}
          <div className="md:hidden flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-mint-400 to-forest-600 rounded-xl flex items-center justify-center">
              <Leaf className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-slate-800 text-sm">BreatheWise AI</span>
          </div>

          {/* Desktop collapse button */}
          <button
            className="hidden md:flex items-center justify-center w-9 h-9 rounded-xl hover:bg-slate-100 transition-colors"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            <Menu className="w-5 h-5 text-slate-500" />
          </button>

          <div className="hidden md:block">
            <h1 className="text-base font-semibold text-slate-800">
              {greeting}
              {userProfile.name ? `, ${userProfile.name}` : ''}! 👋
            </h1>
            <p className="text-xs text-slate-500">Let's protect your air today.</p>
          </div>
        </div>

        {/* Right: Location + Notifications + Profile */}
        <div className="flex items-center gap-2">
          {/* Location */}
          <div className="hidden sm:flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-sm text-slate-600">
            <MapPin className="w-3.5 h-3.5 text-mint-500" />
            <span className="max-w-[120px] truncate">{aqiData?.city || userProfile.location}</span>
            {aqiData?.isDemo && (
              <span className="text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full font-medium">DEMO</span>
            )}
          </div>

          {/* Notifications */}
          <Link to="/" aria-label="View air quality alerts" title="Air quality alerts" className="relative w-9 h-9 flex items-center justify-center rounded-xl hover:bg-slate-100 transition-colors">
            <Bell className="w-5 h-5 text-slate-500" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-mint-500 rounded-full" />
          </Link>

          {/* Profile */}
          <Link to="/settings" aria-label="Open profile settings" title="Profile settings" className="w-9 h-9 flex items-center justify-center rounded-xl bg-gradient-to-br from-mint-100 to-sky-100 hover:from-mint-200 hover:to-sky-200 transition-colors border border-mint-200">
            <User className="w-5 h-5 text-mint-700" />
          </Link>
        </div>
      </div>
    </header>
  );
}
