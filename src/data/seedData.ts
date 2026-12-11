import { addDays, daysBetween } from '../lib/format';
import type {
  Booking,
  BookingStatus,
  DemoState,
  GearItem,
  MaintenanceBlock,
} from '../types/rental';

const DAY = 86_400_000;

/**
 * Every seed date is derived from *today* so the demo always shows a live window
 * (past rentals, pickups today, and bookings out to +21 days) no matter when it runs.
 */
export const isoOffset = (n: number): string => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  return new Date(d.getTime() + n * DAY).toISOString().slice(0, 10);
};

export const TODAY = (): string => isoOffset(0);

/**
 * The live SHUU fleet (12 kits) at the shop's published rates.
 * `dailyRatePhp` is the 2–5 day rate — the headline rate the shop quotes.
 * (The price sheet also lists a lower 6-days-and-above rate; the demo bills a
 * single flat daily rate, so that tier is not applied here.)
 * Photos live in `public/gear/<id>.webp`.
 */
export const SEED_GEAR: GearItem[] = [
  {
    id: 'dji-osmo-pocket-3',
    name: 'DJI Osmo Pocket 3',
    category: 'Gimbals & Action',
    tagline: 'The pocket vlog rig that made a one-inch sensor portable.',
    dailyRatePhp: 360,
    depositPhp: 1000,
    totalUnits: 2,
    specs: ['1-inch CMOS · 4K/120', '2-inch rotating touchscreen', '3-axis mechanical gimbal'],
    imageUrl: '/gear/dji-osmo-pocket-3.webp',
    accentColor: '#0F5132',
  },
  {
    id: 'insta360-go-ultra',
    name: 'Insta360 GO Ultra',
    category: 'Gimbals & Action',
    tagline: 'Thumb-sized 4K that clips on and disappears.',
    dailyRatePhp: 420,
    depositPhp: 1000,
    totalUnits: 2,
    specs: ['1/1.3-inch sensor · 4K60', 'Magnetic Action Pod', 'FlowState stabilisation'],
    imageUrl: '/gear/insta360-go-ultra.webp',
    accentColor: '#198754',
  },
  {
    id: 'canon-sx740-hs',
    name: 'Canon PowerShot SX740 HS',
    category: 'Cameras',
    tagline: 'Forty times the reach in a jacket pocket.',
    dailyRatePhp: 440,
    depositPhp: 1000,
    totalUnits: 2,
    specs: ['40x optical zoom', '20.3MP · 4K video', '3-inch tilting LCD'],
    imageUrl: '/gear/canon-sx740-hs.webp',
    accentColor: '#0B3D2E',
  },
  {
    id: 'dji-osmo-pocket-4',
    name: 'DJI Osmo Pocket 4',
    category: 'Gimbals & Action',
    tagline: 'Same pocket silhouette — brighter screen, cleaner low light.',
    dailyRatePhp: 420,
    depositPhp: 1000,
    totalUnits: 1,
    specs: ['1-inch CMOS · 4K/120', 'D-Log M 10-bit colour', '2-inch rotating OLED'],
    imageUrl: '/gear/dji-osmo-pocket-4.webp',
    accentColor: '#14532D',
  },
  {
    id: 'insta360-x5',
    name: 'Insta360 X5',
    category: 'Gimbals & Action',
    tagline: 'Reframe the whole scene after the fact, in 8K.',
    dailyRatePhp: 530,
    depositPhp: 1000,
    totalUnits: 2,
    specs: ['8K 360° capture', 'Dual 1/1.28-inch sensors', 'Replaceable lens guards'],
    imageUrl: '/gear/insta360-x5.webp',
    accentColor: '#123B32',
  },
  {
    id: 'insta360-ace-pro-2',
    name: 'Insta360 Ace Pro 2',
    category: 'Gimbals & Action',
    tagline: 'Leica glass and a flip screen for run-and-gun stories.',
    dailyRatePhp: 410,
    depositPhp: 1000,
    totalUnits: 2,
    specs: ['Leica co-engineered lens', '8K video · 2.4-inch flip screen', 'Dual AI chip · FlowState'],
    imageUrl: '/gear/insta360-ace-pro-2.webp',
    accentColor: '#0D4B30',
  },
  {
    id: 'dji-osmo-action-6',
    name: 'DJI Osmo Action 6',
    category: 'Gimbals & Action',
    tagline: 'The daily-driver action cam for wet, loud, fast days.',
    dailyRatePhp: 450,
    depositPhp: 1000,
    totalUnits: 1,
    specs: ['1/1.9-inch sensor · 4K/120', '155° ultra-wide FOV', 'HorizonSteady + RockSteady'],
    imageUrl: '/gear/dji-osmo-action-6.webp',
    accentColor: '#06281A',
  },
  {
    id: 'dji-osmo-action-5-pro',
    name: 'DJI Osmo Action 5 Pro',
    category: 'Gimbals & Action',
    tagline: 'Long battery, huge dynamic range, zero fuss.',
    dailyRatePhp: 375,
    depositPhp: 1000,
    totalUnits: 2,
    specs: ['1/1.3-inch sensor · 4K/120', '13.5 stops dynamic range', '47GB built-in storage'],
    imageUrl: '/gear/dji-osmo-action-5-pro.webp',
    accentColor: '#134E3A',
  },
  {
    id: 'fujifilm-instax-mini-evo',
    name: 'Fujifilm Instax mini Evo',
    category: 'Cameras',
    tagline: 'Ten lenses, ten films, one print in your hand.',
    dailyRatePhp: 250,
    depositPhp: 1000,
    totalUnits: 3,
    specs: ['Hybrid instant · mini film', '10 lens × 10 film effects', 'Prints in ~90 seconds'],
    imageUrl: '/gear/fujifilm-instax-mini-evo.webp',
    accentColor: '#3F3626',
  },
  {
    id: 'kodak-pixpro-wpz2',
    name: 'Kodak PIXPRO WPZ2',
    category: 'Cameras',
    tagline: 'Drop it, dunk it, hand it to the kids.',
    dailyRatePhp: 250,
    depositPhp: 1000,
    totalUnits: 2,
    specs: ['15m waterproof · shockproof', '16.35MP · 4x optical zoom', '2.7-inch LCD · 1080p'],
    imageUrl: '/gear/kodak-pixpro-wpz2.webp',
    accentColor: '#5A1F1F',
  },
  {
    id: 'kodak-pixpro-fz55',
    name: 'Kodak PIXPRO FZ55',
    category: 'Cameras',
    tagline: 'The point-and-shoot your barkada passes around.',
    dailyRatePhp: 200,
    depositPhp: 1000,
    totalUnits: 2,
    specs: ['16MP · 5x optical zoom', '1080p full HD video', 'Slim 26mm body'],
    imageUrl: '/gear/kodak-pixpro-fz55.webp',
    accentColor: '#2B2B2B',
  },
  {
    id: 'dji-osmo-nano',
    name: 'DJI Osmo Nano',
    category: 'Gimbals & Action',
    tagline: 'Magnetic, modular, and small enough to forget.',
    dailyRatePhp: 350,
    depositPhp: 1000,
    totalUnits: 1,
    specs: ['4K/60 · 1/1.3-inch sensor', 'Magnetic quick-release mount', '10-bit D-Log M'],
    imageUrl: '/gear/dji-osmo-nano.webp',
    accentColor: '#1F2D3A',
  },
];
const GEAR_BY_ID: Record<string, GearItem> = Object.fromEntries(
  SEED_GEAR.map((item) => [item.id, item]),
);

interface SeedBookingInput {
  id: string;
  gearId: string;
  customerName: string;
  phone: string;
  socialHandle: string;
  startOffset: number;
  endOffset: number;
  deliveryMethod: 'pickup' | 'delivery';
  status: BookingStatus;
  paymentProofName?: string;
  idProofName?: string;
}

function makeBooking(input: SeedBookingInput): Booking {
  const gear = GEAR_BY_ID[input.gearId];
  if (!gear) {
    throw new Error(`Unknown seed gearId: ${input.gearId}`);
  }
  const startDate = isoOffset(input.startOffset);
  const endDate = isoOffset(input.endOffset);
  const days = daysBetween(startDate, endDate) + 1;
  const rentalSubtotalPhp = gear.dailyRatePhp * days;
  const rushFeePhp = input.startOffset === 0 || input.startOffset === 1 ? 300 : 0;
  const depositPhp = gear.depositPhp;
  const totalPhp = rentalSubtotalPhp + depositPhp + rushFeePhp;
  const createdDate = addDays(startDate, -3);

  return {
    id: input.id,
    gearId: input.gearId,
    customerName: input.customerName,
    phone: input.phone,
    socialHandle: input.socialHandle,
    startDate,
    endDate,
    days,
    deliveryMethod: input.deliveryMethod,
    rentalSubtotalPhp,
    depositPhp,
    rushFeePhp,
    totalPhp,
    status: input.status,
    paymentProofName: input.paymentProofName,
    idProofName: input.idProofName,
    createdAt: `${createdDate}T09:30:00.000Z`,
  };
}

interface Guest {
  name: string;
  phone: string;
  social: string;
}

const GUESTS: Guest[] = [
  { name: 'Mika Santos', phone: '0917 482 1190', social: 'mikashoots' },
  { name: 'Jolo Reyes', phone: '0995 771 3082', social: 'joloreyes' },
  { name: 'Bea Cruz', phone: '0917 664 5521', social: 'beacruz.co' },
  { name: 'Rafa Lim', phone: '0906 338 7741', social: 'rafalim' },
  { name: 'Tin Villanueva', phone: '0977 118 4420', social: 'tinvy' },
  { name: 'Kaye Navarro', phone: '0917 903 2265', social: 'kayenav' },
  { name: 'Marco Aquino', phone: '0928 447 1190', social: 'marcoaq' },
  { name: 'Nico Salazar', phone: '0917 220 8863', social: 'nicosalazar' },
  { name: 'Lia Mendoza', phone: '0915 774 2019', social: 'liamendoza' },
  { name: 'Gabe Morales', phone: '0917 553 2019', social: 'gabemorales.dp' },
  { name: 'Althea Garcia', phone: '0999 412 7780', social: 'althea.raw' },
  { name: 'Diego Ramos', phone: '0908 662 3345', social: 'diegoramos' },
  { name: 'Sam Ocampo', phone: '0917 338 9942', social: 'samocampo' },
  { name: 'Jules Ferrer', phone: '0921 774 5510', social: 'julesferrer' },
  { name: 'Andrea Bautista', phone: '0917 220 4471', social: 'andrea.b' },
  { name: 'Pat Reyes', phone: '0917 664 1188', social: 'patreyes' },
  { name: 'Iya Domingo', phone: '0918 220 6674', social: 'iyadomingo' },
  { name: 'Kian Torres', phone: '0920 118 7788', social: 'kiantorres' },
  { name: 'Ces Arellano', phone: '0935 447 2210', social: 'cesarellano' },
  { name: 'Bam Delos Reyes', phone: '0917 993 4410', social: 'bamdelosreyes' },
];

/**
 * Per-kit availability windows, derived deterministically from the kit's index so no two
 * neighbouring kits ever light up the same dates. Everything is expressed as an offset
 * from today, inside the −2…+21 demo window.
 *
 *   full  — every unit booked (Fully Booked), 1–3 day spans that vary by kit
 *   low   — totalUnits − 1 booked (Low Stock), only where the kit has a spare unit
 *   full2 — a second, shorter Fully Booked window on every third kit
 */
interface KitWindow {
  start: number;
  end: number;
  units: number;
}

const SPAN_LENGTHS = [1, 2, 3];
const MAINTENANCE_KIT_INDEXES = [2, 5, 8, 11];
const MAINTENANCE_REASONS = [
  'Sensor cleaning',
  'Lens calibration',
  'Seal + strap lug service',
  'Firmware + gimbal service',
];

function planKitWindows(item: GearItem, index: number): KitWindow[] {
  const units = item.totalUnits;
  const firstStart = 4 + ((index * 2) % 9); // 4…12, steps of 2 per kit
  const firstLength = SPAN_LENGTHS[index % 3]; // 1, 2 or 3 days
  const windows: KitWindow[] = [
    { start: firstStart, end: firstStart + firstLength - 1, units },
  ];

  if (units >= 2) {
    const lowStart = firstStart + firstLength + 1;
    const lowLength = 2 + (index % 2);
    windows.push({ start: lowStart, end: lowStart + lowLength - 1, units: units - 1 });
  }

  if (index % 3 === 0) {
    const lastEnd = windows[windows.length - 1].end;
    const secondStart = lastEnd + 2 + (index % 5);
    if (secondStart <= 21) {
      windows.push({ start: secondStart, end: secondStart, units });
    }
  }

  return windows;
}

/** Maintenance lands on four different kits, always just after their own busy window. */
function planKitMaintenance(item: GearItem, index: number): MaintenanceBlock | null {
  if (!MAINTENANCE_KIT_INDEXES.includes(index)) return null;
  const windows = planKitWindows(item, index);
  const date = windows[windows.length - 1].end + 1 + (index % 2);
  if (date > 21) return null;
  return {
    id: `MNT-${String(MAINTENANCE_KIT_INDEXES.indexOf(index) + 1).padStart(3, '0')}`,
    gearId: item.id,
    date: isoOffset(date),
    reason: MAINTENANCE_REASONS[MAINTENANCE_KIT_INDEXES.indexOf(index)],
  };
}

function bookingId(n: number): string {
  const letter = String.fromCharCode(65 + (n % 26));
  return `SHU-${100 + n}${letter}`;
}

interface ExtraBooking {
  gearId: string;
  guest: Guest;
  startOffset: number;
  endOffset: number;
  deliveryMethod: 'pickup' | 'delivery';
  status: BookingStatus;
  paymentProofName?: string;
}

/**
 * Lifecycle extras: past rentals, today's pickups, live rentals and far-future holds —
 * one of every BookingStatus, kept outside the +3…+9 availability windows so they never
 * disturb the Fully Booked / Low Stock maths.
 */
const EXTRA_BOOKINGS: ExtraBooking[] = [
  {
    gearId: 'insta360-x5',
    guest: GUESTS[0],
    startOffset: -2,
    endOffset: -1,
    deliveryMethod: 'pickup',
    status: 'completed',
    paymentProofName: 'gcash-shu-201a.jpg',
  },
  {
    gearId: 'canon-sx740-hs',
    guest: GUESTS[16],
    startOffset: -2,
    endOffset: -1,
    deliveryMethod: 'delivery',
    status: 'returned_pending_deposit',
    paymentProofName: 'gcash-shu-202b.png',
  },
  {
    gearId: 'dji-osmo-action-5-pro',
    guest: GUESTS[1],
    startOffset: -1,
    endOffset: 2,
    deliveryMethod: 'pickup',
    status: 'ongoing',
    paymentProofName: 'gcash-shu-203c.jpg',
  },
  {
    gearId: 'insta360-ace-pro-2',
    guest: GUESTS[2],
    startOffset: -1,
    endOffset: 1,
    deliveryMethod: 'delivery',
    status: 'ongoing',
    paymentProofName: 'gcash-shu-204d.jpg',
  },
  {
    gearId: 'dji-osmo-pocket-3',
    guest: GUESTS[3],
    startOffset: 0,
    endOffset: 1,
    deliveryMethod: 'pickup',
    status: 'confirmed',
    paymentProofName: 'gcash-shu-205e.jpg',
  },
  {
    gearId: 'kodak-pixpro-fz55',
    guest: GUESTS[4],
    startOffset: 0,
    endOffset: 2,
    deliveryMethod: 'pickup',
    status: 'confirmed',
    paymentProofName: 'gcash-shu-206f.png',
  },
  {
    gearId: 'insta360-go-ultra',
    guest: GUESTS[5],
    startOffset: 18,
    endOffset: 20,
    deliveryMethod: 'delivery',
    status: 'pending_payment',
  },
  {
    gearId: 'dji-osmo-action-6',
    guest: GUESTS[9],
    startOffset: 16,
    endOffset: 18,
    deliveryMethod: 'pickup',
    status: 'cancelled',
  },
  {
    gearId: 'dji-osmo-nano',
    guest: GUESTS[10],
    startOffset: 19,
    endOffset: 21,
    deliveryMethod: 'delivery',
    status: 'confirmed',
    paymentProofName: 'gcash-shu-209i.png',
  },
];

/**
 * Dense, always-fresh demo calendar. Dates are generated from today's date on every load,
 * so the schedule covers roughly −2 … +21 days with:
 *  - every kit held to capacity for 3–4 consecutive dates (Fully Booked),
 *  - a tail of 2–4 dates with exactly one unit left (Low Stock) wherever totalUnits ≥ 2,
 *  - one booking of each BookingStatus for the ops lifecycle demo,
 *  - open dates left untouched so test bookings still go through.
 */
export function createSeedBookings(): Booking[] {
  const bookings: Booking[] = [];
  let seq = 0;
  let guestCursor = 6;

  const nextGuest = (): Guest => {
    const guest = GUESTS[guestCursor % GUESTS.length];
    guestCursor += 1;
    return guest;
  };

  SEED_GEAR.forEach((item, index) => {
    planKitWindows(item, index).forEach((window, windowIndex) => {
      for (let unit = 0; unit < window.units; unit += 1) {
        seq += 1;
        const id = bookingId(seq);
        const guest = nextGuest();
        const pendingPayment = (index + windowIndex + unit) % 4 === 3;

        bookings.push(
          makeBooking({
            id,
            gearId: item.id,
            customerName: guest.name,
            phone: guest.phone,
            socialHandle: guest.social,
            startOffset: window.start,
            endOffset: window.end,
            deliveryMethod: (unit + windowIndex) % 2 === 0 ? 'pickup' : 'delivery',
            status: pendingPayment ? 'pending_payment' : 'confirmed',
            paymentProofName: pendingPayment ? undefined : `gcash-${id.toLowerCase()}.jpg`,
            idProofName: `id-${id.toLowerCase()}.jpg`,
          }),
        );
      }
    });
  });

  EXTRA_BOOKINGS.forEach((extra) => {
    seq += 1;
    const id = bookingId(seq);
    bookings.push(
      makeBooking({
        id,
        gearId: extra.gearId,
        customerName: extra.guest.name,
        phone: extra.guest.phone,
        socialHandle: extra.guest.social,
        startOffset: extra.startOffset,
        endOffset: extra.endOffset,
        deliveryMethod: extra.deliveryMethod,
        status: extra.status,
        paymentProofName: extra.paymentProofName,
        idProofName: `id-${id.toLowerCase()}.jpg`,
      }),
    );
  });

  return bookings;
}

export function createSeedMaintenance(): MaintenanceBlock[] {
  return SEED_GEAR.map((item, index) => planKitMaintenance(item, index)).filter(
    (block): block is MaintenanceBlock => block !== null,
  );
}

export const SEED_MAINTENANCE: MaintenanceBlock[] = createSeedMaintenance();

export function seedDemoState(): DemoState {
  return {
    bookings: createSeedBookings(),
    maintenance: createSeedMaintenance(),
  };
}
