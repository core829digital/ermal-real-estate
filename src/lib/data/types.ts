export interface Photo {
  src: string;
  alt: string;
}

export interface Apartment {
  id: string;
  slug: string;
  name: string;
  category: string;
  tagline: string;
  description: string;
  guests: number;
  bedrooms: number;
  bathrooms: number;
  sizeSqm: number;
  basePriceCents: number;
  highSeasonPriceCents: number;
  cleaningFeeCents: number;
  minNights: number;
  amenities: string[];
  highlights: string[];
  photos: Photo[];
  sortOrder: number;
  active: boolean;
}

export type BookingStatus = "pending" | "confirmed" | "cancelled" | "expired" | "blocked";
export type BookingSource = "website" | "manual" | "core829" | "block";
export type PaymentStatus = "unpaid" | "paid" | "refunded" | "failed" | "offline";

export interface Booking {
  id: string;
  reference: string;
  apartmentId: string;
  apartmentName: string;
  apartmentSlug: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  guestName: string;
  guestEmail: string;
  guestPhone: string | null;
  notes: string | null;
  status: BookingStatus;
  source: BookingSource;
  paymentStatus: PaymentStatus;
  nights: number;
  accommodationCents: number;
  cleaningCents: number;
  totalCents: number;
  currency: string;
  checkoutSessionId: string | null;
  expiresAt: string | null;
  seenByAdmin: boolean;
  createdAt: string;
  checkedInAt: string | null;
  checkedOutAt: string | null;
  /** Note dello staff: mai mostrate all'ospite. */
  internalNotes: string | null;
}

export interface Notification {
  id: string;
  type: string;
  title: string;
  body: string;
  href: string | null;
  readAt: string | null;
  createdAt: string;
}

/** Intervallo occupato pubblico (nessun dato personale). */
export interface BusyRange {
  checkIn: string;
  checkOut: string;
}
