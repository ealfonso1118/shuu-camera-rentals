import { useState } from 'react';
import { DemoSwitcher } from './components/DemoSwitcher';
import { Navbar } from './components/Navbar';
import { useRental } from './context/RentalContext';
import { useScrollLockGuard } from './lib/scrollLock';
import { CustomerHome } from './pages/CustomerHome';
import { CustomerSchedule } from './pages/CustomerSchedule';
import { OpsDashboard } from './pages/OpsDashboard';

export function App() {
  const { gear } = useRental();

  // Safety net: whenever no dialog is open the page must be scrollable, even if a
  // modal's cleanup was skipped (hot reload) or two dialogs overlapped.
  useScrollLockGuard();

  const [view, setView] = useState<'customer' | 'ops'>('customer');
  const [customerPage, setCustomerPage] = useState<'home' | 'schedule'>('home');
  const [selectedGearId, setSelectedGearId] = useState<string>(
    () => gear[0]?.id ?? 'camera-sony-zv-e10-ii',
  );
  const [opsFocusGearId, setOpsFocusGearId] = useState<string | null>(null);

  const handleCheckAvailability = (gearId: string) => {
    setSelectedGearId(gearId || gear[0]?.id || 'camera-sony-zv-e10-ii');
    setCustomerPage('schedule');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleBrowseAllCatalog = () => {
    setCustomerPage('schedule');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleNavbarJump = () => {
    if (customerPage === 'home') {
      setCustomerPage('schedule');
      window.scrollTo({ top: 0, behavior: 'instant' });
    } else {
      setCustomerPage('home');
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  };

  const handleLogoClick = () => {
    if (view === 'ops') {
      setView('customer');
    }
    setCustomerPage('home');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  return (
    <div className="min-h-dvh bg-bone text-ink">
      <Navbar
        onJump={handleNavbarJump}
        jumpLabel={customerPage === 'home' ? 'Quick Schedule' : 'Catalog'}
        onLogoClick={handleLogoClick}
        hideJump={view === 'ops'}
      />

      <main>
        {view === 'customer' ? (
          customerPage === 'home' ? (
            <CustomerHome
              onCheckAvailability={handleCheckAvailability}
              onBrowseAllCatalog={handleBrowseAllCatalog}
            />
          ) : (
            <CustomerSchedule
              gearId={selectedGearId}
              onSelectGear={setSelectedGearId}
              onBack={() => {
                setCustomerPage('home');
                window.scrollTo({ top: 0, behavior: 'instant' });
              }}
            />
          )
        ) : (
          <OpsDashboard
            focusGearId={opsFocusGearId}
            onFocusGearChange={setOpsFocusGearId}
          />
        )}
      </main>

      <DemoSwitcher
        view={view}
        onChange={(nextView) => {
          setView(nextView);
          window.scrollTo({ top: 0, behavior: 'instant' });
        }}
      />
    </div>
  );
}

export default App;
