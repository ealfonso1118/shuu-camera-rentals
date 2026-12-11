import { useMemo } from 'react';
import { useRental } from '../context/RentalContext';
import {
  addDays,
  cn,
  formatDate,
  formatMonthYear,
  getDayOfMonth,
  getWeekday,
} from '../lib/format';

interface ScheduleGridProps {
  gearId: string;
  mode: 'customer' | 'ops';
  days?: number;
  onSelectDate: (date: string) => void;
  selectedDate?: string;
  onAdjustUnits?: (delta: number) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

interface MonthGroup {
  monthKey: string;
  label: string;
  leadingBlanks: number;
  dates: string[];
}

export function ScheduleGrid({
  gearId,
  mode,
  days = 30,
  onSelectDate,
  selectedDate,
  onAdjustUnits,
}: ScheduleGridProps) {
  const {
    today,
    getGear,
    getDayState,
    getBookedUnits,
    getBookingsForDate,
    isMaintenance,
  } = useRental();

  const gear = getGear(gearId);

  const monthGroups = useMemo<MonthGroup[]>(() => {
    const groups: MonthGroup[] = [];
    const map = new Map<string, MonthGroup>();

    for (let i = 0; i < days; i += 1) {
      const iso = addDays(today, i);
      const monthKey = iso.slice(0, 7);
      let group = map.get(monthKey);
      if (!group) {
        group = {
          monthKey,
          label: formatMonthYear(iso),
          leadingBlanks: getWeekday(iso),
          dates: [],
        };
        map.set(monthKey, group);
        groups.push(group);
      }
      group.dates.push(iso);
    }
    return groups;
  }, [days, today]);

  if (!gear) return null;

  return (
    <div className="space-y-5" role="grid" aria-label={`${gear.name} availability`}>
      {monthGroups.map((group, groupIndex) => (
        <div key={group.monthKey} className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-shuu-900">
              {group.label}
            </h3>
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-ink/55 tabular-nums">
                {gear.totalUnits} {gear.totalUnits === 1 ? 'unit' : 'units'} in fleet
              </span>
              {groupIndex === 0 && mode === 'ops' && onAdjustUnits && (
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    disabled={gear.totalUnits <= 1}
                    aria-disabled={gear.totalUnits <= 1}
                    aria-label="Decrease fleet units"
                    onClick={() => onAdjustUnits(-1)}
                    className={cn(
                      'inline-flex h-7 w-7 min-h-[28px] min-w-[28px] items-center justify-center rounded-lg border border-shuu-900/20 bg-white text-xs font-bold text-shuu-950 transition-colors',
                      gear.totalUnits <= 1
                        ? 'cursor-not-allowed opacity-40'
                        : 'cursor-pointer hover:bg-shuu-50',
                    )}
                  >
                    -
                  </button>
                  <button
                    type="button"
                    disabled={gear.totalUnits >= 20}
                    aria-disabled={gear.totalUnits >= 20}
                    aria-label="Increase fleet units"
                    onClick={() => onAdjustUnits(1)}
                    className={cn(
                      'inline-flex h-7 w-7 min-h-[28px] min-w-[28px] items-center justify-center rounded-lg border border-shuu-900/20 bg-white text-xs font-bold text-shuu-950 transition-colors',
                      gear.totalUnits >= 20
                        ? 'cursor-not-allowed opacity-40'
                        : 'cursor-pointer hover:bg-shuu-50',
                    )}
                  >
                    +
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink/50"
              >
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {Array.from({ length: group.leadingBlanks }).map((_, idx) => (
              <div
                key={`blank-${group.monthKey}-${idx}`}
                aria-hidden="true"
                className="min-h-[52px] sm:min-h-[58px]"
              />
            ))}

            {group.dates.map((date) => {
              const dayNum = getDayOfMonth(date);
              const isPast = date < today;
              const isToday = date === today;
              const isSelected = selectedDate === date;
              const state = getDayState(gearId, date);

              if (mode === 'customer') {
                const blocked =
                  isPast || state === 'full' || state === 'maintenance';
                const stateLabel =
                  state === 'maintenance'
                    ? 'Serviced'
                    : state === 'full'
                      ? 'Fully Booked'
                      : state === 'low'
                        ? 'Low Stock'
                        : 'Available';

                const cellStyle = isPast
                  ? 'border-shuu-900/8 bg-bone/60 text-ink/35'
                  : state === 'available'
                    ? 'border-emerald-600/25 bg-emerald-500/10 text-shuu-950 hover:border-shuu-900/50 hover:bg-emerald-500/18'
                    : state === 'low'
                      ? 'border-amber-500/35 bg-amber-500/12 text-amber-950 hover:border-amber-600/60 hover:bg-amber-500/20'
                      : state === 'maintenance'
                        ? 'border-zinc-400/30 bg-zinc-200/70 text-zinc-500'
                        : 'border-rose-500/25 bg-rose-500/10 text-rose-900/75';

                return (
                  <button
                    key={date}
                    type="button"
                    disabled={blocked}
                    aria-disabled={blocked}
                    aria-label={`${formatDate(date, { weekday: true })}: ${stateLabel}`}
                    onClick={() => {
                      if (!blocked) onSelectDate(date);
                    }}
                    className={cn(
                      'relative flex min-h-[52px] sm:min-h-[58px] flex-col items-start justify-between rounded-xl border p-1.5 text-left transition-colors',
                      cellStyle,
                      blocked ? 'cursor-not-allowed' : 'cursor-pointer',
                      isSelected && 'ring-2 ring-shuu-900 ring-offset-1 ring-offset-bone',
                      isToday && !isSelected && 'border-shuu-900/55',
                    )}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className="text-xs font-bold leading-none tabular-nums">
                        {dayNum}
                      </span>
                      {isToday && (
                        <span className="h-1.5 w-1.5 rounded-full bg-shuu-900" />
                      )}
                    </div>
                    <span className="w-full truncate text-[9px] sm:text-[10px] font-medium leading-tight">
                      {state === 'low'
                        ? 'Low'
                        : state === 'available'
                          ? 'Avail'
                          : state === 'maintenance'
                            ? 'Serviced'
                            : 'Full'}
                    </span>
                  </button>
                );
              }

              // Ops mode
              const booked = getBookedUnits(gearId, date);
              const available = Math.max(0, gear.totalUnits - booked);
              const maintenanceOnDate = isMaintenance(gearId, date);
              const dayBookings = getBookingsForDate(gearId, date);

              const dots: Array<{ key: string; color: string }> = [];
              if (maintenanceOnDate) {
                dots.push({ key: 'maint', color: 'bg-zinc-500' });
              }
              for (const b of dayBookings) {
                if (dots.length >= 4) break;
                const isOverdue = b.status === 'ongoing' && b.endDate < today;
                if (isOverdue) {
                  dots.push({ key: b.id, color: 'bg-rose-600' });
                } else if (b.status === 'pending_payment') {
                  dots.push({ key: b.id, color: 'bg-amber-500' });
                } else if (b.status === 'confirmed') {
                  dots.push({ key: b.id, color: 'bg-sky-600' });
                } else if (b.status === 'ongoing') {
                  dots.push({ key: b.id, color: 'bg-emerald-600' });
                }
              }

              const opsStyle = maintenanceOnDate
                ? 'border-zinc-400/40 bg-zinc-200/75 text-zinc-700'
                : available === 0
                  ? 'border-rose-500/30 bg-rose-500/10 text-rose-950'
                  : booked > 0
                    ? 'border-shuu-900/20 bg-shuu-50/80 text-shuu-950'
                    : 'border-shuu-900/12 bg-white/75 text-ink';

              return (
                <button
                  key={date}
                  type="button"
                  aria-label={`${formatDate(date, { weekday: true })}: ${booked} of ${gear.totalUnits} booked${maintenanceOnDate ? ', maintenance blocked' : ''}`}
                  onClick={() => onSelectDate(date)}
                  className={cn(
                    'relative flex min-h-[52px] sm:min-h-[58px] cursor-pointer flex-col items-start justify-between rounded-xl border p-1.5 text-left transition-colors hover:border-shuu-900/60',
                    opsStyle,
                    isPast && 'opacity-60',
                    isSelected && 'ring-2 ring-shuu-900 ring-offset-1 ring-offset-bone',
                    isToday && !isSelected && 'border-shuu-900/60',
                  )}
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="text-xs font-bold leading-none tabular-nums">
                      {dayNum}
                    </span>
                    <span className="text-[9px] sm:text-[10px] font-bold tabular-nums opacity-90">
                      {booked}/{gear.totalUnits}
                    </span>
                  </div>
                  <div className="flex min-h-[8px] items-center gap-0.5">
                    {dots.map((dot) => (
                      <span
                        key={dot.key}
                        className={cn('h-1.5 w-1.5 rounded-full', dot.color)}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

export function StateLegend({ mode }: { mode: 'customer' | 'ops' }) {
  if (mode === 'customer') {
    return (
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-shuu-900/10 pt-3 text-[11px] text-ink/75">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm border border-emerald-600/35 bg-emerald-500/20" />
          Available
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm border border-amber-500/45 bg-amber-500/25" />
          Low Stock
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm border border-rose-500/35 bg-rose-500/15" />
          Fully Booked
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm border border-zinc-400/45 bg-zinc-300" />
          Serviced
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-shuu-900/10 pt-3 text-[11px] text-ink/75">
      <span className="inline-flex items-center gap-1.5">
        <span className="h-2 w-2 rounded-full bg-amber-500" />
        Pending Payment
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-2 w-2 rounded-full bg-sky-600" />
        Confirmed
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-2 w-2 rounded-full bg-emerald-600" />
        Ongoing
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-2 w-2 rounded-full bg-rose-600" />
        Overdue
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-2 w-2 rounded-full bg-zinc-500" />
        Maintenance
      </span>
    </div>
  );
}
