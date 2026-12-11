import { Ticket } from 'lucide-react';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200/80 bg-white/70">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5 font-semibold text-slate-700">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
            <Ticket className="h-4 w-4" />
          </span>
          <span>EventPulse <span className="font-normal text-slate-500">/ live experiences</span></span>
        </div>
        <p>Made for the moments worth remembering.</p>
      </div>
    </footer>
  );
}
