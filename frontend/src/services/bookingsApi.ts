import { BookingItem, BookingStatus, PaginatedResponse } from '../types/api';
import { apiRequest } from './apiClient';

export const bookingsApi = {
  book(eventId: string, tickets: number) {
    return apiRequest<{ booking: BookingItem }>(`/events/${eventId}/book`, {
      method: 'POST',
      body: JSON.stringify({ tickets }),
    });
  },
  myBookings(params?: {
    status?: BookingStatus;
    timeframe?: 'upcoming' | 'past';
    page?: number;
    limit?: number;
  }) {
    const qs = new URLSearchParams();
    if (params?.status) qs.set('status', params.status);
    if (params?.timeframe) qs.set('timeframe', params.timeframe);
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest<PaginatedResponse<BookingItem>>(`/bookings/me${suffix}`);
  },
  cancel(bookingId: string) {
    return apiRequest<{ booking: BookingItem }>(`/bookings/${bookingId}/cancel`, {
      method: 'POST',
    });
  },
};
