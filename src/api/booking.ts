import { apiRequest } from '../config/api';

export type CreateBookingAddress = {
  label?: string;
  line1: string;
  line2?: string;
  city?: string;
  state?: string;
  pincode?: string;
  lat?: number;
  lng?: number;
};

export type CreateBookingBody = {
  service: string;
  price: number;
  date: string;
  time: string;
  address: CreateBookingAddress;
  paymentMode: 'cod' | 'online';
  cashfreeOrderId?: string;
  couponCode?: string;
  /** Required when couponCode is set — pre-discount cart total */
  subtotalBeforeDiscount?: number;
};

export type BookingAddressRecord = {
  label?: string;
  line1: string;
  line2?: string;
  city?: string;
  state?: string;
  pincode?: string;
  lat?: number | null;
  lng?: number | null;
};

export type BookingCleanerSummary = {
  _id: string;
  name: string;
  phone: string;
  rating?: number;
  location?: { lat: number; lng: number };
};

export type BookingRecord = {
  _id: string;
  userId: string;
  service: string;
  price: number;
  date: string;
  time: string;
  status: string;
  paymentMode?: string;
  cashfreeOrderId?: string | null;
  address?: BookingAddressRecord;
  /** Populated on create/list when a cleaner is assigned */
  cleanerId?: string | BookingCleanerSummary | null;
  createdAt?: string;
  updatedAt?: string;
  couponCode?: string;
  discountAmount?: number;
  subtotalBeforeDiscount?: number | null;
  ratingStars?: number | null;
  ratingComment?: string;
  ratedAt?: string | null;
};

export type BookingMessage = {
  _id: string;
  bookingId: string;
  userId: string;
  from: 'user' | 'support' | 'cleaner';
  text: string;
  createdAt?: string;
};

export async function createBooking(token: string, body: CreateBookingBody) {
  return apiRequest<{ message: string; booking: BookingRecord; cleanerAssigned: boolean }>('/booking/create', {
    method: 'POST',
    token,
    body,
  });
}

export async function fetchMyBookings(token: string) {
  return apiRequest<{ bookings: BookingRecord[] }>('/booking/my-bookings', { token });
}

export async function fetchBooking(token: string, bookingId: string) {
  return apiRequest<{ booking: BookingRecord }>(`/booking/${encodeURIComponent(bookingId)}`, { token });
}

export async function fetchBookingMessages(token: string, bookingId: string) {
  return apiRequest<{ messages: BookingMessage[] }>(`/booking/${encodeURIComponent(bookingId)}/messages`, {
    token,
  });
}

export async function postBookingMessage(token: string, bookingId: string, text: string) {
  return apiRequest<{ message: BookingMessage }>(`/booking/${encodeURIComponent(bookingId)}/messages`, {
    method: 'POST',
    token,
    body: { text },
  });
}

export async function rateBooking(token: string, bookingId: string, stars: number, comment?: string) {
  return apiRequest<{ message: string; booking: BookingRecord }>(
    `/booking/${encodeURIComponent(bookingId)}/rate`,
    {
      method: 'PATCH',
      token,
      body: { stars, ...(comment != null ? { comment } : {}) },
    }
  );
}
