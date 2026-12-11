import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  Calendar,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { EventCard } from '../components/EventCard';
import { EventCardSkeleton } from '../components/EventCardSkeleton';
import { EventSearchParams, eventsApi } from '../services/eventsApi';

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

  return (
    <div>
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-slate-900 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(99,102,241,0.35),transparent_55%)]" />
        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3 py-1 text-xs font-semibold text-indigo-200">
              <Sparkles className="h-3.5 w-3.5" />
              Instant, concurrency-safe reservations
            </div>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
              Discover live experiences worth showing up for.
            </h1>
            <p className="mt-4 text-base text-slate-300 sm:text-lg">
              Browse curated conferences, concerts, and hands-on workshops with real-time seat
              availability and transparent pricing.
            </p>
          </div>

          {/* Search Bar */}
          <div className="mt-8 rounded-2xl border border-white/15 bg-white/10 p-2 backdrop-blur-md">
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-300" />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(e) => {
                    setSearchInput(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search by event name, venue, code, or topic..."
                  aria-label="Search events"
                  className="w-full rounded-xl bg-white py-3 pl-11 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowFilters((prev) => !prev)}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-slate-800/80 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800 transition-colors"
              >
                <SlidersHorizontal className="h-4 w-4" />
                Filters
              </button>
            </div>

            {showFilters && (
              <div className="mt-3 grid grid-cols-1 gap-3 rounded-xl bg-white p-4 text-slate-900 sm:grid-cols-2 lg:grid-cols-5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600">From Date</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => {
                      setStartDate(e.target.value);
                      setPage(1);
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600">To Date</label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => {
                      setEndDate(e.target.value);
                      setPage(1);
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600">Min Price ($)</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={minPrice}
                    onChange={(e) => {
                      setMinPrice(e.target.value);
                      setPage(1);
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600">Max Price ($)</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="500"
                    value={maxPrice}
                    onChange={(e) => {
                      setMaxPrice(e.target.value);
                      setPage(1);
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600">Sort By</label>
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
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                  >
                    <option value="startsAt:asc">Soonest Date</option>
                    <option value="startsAt:desc">Furthest Date</option>
                    <option value="ticketPrice:asc">Price: Low to High</option>
                    <option value="ticketPrice:desc">Price: High to Low</option>
                  </select>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-12">
        {/* Featured Section (only on unfiltered first page) */}
        {!hasActiveFilters && page === 1 && featuredItems.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Featured Upcoming Events</h2>
                <p className="text-sm text-slate-500">Hand-picked events happening soon</p>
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
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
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
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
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
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <Calendar className="mx-auto h-10 w-10 text-slate-400" />
              <h3 className="mt-3 text-base font-bold text-slate-900">No upcoming events found</h3>
              <p className="mt-1 text-sm text-slate-500">
                Try adjusting your search keywords, date range, or price filter.
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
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
