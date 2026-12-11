import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { AlertCircle, Calendar, MapPin, Ticket, XCircle } from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import { useToast } from '../context/ToastContext';
import { ApiClientError } from '../services/apiClient';
import { bookingsApi } from '../services/bookingsApi';
import { BookingItem } from '../types/api';
import { formatCurrency, formatEventDate, isPastDate } from '../utils/format';

type BookingFilterTab = 'ALL' | 'UPCOMING' | 'PAST' | 'CANCELLED';

export function MyBookingsPage() {
  const [tab, setTab] = useState<BookingFilterTab>('ALL');
  const [bookingToCancel, setBookingToCancel] = useState<BookingItem | null>(null);
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const queryParams = (() => {
    switch (tab) {
      case 'UPCOMING':
        return { status: 'CONFIRMED' as const, timeframe: 'upcoming' as const, limit: 50 };
      case 'PAST':
        return { timeframe: 'past' as const, limit: 50 };
      case 'CANCELLED':
        return { status: 'CANCELLED' as const, limit: 50 };
      default:
        return { limit: 50 };
    }
  })();

  const bookingsQuery = useQuery({
    queryKey: ['my-bookings', tab],
    queryFn: () => bookingsApi.myBookings(queryParams),
  });

  const cancelMutation = useMutation({
    mutationFn: (bookingId: string) => bookingsApi.cancel(bookingId),
    onSuccess: () => {
      setBookingToCancel(null);
      queryClient.invalidateQueries({ queryKey: ['my-bookings'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      showToast('Booking cancelled and seats restored.', 'success');
    },
    onError: (err) => {
      const msg =
        err instanceof ApiClientError ? err.message : 'Could not cancel booking.';
      showToast(msg, 'error');
      setBookingToCancel(null);
    },
  });

  const items = bookingsQuery.data?.items ?? [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">My Bookings</h1>
          <p className="mt-1 text-sm text-slate-500">
            Track your upcoming passes, historical orders, and cancellations.
          </p>
        </div>
        <Link
          to="/"
          className="inline-flex items-center justify-center rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-sky-700"
        >
          Browse Events
        </Link>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-200 pb-4">
        {(
          [
            { id: 'ALL', label: 'All Bookings' },
            { id: 'UPCOMING', label: 'Upcoming' },
            { id: 'PAST', label: 'Past' },
            { id: 'CANCELLED', label: 'Cancelled' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
              tab === item.id
                ? 'bg-sky-600 text-white shadow-lg shadow-sky-200'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mt-6 space-y-4">
        {bookingsQuery.isLoading ? (
          Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white p-6"
            />
          ))
        ) : bookingsQuery.isError ? (
          <div className="rounded-2xl border border-rose-400/20 bg-rose-500/[0.08] p-8 text-center">
            <AlertCircle className="mx-auto h-10 w-10 text-rose-500" />
            <p className="mt-3 text-sm font-semibold text-rose-900">
              Could not load your bookings.
            </p>
            <button
              type="button"
              onClick={() => bookingsQuery.refetch()}
              className="mt-4 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
            >
              Retry
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <Ticket className="mx-auto h-10 w-10 text-slate-400" />
            <h2 className="mt-3 text-base font-bold text-slate-900">No bookings in this view</h2>
            <p className="mt-1 text-sm text-slate-500">
              Ready for your next live experience? Discover upcoming events now.
            </p>
            <Link
              to="/"
              className="mt-5 inline-flex rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-700"
            >
              Explore Events
            </Link>
          </div>
        ) : (
          items.map((booking) => {
            const eventStarted = isPastDate(booking.event.startsAt);
            const canCancel = booking.status === 'CONFIRMED' && !eventStarted;

            return (
              <div
                key={booking.id}
                className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-sky-200 hover:shadow-lg sm:p-6"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          booking.status === 'CONFIRMED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {booking.status}
                      </span>
                      <span className="text-xs font-mono text-slate-500">
                        Ref: {booking.id.slice(0, 8).toUpperCase()}
                      </span>
                      {eventStarted && booking.status === 'CONFIRMED' && (
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                          Past Event
                        </span>
                      )}
                    </div>

                    <Link
                      to={`/events/${booking.event.id}`}
                      className="block text-lg font-bold text-slate-900 transition-colors hover:text-sky-700"
                    >
                      {booking.event.name}
                    </Link>

                    <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-600 pt-1">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-sky-600" />
                        {formatEventDate(booking.event.startsAt)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-sky-600" />
                        {booking.event.venue}
                      </span>
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-end justify-between gap-2 border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100">
                    <div className="text-left sm:text-right">
                      <p className="text-lg font-extrabold text-slate-900">
                        {formatCurrency(booking.totalPrice)}
                      </p>
                      <p className="text-xs text-slate-500">
                        {booking.tickets} ticket{booking.tickets > 1 ? 's' : ''} &times;{' '}
                        {formatCurrency(booking.unitPriceAtBooking)}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Booked {formatEventDate(booking.bookedAt)}
                      </p>
                    </div>

                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => setBookingToCancel(booking)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel Booking
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      <ConfirmModal
        open={Boolean(bookingToCancel)}
        title="Cancel this booking?"
        description={
          bookingToCancel
            ? `Are you sure you want to cancel ${bookingToCancel.tickets} ticket(s) for "${bookingToCancel.event.name}"? Your seats will be released immediately.`
            : ''
        }
        confirmLabel="Yes, Cancel Booking"
        cancelLabel="Keep Tickets"
        isLoading={cancelMutation.isPending}
        onClose={() => setBookingToCancel(null)}
        onConfirm={() => {
          if (bookingToCancel) cancelMutation.mutate(bookingToCancel.id);
        }}
      />
    </div>
  );
}
