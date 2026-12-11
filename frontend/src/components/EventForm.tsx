import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

export const eventFormSchema = z.object({
  eventCode: z
    .string()
    .trim()
    .min(3, 'Event code must be at least 3 characters')
    .max(40, 'Event code must be at most 40 characters')
    .regex(/^[A-Za-z0-9_-]+$/, 'Only letters, numbers, hyphens, and underscores allowed'),
  name: z.string().trim().min(3, 'Event name must be at least 3 characters').max(160),
  description: z.string().trim().min(5, 'Description must be at least 5 characters').max(4000),
  venue: z.string().trim().min(2, 'Venue must be at least 2 characters').max(200),
  category: z.string().trim().min(2, 'Category is required').max(80),
  startsAtLocal: z.string().min(1, 'Event start date & time is required'),
  ticketPrice: z.coerce.number().min(0, 'Ticket price cannot be negative').max(1000000),
  totalSeats: z.coerce.number().int('Must be a whole number').min(1, 'At least 1 seat required'),
  imageUrl: z.string().trim().url('Must be a valid URL').optional().or(z.literal('')),
  latitude: z.string().trim().refine(
    (value) => !value || (Number.isFinite(Number(value)) && Number(value) >= -90 && Number(value) <= 90),
    'Latitude must be between -90 and 90',
  ),
  longitude: z.string().trim().refine(
    (value) => !value || (Number.isFinite(Number(value)) && Number(value) >= -180 && Number(value) <= 180),
    'Longitude must be between -180 and 180',
  ),
}).superRefine((values, ctx) => {
  if (Boolean(values.latitude) !== Boolean(values.longitude)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['latitude'],
      message: 'Enter both coordinates to show the event on the map',
    });
  }
});

export type EventFormValues = z.infer<typeof eventFormSchema>;

const CATEGORIES = ['Technology', 'Music', 'Design', 'Workshop', 'Business', 'Sports', 'Arts'];

interface EventFormProps {
  defaultValues?: Partial<EventFormValues>;
  submitLabel: string;
  isSubmitting: boolean;
  serverError?: string | null;
  onSubmit: (values: EventFormValues) => Promise<void> | void;
  onCancel: () => void;
}

export function EventForm({
  defaultValues,
  submitLabel,
  isSubmitting,
  serverError,
  onSubmit,
  onCancel,
}: EventFormProps) {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      eventCode: '',
      name: '',
      description: '',
      venue: '',
      category: 'Technology',
      startsAtLocal: '',
      ticketPrice: 49,
      totalSeats: 100,
      imageUrl: '',
      latitude: '',
      longitude: '',
      ...defaultValues,
    },
  });

  const previewUrl = watch('imageUrl');

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {serverError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {serverError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-semibold text-slate-700">Event Code</label>
          <input
            type="text"
            placeholder="EVT-2027-01"
            {...register('eventCode')}
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm uppercase text-slate-900 focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
          />
          {errors.eventCode && (
            <p className="mt-1 text-xs text-rose-600">{errors.eventCode.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700">Category</label>
          <select
            {...register('category')}
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          {errors.category && (
            <p className="mt-1 text-xs text-rose-600">{errors.category.message}</p>
          )}
        </div>

        <div className="sm:col-span-2">
          <label className="block text-sm font-semibold text-slate-700">Event Name</label>
          <input
            type="text"
            placeholder="Global Systems Engineering Summit"
            {...register('name')}
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
          />
          {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>}
        </div>

        <div className="sm:col-span-2">
          <label className="block text-sm font-semibold text-slate-700">Description</label>
          <textarea
            rows={4}
            placeholder="Describe what attendees can expect..."
            {...register('description')}
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
          />
          {errors.description && (
            <p className="mt-1 text-xs text-rose-600">{errors.description.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700">Venue</label>
          <input
            type="text"
            placeholder="Moscone West, San Francisco"
            {...register('venue')}
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
          />
          {errors.venue && <p className="mt-1 text-xs text-rose-600">{errors.venue.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700">Latitude <span className="font-normal text-slate-400">(optional)</span></label>
          <input
            type="number"
            step="any"
            min="-90"
            max="90"
            placeholder="37.7836"
            {...register('latitude')}
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
          />
          {errors.latitude && <p className="mt-1 text-xs text-rose-600">{errors.latitude.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700">Longitude <span className="font-normal text-slate-400">(optional)</span></label>
          <input
            type="number"
            step="any"
            min="-180"
            max="180"
            placeholder="-122.4041"
            {...register('longitude')}
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
          />
          {errors.longitude && <p className="mt-1 text-xs text-rose-600">{errors.longitude.message}</p>}
        </div>

        <p className="sm:col-span-2 -mt-4 text-xs text-slate-500">
          Enter both coordinates in decimal degrees to place a pin on the event map.
        </p>

        <div>
          <label className="block text-sm font-semibold text-slate-700">Start Date &amp; Time</label>
          <input
            type="datetime-local"
            {...register('startsAtLocal')}
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
          />
          {errors.startsAtLocal && (
            <p className="mt-1 text-xs text-rose-600">{errors.startsAtLocal.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700">Ticket Price (USD)</label>
          <input
            type="number"
            step="0.01"
            min="0"
            {...register('ticketPrice')}
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
          />
          {errors.ticketPrice && (
            <p className="mt-1 text-xs text-rose-600">{errors.ticketPrice.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700">Total Seats</label>
          <input
            type="number"
            step="1"
            min="1"
            {...register('totalSeats')}
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
          />
          {errors.totalSeats && (
            <p className="mt-1 text-xs text-rose-600">{errors.totalSeats.message}</p>
          )}
        </div>

        <div className="sm:col-span-2">
          <label className="block text-sm font-semibold text-slate-700">
            Cover Image URL <span className="font-normal text-slate-400">(optional)</span>
          </label>
          <input
            type="url"
            placeholder="https://images.unsplash.com/..."
            {...register('imageUrl')}
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
          />
          {errors.imageUrl && (
            <p className="mt-1 text-xs text-rose-600">{errors.imageUrl.message}</p>
          )}
          {previewUrl && !errors.imageUrl && (
            <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 h-36 bg-slate-100">
              <img src={previewUrl} alt="Cover preview" className="h-full w-full object-cover" />
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-5">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-xl bg-sky-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-sky-200 transition hover:bg-sky-700 disabled:opacity-50"
        >
          {isSubmitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
