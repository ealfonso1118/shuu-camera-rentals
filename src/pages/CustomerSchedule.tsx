import { useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  BellRing,
  CalendarCheck2,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { CustomerBookingModal } from '../components/CustomerBookingModal';
import { GearThumb } from '../components/GearThumb';
import { ScheduleGrid, StateLegend } from '../components/ScheduleGrid';
import { useRental } from '../context/RentalContext';
import { addDays, cn, formatDate, php } from '../lib/format';

interface CustomerScheduleProps {
  gearId: string;
  onSelectGear: (id: string) => void;
  onBack: () => void;
}

export function CustomerSchedule({
  gearId,
  onSelectGear,
  onBack,
}: CustomerScheduleProps) {
  const { gear, today, getGear, getAvailableUnits } = useRental();
  const [bookingStartDate, setBookingStartDate] = useState<string | null>(null);
  const [waitlistJoined, setWaitlistJoined] = useState(false);

  const selectedGear = getGear(gearId) ?? gear[0];
  const activeId = selectedGear?.id ?? gearId;

  const nextFreeSlot = useMemo(() => {
    for (let i = 0; i < 30; i += 1) {
      const candidate = addDays(today, i);
      if (getAvailableUnits(activeId, candidate) > 0) {
        return candidate;
      }
    }
    return null;
  }, [activeId, getAvailableUnits, today]);

  if (!selectedGear) return null;

  const availToday = getAvailableUnits(activeId, today);

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 pt-5 pb-32 sm:px-6 sm:pt-8">
      {/* Top back bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full border border-shuu-900/15 bg-white/80 px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-shuu-950 transition-colors hover:bg-shuu-50"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Catalog Showcase</span>
        </button>

        <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-shuu-900">
          30-Day Live Availability
        </span>
      </div>

      {/* Horizontal gear picker */}
      <div className="no-scrollbar -mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        {gear.map((item) => {
          const active = item.id === activeId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectGear(item.id);
                setWaitlistJoined(false);
              }}
              className={cn(
                'flex min-h-[54px] shrink-0 cursor-pointer items-center gap-2.5 rounded-2xl border px-3 py-2 text-left transition-colors',
                active
                  ? 'border-shuu-900 bg-shuu-900 text-bone'
                  : 'border-shuu-900/12 bg-white/80 text-ink hover:border-shuu-900/35',
              )}
            >
              <div className="h-9 w-12 shrink-0 overflow-hidden rounded-lg border border-white/15">
                <GearThumb item={item} compact />
              </div>
              <div className="pr-1">
                <p className="max-w-[140px] truncate text-xs font-bold leading-tight">
                  {item.name}
                </p>
                <p
                  className={cn(
                    'text-[11px] font-semibold tabular-nums',
                    active ? 'text-shuu-400' : 'text-shuu-900',
                  )}
                >
                  {php(item.dailyRatePhp)}/day
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Gear Summary Card */}
      <div className="grid grid-cols-1 gap-5 rounded-2xl border border-shuu-900/12 bg-white/85 p-4 sm:grid-cols-12 sm:p-6">
        <div className="overflow-hidden rounded-2xl border border-shuu-900/12 bg-shuu-950 sm:col-span-4">
          <div className="aspect-[4/3] w-full">
            <GearThumb item={selectedGear} />
          </div>
        </div>

        <div className="flex flex-col justify-between space-y-4 sm:col-span-8">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-shuu-900">
                {selectedGear.category}
              </span>
              <span className="rounded-full border border-shuu-900/15 bg-shuu-50 px-2.5 py-0.5 text-[11px] font-semibold text-shuu-900">
                {selectedGear.totalUnits}{' '}
                {selectedGear.totalUnits === 1 ? 'unit' : 'units'} total ·{' '}
                {availToday} free today
              </span>
            </div>

            <h1 className="text-2xl font-black tracking-tight text-shuu-950 sm:text-3xl">
              {selectedGear.name}
            </h1>
            <p className="text-sm text-ink/75">{selectedGear.tagline}</p>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {selectedGear.specs.map((spec) => (
                <span
                  key={spec}
                  className="rounded-full border border-shuu-900/12 bg-bone/80 px-2.5 py-1 text-[11px] font-medium text-ink/80"
                >
                  {spec}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-shuu-900/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-0.5">
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-shuu-900 tabular-nums">
                  {php(selectedGear.dailyRatePhp)}
                </span>
                <span className="text-xs text-ink/60">
                  / day · Deposit {php(selectedGear.depositPhp)}
                </span>
              </div>
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-ink/70">
                <Sparkles className="h-3.5 w-3.5 text-shuu-600" />
                <span>
                  {nextFreeSlot
                    ? `Next free slot: ${formatDate(nextFreeSlot, { weekday: true })}`
                    : 'Fully booked for the next 30 days'}
                </span>
              </p>
            </div>

            {nextFreeSlot && (
              <button
                type="button"
                onClick={() => setBookingStartDate(availToday > 0 ? today : nextFreeSlot)}
                className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-shuu-900 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-bone transition-colors hover:bg-shuu-950"
              >
                <CalendarCheck2 className="h-4 w-4" />
                <span>
                  {availToday > 0
                    ? 'Book from today'
                    : `Book from ${formatDate(nextFreeSlot)}`}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Availability Grid or Waitlist State */}
      <div className="space-y-4 rounded-2xl border border-shuu-900/12 bg-white/85 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-[0.18em] text-shuu-950">
              Select a Start Date
            </h2>
            <p className="text-xs text-ink/65">
              Tap any available or low-stock date to choose duration and submit your
              reservation.
            </p>
          </div>
        </div>

        <ScheduleGrid
          gearId={activeId}
          mode="customer"
          days={30}
          selectedDate={bookingStartDate ?? undefined}
          onSelectDate={(date) => setBookingStartDate(date)}
        />

        <StateLegend mode="customer" />
      </div>

      {!nextFreeSlot && (
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-amber-900">
              <BellRing className="h-4 w-4" />
              <span>30-Day Window Full</span>
            </div>
            <p className="text-sm text-amber-950/85">
              All units of {selectedGear.name} are booked or in servicing right now.
              Join the priority waitlist for cancellations.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setWaitlistJoined(true)}
            className="inline-flex min-h-[42px] shrink-0 cursor-pointer items-center gap-2 rounded-xl bg-shuu-900 px-4 py-2 text-xs font-semibold text-bone transition-colors hover:bg-shuu-950"
          >
            {waitlistJoined ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-shuu-400" />
                <span>Added to waitlist</span>
              </>
            ) : (
              <span>Join the waitlist</span>
            )}
          </button>
        </div>
      )}

      <AnimatePresence>
        {bookingStartDate && (
          <CustomerBookingModal
            key={`${activeId}-${bookingStartDate}`}
            gearId={activeId}
            initialStartDate={bookingStartDate}
            onClose={() => setBookingStartDate(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
