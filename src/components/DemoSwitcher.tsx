import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, RotateCcw } from 'lucide-react';
import { useRental } from '../context/RentalContext';
import { cn } from '../lib/format';

interface DemoSwitcherProps {
  view: 'customer' | 'ops';
  onChange: (view: 'customer' | 'ops') => void;
}

/**
 * Compact demo control anchored bottom-right so it can never sit on top of a centred
 * submit button or the floating CTA stack.
 */
export function DemoSwitcher({ view, onChange }: DemoSwitcherProps) {
  const { resetDemo } = useRental();
  const [resetTick, setResetTick] = useState(false);

  useEffect(() => {
    if (!resetTick) return;
    const timer = window.setTimeout(() => setResetTick(false), 1800);
    return () => window.clearTimeout(timer);
  }, [resetTick]);

  const handleReset = () => {
    resetDemo();
    setResetTick(true);
  };

  return (
    <div
      className="pointer-events-none fixed right-0 bottom-0 z-40 flex justify-end px-2.5"
      style={{ paddingBottom: 'max(0.625rem, env(safe-area-inset-bottom))' }}
    >
      <div className="pointer-events-auto flex items-center gap-0.5 rounded-full border border-shuu-900/20 bg-shuu-950/95 p-1 text-bone shadow-lg backdrop-blur-md">
        <div className="relative flex items-center rounded-full bg-white/10 p-0.5">
          {(['customer', 'ops'] as const).map((tab) => {
            const active = view === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => onChange(tab)}
                className={cn(
                  'relative z-10 min-h-[30px] cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-tight transition-colors whitespace-nowrap',
                  active ? 'text-shuu-950' : 'text-bone/80 hover:text-bone',
                )}
              >
                {active && (
                  <motion.span
                    layoutId="demo-switcher-active"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 -z-10 rounded-full bg-bone"
                  />
                )}
                <span className="sm:hidden">{tab === 'customer' ? 'Customer' : 'Ops'}</span>
                <span className="hidden sm:inline">
                  {tab === 'customer' ? 'Customer View' : 'Ops Dashboard'}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleReset}
          aria-label="Reset demo data"
          className="inline-flex min-h-[30px] cursor-pointer items-center justify-center rounded-full px-1.5 text-bone/75 transition-colors hover:bg-white/10 hover:text-bone"
          title="Reset all demo bookings and maintenance blocks"
        >
          {resetTick ? (
            <Check className="h-3.5 w-3.5 text-shuu-400" />
          ) : (
            <RotateCcw className="h-3.5 w-3.5" />
          )}
        </button>
      </div>
    </div>
  );
}
