export type Role = 'USER' | 'ADMIN';
export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
}

export interface EventItem {
  id: string;
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: string;
  startsAt: string;
  ticketPrice: string;
  totalSeats: number;
  availableSeats: number;
  imageUrl: string | null;
  latitude: number | null;
  longitude: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface BookingItem {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  unitPriceAtBooking: string;
  totalPrice: string;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  event: EventItem;
}

export interface EventBookingRecord {
  id: string;
  tickets: number;
  unitPriceAtBooking: string;
  totalPrice: string;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  user: {
    id: string;
    name: string;
    email: string;
    role: Role;
  };
}

export interface EventBookingsResponse {
  event: EventItem;
  bookings: EventBookingRecord[];
  summary: {
    totalBookings: number;
    confirmedTickets: number;
    cancelledTickets: number;
    revenue: string;
  };
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  pagination: PaginationMeta;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  message: string;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Array<{ field?: string; message: string }>;
  };
}
