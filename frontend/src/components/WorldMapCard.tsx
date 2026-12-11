import { CircleMarker, MapContainer, Popup, TileLayer } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin } from 'lucide-react';

interface WorldMapCardProps {
  venue: string;
  latitude: number | null;
  longitude: number | null;
}

export function WorldMapCard({ venue, latitude, longitude }: WorldMapCardProps) {
  const mapTilerApiKey = import.meta.env.VITE_MAPTILER_API_KEY;
  const hasCoordinates = latitude !== null && longitude !== null;
  const center: [number, number] =
    latitude !== null && longitude !== null ? [latitude, longitude] : [20, 0];

  return (
    <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-sky-700">
            Find your way
          </p>
          <h2 className="mt-1 text-xl font-bold text-slate-900">Event location</h2>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
            <MapPin className="h-4 w-4 shrink-0 text-sky-600" />
            {venue}
          </p>
        </div>
        <span className="rounded-full border border-sky-100 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700">
          Map view
        </span>
      </div>

      {mapTilerApiKey ? (
        <div className="relative z-0 mt-5 h-64 overflow-hidden rounded-2xl border border-sky-100 sm:h-72">
          <MapContainer
            center={center}
            zoom={hasCoordinates ? 12 : 1}
            minZoom={1}
            maxZoom={18}
            scrollWheelZoom={false}
            className="h-full w-full"
            aria-label={`Map showing ${venue}${hasCoordinates ? ` at ${latitude}, ${longitude}` : ''}`}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.maptiler.com/copyright/">MapTiler</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
              url={`https://api.maptiler.com/maps/streets-v2/{z}/{x}/{y}.png?key=${encodeURIComponent(mapTilerApiKey)}`}
              tileSize={512}
              zoomOffset={-1}
            />
            {latitude !== null && longitude !== null && (
              <CircleMarker
                center={[latitude, longitude]}
                radius={10}
                pathOptions={{
                  color: '#ffffff',
                  fillColor: '#0284c7',
                  fillOpacity: 1,
                  weight: 4,
                }}
              >
                <Popup>
                  <strong>{venue}</strong>
                  <br />
                  {latitude.toFixed(4)}, {longitude.toFixed(4)}
                </Popup>
              </CircleMarker>
            )}
          </MapContainer>
        </div>
      ) : (
        <div className="mt-5 flex h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 text-center sm:h-72">
          <MapPin className="h-7 w-7 text-sky-600" />
          <p className="mt-2 text-sm font-semibold text-slate-700">Map tiles are unavailable</p>
          <p className="mt-1 text-xs text-slate-500">
            Configure VITE_MAPTILER_API_KEY in the frontend environment.
          </p>
        </div>
      )}

      {hasCoordinates ? (
        <p className="mt-3 text-xs text-slate-500">
          Map pin: {latitude.toFixed(4)}, {longitude.toFixed(4)}
        </p>
      ) : (
        <p className="mt-3 text-sm text-slate-500">
          A map pin hasn&apos;t been added yet. An admin can add coordinates when editing the event.
        </p>
      )}
    </section>
  );
}
