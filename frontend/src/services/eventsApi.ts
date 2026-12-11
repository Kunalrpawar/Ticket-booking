import { EventBookingsResponse, EventItem, PaginatedResponse } from '../types/api';
import { apiRequest } from './apiClient';

export interface EventSearchParams {
  q?: string;
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: string;
  maxPrice?: string;
  sortBy?: 'startsAt' | 'ticketPrice' | 'createdAt' | 'name';
  sortOrder?: 'asc' | 'desc';
  includePast?: boolean;
  page?: number;
  limit?: number;
}

export interface EventMutationInput {
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: string;
  startsAt: string;
  ticketPrice: number;
  totalSeats: number;
  imageUrl?: string;
  latitude?: number | null;
  longitude?: number | null;
}

function buildQuery(params: EventSearchParams): string {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '' && value !== null) {
      qs.set(key, String(value));
    }
  });
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export const eventsApi = {
  list(params: EventSearchParams = {}) {
    return apiRequest<PaginatedResponse<EventItem>>(`/events${buildQuery(params)}`);
  },
  search(params: EventSearchParams = {}) {
    return apiRequest<PaginatedResponse<EventItem>>(`/events/search${buildQuery(params)}`);
  },
  getById(id: string) {
    return apiRequest<{ event: EventItem }>(`/events/${id}`);
  },
  create(input: EventMutationInput) {
    return apiRequest<{ event: EventItem }>('/events', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },
  update(id: string, input: Partial<EventMutationInput>) {
    return apiRequest<{ event: EventItem }>(`/events/${id}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    });
  },
  delete(id: string) {
    return apiRequest<{ deletedMode: 'HARD' | 'SOFT'; eventId: string }>(`/events/${id}`, {
      method: 'DELETE',
    });
  },
  addSeats(id: string, additionalSeats: number) {
    return apiRequest<{ event: EventItem }>(`/events/${id}/add-seats`, {
      method: 'POST',
      body: JSON.stringify({ additionalSeats }),
    });
  },
  getBookings(id: string) {
    return apiRequest<EventBookingsResponse>(`/events/${id}/bookings`);
  },
};
