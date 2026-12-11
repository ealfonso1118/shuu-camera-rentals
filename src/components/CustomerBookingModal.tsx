import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileCheck,
  ShieldCheck,
  Store,
  Truck,
  Upload,
  X,
} from 'lucide-react';
import { STATUS_STYLES, useRental } from '../context/RentalContext';
import { addDays, cn, daysBetween, formatDate, php } from '../lib/format';
import { useScrollLock } from '../lib/scrollLock';
import type { Booking } from '../types/rental';
import { GearThumb } from './GearThumb';

interface CustomerBookingModalProps {
  gearId: string;
  initialStartDate: string;
  onClose: () => void;
}

type DurationMode = 1 | 2 | 3 | 'custom';

const QR_MATRIX: ReadonlyArray<ReadonlyArray<number>> = [
  [1, 1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1],
  [1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1],
  [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1],
  [1, 0, 0, 0, 1, 0, 1, 1, 1, 0, 0, 1],
  [1, 1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1],
  [0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0],
  [1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0],
  [0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1],
  [1, 1, 1, 1, 1, 0, 0, 1, 1, 0, 1, 1],
  [1, 0, 0, 0, 1, 0, 1, 0, 1, 1, 0, 0],
  [1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1],
  [1, 1, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1],
];

function copyTextFallback(text: string): Promise<void> {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text).catch(() => {
      const el = document.createElement('textarea');
      el.value = text;
      el.setAttribute('readonly', 'true');
      el.style.position = 'fixed';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    });
  }
  const el = document.createElement('textarea');
  el.value = text;
  el.setAttribute('readonly', 'true');
  el.style.position = 'fixed';
  el.style.opacity = '0';
  document.body.appendChild(el);
  el.select();
  document.execCommand('copy');
  document.body.removeChild(el);
  return Promise.resolve();
}

export function CustomerBookingModal({
  gearId,
  initialStartDate,
  onClose,
}: CustomerBookingModalProps) {
  const { today, getGear, checkRange, createBooking } = useRental();
  const gear = getGear(gearId);

  const firstFieldRef = useRef<HTMLInputElement | null>(null);

  const [startDate, setStartDate] = useState<string>(initialStartDate || today);
  const [durationMode, setDurationMode] = useState<DurationMode>(1);
  const [endDate, setEndDate] = useState<string>(initialStartDate || today);

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [socialHandle, setSocialHandle] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState<'pickup' | 'delivery'>('pickup');
  const [idProofName, setIdProofName] = useState<string | undefined>(undefined);
  const [paymentProofName, setPaymentProofName] = useState<string | undefined>(undefined);

  const [errors, setErrors] = useState<{
    name?: string;
    phone?: string;
    social?: string;
  }>({});
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [createdBooking, setCreatedBooking] = useState<Booking | null>(null);

  useScrollLock();

  useEffect(() => {
    const focusTimer = window.setTimeout(() => {
      firstFieldRef.current?.focus();
    }, 40);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  useEffect(() => {
    if (!createdBooking) return;
    const timer = window.setTimeout(() => {
      onClose();
    }, 2600);
    return () => window.clearTimeout(timer);
  }, [createdBooking, onClose]);

  const handleStartDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextStart = e.target.value;
    setStartDate(nextStart);
    if (!nextStart) return;
    if (durationMode !== 'custom') {
      setEndDate(addDays(nextStart, durationMode - 1));
    } else if (endDate < nextStart) {
      setEndDate(nextStart);
    }
  };

  const handleSelectDuration = (mode: DurationMode) => {
    setDurationMode(mode);
    if (mode !== 'custom' && startDate) {
      setEndDate(addDays(startDate, mode - 1));
    }
  };

  const handleEndDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setDurationMode('custom');
    setEndDate(e.target.value);
  };

  const dateInvalid = !startDate || !endDate || endDate < startDate;

  const collision = useMemo(() => {
    if (dateInvalid) return { ok: false as const, conflictDate: undefined };
    return checkRange(gearId, startDate, endDate);
  }, [checkRange, dateInvalid, endDate, gearId, startDate]);

  const days = useMemo(() => {
    if (dateInvalid) return 0;
    return Math.max(1, daysBetween(startDate, endDate) + 1);
  }, [dateInvalid, endDate, startDate]);

  const pricing = useMemo(() => {
    if (!gear || days < 1) {
      return { subtotal: 0, rushFee: 0, deposit: 0, total: 0 };
    }
    const subtotal = gear.dailyRatePhp * days;
    const tomorrow = addDays(today, 1);
    const rushFee = startDate === today || startDate === tomorrow ? 300 : 0;
    const deposit = gear.depositPhp;
    return {
      subtotal,
      rushFee,
      deposit,
      total: subtotal + rushFee + deposit,
    };
  }, [days, gear, startDate, today]);

  if (!gear) return null;

  const buildMessengerSummary = (bookingId: string, totalAmount: number) =>
    `SHUU Booking #${bookingId} | ${gear.name} | ${startDate} to ${endDate} (${days} ${days === 1 ? 'day' : 'days'}) | PHP ${totalAmount.toLocaleString('en-PH')}`;

  const handleMessengerHandoff = async (bookingId: string, totalAmount: number) => {
    const summary = buildMessengerSummary(bookingId, totalAmount);
    await copyTextFallback(summary);
    setCopiedMsg(true);
    window.setTimeout(() => setCopiedMsg(false), 2200);
    window.open('https://m.me/shuucamerarentals', '_blank', 'noopener');
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const nextErrors: { name?: string; phone?: string; social?: string } = {};

    if (!customerName.trim()) {
      nextErrors.name = 'Please enter your full name.';
    }
    if (phone.trim().replace(/\D/g, '').length < 10) {
      nextErrors.phone = 'Enter a valid PH mobile number (e.g. 0917 000 0000).';
    }
    if (!socialHandle.trim().replace(/^@+/, '')) {
      nextErrors.social = 'Enter your IG or FB handle for verification.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    if (dateInvalid || !collision.ok) return;

    const booking = createBooking({
      gearId,
      customerName,
      phone,
      socialHandle,
      startDate,
      endDate,
      deliveryMethod,
      paymentProofName,
      idProofName,
    });
    setCreatedBooking(booking);
  };

  const canSubmit = !dateInvalid && collision.ok && days >= 1;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="customer-booking-title"
    >
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.98 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-shuu-900/15 bg-bone text-ink shadow-2xl sm:max-w-xl sm:rounded-2xl will-change-transform transform-gpu"
      >
        {/* Top bar */}
        <div className="flex items-center justify-between border-b border-shuu-900/12 bg-bone px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-12 w-16 shrink-0 overflow-hidden rounded-xl border border-shuu-900/12">
              <GearThumb item={gear} compact />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-shuu-900">
                {gear.category}
              </p>
              <h2
                id="customer-booking-title"
                className="truncate text-base font-bold tracking-tight text-shuu-950"
              >
                {gear.name}
              </h2>
              <p className="text-xs text-ink/70">
                <span className="font-semibold text-shuu-900">
                  {php(gear.dailyRatePhp)}/day
                </span>{' '}
                · Deposit {php(gear.depositPhp)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-shuu-900/12 bg-white/80 text-ink/75 transition-colors hover:bg-shuu-50 hover:text-shuu-950"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {createdBooking ? (
          <div className="flex-1 overflow-y-auto px-5 py-8 sm:px-6">
            <div className="mx-auto max-w-md space-y-5 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-shuu-50 text-shuu-900 border border-shuu-900/15">
                <CheckCircle2 className="h-7 w-7" />
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-shuu-900">
                  Reservation Logged
                </p>
                <h3 className="text-2xl font-extrabold tracking-tight text-shuu-950">
                  #{createdBooking.id}
                </h3>
                <p className="text-sm text-ink/70">
                  {formatDate(createdBooking.startDate)} –{' '}
                  {formatDate(createdBooking.endDate)} ({createdBooking.days}{' '}
                  {createdBooking.days === 1 ? 'day' : 'days'})
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2">
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold',
                    STATUS_STYLES.pending_payment.chip,
                  )}
                >
                  <span
                    className={cn(
                      'h-1.5 w-1.5 rounded-full',
                      STATUS_STYLES.pending_payment.dot,
                    )}
                  />
                  {STATUS_STYLES.pending_payment.label}
                </span>
                <span className="rounded-full border border-shuu-900/15 bg-white px-3 py-1 text-xs font-bold text-shuu-950">
                  Total {php(createdBooking.totalPhp)}
                </span>
              </div>

              <div className="rounded-2xl border border-shuu-900/15 bg-shuu-50/70 p-4 text-xs text-shuu-950">
                Toggle <strong>Ops Dashboard</strong> in the bottom switcher to verify payment and see this booking live.
              </div>

              <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
                <button
                  type="button"
                  onClick={() =>
                    void handleMessengerHandoff(
                      createdBooking.id,
                      createdBooking.totalPhp,
                    )
                  }
                  className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-shuu-900/20 bg-white px-4 py-2.5 text-xs font-semibold text-shuu-950 transition-colors hover:bg-shuu-50"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>{copiedMsg ? 'Copied!' : 'Send Summary to Messenger'}</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl bg-shuu-900 px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-bone transition-colors hover:bg-shuu-950"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
            <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4 sm:px-6">
              {/* Dates & duration */}
              <div className="space-y-3 rounded-2xl border border-shuu-900/12 bg-white/75 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-shuu-900">
                    Rental Dates
                  </span>
                  {days > 0 && (
                    <span className="rounded-full bg-shuu-50 px-2.5 py-0.5 text-[11px] font-semibold text-shuu-900">
                      {days} {days === 1 ? 'day' : 'days'}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block space-y-1">
                    <span className="text-[11px] font-medium text-ink/70">
                      Start date
                    </span>
                    <input
                      ref={firstFieldRef}
                      type="date"
                      min={today}
                      value={startDate}
                      onChange={handleStartDateChange}
                      className="min-h-[42px] w-full rounded-xl border border-shuu-900/15 bg-bone/60 px-3 py-2 text-sm font-medium text-ink focus:border-shuu-900 focus:outline-none"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-[11px] font-medium text-ink/70">
                      Return date
                    </span>
                    <input
                      type="date"
                      min={startDate || today}
                      value={endDate}
                      onChange={handleEndDateChange}
                      className="min-h-[42px] w-full rounded-xl border border-shuu-900/15 bg-bone/60 px-3 py-2 text-sm font-medium text-ink focus:border-shuu-900 focus:outline-none"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { mode: 1 as const, label: '1 Day' },
                      { mode: 2 as const, label: '2 Days' },
                      { mode: 3 as const, label: '3 Days' },
                      { mode: 'custom' as const, label: 'Custom Return Date' },
                    ] as const
                  ).map((pill) => {
                    const active = durationMode === pill.mode;
                    return (
                      <button
                        key={String(pill.mode)}
                        type="button"
                        onClick={() => handleSelectDuration(pill.mode)}
                        className={cn(
                          'min-h-[36px] cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors',
                          active
                            ? 'border-shuu-900 bg-shuu-900 text-bone'
                            : 'border-shuu-900/15 bg-bone/70 text-ink/80 hover:border-shuu-900/40',
                        )}
                      >
                        {pill.label}
                      </button>
                    );
                  })}
                </div>

                {dateInvalid && (
                  <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs font-medium text-rose-900">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" />
                    <span>Return date must be on or after the start date.</span>
                  </div>
                )}

                {!dateInvalid && !collision.ok && (
                  <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs font-medium text-rose-900">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" />
                    <span>
                      Not available on{' '}
                      {collision.conflictDate
                        ? formatDate(collision.conflictDate, { weekday: true })
                        : 'selected date'}{' '}
                      — 0 units left. Try a different date.
                    </span>
                  </div>
                )}
              </div>

              {/* Price breakdown */}
              <div className="space-y-2 rounded-2xl border border-shuu-900/12 bg-shuu-50/55 p-4 text-sm">
                <div className="flex items-center justify-between text-ink/80">
                  <span>
                    {php(gear.dailyRatePhp)} × {days} {days === 1 ? 'day' : 'days'}
                  </span>
                  <span className="font-semibold tabular-nums">
                    {php(pricing.subtotal)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-ink/80">
                  <span className="flex items-center gap-2">
                    Rush fee
                    {pricing.rushFee > 0 && (
                      <span className="rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                        Rush fee (same/next-day) {php(pricing.rushFee)}
                      </span>
                    )}
                  </span>
                  <span className="font-semibold tabular-nums">
                    {pricing.rushFee > 0 ? php(pricing.rushFee) : '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-ink/80">
                  <span>
                    Security deposit{' '}
                    <span className="text-xs text-ink/55">(refundable)</span>
                  </span>
                  <span className="font-semibold tabular-nums">
                    {php(pricing.deposit)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-shuu-900/12 pt-2.5 text-base font-bold text-shuu-950">
                  <span>Total due</span>
                  <span className="tabular-nums">{php(pricing.total)}</span>
                </div>
              </div>

              {/* Renter details */}
              <div className="space-y-3 rounded-2xl border border-shuu-900/12 bg-white/75 p-4">
                <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-shuu-900">
                  Renter Information
                </span>

                <label className="block space-y-1">
                  <span className="text-[11px] font-medium text-ink/70">
                    Full name
                  </span>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      setCustomerName(e.target.value)
                    }
                    placeholder="Mika Santos"
                    className="min-h-[42px] w-full rounded-xl border border-shuu-900/15 bg-bone/50 px-3 py-2 text-sm text-ink placeholder:text-ink/35 focus:border-shuu-900 focus:outline-none"
                  />
                  {errors.name && (
                    <p className="text-xs text-rose-700">{errors.name}</p>
                  )}
                </label>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block space-y-1">
                    <span className="text-[11px] font-medium text-ink/70">
                      Mobile number
                    </span>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setPhone(e.target.value)
                      }
                      placeholder="09XX XXX XXXX"
                      className="min-h-[42px] w-full rounded-xl border border-shuu-900/15 bg-bone/50 px-3 py-2 text-sm text-ink placeholder:text-ink/35 focus:border-shuu-900 focus:outline-none"
                    />
                    {errors.phone && (
                      <p className="text-xs text-rose-700">{errors.phone}</p>
                    )}
                  </label>

                  <label className="block space-y-1">
                    <span className="text-[11px] font-medium text-ink/70">
                      FB / IG handle
                    </span>
                    <div className="flex min-h-[42px] items-center rounded-xl border border-shuu-900/15 bg-bone/50 px-3 focus-within:border-shuu-900">
                      <span className="mr-1 text-sm font-semibold text-ink/45">@</span>
                      <input
                        type="text"
                        value={socialHandle}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                          setSocialHandle(e.target.value)
                        }
                        placeholder="handle"
                        className="w-full bg-transparent py-2 text-sm text-ink placeholder:text-ink/35 focus:outline-none"
                      />
                    </div>
                    {errors.social && (
                      <p className="text-xs text-rose-700">{errors.social}</p>
                    )}
                  </label>
                </div>

                {/* Pickup vs Delivery */}
                <div className="space-y-1.5">
                  <span className="text-[11px] font-medium text-ink/70">
                    Handover method
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setDeliveryMethod('pickup')}
                      className={cn(
                        'inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors',
                        deliveryMethod === 'pickup'
                          ? 'border-shuu-900 bg-shuu-900 text-bone'
                          : 'border-shuu-900/15 bg-bone/60 text-ink/80 hover:border-shuu-900/35',
                      )}
                    >
                      <Store className="h-3.5 w-3.5" />
                      <span>Makati Pickup</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeliveryMethod('delivery')}
                      className={cn(
                        'inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors',
                        deliveryMethod === 'delivery'
                          ? 'border-shuu-900 bg-shuu-900 text-bone'
                          : 'border-shuu-900/15 bg-bone/60 text-ink/80 hover:border-shuu-900/35',
                      )}
                    >
                      <Truck className="h-3.5 w-3.5" />
                      <span>Metro Delivery</span>
                    </button>
                  </div>
                </div>

                {/* Valid ID mock upload */}
                <div className="space-y-1">
                  <span className="text-[11px] font-medium text-ink/70">
                    Valid ID (optional for demo)
                  </span>
                  <label className="flex min-h-[42px] cursor-pointer items-center justify-between gap-2 rounded-xl border border-dashed border-shuu-900/25 bg-bone/50 px-3 py-2 text-xs text-ink/75 transition-colors hover:border-shuu-900/50">
                    <span className="flex items-center gap-2 truncate">
                      {idProofName ? (
                        <FileCheck className="h-4 w-4 shrink-0 text-shuu-600" />
                      ) : (
                        <ShieldCheck className="h-4 w-4 shrink-0 text-shuu-900/60" />
                      )}
                      <span className="truncate">
                        {idProofName ?? 'Upload 1 government or studio ID'}
                      </span>
                    </span>
                    <span className="shrink-0 font-semibold text-shuu-900">
                      {idProofName ? 'Change' : 'Choose file'}
                    </span>
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      className="sr-only"
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                        const file = e.target.files?.[0];
                        setIdProofName(file ? file.name : undefined);
                      }}
                    />
                  </label>
                </div>
              </div>

              {/* Payment handoff block */}
              <div className="space-y-3 rounded-2xl border border-shuu-900/15 bg-white/85 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-shuu-900">
                    GCash / Maya Handoff
                  </span>
                  <span className="text-[11px] font-semibold text-ink/60">
                    GCash • 0917 000 0000
                  </span>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-xl border border-shuu-900/15 bg-white p-2">
                    <svg
                      viewBox="0 0 12 12"
                      className="h-full w-full text-shuu-950"
                      aria-label="GCash QR Code placeholder"
                    >
                      {QR_MATRIX.map((row, y) =>
                        row.map((cell, x) =>
                          cell === 1 ? (
                            <rect
                              key={`${x}-${y}`}
                              x={x}
                              y={y}
                              width={0.92}
                              height={0.92}
                              rx={0.12}
                              fill="currentColor"
                            />
                          ) : null,
                        ),
                      )}
                    </svg>
                  </div>

                  <div className="flex-1 space-y-2 text-xs text-ink/75">
                    <p className="leading-relaxed">
                      Scan via GCash or Maya to settle{' '}
                      <strong className="text-shuu-950">{php(pricing.total)}</strong>,
                      upload your screenshot below, then send your summary on Messenger.
                    </p>

                    <label className="flex min-h-[40px] cursor-pointer items-center justify-between gap-2 rounded-xl border border-dashed border-shuu-900/25 bg-bone/60 px-3 py-2 text-xs transition-colors hover:border-shuu-900/50">
                      <span className="flex items-center gap-2 truncate">
                        {paymentProofName ? (
                          <Check className="h-4 w-4 shrink-0 text-shuu-600" />
                        ) : (
                          <Upload className="h-4 w-4 shrink-0 text-shuu-900/70" />
                        )}
                        <span className="truncate">
                          {paymentProofName ?? 'Upload Proof of Payment'}
                        </span>
                      </span>
                      <span className="shrink-0 font-semibold text-shuu-900">
                        {paymentProofName ? 'Attached' : 'Browse'}
                      </span>
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        className="sr-only"
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                          const file = e.target.files?.[0];
                          setPaymentProofName(file ? file.name : undefined);
                        }}
                      />
                    </label>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void handleMessengerHandoff('SHU-DRAFT', pricing.total)}
                  className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-shuu-900/20 bg-shuu-50/80 px-3 py-2 text-xs font-semibold text-shuu-950 transition-colors hover:bg-shuu-50"
                >
                  {copiedMsg ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-shuu-600" />
                      <span>Summary Copied — Opening Messenger</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy &amp; Send Booking Summary to Messenger</span>
                      <ExternalLink className="h-3 w-3 opacity-60" />
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Sticky footer */}
            <div className="flex items-center justify-between gap-3 border-t border-shuu-900/12 bg-bone px-4 py-3.5 sm:px-6">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ink/55">
                  Total incl. deposit
                </p>
                <p className="text-lg font-extrabold tracking-tight text-shuu-950 tabular-nums">
                  {php(pricing.total)}
                </p>
              </div>
              <button
                type="submit"
                disabled={!canSubmit}
                className={cn(
                  'min-h-[44px] rounded-xl px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] transition-colors',
                  canSubmit
                    ? 'cursor-pointer bg-shuu-900 text-bone hover:bg-shuu-950'
                    : 'cursor-not-allowed bg-zinc-300 text-zinc-500',
                )}
              >
                Confirm Booking
              </button>
            </div>
          </form>
        )}
      </motion.div>
    </motion.div>
  );
}
