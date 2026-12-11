import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { EventForm, EventFormValues } from '../components/EventForm';
import { useToast } from '../context/ToastContext';
import { ApiClientError } from '../services/apiClient';
import { eventsApi } from '../services/eventsApi';
import { toLocalDateTimeInputValue } from '../utils/format';

export function EditEventPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [serverError, setServerError] = useState<string | null>(null);

  const eventQuery = useQuery({
    queryKey: ['event', id],
    queryFn: () => eventsApi.getById(id!),
    enabled: Boolean(id),
  });

  const updateMutation = useMutation({
    mutationFn: (values: EventFormValues) =>
      eventsApi.update(id!, {
        eventCode: values.eventCode.toUpperCase(),
        name: values.name,
        description: values.description,
        venue: values.venue,
        category: values.category,
        startsAt: new Date(values.startsAtLocal).toISOString(),
        ticketPrice: values.ticketPrice,
        totalSeats: values.totalSeats,
        imageUrl: values.imageUrl || undefined,
        latitude: values.latitude === '' ? null : Number(values.latitude),
        longitude: values.longitude === '' ? null : Number(values.longitude),
      }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['admin-events'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['event', id] });
      showToast(`Event "${res.event.name}" updated!`, 'success');
      navigate('/admin');
    },
    onError: (err) => {
      setServerError(err instanceof ApiClientError ? err.message : 'Failed to update event.');
    },
  });

  if (eventQuery.isLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <div className="h-96 rounded-3xl bg-slate-200 animate-pulse" />
      </div>
    );
  }

  if (eventQuery.isError || !eventQuery.data) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <p className="font-bold text-slate-900">Event not found.</p>
        <Link to="/admin" className="mt-4 inline-block text-sm font-semibold text-indigo-600">
          Return to Dashboard
        </Link>
      </div>
    );
  }

  const { event } = eventQuery.data;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Link
        to="/admin"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Admin Dashboard
      </Link>

      <div className="mt-5 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
        <h1 className="text-2xl font-extrabold text-slate-900">Edit Event</h1>
        <p className="mt-1 text-sm text-slate-500">
          Committed seats: {event.totalSeats - event.availableSeats} (total seats cannot go below
          this).
        </p>

        <div className="mt-6">
          <EventForm
            defaultValues={{
              eventCode: event.eventCode,
              name: event.name,
              description: event.description,
              venue: event.venue,
              category: event.category,
              startsAtLocal: toLocalDateTimeInputValue(event.startsAt),
              ticketPrice: Number.parseFloat(event.ticketPrice),
              totalSeats: event.totalSeats,
              imageUrl: event.imageUrl ?? '',
              latitude: event.latitude?.toString() ?? '',
              longitude: event.longitude?.toString() ?? '',
            }}
            submitLabel="Save Changes"
            isSubmitting={updateMutation.isPending}
            serverError={serverError}
            onSubmit={(values) => updateMutation.mutate(values)}
            onCancel={() => navigate('/admin')}
          />
        </div>
      </div>
    </div>
  );
}
