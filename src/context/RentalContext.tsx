import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import { SEED_GEAR, TODAY, seedDemoState } from '../data/seedData';
import { addDays, dateRange, daysBetween } from '../lib/format';
import type {
  Booking,
  BookingStatus,
  DemoState,
  GearItem,
  MaintenanceBlock,
} from '../types/rental';

const STORAGE_KEY = 'shuu_demo_v3';
const MIN_UNITS = 1;
const MAX_UNITS = 20;

const SEED_GEAR_BY_ID = new Map<string, GearItem>(
  SEED_GEAR.map((item) => [item.id, item]),
);

type PersistedDemoState = DemoState & {
  gearUnitOverrides: Record<string, number>;
};

const CONSUMING_STATUSES: ReadonlySet<BookingStatus> = new Set([
  'pending_payment',
  'confirmed',
  'ongoing',
]);

export const STATUS_LABELS: Record<BookingStatus, string> = {
  pending_payment: 'Pending Payment',
  confirmed: 'Confirmed',
  ongoing: 'Ongoing',
  returned_pending_deposit: 'Deposit Pending',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export const STATUS_STYLES: Record<
  BookingStatus,
  { label: string; dot: string; chip: string }
> = {
  pending_payment: {
    label: STATUS_LABELS.pending_payment,
    dot: 'bg-amber-500',
    chip: 'bg-amber-500/12 text-amber-800 border-amber-500/25',
  },
  confirmed: {
    label: STATUS_LABELS.confirmed,
    dot: 'bg-sky-600',
    chip: 'bg-sky-500/12 text-sky-900 border-sky-500/25',
  },
  ongoing: {
    label: STATUS_LABELS.ongoing,
    dot: 'bg-emerald-600',
    chip: 'bg-emerald-500/12 text-emerald-900 border-emerald-500/25',
  },
  returned_pending_deposit: {
    label: STATUS_LABELS.returned_pending_deposit,
    dot: 'bg-violet-600',
    chip: 'bg-violet-500/12 text-violet-900 border-violet-500/25',
  },
  completed: {
    label: STATUS_LABELS.completed,
    dot: 'bg-shuu-900/50',
    chip: 'bg-shuu-900/8 text-shuu-900 border-shuu-900/15',
  },
  cancelled: {
    label: STATUS_LABELS.cancelled,
    dot: 'bg-zinc-400',
    chip: 'bg-zinc-500/10 text-zinc-600 border-zinc-400/25',
  },
};

export interface NewBookingInput {
  gearId: string;
  customerName: string;
  phone: string;
  socialHandle: string;
  startDate: string;
  endDate: string;
  deliveryMethod: 'pickup' | 'delivery';
  paymentProofName?: string;
  idProofName?: string;
}

export type DayState = 'available' | 'low' | 'full' | 'maintenance';

export interface RentalContextValue {
  gear: GearItem[];
  gearUnitOverrides: Record<string, number>;
  bookings: Booking[];
  maintenance: MaintenanceBlock[];
  today: string;
  getGear: (id: string) => GearItem | undefined;
  getBookingsForDate: (gearId: string, date: string) => Booking[];
  getBookedUnits: (gearId: string, date: string) => number;
  getAvailableUnits: (gearId: string, date: string) => number;
  getDayState: (gearId: string, date: string) => DayState;
  isMaintenance: (gearId: string, date: string) => boolean;
  checkRange: (
    gearId: string,
    startDate: string,
    endDate: string,
  ) => { ok: boolean; conflictDate?: string };
  createBooking: (input: NewBookingInput) => Booking;
  updateBookingStatus: (bookingId: string, status: BookingStatus) => void;
  updateGearUnits: (gearId: string, delta: number) => void;
  toggleMaintenance: (gearId: string, date: string, reason?: string) => void;
  resetDemo: () => void;
  lastCreatedId: string | null;
}

const RentalContext = createContext<RentalContextValue | null>(null);

function sanitizeGearUnitOverrides(value: unknown): Record<string, number> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return {};
  }
  const overrides: Record<string, number> = {};
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    if (!SEED_GEAR_BY_ID.has(key)) continue;
    if (
      typeof raw !== 'number' ||
      !Number.isFinite(raw) ||
      !Number.isInteger(raw) ||
      raw < MIN_UNITS ||
      raw > MAX_UNITS
    ) {
      continue;
    }
    overrides[key] = raw;
  }
  return overrides;
}

function createSeedPersistedState(): PersistedDemoState {
  return {
    ...seedDemoState(),
    gearUnitOverrides: {},
  };
}

function isValidDemoState(value: unknown): value is DemoState {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return Array.isArray(candidate.bookings) && Array.isArray(candidate.maintenance);
}

function readDemoState(): PersistedDemoState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedPersistedState();
    const parsed: unknown = JSON.parse(raw);
    if (isValidDemoState(parsed)) {
      const candidate = parsed as Record<string, unknown>;
      return {
        bookings: parsed.bookings,
        maintenance: parsed.maintenance,
        gearUnitOverrides: sanitizeGearUnitOverrides(candidate.gearUnitOverrides),
      };
    }
  } catch {
    // Fallback cleanly to fresh seed data on corrupted localStorage
  }
  return createSeedPersistedState();
}

function generateBookingId(existing: Booking[]): string {
  const used = new Set(existing.map((b) => b.id));
  for (let i = 0; i < 16; i += 1) {
    const code = Math.floor(Math.random() * 1_679_616)
      .toString(36)
      .toUpperCase()
      .padStart(4, '0');
    const id = `SHU-${code}`;
    if (!used.has(id)) return id;
  }
  return `SHU-${Date.now().toString(36).slice(-4).toUpperCase()}`;
}

export function RentalProvider({ children }: { children: ReactNode }) {
  const [today] = useState<string>(() => TODAY());
  const [state, setState] = useState<PersistedDemoState>(() => readDemoState());
  const [lastCreatedId, setLastCreatedId] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in restricted environments
    }
  }, [state]);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) {
        setState(readDemoState());
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const gear = useMemo<GearItem[]>(
    () =>
      SEED_GEAR.map((item) => {
        const override = state.gearUnitOverrides[item.id];
        return override === undefined
          ? item
          : { ...item, totalUnits: override };
      }),
    [state.gearUnitOverrides],
  );

  const gearMap = useMemo(
    () => new Map<string, GearItem>(gear.map((item) => [item.id, item])),
    [gear],
  );

  const getGear = useCallback(
    (id: string) => gearMap.get(id),
    [gearMap],
  );

  const isMaintenance = useCallback(
    (gearId: string, date: string) =>
      state.maintenance.some((m) => m.gearId === gearId && m.date === date),
    [state.maintenance],
  );

  const getBookingsForDate = useCallback(
    (gearId: string, date: string) =>
      state.bookings.filter(
        (b) =>
          b.gearId === gearId &&
          b.status !== 'cancelled' &&
          b.startDate <= date &&
          b.endDate >= date,
      ),
    [state.bookings],
  );

  const getBookedUnits = useCallback(
    (gearId: string, date: string) =>
      state.bookings.reduce((count, b) => {
        if (
          b.gearId === gearId &&
          CONSUMING_STATUSES.has(b.status) &&
          b.startDate <= date &&
          b.endDate >= date
        ) {
          return count + 1;
        }
        return count;
      }, 0),
    [state.bookings],
  );

  const getAvailableUnits = useCallback(
    (gearId: string, date: string) => {
      const item = gearMap.get(gearId);
      if (!item) return 0;
      if (isMaintenance(gearId, date)) return 0;
      const booked = getBookedUnits(gearId, date);
      return Math.max(0, item.totalUnits - booked);
    },
    [gearMap, getBookedUnits, isMaintenance],
  );

  const getDayState = useCallback(
    (gearId: string, date: string): DayState => {
      if (isMaintenance(gearId, date)) return 'maintenance';
      const item = gearMap.get(gearId);
      if (!item) return 'full';
      const avail = getAvailableUnits(gearId, date);
      if (avail <= 0) return 'full';
      if (avail === 1 && item.totalUnits > 1) return 'low';
      return 'available';
    },
    [gearMap, getAvailableUnits, isMaintenance],
  );

  const checkRange = useCallback(
    (gearId: string, startDate: string, endDate: string) => {
      if (!startDate || !endDate || endDate < startDate) {
        return { ok: false, conflictDate: startDate || undefined };
      }
      const dates = dateRange(startDate, endDate);
      for (const d of dates) {
        if (getAvailableUnits(gearId, d) < 1) {
          return { ok: false, conflictDate: d };
        }
      }
      return { ok: true };
    },
    [getAvailableUnits],
  );

  const createBooking = useCallback(
    (input: NewBookingInput): Booking => {
      const item = gearMap.get(input.gearId);
      if (!item) {
        throw new Error(`Cannot create booking for unknown gearId: ${input.gearId}`);
      }
      const days = Math.max(1, daysBetween(input.startDate, input.endDate) + 1);
      const rentalSubtotalPhp = item.dailyRatePhp * days;
      const tomorrow = addDays(today, 1);
      const rushFeePhp =
        input.startDate === today || input.startDate === tomorrow ? 300 : 0;
      const depositPhp = item.depositPhp;
      const totalPhp = rentalSubtotalPhp + depositPhp + rushFeePhp;
      const cleanHandle = input.socialHandle.trim().replace(/^@+/, '');

      const id = generateBookingId(state.bookings);
      const booking: Booking = {
        id,
        gearId: input.gearId,
        customerName: input.customerName.trim(),
        phone: input.phone.trim(),
        socialHandle: cleanHandle,
        startDate: input.startDate,
        endDate: input.endDate,
        days,
        deliveryMethod: input.deliveryMethod,
        rentalSubtotalPhp,
        depositPhp,
        rushFeePhp,
        totalPhp,
        status: 'pending_payment',
        paymentProofName: input.paymentProofName,
        idProofName: input.idProofName,
        createdAt: new Date().toISOString(),
      };

      setState((prev) => ({
        ...prev,
        bookings: [booking, ...prev.bookings],
      }));
      setLastCreatedId(booking.id);
      return booking;
    },
    [gearMap, state.bookings, today],
  );

  const updateBookingStatus = useCallback(
    (bookingId: string, status: BookingStatus) => {
      setState((prev) => ({
        ...prev,
        bookings: prev.bookings.map((b) =>
          b.id === bookingId ? { ...b, status } : b,
        ),
      }));
    },
    [],
  );

  const updateGearUnits = useCallback((gearId: string, delta: number) => {
    const seedItem = SEED_GEAR_BY_ID.get(gearId);
    if (!seedItem || !Number.isFinite(delta) || delta === 0) return;

    setState((prev) => {
      const current = prev.gearUnitOverrides[gearId] ?? seedItem.totalUnits;
      const next = Math.min(
        MAX_UNITS,
        Math.max(MIN_UNITS, Math.round(current + delta)),
      );
      if (next === current) return prev;
      return {
        ...prev,
        gearUnitOverrides: {
          ...prev.gearUnitOverrides,
          [gearId]: next,
        },
      };
    });
  }, []);

  const toggleMaintenance = useCallback(
    (gearId: string, date: string, reason = 'Scheduled maintenance') => {
      setState((prev) => {
        const exists = prev.maintenance.some(
          (m) => m.gearId === gearId && m.date === date,
        );
        if (exists) {
          return {
            ...prev,
            maintenance: prev.maintenance.filter(
              (m) => !(m.gearId === gearId && m.date === date),
            ),
          };
        }
        const block: MaintenanceBlock = {
          id: `MNT-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
          gearId,
          date,
          reason: reason.trim() || 'Scheduled maintenance',
        };
        return {
          ...prev,
          maintenance: [...prev.maintenance, block],
        };
      });
    },
    [],
  );

  const resetDemo = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage removal errors
    }
    setState(createSeedPersistedState());
    setLastCreatedId(null);
  }, []);

  const value = useMemo<RentalContextValue>(
    () => ({
      gear,
      gearUnitOverrides: state.gearUnitOverrides,
      bookings: state.bookings,
      maintenance: state.maintenance,
      today,
      getGear,
      getBookingsForDate,
      getBookedUnits,
      getAvailableUnits,
      getDayState,
      isMaintenance,
      checkRange,
      createBooking,
      updateBookingStatus,
      updateGearUnits,
      toggleMaintenance,
      resetDemo,
      lastCreatedId,
    }),
    [
      gear,
      state.gearUnitOverrides,
      state.bookings,
      state.maintenance,
      today,
      getGear,
      getBookingsForDate,
      getBookedUnits,
      getAvailableUnits,
      getDayState,
      isMaintenance,
      checkRange,
      createBooking,
      updateBookingStatus,
      updateGearUnits,
      toggleMaintenance,
      resetDemo,
      lastCreatedId,
    ],
  );

  return (
    <RentalContext.Provider value={value}>{children}</RentalContext.Provider>
  );
}

export function useRental(): RentalContextValue {
  const ctx = useContext(RentalContext);
  if (!ctx) {
    throw new Error('useRental must be used within a RentalProvider');
  }
  return ctx;
}
