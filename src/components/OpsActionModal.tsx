import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AtSign,
  Ban,
  Check,
  ExternalLink,
  Phone,
  Store,
  Truck,
  Wrench,
  X,
} from 'lucide-react';
import { STATUS_LABELS, STATUS_STYLES, useRental } from '../context/RentalContext';
import { cn, formatDate, php } from '../lib/format';
import { useScrollLock } from '../lib/scrollLock';
import type { BookingStatus } from '../types/rental';

interface OpsActionModalProps {
  gearId: string;
  date: string;
  onClose: () => void;
}

export function OpsActionModal({ gearId, date, onClose }: OpsActionModalProps) {
  const {
    bookings,
    maintenance,
    today,
    getGear,
    getBookedUnits,
    getDayState,
    isMaintenance,
    updateBookingStatus,
    toggleMaintenance,
  } = useRental();

  const gear = getGear(gearId);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const [reasonInput, setReasonInput] = useState('Scheduled maintenance');
  const [flashMessage, setFlashMessage] = useState<string | null>(null);

  useScrollLock();

  useEffect(() => {
    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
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
    if (!flashMessage) return;
    const timer = window.setTimeout(() => setFlashMessage(null), 1500);
    return () => window.clearTimeout(timer);
  }, [flashMessage]);

  const dayBookings = useMemo(
    () =>
      bookings.filter(
        (b) => b.gearId === gearId && b.startDate <= date && b.endDate >= date,
      ),
    [bookings, date, gearId],
  );

  const maintenanceEntry = useMemo(
    () => maintenance.find((m) => m.gearId === gearId && m.date === date),
    [date, gearId, maintenance],
  );

  if (!gear) return null;

  const booked = getBookedUnits(gearId, date);
  const dayState = getDayState(gearId, date);
  const blocked = isMaintenance(gearId, date);

  const stateBadge =
    dayState === 'maintenance'
      ? { label: 'Maintenance', style: 'bg-zinc-200 text-zinc-800 border-zinc-400/40' }
      : dayState === 'full'
        ? { label: 'Fully Booked', style: 'bg-rose-500/12 text-rose-900 border-rose-500/30' }
        : dayState === 'low'
          ? { label: 'Low Stock', style: 'bg-amber-500/12 text-amber-900 border-amber-500/30' }
          : { label: 'Available', style: 'bg-emerald-500/12 text-emerald-900 border-emerald-500/30' };

  const handleTransition = (bookingId: string, nextStatus: BookingStatus) => {
    updateBookingStatus(bookingId, nextStatus);
    setFlashMessage(`✓ ${bookingId} → ${STATUS_LABELS[nextStatus]}`);
  };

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
      aria-labelledby="ops-modal-title"
    >
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.98 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-shuu-900/15 bg-bone text-ink shadow-2xl sm:max-w-2xl sm:rounded-2xl will-change-transform transform-gpu"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-shuu-900/12 bg-bone px-4 py-4 sm:px-6">
          <div className="space-y-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-shuu-900">
              Ops Date Inspector
            </p>
            <h2
              id="ops-modal-title"
              className="text-lg font-extrabold tracking-tight text-shuu-950"
            >
              {gear.name}
            </h2>
            <div className="flex flex-wrap items-center gap-2 text-xs text-ink/70">
              <span className="font-semibold text-ink">
                {formatDate(date, { weekday: true, year: true })}
              </span>
              <span>·</span>
              <span className="font-semibold tabular-nums">
                {booked}/{gear.totalUnits} units booked
              </span>
              <span
                className={cn(
                  'rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                  stateBadge.style,
                )}
              >
                {stateBadge.label}
              </span>
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close ops inspector"
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-shuu-900/12 bg-white/80 text-ink/75 transition-colors hover:bg-shuu-50 hover:text-shuu-950"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Inline status transition confirmation flash */}
        {flashMessage && (
          <div className="border-b border-emerald-500/25 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-950 sm:px-6">
            {flashMessage}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-6">
          {dayBookings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-shuu-900/20 bg-white/60 p-6 text-center text-sm text-ink/65">
              No bookings on this date — inventory is free.
            </div>
          ) : (
            <div className="space-y-3">
              {dayBookings.map((booking) => {
                const isCancelled = booking.status === 'cancelled';
                const isOverdue =
                  booking.status === 'ongoing' && booking.endDate < today;
                const statusStyle = STATUS_STYLES[booking.status];

                return (
                  <div
                    key={booking.id}
                    className={cn(
                      'space-y-3 rounded-2xl border p-4 transition-colors',
                      isCancelled
                        ? 'border-zinc-300/60 bg-zinc-100/70 opacity-65'
                        : isOverdue
                          ? 'border-rose-500/35 bg-rose-50/70'
                          : 'border-shuu-900/12 bg-white/85',
                    )}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold uppercase tracking-wider text-shuu-900">
                            {booking.id}
                          </span>
                          <span className="text-sm font-bold text-ink">
                            {booking.customerName}
                          </span>
                          {isOverdue && (
                            <span className="rounded-full border border-rose-500/30 bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-800">
                              Overdue
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink/70">
                          <a
                            href={`tel:${booking.phone.replace(/\s+/g, '')}`}
                            className="inline-flex items-center gap-1 hover:text-shuu-900"
                          >
                            <Phone className="h-3 w-3" />
                            <span>{booking.phone}</span>
                          </a>
                          <a
                            href={`https://instagram.com/${booking.socialHandle}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 hover:text-shuu-900"
                          >
                            <AtSign className="h-3 w-3" />
                            <span>{booking.socialHandle}</span>
                            <ExternalLink className="h-2.5 w-2.5 opacity-60" />
                          </a>
                        </div>
                      </div>

                      <div className="text-right">
                        <span
                          className={cn(
                            'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                            statusStyle.chip,
                          )}
                        >
                          <span
                            className={cn('h-1.5 w-1.5 rounded-full', statusStyle.dot)}
                          />
                          {statusStyle.label}
                        </span>
                        <p className="mt-1 text-sm font-extrabold text-shuu-950 tabular-nums">
                          {php(booking.totalPhp)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 border-t border-shuu-900/8 pt-2.5 text-xs text-ink/75">
                      <span>
                        {formatDate(booking.startDate)} → {formatDate(booking.endDate)} (
                        {booking.days} {booking.days === 1 ? 'day' : 'days'})
                      </span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1 capitalize">
                        {booking.deliveryMethod === 'pickup' ? (
                          <Store className="h-3 w-3" />
                        ) : (
                          <Truck className="h-3 w-3" />
                        )}
                        {booking.deliveryMethod}
                      </span>
                      <span>·</span>
                      {booking.paymentProofName ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-600/25 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-900">
                          <Check className="h-3 w-3" />
                          GCash receipt ✓
                        </span>
                      ) : (
                        <span className="rounded-full border border-zinc-300 bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-500">
                          No proof uploaded
                        </span>
                      )}
                    </div>

                    {/* Action buttons */}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {booking.status === 'pending_payment' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleTransition(booking.id, 'confirmed')}
                            className="min-h-[40px] cursor-pointer rounded-xl bg-shuu-900 px-3.5 py-2 text-xs font-semibold text-bone transition-colors hover:bg-shuu-950"
                          >
                            Verify Payment → Confirmed
                          </button>
                          <button
                            type="button"
                            onClick={() => handleTransition(booking.id, 'cancelled')}
                            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/8 px-3 py-2 text-xs font-semibold text-rose-800 transition-colors hover:bg-rose-500/15"
                          >
                            <Ban className="h-3.5 w-3.5" />
                            Cancel
                          </button>
                        </>
                      )}

                      {booking.status === 'confirmed' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleTransition(booking.id, 'ongoing')}
                            className="min-h-[40px] cursor-pointer rounded-xl bg-shuu-900 px-3.5 py-2 text-xs font-semibold text-bone transition-colors hover:bg-shuu-950"
                          >
                            Mark Picked Up → Ongoing
                          </button>
                          <button
                            type="button"
                            onClick={() => handleTransition(booking.id, 'cancelled')}
                            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/8 px-3 py-2 text-xs font-semibold text-rose-800 transition-colors hover:bg-rose-500/15"
                          >
                            <Ban className="h-3.5 w-3.5" />
                            Cancel
                          </button>
                        </>
                      )}

                      {booking.status === 'ongoing' && (
                        <button
                          type="button"
                          onClick={() =>
                            handleTransition(booking.id, 'returned_pending_deposit')
                          }
                          className="min-h-[40px] cursor-pointer rounded-xl bg-shuu-900 px-3.5 py-2 text-xs font-semibold text-bone transition-colors hover:bg-shuu-950"
                        >
                          Mark Returned → Deposit Pending
                        </button>
                      )}

                      {booking.status === 'returned_pending_deposit' && (
                        <button
                          type="button"
                          onClick={() => handleTransition(booking.id, 'completed')}
                          className="min-h-[40px] cursor-pointer rounded-xl bg-shuu-900 px-3.5 py-2 text-xs font-semibold text-bone transition-colors hover:bg-shuu-950"
                        >
                          Refund Deposit → Completed
                        </button>
                      )}

                      {(booking.status === 'completed' ||
                        booking.status === 'cancelled') && (
                        <span className="text-xs font-medium text-ink/50">
                          Archived
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Maintenance block toggle */}
          <div className="space-y-3 rounded-2xl border border-shuu-900/15 bg-white/75 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-shuu-950">
                  <Wrench className="h-3.5 w-3.5 text-shuu-900" />
                  <span>Maintenance Block</span>
                </div>
                <p className="text-xs text-ink/65">
                  Blocking this date hides {gear.name} from customer booking availability.
                </p>
              </div>
              {blocked && maintenanceEntry && (
                <span className="rounded-full border border-zinc-400/40 bg-zinc-200 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-700">
                  Blocked: {maintenanceEntry.reason}
                </span>
              )}
            </div>

            {!blocked && (
              <input
                type="text"
                value={reasonInput}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setReasonInput(e.target.value)
                }
                placeholder="Reason (e.g. Sensor cleaning)"
                className="min-h-[40px] w-full rounded-xl border border-shuu-900/15 bg-bone/60 px-3 py-2 text-xs text-ink placeholder:text-ink/40 focus:border-shuu-900 focus:outline-none"
              />
            )}

            <button
              type="button"
              onClick={() => toggleMaintenance(gearId, date, reasonInput)}
              className={cn(
                'inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-colors',
                blocked
                  ? 'border-shuu-900/25 bg-shuu-50 text-shuu-950 hover:bg-shuu-50/70'
                  : 'border-zinc-700/25 bg-zinc-900 text-bone hover:bg-zinc-800',
              )}
            >
              <Wrench className="h-3.5 w-3.5" />
              <span>
                {blocked ? 'Unblock this date' : 'Block this date for maintenance'}
              </span>
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
