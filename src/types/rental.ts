export type BookingStatus =
  | 'pending_payment'
  | 'confirmed'
  | 'ongoing'
  | 'returned_pending_deposit'
  | 'completed'
  | 'cancelled';

export type GearCategory = 'Cameras' | 'Lenses' | 'Gimbals & Action' | 'Audio & Lighting';

export interface GearItem {
  id: string;
  name: string;
  category: GearCategory;
  tagline: string;
  dailyRatePhp: number;
  depositPhp: number;
  totalUnits: number;
  specs: string[];
  imageUrl: string;
  accentColor: string;
}

export interface Booking {
  id: string;
  gearId: string;
  customerName: string;
  phone: string;
  socialHandle: string;
  startDate: string;
  endDate: string;
  days: number;
  deliveryMethod: 'pickup' | 'delivery';
  rentalSubtotalPhp: number;
  depositPhp: number;
  rushFeePhp: number;
  totalPhp: number;
  status: BookingStatus;
  paymentProofName?: string;
  idProofName?: string;
  createdAt: string;
}

export interface MaintenanceBlock {
  id: string;
  gearId: string;
  date: string;
  reason: string;
}

export type DemoState = {
  bookings: Booking[];
  maintenance: MaintenanceBlock[];
};
