import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  MapPin,
  Minus,
  Plus,
  Ticket,
} from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { ApiClientError } from '../services/apiClient';
import { bookingsApi } from '../services/bookingsApi';
import { eventsApi } from '../services/eventsApi';
import { BookingItem } from '../types/api';
import { formatCurrency, formatEventDate, isPastDate } from '../utils/format';

export function TicketBookingPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const initialQty = Math.max(1, Number.parseInt(searchParams.get('tickets') ?? '1', 10) || 1);

  const [tickets, setTickets] = useState(initialQty);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingItem | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);

  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const eventQuery = useQuery({
    queryKey: ['event', id],
    queryFn: () => eventsApi.getById(id!),
    enabled: Boolean(id),
  });

  const bookMutation = useMutation({
    mutationFn: (qty: number) => bookingsApi.book(id!, qty),
    onSuccess: (data) => {
      setBookingError(null);
      setConfirmedBooking(data.booking);
      queryClient.invalidateQueries({ queryKey: ['event', id] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['my-bookings'] });
      showToast('Tickets booked and confirmed!', 'success');
    },
    onError: (err) => {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : 'Could not complete booking. Please try again.';
      setBookingError(msg);
      showToast(msg, 'error');
      queryClient.invalidateQueries({ queryKey: ['event', id] });
    },
  });

  if (eventQuery.isLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="h-64 rounded-2xl bg-slate-200 animate-pulse" />
      </div>
    );
  }

  if (eventQuery.isError || !eventQuery.data) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-rose-500" />
        <h1 className="mt-3 text-xl font-bold text-slate-900">Event unavailable</h1>
        <Link
          to="/"
          className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" /> Return to Explore Events
        </Link>
      </div>
    );
  }

  const { event } = eventQuery.data;

  if (confirmedBooking) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <div className="rounded-3xl border border-emerald-200 bg-white p-8 shadow-sm text-center animate-fade-in-up">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900">Booking Confirmed!</h1>
          <p className="mt-1 text-sm text-slate-600">
            Your seats are reserved. Keep your booking reference below for check-in.
          </p>

          <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5 text-left space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Booking Reference</span>
              <span className="font-mono font-semibold text-slate-900">{confirmedBooking.id}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Event</span>
              <span className="font-semibold text-slate-900">{confirmedBooking.event.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Tickets</span>
              <span className="font-semibold text-slate-900">{confirmedBooking.tickets}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Unit Price</span>
              <span className="font-semibold text-slate-900">
                {formatCurrency(confirmedBooking.unitPriceAtBooking)}
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-bold text-slate-900">
              <span>Total Paid</span>
              <span>{formatCurrency(confirmedBooking.totalPrice)}</span>
            </div>
          </div>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to="/my-bookings"
              className="w-full sm:w-auto rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              View My Bookings
            </Link>
            <Link
              to="/"
              className="w-full sm:w-auto rounded-xl border border-slate-300 px-6 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Explore More Events
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const started = isPastDate(event.startsAt);
  const soldOut = event.availableSeats <= 0;
  const maxSelectable = Math.max(1, Math.min(event.availableSeats, 100));
  const safeTickets = Math.min(Math.max(1, tickets), maxSelectable);
  const total = (Number.parseFloat(event.ticketPrice) * safeTickets).toFixed(2);
  const disabled = started || soldOut || bookMutation.isPending;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Link
        to={`/events/${event.id}`}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to event details
      </Link>

      <div className="mt-5 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Ticket className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">Complete Your Reservation</h1>
            <p className="text-xs text-slate-500">Atomic seat lock guarantees zero overselling</p>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            {event.eventCode}
          </p>
          <h2 className="mt-1 text-lg font-bold text-slate-900">{event.name}</h2>
          <div className="mt-3 flex flex-col sm:flex-row sm:items-center gap-3 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-slate-400" />
              {formatEventDate(event.startsAt)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-slate-400" />
              {event.venue}
            </span>
          </div>
        </div>

        {bookingError && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            {bookingError}
          </div>
        )}

        <div className="mt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <p className="text-sm font-semibold text-slate-900">Select Ticket Quantity</p>
            <p className="text-xs text-slate-500">
              {soldOut ? 'Sold out' : `${event.availableSeats} seats remaining`}
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-slate-300 px-3 py-1.5 self-start">
            <button
              type="button"
              aria-label="Decrease ticket count"
              disabled={disabled || safeTickets <= 1}
              onClick={() => setTickets((t) => Math.max(1, t - 1))}
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-10 text-center text-base font-bold text-slate-900">
              {safeTickets}
            </span>
            <button
              type="button"
              aria-label="Increase ticket count"
              disabled={disabled || safeTickets >= maxSelectable}
              onClick={() => setTickets((t) => Math.min(maxSelectable, t + 1))}
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-6 space-y-2.5 text-sm">
          <div className="flex justify-between text-slate-600">
            <span>Unit Price</span>
            <span>{formatCurrency(event.ticketPrice)}</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>Quantity</span>
            <span>{safeTickets}</span>
          </div>
          <div className="flex justify-between border-t border-slate-200 pt-3 text-lg font-extrabold text-slate-900">
            <span>Total Due</span>
            <span>{formatCurrency(total)}</span>
          </div>
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={() => bookMutation.mutate(safeTickets)}
          className="mt-8 w-full rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300 transition-colors"
        >
          {bookMutation.isPending
            ? 'Confirming Reservation...'
            : soldOut
              ? 'Sold Out'
              : started
                ? 'Event Already Started'
                : `Confirm & Book ${safeTickets} Ticket${safeTickets > 1 ? 's' : ''}`}
        </button>
      </div>
    </div>
  );
}
