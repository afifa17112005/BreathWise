import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/layout/Layout';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const DailyPlan = lazy(() => import('./pages/DailyPlan'));
const CleanAirHome = lazy(() => import('./pages/CleanAirHome'));
const EcoCommute = lazy(() => import('./pages/EcoCommute'));
const ImpactTracker = lazy(() => import('./pages/ImpactTracker'));
const AIChat = lazy(() => import('./pages/AIChat'));
const Community = lazy(() => import('./pages/Community'));
const Settings = lazy(() => import('./pages/Settings'));
const WhatIfChoose = lazy(() => import('./pages/WhatIfChoose'));
const RoomBuilder = lazy(() => import('./pages/RoomBuilder'));

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<div className="p-8 text-sm text-slate-500">Loading your clean-air workspace...</div>}>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="plan" element={<DailyPlan />} />
            <Route path="home-air" element={<CleanAirHome />} />
            <Route path="commute" element={<EcoCommute />} />
            <Route path="impact" element={<ImpactTracker />} />
            <Route path="chat" element={<AIChat />} />
            <Route path="community" element={<Community />} />
            <Route path="settings" element={<Settings />} />
            <Route path="what-if" element={<WhatIfChoose />} />
            <Route path="room-builder" element={<RoomBuilder />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
