import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AtSign,
  Ban,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Phone,
  ShieldCheck,
  Store,
  Truck,
  Wrench,
  X,
} from 'lucide-react';
import { STATUS_LABELS, STATUS_STYLES, useRental } from '../context/RentalContext';
import { cn, formatDate, php } from '../lib/format';
import { useScrollLock } from '../lib/scrollLock';
import type { Booking, BookingStatus } from '../types/rental';

interface OpsActionModalProps {
  gearId: string;
  date: string;
  onClose: () => void;
}

const COPY_BUTTON_LABELS: Record<BookingStatus, string> = {
  pending_payment: 'Copy Payment Follow-up',
  confirmed: 'Copy Confirmation Msg',
  ongoing: 'Copy Return Reminder',
  returned_pending_deposit: 'Copy Deposit Refund Msg',
  completed: 'Copy Thank-You Msg',
  cancelled: 'Copy Cancellation Msg',
};

function formatMockGcashRef(bookingId: string): string {
  let h1 = 2166136261;
  let h2 = 374761393;
  for (let i = 0; i < bookingId.length; i += 1) {
    const code = bookingId.charCodeAt(i);
    h1 = Math.imul(h1 ^ code, 16777619) >>> 0;
    h2 = Math.imul(h2 ^ (code + i), 668265263) >>> 0;
  }
  const partA = String(h1 % 10000).padStart(4, '0');
  const partB = String(Math.floor(h1 / 10000) % 10000).padStart(4, '0');
  const partC = String(h2 % 100000).padStart(5, '0');
  return `${partA} ${partB} ${partC}`;
}

function formatProofTimestamp(createdAt: string): string {
  const parsed = new Date(createdAt);
  if (Number.isNaN(parsed.getTime())) {
    return createdAt;
  }
  return new Intl.DateTimeFormat('en-PH', {
    timeZone: 'Asia/Manila',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(parsed);
}

function buildMessengerUpdate(booking: Booking, gearName: string): string {
  const firstName = booking.customerName.trim().split(/\s+/)[0] || booking.customerName;
  const startDate = formatDate(booking.startDate);
  const endDate = formatDate(booking.endDate);
  const totalPhp = php(booking.totalPhp);
  const depositPhp = php(booking.depositPhp);
  const method = booking.deliveryMethod === 'pickup' ? 'pickup' : 'delivery';

  switch (booking.status) {
    case 'pending_payment':
      return `Hi ${firstName}! We received your SHUU booking #${booking.id} for ${gearName} (${startDate} to ${endDate}). Total is ${totalPhp} (incl. ${depositPhp} refundable deposit). Send your GCash proof here so we can lock in your dates!`;
    case 'confirmed':
      return `Hi ${firstName}! Your SHUU booking #${booking.id} for ${gearName} (${startDate} to ${endDate}) is CONFIRMED. See you on ${startDate} for ${method}!`;
    case 'ongoing':
      return `Hi ${firstName}! Quick reminder that your ${gearName} (Booking #${booking.id}) is due back on ${endDate}. Let us know once it's on the way so we can inspect and process your ${depositPhp} deposit refund!`;
    case 'returned_pending_deposit':
      return `Hi ${firstName}! Thanks for returning the ${gearName} (Booking #${booking.id}) in good shape. We're processing your ${depositPhp} security deposit refund to your GCash now!`;
    case 'completed':
      return `Hi ${firstName}! Your ${depositPhp} deposit for Booking #${booking.id} (${gearName}) has been refunded. Thanks for renting with SHUU Camera Rentals!`;
    case 'cancelled':
      return `Hi ${firstName}, confirming that SHUU Booking #${booking.id} (${gearName}, ${startDate} to ${endDate}) has been cancelled. Message us anytime if you want to rebook!`;
  }
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback to textarea execCommand below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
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
  const [openProofs, setOpenProofs] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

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

  useEffect(() => {
    if (!copiedKey) return;
    const timer = window.setTimeout(() => setCopiedKey(null), 2000);
    return () => window.clearTimeout(timer);
  }, [copiedKey]);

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

  const toggleProof = (key: string) => {
    setOpenProofs((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleCopyMessage = async (booking: Booking) => {
    const ok = await copyTextToClipboard(buildMessengerUpdate(booking, gear.name));
    setCopiedKey(ok ? booking.id : `${booking.id}:failed`);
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
                const gcashKey = `${booking.id}:gcash`;
                const idKey = `${booking.id}:id`;
                const gcashOpen = Boolean(openProofs[gcashKey]);
                const idOpen = Boolean(openProofs[idKey]);
                const gcashPanelId = `gcash-proof-${booking.id}`;
                const idPanelId = `id-proof-${booking.id}`;
                const isCopied = copiedKey === booking.id;
                const isCopyFailed = copiedKey === `${booking.id}:failed`;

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
                        <p className="mt-0.5 text-[11px] text-ink/55 tabular-nums">
                          Rental {php(booking.rentalSubtotalPhp)}
                          {booking.rushFeePhp > 0
                            ? ` · Rush ${php(booking.rushFeePhp)}`
                            : ''}
                          {` · Deposit ${php(booking.depositPhp)} (refundable)`}
                        </p>
                      </div>
                    </div>

                    {booking.status === 'returned_pending_deposit' && (
                      <div className="inline-flex items-center rounded-xl border border-violet-500/30 bg-violet-500/12 px-2.5 py-1 text-xs font-semibold text-violet-950 tabular-nums">
                        Refundable deposit due back: {php(booking.depositPhp)}
                      </div>
                    )}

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
                        <button
                          type="button"
                          aria-expanded={gcashOpen}
                          aria-controls={gcashPanelId}
                          onClick={() => toggleProof(gcashKey)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-emerald-600/25 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-900 transition-colors hover:bg-emerald-500/18"
                        >
                          <Check className="h-3 w-3" />
                          <span>GCash receipt ✓</span>
                          <ChevronDown
                            className={cn(
                              'h-3 w-3 transition-transform',
                              gcashOpen && 'rotate-180',
                            )}
                          />
                        </button>
                      ) : (
                        <span className="rounded-full border border-zinc-300 bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-500">
                          No proof uploaded
                        </span>
                      )}
                      {booking.idProofName ? (
                        <button
                          type="button"
                          aria-expanded={idOpen}
                          aria-controls={idPanelId}
                          onClick={() => toggleProof(idKey)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-emerald-600/25 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-900 transition-colors hover:bg-emerald-500/18"
                        >
                          <Check className="h-3 w-3" />
                          <span>Valid ID ✓</span>
                          <ChevronDown
                            className={cn(
                              'h-3 w-3 transition-transform',
                              idOpen && 'rotate-180',
                            )}
                          />
                        </button>
                      ) : (
                        <span className="rounded-full border border-zinc-300 bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-500">
                          No ID on file
                        </span>
                      )}
                    </div>

                    <AnimatePresence initial={false}>
                      {gcashOpen && booking.paymentProofName && (
                        <motion.div
                          id={gcashPanelId}
                          key={gcashPanelId}
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.18 }}
                          className="overflow-hidden"
                        >
                          <div className="overflow-hidden rounded-xl border border-shuu-900/15 bg-white text-xs text-ink shadow-xs">
                            <div
                              style={{ backgroundColor: '#007DFE' }}
                              className="flex items-center justify-between px-3.5 py-2 text-white"
                            >
                              <span className="font-bold tracking-tight">
                                GCash Receipt
                              </span>
                              <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider">
                                Demo
                              </span>
                            </div>
                            <div className="space-y-1.5 px-3.5 py-3">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-ink/55">Recipient</span>
                                <span className="font-semibold text-ink">
                                  SHUU Camera Rentals
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-ink/55">Amount Paid</span>
                                <span className="font-bold text-shuu-950 tabular-nums">
                                  {php(booking.totalPhp)}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-ink/55">Sender</span>
                                <span className="text-right font-medium text-ink">
                                  {booking.customerName} ({booking.phone})
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-ink/55">Ref No.</span>
                                <span className="font-mono font-semibold text-ink tabular-nums">
                                  {formatMockGcashRef(booking.id)}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-ink/55">Timestamp</span>
                                <span className="text-ink/80 tabular-nums">
                                  {formatProofTimestamp(booking.createdAt)}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-ink/55">File</span>
                                <span className="truncate font-mono text-[11px] text-ink/75">
                                  {booking.paymentProofName || 'gcash_receipt.jpg'}
                                </span>
                              </div>
                            </div>
                            <div className="border-t border-shuu-900/10 bg-bone/50 px-3.5 py-1.5 text-[11px] text-ink/50">
                              Mock preview — demo data only
                            </div>
                          </div>
                        </motion.div>
                      )}

                      {idOpen && booking.idProofName && (
                        <motion.div
                          id={idPanelId}
                          key={idPanelId}
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.18 }}
                          className="overflow-hidden"
                        >
                          <div className="overflow-hidden rounded-xl border border-shuu-900/15 bg-white text-xs text-ink shadow-xs">
                            <div className="flex items-center justify-between gap-2 border-b border-shuu-900/10 bg-shuu-50/70 px-3.5 py-2">
                              <div className="flex items-center gap-1.5 font-bold text-shuu-950">
                                <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
                                <span>PH Government ID</span>
                              </div>
                              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-600/25 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-900">
                                <Check className="h-2.5 w-2.5" />
                                Verified
                              </span>
                            </div>
                            <div className="space-y-1.5 px-3.5 py-3">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-ink/55">Renter</span>
                                <span className="font-semibold text-ink">
                                  {booking.customerName}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-ink/55">Handle</span>
                                <span className="font-medium text-ink/85">
                                  @{booking.socialHandle}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-ink/55">File</span>
                                <span className="truncate font-mono text-[11px] text-ink/75">
                                  {booking.idProofName || 'valid_id_verified.jpg'}
                                </span>
                              </div>
                            </div>
                            <div className="border-t border-shuu-900/10 bg-bone/50 px-3.5 py-1.5 text-[11px] text-ink/50">
                              Demo Preview — Uploaded at Checkout
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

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

                      <button
                        type="button"
                        onClick={() => void handleCopyMessage(booking)}
                        className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-shuu-900/20 bg-white/80 px-3 py-1.5 text-xs font-semibold text-shuu-950 transition-colors hover:bg-shuu-50"
                      >
                        {isCopied ? (
                          <Check className="h-3.5 w-3.5 text-emerald-700" />
                        ) : (
                          <Copy className="h-3.5 w-3.5 text-shuu-900" />
                        )}
                        <span>
                          {isCopied
                            ? 'Copied ✓'
                            : isCopyFailed
                              ? 'Copy failed'
                              : COPY_BUTTON_LABELS[booking.status]}
                        </span>
                      </button>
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
