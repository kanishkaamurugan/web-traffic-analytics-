import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

export default function MetricCard({
  title,
  value,
  previousFormatted,
  previousLabel = "vs prev period",
  changePercent = 0,
  goodWhenUp = true,
  icon: Icon,
  accent = "blue",
}) {
  const isUp = changePercent > 0;
  const isDown = changePercent < 0;
  const isPositive = goodWhenUp ? isUp : isDown;

  const badgeClass =
    changePercent === 0
      ? "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
      : isPositive
      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
      : "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300";

  const accentClasses = {
    blue: "from-blue-500 to-blue-600 shadow-blue-500/20",
    violet: "from-violet-500 to-purple-600 shadow-violet-500/20",
    indigo: "from-indigo-500 to-blue-600 shadow-indigo-500/20",
    cyan: "from-cyan-500 to-blue-600 shadow-cyan-500/20",
    amber: "from-amber-500 to-orange-500 shadow-amber-500/20",
    emerald: "from-emerald-500 to-teal-600 shadow-emerald-500/20",
  };

  return (
    <div className="card-surface-hover animate-fade-in p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {title}
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums dark:text-white sm:text-3xl">
            {value}
          </p>
        </div>
        {Icon && (
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md ${
              accentClasses[accent] || accentClasses.blue
            }`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeClass}`}
        >
          {isUp && <ArrowUpRight className="h-3.5 w-3.5" />}
          {isDown && <ArrowDownRight className="h-3.5 w-3.5" />}
          {changePercent === 0 && <Minus className="h-3.5 w-3.5" />}
          {changePercent > 0 ? `+${changePercent}%` : `${changePercent}%`}
        </span>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          Prev: <strong className="font-semibold text-slate-700 dark:text-slate-200">{previousFormatted}</strong>{" "}
          <span className="hidden xl:inline">({previousLabel})</span>
        </span>
      </div>
    </div>
  );
}
