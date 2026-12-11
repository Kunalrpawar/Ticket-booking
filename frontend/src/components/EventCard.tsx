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
      className="group flex flex-col overflow-hidden rounded-[1.6rem] border border-slate-200 bg-white shadow-[0_18px_50px_-35px_rgba(35,85,125,0.35)] transition-all duration-300 hover:-translate-y-1 hover:border-sky-300 hover:shadow-[0_22px_60px_-28px_rgba(26,107,230,0.18)]"
    >
      <div className="relative h-56 overflow-hidden bg-slate-800">
        <img
          src={getEventImageUrl(event.imageUrl, event.category)}
          alt={event.name}
          loading="lazy"
          className="h-full w-full object-cover opacity-85 transition duration-700 group-hover:scale-105 group-hover:opacity-100"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#080d16] via-[#080d16]/10 to-[#080d16]/20" />
        <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2">
          <span className="rounded-full border border-white/15 bg-[#080d16]/70 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-100 backdrop-blur-md">
            {event.category}
          </span>
          {featured && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500 px-3 py-1.5 text-[11px] font-bold text-white shadow-lg shadow-blue-950/60">
              <span className="h-1.5 w-1.5 rounded-full bg-white" />
              Staff pick
            </span>
          )}
        </div>
        <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-sky-200/90">
              {event.eventCode}
            </p>
            <p className="mt-1 text-xs font-medium text-slate-200/90">
              {formatEventDate(event.startsAt)}
            </p>
          </div>
          <span className="shrink-0 rounded-xl border border-white/10 bg-[#080d16]/75 px-3 py-2 text-sm font-bold text-white backdrop-blur-md">
            {formatCurrency(event.ticketPrice)}
            <span className="ml-1 text-[10px] font-medium text-slate-400">/ ticket</span>
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <h3 className="text-lg font-bold leading-snug text-slate-900 line-clamp-1 transition-colors group-hover:text-sky-700">
          {event.name}
        </h3>
        <p className="mt-2 text-sm leading-6 text-slate-400 line-clamp-2 flex-1">{event.description}</p>

        <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-400">
          <div className="flex min-w-0 items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-sky-300" />
            <span className="truncate">{formatEventDate(event.startsAt)}</span>
          </div>
          <div className="flex min-w-0 items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-sky-300" />
            <span className="truncate">{event.venue}</span>
          </div>
        </div>

        <div className="mt-5 border-t border-slate-100 pt-4">
          <div className="flex items-center justify-between gap-3 text-xs font-medium">
            <span className="inline-flex items-center gap-2 text-slate-700">
              <Users className="h-3.5 w-3.5 text-slate-500" />
              {soldOut ? 'Fully booked' : `${event.availableSeats} tickets left`}
            </span>
            {soldOut ? (
              <span className="rounded-full bg-rose-500/10 px-2.5 py-1 font-semibold text-rose-300">
                Sold out
              </span>
            ) : lowSeats ? (
              <span className="rounded-full bg-amber-400/10 px-2.5 py-1 font-semibold text-amber-200">
                Almost gone
              </span>
            ) : (
              <span className="font-semibold text-emerald-300">Available</span>
            )}
          </div>
          <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-white/[0.07]">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                soldOut ? 'bg-rose-400' : lowSeats ? 'bg-amber-300' : 'bg-sky-400'
              }`}
              style={{ width: `${Math.max(soldOut ? 0 : 4, seatPercent)}%` }}
            />
          </div>
        </div>
      </div>
    </Link>
  );
}
