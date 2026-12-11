import { Link } from 'react-router-dom';
import { Calendar, MapPin, Users } from 'lucide-react';
import { EventItem } from '../types/api';
import { formatCurrency, formatEventDate, getEventImageUrl } from '../utils/format';

export function EventCard({ event, featured = false }: { event: EventItem; featured?: boolean }) {
  const soldOut = event.availableSeats <= 0;
  const lowSeats = !soldOut && event.availableSeats <= Math.max(5, Math.floor(event.totalSeats * 0.15));
  const seatPercent =
    event.totalSeats > 0 ? Math.round((event.availableSeats / event.totalSeats) * 100) : 0;

  return (
    <Link
      to={`/events/${event.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-indigo-200"
    >
      <div className="relative h-48 overflow-hidden bg-slate-200">
        <img
          src={getEventImageUrl(event.imageUrl, event.category)}
          alt={event.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 via-transparent to-transparent" />
        <div className="absolute top-3 left-3 flex items-center gap-2">
          <span className="rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-slate-800 shadow-sm">
            {event.category}
          </span>
          {featured && (
            <span className="rounded-full bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white shadow-sm">
              Featured
            </span>
          )}
        </div>
        <div className="absolute bottom-3 right-3 rounded-lg bg-slate-900/85 px-2.5 py-1 text-sm font-bold text-white backdrop-blur">
          {formatCurrency(event.ticketPrice)}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
          {event.eventCode}
        </p>
        <h3 className="mt-1 text-lg font-bold text-slate-900 line-clamp-1 group-hover:text-indigo-600 transition-colors">
          {event.name}
        </h3>
        <p className="mt-1.5 text-sm text-slate-600 line-clamp-2 flex-1">{event.description}</p>

        <div className="mt-4 space-y-2 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-slate-400 shrink-0" />
            <span className="truncate">{formatEventDate(event.startsAt)}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-slate-400 shrink-0" />
            <span className="truncate">{event.venue}</span>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100">
          <div className="flex items-center justify-between text-xs font-medium">
            <span className="inline-flex items-center gap-1.5 text-slate-700">
              <Users className="h-3.5 w-3.5 text-slate-400" />
              {soldOut ? 'Sold Out' : `${event.availableSeats} of ${event.totalSeats} seats left`}
            </span>
            {soldOut ? (
              <span className="rounded-full bg-rose-100 px-2 py-0.5 text-rose-700 font-semibold">
                Sold out
              </span>
            ) : lowSeats ? (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-800 font-semibold">
                Selling fast
              </span>
            ) : (
              <span className="text-emerald-700 font-semibold">Available</span>
            )}
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all ${
                soldOut ? 'bg-rose-500' : lowSeats ? 'bg-amber-500' : 'bg-indigo-600'
              }`}
              style={{ width: `${Math.max(soldOut ? 0 : 4, seatPercent)}%` }}
            />
          </div>
        </div>
      </div>
    </Link>
  );
}
