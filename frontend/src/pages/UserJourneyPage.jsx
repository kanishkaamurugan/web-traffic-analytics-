import { AlertTriangle, ArrowDown, CheckCircle2, Lightbulb, Users } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Funnel,
  FunnelChart,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "../api/client";
import { useApiData } from "../api/useApiData";
import ChartTooltip from "../components/ChartTooltip";
import { DemoBanner, EmptyState, ErrorState, LoadingSkeleton } from "../components/StateViews";
import { useTheme } from "../context/ThemeContext";

const FUNNEL_COLORS = ["#2563eb", "#4f46e5", "#6d28d9", "#7c3aed", "#9333ea", "#10b981"];

export default function UserJourneyPage() {
  const { isDark } = useTheme();
  const { data, loading, error, reload } = useApiData(api.getUserJourney);

  if (loading && !data) return <LoadingSkeleton cards={3} charts={2} />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return null;

  const { period, dataset, stages, highest_dropoff_stage, insights } = data;
  const hasFunnel = stages.some((s) => s.users > 0);

  if (!hasFunnel) {
    return (
      <div className="space-y-6">
        <DemoBanner dataset={dataset} periodLabel={period.label} />
        <EmptyState
          title="No funnel events recorded in this period"
          description="Select a wider date range or import CSV rows with funnel_stage values."
        />
      </div>
    );
  }

  const gridStroke = isDark ? "#1e293b" : "#f1f5f9";
  const axisTick = { fill: isDark ? "#94a3b8" : "#64748b", fontSize: 11 };

  const funnelChartData = stages.map((s, idx) => ({
    ...s,
    fill: s.is_highest_dropoff ? "#e11d48" : FUNNEL_COLORS[idx % FUNNEL_COLORS.length],
  }));

  return (
    <div className="space-y-6 animate-fade-in">
      <DemoBanner dataset={dataset} periodLabel={period.label} />

      {/* Highest Drop-Off Highlight Callout */}
      {highest_dropoff_stage && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-rose-200 bg-gradient-to-r from-rose-50 via-amber-50/70 to-white p-5 shadow-sm dark:border-rose-800/70 dark:from-rose-950/50 dark:via-slate-900 dark:to-slate-900">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white shadow-md shadow-rose-500/20">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <span className="inline-block rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-rose-700 dark:bg-rose-900/60 dark:text-rose-200">
                Highest Drop-Off Stage Detected
              </span>
              <h2 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                {highest_dropoff_stage.from_stage} → {highest_dropoff_stage.to_stage}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                <strong>{highest_dropoff_stage.drop_off_percentage}%</strong> of users (
                <strong>{highest_dropoff_stage.drop_off_count.toLocaleString()}</strong> visitors) left
                before reaching {highest_dropoff_stage.to_stage}.
              </p>
            </div>
          </div>
          <div className="rounded-xl bg-white px-4 py-2.5 text-right shadow-sm dark:bg-slate-800">
            <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Users Lost
            </span>
            <span className="text-xl font-extrabold text-rose-600 dark:text-rose-400">
              -{highest_dropoff_stage.drop_off_count.toLocaleString()}
            </span>
          </div>
        </div>
      )}

      {/* Visual Step-by-Step User Journey Flow + Recharts Funnel */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        {/* Interactive Vertical Journey Flow */}
        <div className="card-surface p-5 xl:col-span-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Customer Journey Conversion Flow
          </h2>
          <p className="mb-5 text-xs text-slate-500 dark:text-slate-400">
            Home Page → Products Page → Product Details → Add to Cart → Checkout → Purchase
          </p>

          <div className="space-y-2.5">
            {stages.map((stage, idx) => {
              const barColor = stage.is_highest_dropoff
                ? "from-rose-500 to-rose-600"
                : stage.step === 6
                ? "from-emerald-500 to-teal-600"
                : "from-blue-600 to-violet-600";

              return (
                <div key={stage.step}>
                  <div
                    className={`rounded-xl border p-3.5 transition ${
                      stage.is_highest_dropoff
                        ? "border-rose-300 bg-rose-50/60 dark:border-rose-700 dark:bg-rose-950/30"
                        : "border-slate-200/80 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-800/40"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold text-white ${
                            stage.is_highest_dropoff
                              ? "bg-rose-600"
                              : stage.step === 6
                              ? "bg-emerald-600"
                              : "bg-blue-600"
                          }`}
                        >
                          {stage.step}
                        </span>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-slate-900 dark:text-white">
                              {stage.name}
                            </span>
                            {stage.is_highest_dropoff && (
                              <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                                Highest Drop-Off
                              </span>
                            )}
                            {stage.step === 6 && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
                                <CheckCircle2 className="h-3 w-3" /> Goal
                              </span>
                            )}
                          </div>
                          <span className="font-mono text-[11px] text-slate-500">{stage.page_path}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-5 text-right">
                        <div>
                          <span className="block text-[11px] text-slate-500">Users</span>
                          <span className="inline-flex items-center gap-1 text-sm font-bold text-slate-900 dark:text-white">
                            <Users className="h-3.5 w-3.5 text-blue-600 dark:text-violet-400" />
                            {stage.users.toLocaleString()}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[11px] text-slate-500">Overall Conv.</span>
                          <span className="text-sm font-bold text-blue-600 dark:text-violet-400">
                            {stage.overall_conversion_rate}%
                          </span>
                        </div>
                        {idx > 0 && (
                          <div>
                            <span className="block text-[11px] text-slate-500">Drop-Off</span>
                            <span
                              className={`text-sm font-bold ${
                                stage.is_highest_dropoff
                                  ? "text-rose-600 dark:text-rose-400"
                                  : "text-amber-600 dark:text-amber-400"
                              }`}
                            >
                              -{stage.drop_off_percentage}% ({stage.drop_off_count.toLocaleString()})
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Visual Progress Bar */}
                    <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${barColor} transition-all duration-500`}
                        style={{ width: `${Math.max(stage.overall_conversion_rate, 3)}%` }}
                      />
                    </div>
                  </div>

                  {idx < stages.length - 1 && (
                    <div className="my-1 flex items-center justify-center gap-2 text-[11px] font-medium text-slate-400">
                      <ArrowDown className="h-3.5 w-3.5" />
                      <span>
                        {stages[idx + 1].step_conversion_rate}% advanced to {stages[idx + 1].name}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Recharts Funnel Chart + Drop-off Bar Chart + Insights */}
        <div className="space-y-6 xl:col-span-2">
          <div className="card-surface p-5">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Interactive Funnel Chart
            </h2>
            <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
              Proportional stage shrinkage across all 6 steps
            </p>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <FunnelChart margin={{ top: 8, right: 115, left: 8, bottom: 8 }}>
                  <Tooltip content={<ChartTooltip />} />
                  <Funnel dataKey="users" data={funnelChartData} isAnimationActive>
                    <LabelList
                      position="right"
                      fill={isDark ? "#e2e8f0" : "#334155"}
                      stroke="none"
                      dataKey="name"
                      fontSize={11}
                    />
                  </Funnel>
                </FunnelChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card-surface p-5">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Drop-Off Rate by Transition (%)
            </h2>
            <div className="mt-3 h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stages.slice(1)} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis dataKey="name" tick={{ ...axisTick, fontSize: 10 }} tickLine={false} axisLine={false} />
                  <YAxis tick={axisTick} tickLine={false} axisLine={false} />
                  <Tooltip content={<ChartTooltip valueSuffix="%" />} />
                  <Bar dataKey="drop_off_percentage" name="Drop-Off %" radius={[6, 6, 0, 0]}>
                    {stages.slice(1).map((entry, idx) => (
                      <Cell
                        key={idx}
                        fill={entry.is_highest_dropoff ? "#e11d48" : "#f59e0b"}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card-surface p-5">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Lightbulb className="h-4 w-4 text-amber-500" />
              Diagnostic Findings
            </div>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {insights.map((tip, i) => (
                <li key={i} className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/50">
                  {tip}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
