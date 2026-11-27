import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import MobileNav from './MobileNav';
import Header from './Header';
import { useAppStore } from '../../store/appStore';
import clsx from 'clsx';

export default function Layout() {
  const { sidebarOpen, setServiceStatus } = useAppStore();

  useEffect(() => {
    fetch('/api/status')
      .then((response) => response.json())
      .then((status) => setServiceStatus({
        aiAvailable: Boolean(status.aiAvailable),
        aqiAvailable: Boolean(status.aqiAvailable),
      }))
      .catch(() => setServiceStatus({ aiAvailable: false, aqiAvailable: false }));
  }, [setServiceStatus]);

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <Sidebar />

      {/* Main Content */}
      <div
        className={clsx(
          'flex-1 flex flex-col min-h-screen transition-all duration-300',
          'md:ml-[72px]',
          sidebarOpen ? 'md:ml-[260px]' : 'md:ml-[72px]'
        )}
      >
        <Header />

        <main className="flex-1 p-4 md:p-6 pb-24 md:pb-6 overflow-auto animate-fade-in">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <MobileNav />
    </div>
  );
}
