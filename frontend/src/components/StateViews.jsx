import { AlertTriangle, Database, Inbox, RefreshCw } from "lucide-react";

export function LoadingSkeleton({ cards = 6, charts = 2 }) {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: cards }).map((_, i) => (
          <div key={i} className="card-surface p-5">
            <div className="h-3 w-28 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="mt-3 h-8 w-36 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="mt-5 h-4 w-full rounded bg-slate-100 dark:bg-slate-800/70" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {Array.from({ length: charts }).map((_, i) => (
          <div key={i} className="card-surface p-6">
            <div className="h-4 w-44 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="mt-4 h-64 w-full rounded-xl bg-slate-100 dark:bg-slate-800/70" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="card-surface flex flex-col items-center justify-center p-10 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
        Unable to load analytics data
      </h3>
      <p className="mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
        {message || "Could not connect to the Flask API server. Please ensure the backend is running."}
      </p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          <RefreshCw className="h-4 w-4" />
          Try Again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title = "No matching records found", description, action }) {
  return (
    <div className="card-surface flex flex-col items-center justify-center p-10 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
        <Inbox className="h-6 w-6" />
      </div>
      <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">{title}</h3>
      {description && (
        <p className="mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function DemoBanner({ dataset, periodLabel }) {
  if (!dataset) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-blue-200/70 bg-gradient-to-r from-blue-50/90 via-indigo-50/70 to-violet-50/80 px-4 py-2.5 text-xs dark:border-indigo-500/30 dark:from-blue-950/30 dark:via-indigo-950/30 dark:to-violet-950/30">
      <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
        <Database className="h-4 w-4 shrink-0 text-blue-600 dark:text-violet-400" />
        <span>
          {dataset.is_demo_data ? (
            <>
              <strong>Demo Dataset Active:</strong> Displaying seeded sample analytics from SQLite
              {dataset.has_imported_data
                ? ` (+ ${dataset.imported_sessions.toLocaleString()} imported CSV sessions)`
                : ""}
              . Not collecting live external website traffic.
            </>
          ) : (
            <>
              <strong>Custom CSV Dataset Active:</strong> Displaying{" "}
              {dataset.imported_sessions.toLocaleString()} imported sessions from SQLite.
            </>
          )}
        </span>
      </div>
      {periodLabel && (
        <span className="rounded-lg bg-white/80 px-2.5 py-1 font-semibold text-blue-700 shadow-sm dark:bg-slate-900/70 dark:text-violet-300">
          {periodLabel}
        </span>
      )}
    </div>
  );
}
