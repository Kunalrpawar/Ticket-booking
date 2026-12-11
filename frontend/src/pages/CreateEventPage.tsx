import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { EventForm, EventFormValues } from '../components/EventForm';
import { useToast } from '../context/ToastContext';
import { ApiClientError } from '../services/apiClient';
import { eventsApi } from '../services/eventsApi';

export function CreateEventPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [serverError, setServerError] = useState<string | null>(null);

  const createMutation = useMutation({
    mutationFn: (values: EventFormValues) =>
      eventsApi.create({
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
      showToast(`Event "${res.event.name}" created!`, 'success');
      navigate('/admin');
    },
    onError: (err) => {
      setServerError(err instanceof ApiClientError ? err.message : 'Failed to create event.');
    },
  });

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
        <h1 className="text-2xl font-extrabold text-slate-900">Create New Event</h1>
        <p className="mt-1 text-sm text-slate-500">
          Publish an upcoming event with capacity and pricing.
        </p>

        <div className="mt-6">
          <EventForm
            submitLabel="Publish Event"
            isSubmitting={createMutation.isPending}
            serverError={serverError}
            onSubmit={(values) => createMutation.mutate(values)}
            onCancel={() => navigate('/admin')}
          />
        </div>
      </div>
    </div>
  );
}
