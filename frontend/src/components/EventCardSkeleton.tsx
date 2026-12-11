export function EventCardSkeleton() {
  return (
    <div className="animate-pulse overflow-hidden rounded-[1.6rem] border border-slate-200 bg-white shadow-sm">
      <div className="h-48 bg-slate-200" />
      <div className="p-5 space-y-3">
        <div className="h-3 w-24 rounded bg-slate-200" />
        <div className="h-5 w-3/4 rounded bg-slate-200" />
        <div className="h-4 w-full rounded bg-slate-200" />
        <div className="h-4 w-2/3 rounded bg-slate-200" />
        <div className="space-y-2 border-t border-slate-100 pt-3">
          <div className="h-3 w-1/2 rounded bg-slate-200" />
          <div className="h-1.5 w-full rounded bg-slate-200" />
        </div>
      </div>
    </div>
  );
}
