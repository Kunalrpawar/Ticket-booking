import { Ticket } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white mt-16">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500">
        <div className="flex items-center gap-2 font-medium text-slate-700">
          <Ticket className="h-4 w-4 text-indigo-600" />
          <span>EventPulse Ticket Platform</span>
        </div>
        <p>Atomic reservations backed by PostgreSQL &amp; Express.</p>
      </div>
    </footer>
  );
}
