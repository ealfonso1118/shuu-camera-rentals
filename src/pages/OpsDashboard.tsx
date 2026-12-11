import { useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import {
  Clock,
  PackageCheck,
  RotateCcw,
  Search,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react';
import { GearThumb } from '../components/GearThumb';
import { OpsActionModal } from '../components/OpsActionModal';
import { ScheduleGrid, StateLegend } from '../components/ScheduleGrid';
import { STATUS_STYLES, useRental } from '../context/RentalContext';
import { cn, formatDate, php } from '../lib/format';
import type { BookingStatus } from '../types/rental';

interface OpsDashboardProps {
  focusGearId: string | null;
  onFocusGearChange: (id: string | null) => void;
}

type QueueFilter =
  | 'pending_payment'
  | 'pickup_today'
  | 'confirmed'
  | 'ongoing'
  | 'returned_pending_deposit'
  | 'all';

const QUEUE_FILTERS: ReadonlyArray<{ key: QueueFilter; label: string }> = [
  { key: 'pending_payment', label: 'Pending Payment' },
  { key: 'pickup_today', label: 'For Pickup Today' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'ongoing', label: 'Ongoing' },
  { key: 'returned_pending_deposit', label: 'Pending Refund' },
  { key: 'all', label: 'All' },
];

export function OpsDashboard({
  focusGearId,
  onFocusGearChange,
}: OpsDashboardProps) {
  const {
    gear,
    bookings,
    today,
    getGear,
    getAvailableUnits,
    getBookedUnits,
    getBookingsForDate,
    isMaintenance,
    updateGearUnits,
    resetDemo,
  } = useRental();

  const [queueFilter, setQueueFilter] = useState<QueueFilter>('pending_payment');
  const [queueSearch, setQueueSearch] = useState('');
  const [modalTarget, setModalTarget] = useState<{
    gearId: string;
    date: string;
  } | null>(null);

  const schedulePanelRef = useRef<HTMLDivElement | null>(null);
  const queueRef = useRef<HTMLElement | null>(null);

  const kpis = useMemo(() => {
    let pendingPayments = 0;
    let pickupToday = 0;
    let ongoing = 0;
    let depositPending = 0;

    for (const b of bookings) {
      if (b.status === 'pending_payment') pendingPayments += 1;
      if (b.status === 'confirmed' && b.startDate === today) pickupToday += 1;
      if (b.status === 'ongoing') ongoing += 1;
      if (b.status === 'returned_pending_deposit') depositPending += 1;
    }

    return { pendingPayments, pickupToday, ongoing, depositPending };
  }, [bookings, today]);

  const focusedGear = focusGearId ? getGear(focusGearId) : undefined;

  const scopedBookings = useMemo(() => {
    const query = queueSearch.trim().toLowerCase();
    return bookings.filter((b) => {
      if (focusGearId && b.gearId !== focusGearId) return false;
      if (!query) return true;
      const gearName = getGear(b.gearId)?.name ?? '';
      return (
        b.id.toLowerCase().includes(query) ||
        b.customerName.toLowerCase().includes(query) ||
        b.socialHandle.toLowerCase().includes(query) ||
        `@${b.socialHandle}`.toLowerCase().includes(query) ||
        b.phone.toLowerCase().includes(query) ||
        gearName.toLowerCase().includes(query)
      );
    });
  }, [bookings, focusGearId, getGear, queueSearch]);

  const queueCounts = useMemo<Record<QueueFilter, number>>(() => {
    const counts: Record<QueueFilter, number> = {
      pending_payment: 0,
      pickup_today: 0,
      confirmed: 0,
      ongoing: 0,
      returned_pending_deposit: 0,
      all: scopedBookings.length,
    };
    for (const b of scopedBookings) {
      if (b.status === 'pending_payment') counts.pending_payment += 1;
      if (b.status === 'confirmed') {
        counts.confirmed += 1;
        if (b.startDate === today) counts.pickup_today += 1;
      }
      if (b.status === 'ongoing') counts.ongoing += 1;
      if (b.status === 'returned_pending_deposit') counts.returned_pending_deposit += 1;
    }
    return counts;
  }, [scopedBookings, today]);

  const filteredQueue = useMemo(() => {
    const list = scopedBookings.filter((b) => {
      if (queueFilter === 'all') return true;
      if (queueFilter === 'pickup_today') {
        return b.status === 'confirmed' && b.startDate === today;
      }
      return b.status === queueFilter;
    });
    return [...list].sort((a, b) => a.startDate.localeCompare(b.startDate));
  }, [queueFilter, scopedBookings, today]);

  const openOpsPanelAndModal = (gearId: string, date: string) => {
    onFocusGearChange(gearId);
    setModalTarget({ gearId, date });
  };

  const handleToggleGearCard = (id: string) => {
    const next = focusGearId === id ? null : id;
    onFocusGearChange(next);
    if (next) {
      window.setTimeout(() => {
        schedulePanelRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
        });
      }, 40);
    }
  };

  const kpiCards: Array<{
    label: string;
    value: number;
    sub: string;
    filter: QueueFilter;
    icon: typeof Wallet;
    accent: string;
  }> = [
    {
      label: 'Pending Payments',
      value: kpis.pendingPayments,
      sub: 'Awaiting GCash check',
      filter: 'pending_payment',
      icon: Clock,
      accent: 'text-amber-700 bg-amber-500/12 border-amber-500/25',
    },
    {
      label: 'For Pickup Today',
      value: kpis.pickupToday,
      sub: formatDate(today),
      filter: 'pickup_today',
      icon: PackageCheck,
      accent: 'text-sky-800 bg-sky-500/12 border-sky-500/25',
    },
    {
      label: 'Ongoing Rentals',
      value: kpis.ongoing,
      sub: 'Units out in field',
      filter: 'ongoing',
      icon: ShieldCheck,
      accent: 'text-emerald-800 bg-emerald-500/12 border-emerald-500/25',
    },
    {
      label: 'Deposits Pending Refund',
      value: kpis.depositPending,
      sub: 'Returned · inspect & refund',
      filter: 'returned_pending_deposit',
      icon: Wallet,
      accent: 'text-violet-800 bg-violet-500/12 border-violet-500/25',
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 pt-5 pb-32 sm:px-6 sm:pt-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-shuu-900/12 pb-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-shuu-900">
            Operations Console
          </p>
          <h1 className="text-2xl font-black tracking-tight text-shuu-950 sm:text-3xl">
            Stock &amp; Bookings
          </h1>
        </div>
        <span className="rounded-full border border-shuu-900/15 bg-white px-3 py-1 text-xs font-semibold text-ink/75">
          Today: {formatDate(today, { weekday: true, year: true })}
        </span>
      </div>

      {/* KPI strip */}
      <section aria-label="Operations KPIs" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpiCards.map((kpi) => {
          const Icon = kpi.icon;
          const activeFilter = queueFilter === kpi.filter;
          return (
            <button
              key={kpi.label}
              type="button"
              aria-pressed={activeFilter}
              onClick={() => {
                onFocusGearChange(null);
                setQueueFilter(kpi.filter);
                // Defer one paint: clearing the kit filter collapses the schedule
                // panel, which shifts the queue upward. Scrolling in the same tick
                // measures the pre-collapse layout and lands past the queue.
                window.requestAnimationFrame(() => {
                  window.requestAnimationFrame(() => {
                    queueRef.current?.scrollIntoView({
                      behavior: 'smooth',
                      block: 'start',
                    });
                  });
                });
              }}
              className={cn(
                'flex cursor-pointer flex-col justify-between gap-3 rounded-2xl border bg-white/85 p-4 text-left transition-colors hover:border-shuu-900/40',
                activeFilter
                  ? 'border-shuu-900 ring-1 ring-shuu-900/40'
                  : 'border-shuu-900/12',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink/65">
                  {kpi.label}
                </span>
                <span
                  className={cn(
                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border',
                    kpi.accent,
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <div>
                <p className="text-3xl font-black tracking-tight text-shuu-950 tabular-nums">
                  {kpi.value}
                </p>
                <p className="mt-0.5 text-[11px] text-ink/55">{kpi.sub}</p>
              </div>
            </button>
          );
        })}
      </section>

      {/* Stock Availability Grid */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-[0.18em] text-shuu-950">
              Fleet Stock Availability
            </h2>
            <p className="text-xs text-ink/65">
              Tap any kit to inspect its 30-day schedule, update bookings, or block
              maintenance dates.
            </p>
          </div>
          {focusedGear && (
            <button
              type="button"
              onClick={() => onFocusGearChange(null)}
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full border border-shuu-900/20 bg-white px-3 py-1 text-xs font-semibold text-shuu-950 hover:bg-shuu-50"
            >
              <X className="h-3.5 w-3.5" />
              <span>Clear filter ({focusedGear.name})</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {gear.map((item) => {
            const availToday = getAvailableUnits(item.id, today);
            const bookedToday = getBookedUnits(item.id, today);
            const maintToday = isMaintenance(item.id, today);
            const itemBookings = bookings.filter((b) => b.gearId === item.id);
            const activeCount = itemBookings.filter(
              (b) => b.status === 'ongoing',
            ).length;
            const pendingCount = itemBookings.filter(
              (b) => b.status === 'pending_payment',
            ).length;
            const todayBookings = getBookingsForDate(item.id, today);

            const utilPct = maintToday
              ? 100
              : Math.min(100, Math.round((bookedToday / item.totalUnits) * 100));
            const selected = focusGearId === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleToggleGearCard(item.id)}
                className={cn(
                  'flex cursor-pointer flex-col gap-3 rounded-2xl border bg-white/85 p-4 text-left transition-colors hover:border-shuu-900/45',
                  selected
                    ? 'border-shuu-900 bg-shuu-50/45 ring-1 ring-shuu-900/35'
                    : 'border-shuu-900/12',
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-12 w-16 shrink-0 overflow-hidden rounded-xl border border-shuu-900/12">
                      <GearThumb item={item} compact />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-shuu-900">
                        {item.category}
                      </p>
                      <h3 className="truncate text-sm font-extrabold text-shuu-950">
                        {item.name}
                      </h3>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <span className="text-xl font-black text-shuu-950 tabular-nums">
                      {availToday}
                    </span>
                    <span className="text-xs font-semibold text-ink/50 tabular-nums">
                      /{item.totalUnits}
                    </span>
                    <p className="text-[10px] text-ink/55">
                      {maintToday ? 'serviced today' : 'free today'}
                    </p>
                  </div>
                </div>

                {/* Thin utilisation bar */}
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-shuu-900/10">
                  <div
                    className={cn(
                      'h-full rounded-full transition-all',
                      maintToday
                        ? 'bg-zinc-500'
                        : availToday === 0
                          ? 'bg-rose-600'
                          : 'bg-shuu-600',
                    )}
                    style={{ width: `${utilPct}%` }}
                  />
                </div>

                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-emerald-500/12 px-2 py-0.5 font-semibold text-emerald-900">
                      {activeCount} active
                    </span>
                    <span className="rounded-full bg-amber-500/12 px-2 py-0.5 font-semibold text-amber-900">
                      {pendingCount} pending
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    {maintToday && (
                      <span
                        title="Maintenance today"
                        className="h-2 w-2 rounded-full bg-zinc-500"
                      />
                    )}
                    {todayBookings.slice(0, 4).map((b) => (
                      <span
                        key={b.id}
                        title={`${b.id}: ${STATUS_STYLES[b.status].label}`}
                        className={cn(
                          'h-2 w-2 rounded-full',
                          STATUS_STYLES[b.status].dot,
                        )}
                      />
                    ))}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Expanded inline Ops ScheduleGrid */}
        {focusedGear && (
          <div
            ref={schedulePanelRef}
            className="space-y-4 rounded-2xl border border-shuu-900/25 bg-white p-4 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-shuu-900/10 pb-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-shuu-900">
                  30-Day Ops Schedule
                </p>
                <h3 className="text-lg font-extrabold text-shuu-950">
                  {focusedGear.name}
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1.5 rounded-xl border border-shuu-900/15 bg-bone px-2.5 py-1">
                  <span className="text-[11px] font-semibold text-ink/75 tabular-nums">
                    {focusedGear.totalUnits}{' '}
                    {focusedGear.totalUnits === 1 ? 'unit' : 'units'}
                  </span>
                  <button
                    type="button"
                    disabled={focusedGear.totalUnits <= 1}
                    aria-disabled={focusedGear.totalUnits <= 1}
                    aria-label="Decrease fleet units"
                    onClick={() => updateGearUnits(focusedGear.id, -1)}
                    className={cn(
                      'inline-flex h-7 w-7 min-h-[28px] min-w-[28px] items-center justify-center rounded-lg border border-shuu-900/20 bg-white text-xs font-bold text-shuu-950 transition-colors',
                      focusedGear.totalUnits <= 1
                        ? 'cursor-not-allowed opacity-40'
                        : 'cursor-pointer hover:bg-shuu-50',
                    )}
                  >
                    -
                  </button>
                  <button
                    type="button"
                    disabled={focusedGear.totalUnits >= 20}
                    aria-disabled={focusedGear.totalUnits >= 20}
                    aria-label="Increase fleet units"
                    onClick={() => updateGearUnits(focusedGear.id, 1)}
                    className={cn(
                      'inline-flex h-7 w-7 min-h-[28px] min-w-[28px] items-center justify-center rounded-lg border border-shuu-900/20 bg-white text-xs font-bold text-shuu-950 transition-colors',
                      focusedGear.totalUnits >= 20
                        ? 'cursor-not-allowed opacity-40'
                        : 'cursor-pointer hover:bg-shuu-50',
                    )}
                  >
                    +
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => onFocusGearChange(null)}
                  className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-shuu-900/15 bg-bone px-3 py-2 text-xs font-semibold text-shuu-950 hover:bg-shuu-50"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>Close schedule</span>
                </button>
              </div>
            </div>

            <ScheduleGrid
              gearId={focusedGear.id}
              mode="ops"
              days={30}
              selectedDate={modalTarget?.date}
              onAdjustUnits={(delta) => updateGearUnits(focusedGear.id, delta)}
              onSelectDate={(date) =>
                setModalTarget({ gearId: focusedGear.id, date })
              }
            />

            <StateLegend mode="ops" />
          </div>
        )}
      </section>

      {/* Action Queue */}
      <section ref={queueRef} className="space-y-4">
        <div className="space-y-3">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-[0.18em] text-shuu-950">
              Action Queue{' '}
              {focusedGear ? `— ${focusedGear.name}` : ''}
            </h2>
            <p className="text-xs text-ink/65">
              Sorted by start date. Jump directly into any booking&apos;s date
              inspector.
            </p>
          </div>

          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink/45"
            />
            <input
              type="search"
              value={queueSearch}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setQueueSearch(e.target.value)
              }
              placeholder="Search by SHU-ID, renter name, @handle, or kit..."
              aria-label="Search action queue"
              className="min-h-[40px] w-full rounded-xl border border-shuu-900/15 bg-white/85 py-2 pr-10 pl-10 text-xs text-ink placeholder:text-ink/45 focus:border-shuu-900 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
            />
            {queueSearch.length > 0 && (
              <button
                type="button"
                onClick={() => setQueueSearch('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2 inline-flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-ink/55 transition-colors hover:bg-shuu-50 hover:text-shuu-950"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
            {QUEUE_FILTERS.map((f) => {
              const active = queueFilter === f.key;
              return (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setQueueFilter(f.key)}
                  className={cn(
                    'min-h-[38px] shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold tabular-nums transition-colors',
                    active
                      ? 'border-shuu-900 bg-shuu-900 text-bone'
                      : 'border-shuu-900/15 bg-white/80 text-ink/80 hover:border-shuu-900/35',
                  )}
                >
                  {f.label} ({queueCounts[f.key]})
                </button>
              );
            })}
          </div>
        </div>

        {filteredQueue.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-shuu-900/20 bg-white/70 p-8 text-center text-sm text-ink/65">
            No bookings match this filter right now.
          </div>
        ) : (
          <div className="divide-y divide-shuu-900/10 overflow-hidden rounded-2xl border border-shuu-900/12 bg-white/85">
            {filteredQueue.map((booking) => {
              const item = getGear(booking.gearId);
              const style = STATUS_STYLES[booking.status as BookingStatus];
              const isOverdue =
                booking.status === 'ongoing' && booking.endDate < today;

              return (
                <div
                  key={booking.id}
                  className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-shuu-900">
                        {booking.id}
                      </span>
                      <span className="text-sm font-bold text-ink">
                        {booking.customerName}
                      </span>
                      <span
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                          style.chip,
                        )}
                      >
                        <span
                          className={cn('h-1.5 w-1.5 rounded-full', style.dot)}
                        />
                        {style.label}
                      </span>
                      {isOverdue && (
                        <span className="rounded-full border border-rose-500/30 bg-rose-500/12 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-800">
                          Overdue
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-ink/70">
                      <span className="font-semibold text-ink">
                        {item?.name ?? booking.gearId}
                      </span>{' '}
                      · {formatDate(booking.startDate)} →{' '}
                      {formatDate(booking.endDate)} ({booking.days}d) ·{' '}
                      <span className="font-semibold text-shuu-950 tabular-nums">
                        {php(booking.totalPhp)}
                      </span>
                    </p>
                    <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-ink/55 tabular-nums">
                      <span>Rental {php(booking.rentalSubtotalPhp)}</span>
                      {booking.rushFeePhp > 0 && (
                        <span>· Rush {php(booking.rushFeePhp)}</span>
                      )}
                      <span>· Deposit {php(booking.depositPhp)} (refundable)</span>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      openOpsPanelAndModal(booking.gearId, booking.startDate)
                    }
                    className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center justify-center rounded-xl border border-shuu-900/20 bg-shuu-50/80 px-3.5 py-2 text-xs font-semibold text-shuu-950 transition-colors hover:bg-shuu-900 hover:text-bone"
                  >
                    Open {item?.name ?? 'Kit'} · {formatDate(booking.startDate)}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Secondary Reset Demo Data */}
      <div className="flex items-center justify-between border-t border-shuu-900/12 pt-6">
        <p className="text-xs text-ink/60">
          All changes persist locally in <code className="font-mono">shuu_demo_v3</code>.
        </p>
        <button
          type="button"
          onClick={resetDemo}
          className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border border-shuu-900/20 bg-white px-4 py-2 text-xs font-semibold text-shuu-950 transition-colors hover:bg-shuu-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset Demo Data</span>
        </button>
      </div>

      <AnimatePresence>
        {modalTarget && (
          <OpsActionModal
            key={`${modalTarget.gearId}-${modalTarget.date}`}
            gearId={modalTarget.gearId}
            date={modalTarget.date}
            onClose={() => setModalTarget(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
