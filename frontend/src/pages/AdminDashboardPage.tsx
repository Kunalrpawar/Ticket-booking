import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  CalendarPlus,
  Edit3,
  Eye,
  PlusCircle,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import { useToast } from '../context/ToastContext';
import { ApiClientError } from '../services/apiClient';
import { eventsApi } from '../services/eventsApi';
import { EventItem } from '../types/api';
import { formatCurrency, formatEventDate } from '../utils/format';

export function AdminDashboardPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [eventToDelete, setEventToDelete] = useState<EventItem | null>(null);
  const [addSeatsTarget, setAddSeatsTarget] = useState<EventItem | null>(null);
  const [additionalSeats, setAdditionalSeats] = useState(10);
  const [inspectEventId, setInspectEventId] = useState<string | null>(null);

  const eventsQuery = useQuery({
    queryKey: ['admin-events'],
    queryFn: () => eventsApi.list({ includePast: true, page: 1, limit: 50, sortBy: 'startsAt', sortOrder: 'asc' }),
  });

  const eventBookingsQuery = useQuery({
    queryKey: ['admin-event-bookings', inspectEventId],
    queryFn: () => eventsApi.getBookings(inspectEventId!),
    enabled: Boolean(inspectEventId),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => eventsApi.delete(id),
    onSuccess: (res) => {
      setEventToDelete(null);
      queryClient.invalidateQueries({ queryKey: ['admin-events'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      showToast(
        res.deletedMode === 'HARD'
          ? 'Event permanently deleted.'
          : 'Event archived (cancelled booking history preserved).',
        'success',
      );
    },
    onError: (err) => {
      const msg = err instanceof ApiClientError ? err.message : 'Failed to delete event.';
      showToast(msg, 'error');
      setEventToDelete(null);
    },
  });

  const addSeatsMutation = useMutation({
    mutationFn: ({ id, seats }: { id: string; seats: number }) => eventsApi.addSeats(id, seats),
    onSuccess: (res) => {
      setAddSeatsTarget(null);
      queryClient.invalidateQueries({ queryKey: ['admin-events'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      showToast(
        `Added seats! "${res.event.name}" now has ${res.event.availableSeats} available seats.`,
        'success',
      );
    },
    onError: (err) => {
      const msg = err instanceof ApiClientError ? err.message : 'Failed to add seats.';
      showToast(msg, 'error');
    },
  });

  const events = eventsQuery.data?.items ?? [];
  const totalSeatsCount = events.reduce((acc, e) => acc + e.totalSeats, 0);
  const bookedSeatsCount = events.reduce((acc, e) => acc + (e.totalSeats - e.availableSeats), 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">Admin Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage events, expand seat capacity, and inspect real-time bookings.
          </p>
        </div>
        <Link
          to="/admin/events/new"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-sky-700"
        >
          <CalendarPlus className="h-4 w-4" />
          Create Event
        </Link>
      </div>

      {/* Summary Stats */}
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Active Events
          </p>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{events.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Total Capacity
          </p>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{totalSeatsCount}</p>
        </div>
        <div className="rounded-2xl border border-sky-100 bg-sky-50 p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Committed Tickets
          </p>
          <p className="mt-2 text-3xl font-extrabold text-indigo-600">{bookedSeatsCount}</p>
        </div>
      </div>

      {/* Events Table */}
      <div className="mt-8 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Event</th>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Price</th>
                <th className="px-5 py-3.5">Seats</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {eventsQuery.isLoading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-500">
                    Loading events...
                  </td>
                </tr>
              ) : events.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-500">
                    No events found. Create your first event!
                  </td>
                </tr>
              ) : (
                events.map((evt) => (
                  <tr key={evt.id} className="transition-colors hover:bg-slate-50">
                    <td className="px-5 py-4">
                      <p className="text-xs font-semibold text-indigo-600">{evt.eventCode}</p>
                      <p className="font-bold text-slate-900">{evt.name}</p>
                      <p className="text-xs text-slate-500">
                        {evt.venue} &bull; {evt.category}
                      </p>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap text-xs text-slate-600">
                      {formatEventDate(evt.startsAt)}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap font-semibold text-slate-900">
                      {formatCurrency(evt.ticketPrice)}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap text-xs">
                      <span className="font-bold text-slate-900">{evt.availableSeats}</span>
                      <span className="text-slate-500"> / {evt.totalSeats} avail</span>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setAddSeatsTarget(evt);
                            setAdditionalSeats(10);
                          }}
                          title="Add Seats"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <PlusCircle className="h-3.5 w-3.5 text-emerald-600" />
                          Seats
                        </button>
                        <button
                          type="button"
                          onClick={() => setInspectEventId(evt.id)}
                          title="View Bookings"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <Eye className="h-3.5 w-3.5 text-indigo-600" />
                          Bookings
                        </button>
                        <Link
                          to={`/admin/events/${evt.id}/edit`}
                          title="Edit Event"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <Edit3 className="h-3.5 w-3.5 text-slate-600" />
                          Edit
                        </Link>
                        <button
                          type="button"
                          onClick={() => setEventToDelete(evt)}
                          title="Delete Event"
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Seats Modal */}
      {addSeatsTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl shadow-sky-900/20">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Add Seats</h3>
              <button
                type="button"
                onClick={() => setAddSeatsTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 text-sm text-slate-600">
              Increase seat capacity for <strong>{addSeatsTarget.name}</strong> (currently{' '}
              {addSeatsTarget.availableSeats}/{addSeatsTarget.totalSeats} available).
            </p>
            <div className="mt-4">
              <label className="block text-xs font-semibold text-slate-700">
                Additional Seats
              </label>
              <input
                type="number"
                min={1}
                value={additionalSeats}
                onChange={(e) => setAdditionalSeats(Math.max(1, Number(e.target.value) || 1))}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900"
              />
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setAddSeatsTarget(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={addSeatsMutation.isPending}
                onClick={() =>
                  addSeatsMutation.mutate({ id: addSeatsTarget.id, seats: additionalSeats })
                }
                className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
              >
                {addSeatsMutation.isPending ? 'Adding...' : `Add ${additionalSeats} Seats`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Inspect Event Bookings Modal */}
      {inspectEventId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-sky-900/20">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-indigo-600" />
                <h3 className="text-lg font-bold text-slate-900">Event Bookings</h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectEventId(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {eventBookingsQuery.isLoading ? (
                <p className="text-sm text-slate-500">Loading booking details...</p>
              ) : eventBookingsQuery.data ? (
                <div className="space-y-5">
                  <div className="grid grid-cols-3 gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center">
                    <div>
                      <p className="text-xs text-slate-500">Confirmed Tickets</p>
                      <p className="text-xl font-bold text-slate-900">
                        {eventBookingsQuery.data.summary.confirmedTickets}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Cancelled Tickets</p>
                      <p className="text-xl font-bold text-slate-600">
                        {eventBookingsQuery.data.summary.cancelledTickets}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Net Revenue</p>
                      <p className="text-xl font-bold text-emerald-600">
                        {formatCurrency(eventBookingsQuery.data.summary.revenue)}
                      </p>
                    </div>
                  </div>

                  {eventBookingsQuery.data.bookings.length === 0 ? (
                    <p className="text-center text-sm text-slate-500 py-6">
                      No bookings recorded for this event yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200">
                      {eventBookingsQuery.data.bookings.map((b) => (
                        <div key={b.id} className="flex items-center justify-between px-4 py-3 text-sm">
                          <div>
                            <p className="font-semibold text-slate-900">{b.user.name}</p>
                            <p className="text-xs text-slate-500">{b.user.email}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold text-slate-900">
                              {b.tickets} ticket(s) &bull; {formatCurrency(b.totalPrice)}
                            </p>
                            <span
                              className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                b.status === 'CONFIRMED'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-slate-200 text-slate-600'
                              }`}
                            >
                              {b.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        open={Boolean(eventToDelete)}
        title="Delete event?"
        description={
          eventToDelete
            ? `Delete "${eventToDelete.name}"? Events with active confirmed bookings cannot be deleted. Events with cancelled-only history are archived safely.`
            : ''
        }
        confirmLabel="Delete Event"
        cancelLabel="Cancel"
        isLoading={deleteMutation.isPending}
        onClose={() => setEventToDelete(null)}
        onConfirm={() => {
          if (eventToDelete) deleteMutation.mutate(eventToDelete.id);
        }}
      />
    </div>
  );
}
