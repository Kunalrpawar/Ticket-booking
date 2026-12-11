import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Tag,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { WorldMapCard } from '../components/WorldMapCard';
import { eventsApi } from '../services/eventsApi';
import { formatCurrency, formatEventDate, getEventImageUrl, isPastDate } from '../utils/format';

export function EventDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [tickets, setTickets] = useState(1);

  const eventQuery = useQuery({
    queryKey: ['event', id],
    queryFn: () => eventsApi.getById(id!),
    enabled: Boolean(id),
  });

  if (eventQuery.isLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 animate-pulse space-y-6">
        <div className="h-6 w-36 rounded bg-slate-200" />
        <div className="h-80 w-full rounded-2xl bg-slate-200" />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-4">
            <div className="h-8 w-2/3 rounded bg-slate-200" />
            <div className="h-24 w-full rounded bg-slate-200" />
          </div>
          <div className="h-64 rounded-2xl bg-slate-200" />
        </div>
      </div>
    );
  }

  if (eventQuery.isError || !eventQuery.data) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <AlertCircle className="mx-auto h-12 w-12 text-rose-500" />
        <h1 className="mt-4 text-2xl font-bold text-slate-900">Event not found</h1>
        <p className="mt-2 text-sm text-slate-600">
          This event may have been removed or the link is invalid.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Explore Events
        </Link>
      </div>
    );
  }

  const { event } = eventQuery.data;
  const started = isPastDate(event.startsAt);
  const soldOut = event.availableSeats <= 0;
  const bookingDisabled = started || soldOut;
  const maxSelectable = Math.max(1, Math.min(event.availableSeats, 100));
  const safeTickets = Math.min(Math.max(1, tickets), maxSelectable);
  const unitPrice = Number.parseFloat(event.ticketPrice);
  const estimatedTotal = (unitPrice * safeTickets).toFixed(2);

  function handleBookClick() {
    if (!user) {
      navigate('/login', { state: { from: `/events/${event.id}/book?tickets=${safeTickets}` } });
      return;
    }
    navigate(`/events/${event.id}/book?tickets=${safeTickets}`);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-indigo-600 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to events
      </Link>

      <div className="relative mt-5 h-72 overflow-hidden rounded-[2rem] border border-slate-200 bg-slate-200 shadow-xl shadow-sky-900/10 sm:h-[430px]">
        <img
          src={getEventImageUrl(event.imageUrl, event.category)}
          alt={event.name}
        className="h-full w-full object-cover opacity-75"
        />
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/15 to-transparent" />
      <div className="absolute bottom-6 left-6 right-6 text-white sm:bottom-9 sm:left-9">
          <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-blue-600 px-3 py-1.5 text-xs font-bold">
              {event.category}
            </span>
          <span className="rounded-full border border-white/15 bg-black/30 px-3 py-1.5 text-xs font-semibold backdrop-blur">
              {event.eventCode}
            </span>
            {started && (
              <span className="rounded-full bg-amber-500 px-3 py-1 text-xs font-semibold text-slate-950">
                Event Started
              </span>
            )}
            {soldOut && (
              <span className="rounded-full bg-rose-600 px-3 py-1 text-xs font-semibold">
                Sold Out
              </span>
            )}
          </div>
          <h1 className="mt-4 max-w-4xl text-3xl font-black tracking-tight sm:text-5xl">{event.name}</h1>
          <p className="mt-3 flex items-center gap-2 text-sm text-slate-200/90">
            <MapPin className="h-4 w-4 text-sky-300" />
            {event.venue}
          </p>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_390px]">
        {/* Left: Description & Key Info */}
        <div className="lg:col-span-2 space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <Calendar className="h-4 w-4 text-indigo-600" />
                Date &amp; Time
              </div>
              <p className="mt-2 text-sm font-bold text-slate-900">
                {formatEventDate(event.startsAt)}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <MapPin className="h-4 w-4 text-indigo-600" />
                Venue
              </div>
              <p className="mt-2 text-sm font-bold text-slate-900">{event.venue}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <Users className="h-4 w-4 text-indigo-600" />
                Availability
              </div>
              <p className="mt-2 text-sm font-bold text-slate-900">
                {event.availableSeats} / {event.totalSeats} seats left
              </p>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-sky-700">The experience</p>
            <h2 className="mt-2 text-xl font-bold text-slate-900">About this event</h2>
            <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-400">
              {event.description}
            </p>
          </div>

          <WorldMapCard
            venue={event.venue}
            latitude={event.latitude}
            longitude={event.longitude}
          />
        </div>

        {/* Right: Booking Summary Card */}
        <div>
          <div className="sticky top-24 rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-sky-900/10">
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-medium text-slate-400">Ticket price</span>
              <span className="text-2xl font-extrabold text-slate-900">
                {formatCurrency(event.ticketPrice)}
              </span>
            </div>

            <div className="mt-6">
              <label
                htmlFor="ticket-qty"
                className="block text-sm font-semibold text-slate-700"
              >
                Number of tickets
              </label>
              <div className="mt-2 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                <button
                  type="button"
                  aria-label="Decrease tickets"
                  disabled={bookingDisabled || safeTickets <= 1}
                  onClick={() => setTickets((t) => Math.max(1, t - 1))}
                  className="rounded-lg p-1.5 text-slate-600 transition hover:bg-slate-100 disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  id="ticket-qty"
                  type="number"
                  min={1}
                  max={maxSelectable}
                  disabled={bookingDisabled}
                  value={safeTickets}
                  onChange={(e) => {
                    const val = Number.parseInt(e.target.value, 10);
                    if (!Number.isNaN(val)) {
                      setTickets(Math.min(Math.max(1, val), maxSelectable));
                    }
                  }}
                  className="w-16 bg-transparent text-center text-base font-bold text-slate-900 focus:outline-none"
                />
                <button
                  type="button"
                  aria-label="Increase tickets"
                  disabled={bookingDisabled || safeTickets >= maxSelectable}
                  onClick={() => setTickets((t) => Math.min(maxSelectable, t + 1))}
                  className="rounded-lg p-1.5 text-slate-600 transition hover:bg-slate-100 disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              {!bookingDisabled && (
                <p className="mt-1.5 text-xs text-slate-500">
                  Max {maxSelectable} ticket(s) available
                </p>
              )}
            </div>

            <div className="mt-6 space-y-2 border-t border-slate-200 pt-4 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>
                  {safeTickets} &times; {formatCurrency(event.ticketPrice)}
                </span>
                <span>{formatCurrency(estimatedTotal)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-bold text-slate-900">
                <span>Total</span>
                <span>{formatCurrency(estimatedTotal)}</span>
              </div>
            </div>

            <button
              type="button"
              disabled={bookingDisabled}
              onClick={handleBookClick}
              className="mt-6 w-full rounded-xl bg-sky-600 py-3.5 text-sm font-bold text-white shadow-md shadow-sky-200 transition-colors hover:bg-sky-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {soldOut
                ? 'Sold Out'
                : started
                  ? 'Booking Closed (Event Started)'
                  : user
                    ? 'Book Now'
                    : 'Sign In to Book'}
            </button>

            <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
              <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>Free cancellation anytime before the event starts.</span>
            </div>
            <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
              <Tag className="h-4 w-4 text-indigo-600 shrink-0" />
              <span>Booking-time price is locked once confirmed.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
