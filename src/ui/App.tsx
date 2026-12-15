import { useState } from 'react';
import { FlightCoinOverlay } from './components/FlightCoinOverlay';
import { MemberSheet, MobileTabBar } from './components/MobileNav';
import { ToastContainer } from './components/ToastContainer';
import { TopBar } from './components/TopBar';
import { LandingHero } from './pages/LandingHero';
import { MarketplacePage } from './pages/MarketplacePage';
import { MentorDeskPage } from './pages/MentorDeskPage';
import { SessionsPage } from './pages/SessionsPage';
import { WalletPage } from './pages/WalletPage';
import { useHashRoute } from './router';

export function App() {
  const route = useHashRoute();
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  return (
    <div className="app-shell">
      <TopBar route={route} onOpenMobileSheet={() => setMobileSheetOpen(true)} />

      <main className={route === 'landing' ? 'app-main app-main--landing' : 'app-main'}>
        {route === 'landing' && <LandingHero />}
        {route === 'marketplace' && <MarketplacePage />}
        {route === 'wallet' && <WalletPage />}
        {route === 'sessions' && <SessionsPage />}
        {route === 'mentor' && <MentorDeskPage />}
      </main>

      <footer className="app-footer tabular-nums">
        SkillSwap · Roll no. 2601030114
      </footer>

      <MobileTabBar route={route} />
      <MemberSheet open={mobileSheetOpen} onClose={() => setMobileSheetOpen(false)} />
      <FlightCoinOverlay />
      <ToastContainer />
    </div>
  );
}
