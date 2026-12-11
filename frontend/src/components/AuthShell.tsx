import type { ReactNode } from 'react';
import { ArrowUpRight, Sparkles, Ticket } from 'lucide-react';

interface AuthShellProps {
  headline: string;
  description: string;
  children: ReactNode;
}

export function AuthShell({ headline, description, children }: AuthShellProps) {
  return (
    <div className="mx-auto grid min-h-[calc(100vh-9rem)] max-w-7xl items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_460px] lg:px-8">
      <aside className="relative hidden min-h-[500px] overflow-hidden rounded-[2rem] border border-sky-100 bg-gradient-to-br from-sky-50 via-white to-blue-50 p-10 shadow-sm lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden="true"
          className="absolute -right-20 top-8 h-80 w-80 rounded-full bg-sky-300/25 blur-[90px]"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-28 -left-20 h-80 w-80 rounded-full bg-blue-200/35 blur-[90px]"
        />
        <div className="relative">
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-white/80 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-sky-800">
            <Sparkles className="h-3.5 w-3.5" />
            Good things happen live
          </div>
          <h2 className="mt-8 max-w-md text-4xl font-black leading-tight tracking-tight text-slate-900">
            {headline}
          </h2>
          <p className="mt-4 max-w-md text-sm leading-7 text-slate-600">{description}</p>
        </div>

        <div className="relative rounded-2xl border border-sky-100 bg-white/90 p-5 shadow-sm">
          <div className="flex items-start justify-between">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
              <Ticket className="h-5 w-5" />
            </div>
            <ArrowUpRight className="h-5 w-5 text-sky-600" />
          </div>
          <p className="mt-6 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
            Your next favorite memory
          </p>
          <p className="mt-1 text-lg font-bold text-slate-900">is one ticket away.</p>
          <div className="mt-5 flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
            <span className="h-1.5 w-1.5 rounded-full bg-sky-400/60" />
            <span className="h-1.5 w-1.5 rounded-full bg-sky-300" />
            <span className="ml-1 text-[11px] text-slate-500">Find your people. Feel the moment.</span>
          </div>
        </div>
      </aside>

      <div className="w-full">{children}</div>
    </div>
  );
}
