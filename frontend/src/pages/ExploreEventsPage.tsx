import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  TicketCheck,
} from 'lucide-react';
import { EventCard } from '../components/EventCard';
import { EventCardSkeleton } from '../components/EventCardSkeleton';
import { EventSearchParams, eventsApi } from '../services/eventsApi';
import { getEventImageUrl } from '../utils/format';

const CATEGORIES = ['All', 'Technology', 'Music', 'Design', 'Workshop', 'Business', 'Arts'];

export function ExploreEventsPage() {
  const [searchInput, setSearchInput] = useState('');
  const [category, setCategory] = useState('All');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState<'startsAt' | 'ticketPrice'>('startsAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);

  const hasActiveFilters = Boolean(
    searchInput.trim() ||
      category !== 'All' ||
      startDate ||
      endDate ||
      minPrice ||
      maxPrice,
  );

  const queryParams = useMemo<EventSearchParams>(() => {
    const params: EventSearchParams = {
      page,
      limit: 9,
      sortBy,
      sortOrder,
    };
    if (searchInput.trim()) params.q = searchInput.trim();
    if (category !== 'All') params.category = category;
    if (startDate) params.startDate = new Date(`${startDate}T00:00:00.000Z`).toISOString();
    if (endDate) params.endDate = new Date(`${endDate}T23:59:59.999Z`).toISOString();
    if (minPrice) params.minPrice = minPrice;
    if (maxPrice) params.maxPrice = maxPrice;
    return params;
  }, [searchInput, category, startDate, endDate, minPrice, maxPrice, sortBy, sortOrder, page]);

  const eventsQuery = useQuery({
    queryKey: ['events', queryParams],
    queryFn: () =>
      hasActiveFilters ? eventsApi.search(queryParams) : eventsApi.list(queryParams),
  });

  const featuredQuery = useQuery({
    queryKey: ['events', 'featured'],
    queryFn: () => eventsApi.list({ page: 1, limit: 3, sortBy: 'startsAt', sortOrder: 'asc' }),
  });

  function resetFilters() {
    setSearchInput('');
    setCategory('All');
    setStartDate('');
    setEndDate('');
    setMinPrice('');
    setMaxPrice('');
    setSortBy('startsAt');
    setSortOrder('asc');
    setPage(1);
  }

  const items = eventsQuery.data?.items ?? [];
  const pagination = eventsQuery.data?.pagination;
  const featuredItems = featuredQuery.data?.items ?? [];
  const heroEvent = featuredItems[0];

  return (
    <div className="animate-fade-in-up">
      <section className="relative isolate overflow-hidden border-b border-sky-100 bg-[#f3f8fc]">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_78%_38%,rgba(89,169,221,0.16),transparent_38%),linear-gradient(120deg,rgba(255,255,255,0.45),#f3f8fc_72%)]"
        />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 sm:py-16 lg:grid-cols-[1.05fr_0.95fr] lg:px-8 lg:py-20">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-white/80 px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.18em] text-sky-800 shadow-sm">
              <Sparkles className="h-3.5 w-3.5" />
              The best nights start here
            </div>
            <h1 className="mt-6 max-w-2xl text-4xl font-black leading-[1.04] tracking-[-0.045em] text-slate-900 sm:text-6xl">
              Find your next
              <span className="block bg-gradient-to-r from-sky-600 to-blue-700 bg-clip-text text-transparent">
                unforgettable.
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-7 text-slate-600 sm:text-base">
              From front-row music to ideas that move you. Discover live events and lock in your
              tickets in a few clicks.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-slate-600">
              <span className="inline-flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Live availability
              </span>
              <span className="inline-flex items-center gap-2">
                <TicketCheck className="h-4 w-4 text-sky-300" />
                Instant confirmation
              </span>
            </div>

            <div className="mt-9 rounded-2xl border border-slate-200 bg-white/90 p-2 shadow-[0_18px_50px_-35px_rgba(35,85,125,0.3)] backdrop-blur-xl">
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-sky-600" />
                  <input
                    type="search"
                    value={searchInput}
                    onChange={(e) => {
                      setSearchInput(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Search events, venues, or artists"
                    aria-label="Search events"
                    className="w-full rounded-xl border border-transparent bg-transparent py-3.5 pl-12 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-200 focus:outline-none focus:ring-0"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setShowFilters((prev) => !prev)}
                  aria-expanded={showFilters}
                  className={`inline-flex items-center justify-center gap-2 rounded-xl border px-5 py-3 text-sm font-semibold transition-colors ${
                    showFilters
                      ? 'border-sky-200 bg-sky-50 text-sky-800'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  Filters
                </button>
                <button
                  type="button"
                  onClick={() => setPage(1)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 px-6 py-3 text-sm font-bold text-white shadow-md shadow-sky-200 transition hover:bg-sky-700"
                >
                  Explore
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              {showFilters && (
                <div className="mt-2 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600">From date</label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => {
                        setStartDate(e.target.value);
                        setPage(1);
                      }}
                      className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600">To date</label>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => {
                        setEndDate(e.target.value);
                        setPage(1);
                      }}
                      className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600">Min price</label>
                    <input
                      type="number"
                      min="0"
                      placeholder="0"
                      value={minPrice}
                      onChange={(e) => {
                        setMinPrice(e.target.value);
                        setPage(1);
                      }}
                      className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600">Max price</label>
                    <input
                      type="number"
                      min="0"
                      placeholder="500"
                      value={maxPrice}
                      onChange={(e) => {
                        setMaxPrice(e.target.value);
                        setPage(1);
                      }}
                      className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600">Sort by</label>
                    <select
                      value={`${sortBy}:${sortOrder}`}
                      onChange={(e) => {
                        const [by, order] = e.target.value.split(':') as [
                          'startsAt' | 'ticketPrice',
                          'asc' | 'desc',
                        ];
                        setSortBy(by);
                        setSortOrder(order);
                        setPage(1);
                      }}
                      className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
                    >
                      <option value="startsAt:asc">Soonest date</option>
                      <option value="startsAt:desc">Furthest date</option>
                      <option value="ticketPrice:asc">Price: low to high</option>
                      <option value="ticketPrice:desc">Price: high to low</option>
                    </select>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="relative mx-auto hidden h-[390px] w-full max-w-[500px] lg:block">
            <div
              aria-hidden="true"
              className="absolute left-1/2 top-1/2 h-[310px] w-[310px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-sky-300/30"
            />
            <div
              aria-hidden="true"
              className="absolute left-1/2 top-1/2 h-[230px] w-[230px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-blue-300/35"
            />
            <div className="absolute right-3 top-2 h-[310px] w-[252px] rotate-[7deg] overflow-hidden rounded-[2rem] border border-white bg-slate-200 shadow-2xl shadow-sky-900/15">
              {heroEvent ? (
                <img
                  src={getEventImageUrl(heroEvent.imageUrl, heroEvent.category)}
                  alt=""
                  className="h-full w-full object-cover opacity-65"
                />
              ) : (
                <div className="h-full w-full bg-[radial-gradient(circle_at_65%_35%,rgba(86,170,221,0.35),transparent_30%),linear-gradient(145deg,#d9edf9,#f8fbfd_70%)]" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/10 to-transparent" />
              <div className="absolute inset-x-5 bottom-5">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-sky-200">
                  {heroEvent?.category ?? 'Curated for you'}
                </p>
                <h2 className="mt-2 line-clamp-2 text-xl font-bold leading-tight text-white">
                  {heroEvent?.name ?? 'Your next story starts here'}
                </h2>
                <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-300">
                  <MapPin className="h-3.5 w-3.5 text-sky-300" />
                  {heroEvent?.venue ?? 'Discover something new'}
                </p>
              </div>
            </div>
            <div className="absolute bottom-7 left-0 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white/95 px-4 py-3 shadow-xl shadow-sky-900/10 backdrop-blur-xl">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
                <TicketCheck className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">Your seat is waiting</p>
                <p className="mt-0.5 text-[11px] text-slate-500">Real-time availability</p>
              </div>
            </div>
            <div className="absolute right-0 top-14 rounded-full border border-slate-200 bg-white/95 px-4 py-2 text-[11px] font-semibold text-slate-600 shadow-lg shadow-sky-900/10 backdrop-blur-xl">
              {heroEvent ? `${heroEvent.availableSeats} spots left` : 'Find your next moment'}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-14 px-4 py-12 sm:px-6 lg:px-8">
        {/* Featured Section (only on unfiltered first page) */}
        {!hasActiveFilters && page === 1 && featuredItems.length > 0 && (
          <section>
            <div className="mb-5 flex items-end justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-sky-700">Don&apos;t miss</p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">Featured experiences</h2>
                <p className="mt-1 text-sm text-slate-500">Hand-picked events happening soon</p>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {featuredItems.map((evt) => (
                <EventCard key={`featured-${evt.id}`} event={evt} featured />
              ))}
            </div>
          </section>
        )}

        {/* Category Pills + Main Event Catalog */}
        <section>
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-sky-700">Pick your vibe</p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">Explore events</h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategory(cat);
                    setPage(1);
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    category === cat
                      ? 'bg-sky-600 text-white shadow-sm shadow-sky-200'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700 self-start sm:self-auto"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset filters
              </button>
            )}
          </div>

          {eventsQuery.isLoading ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <EventCardSkeleton key={idx} />
              ))}
            </div>
          ) : eventsQuery.isError ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
              <AlertCircle className="mx-auto h-10 w-10 text-rose-500" />
              <h3 className="mt-3 text-base font-bold text-rose-900">
                Could not load events
              </h3>
              <p className="mt-1 text-sm text-rose-700">
                {(eventsQuery.error as Error)?.message ?? 'Please check your connection.'}
              </p>
              <button
                type="button"
                onClick={() => eventsQuery.refetch()}
                className="mt-4 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
              >
                Try Again
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <Calendar className="mx-auto h-10 w-10 text-slate-400" />
              <h3 className="mt-3 text-base font-bold text-slate-900">No upcoming events found</h3>
              <p className="mt-1 text-sm text-slate-500">
                Try adjusting your search keywords, date range, or price filter.
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-4 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700"
                >
                  Clear All Filters
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {items.map((evt) => (
                  <EventCard key={evt.id} event={evt} />
                ))}
              </div>

              {pagination && pagination.totalPages > 1 && (
                <div className="mt-10 flex items-center justify-between border-t border-slate-200 pt-6">
                  <p className="text-sm text-slate-600">
                    Page <span className="font-semibold text-slate-900">{pagination.page}</span> of{' '}
                    <span className="font-semibold text-slate-900">{pagination.totalPages}</span> (
                    {pagination.total} events)
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={pagination.page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Prev
                    </button>
                    <button
                      type="button"
                      disabled={pagination.page >= pagination.totalPages}
                      onClick={() => setPage((p) => p + 1)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                    >
                      Next
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
