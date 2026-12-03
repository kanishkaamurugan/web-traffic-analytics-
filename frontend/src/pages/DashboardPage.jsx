import { useEffect } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Clock,
  Eye,
  LogOut,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "../api/client";
import { useApiData } from "../api/useApiData";
import ChartTooltip from "../components/ChartTooltip";
import MetricCard from "../components/MetricCard";
import { DemoBanner, ErrorState, LoadingSkeleton } from "../components/StateViews";
import { useTheme } from "../context/ThemeContext";

const SOURCE_COLORS = ["#2563eb", "#7c3aed", "#06b6d4", "#10b981", "#f59e0b"];

export default function DashboardPage({ onNavigate, onDatasetUpdate }) {
  const { isDark } = useTheme();
  const { data, loading, error, reload } = useApiData(api.getDashboard);

  useEffect(() => {
    if (data?.dataset && onDatasetUpdate) {
      onDatasetUpdate(data.dataset);
    }
  }, [data, onDatasetUpdate]);

  if (loading && !data) return <LoadingSkeleton cards={6} charts={2} />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return null;

  const { metrics, period, dataset, traffic_trend, top_sources, funnel_summary, highest_dropoff_stage } =
    data;

  const gridStroke = isDark ? "#1e293b" : "#f1f5f9";
  const axisTick = { fill: isDark ? "#94a3b8" : "#64748b", fontSize: 11 };

  return (
    <div className="space-y-6 animate-fade-in">
      <DemoBanner dataset={dataset} periodLabel={`${period.label} (${period.start_date} to ${period.end_date})`} />

      {/* 6 Core KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <MetricCard
          title="Total Page Views"
          value={metrics.total_page_views.value.toLocaleString()}
          previousFormatted={metrics.total_page_views.previous.toLocaleString()}
          previousLabel={period.previous_label}
          changePercent={metrics.total_page_views.change_percent}
          goodWhenUp={true}
          icon={Eye}
          accent="blue"
        />
        <MetricCard
          title="Unique Visitors"
          value={metrics.unique_visitors.value.toLocaleString()}
          previousFormatted={metrics.unique_visitors.previous.toLocaleString()}
          previousLabel={period.previous_label}
          changePercent={metrics.unique_visitors.change_percent}
          goodWhenUp={true}
          icon={Users}
          accent="violet"
        />
        <MetricCard
          title="Total Sessions"
          value={metrics.total_sessions.value.toLocaleString()}
          previousFormatted={metrics.total_sessions.previous.toLocaleString()}
          previousLabel={period.previous_label}
          changePercent={metrics.total_sessions.change_percent}
          goodWhenUp={true}
          icon={Activity}
          accent="indigo"
        />
        <MetricCard
          title="Avg. Session Duration"
          value={metrics.avg_session_duration.formatted}
          previousFormatted={`${Math.floor(metrics.avg_session_duration.previous / 60)}m ${String(
            Math.round(metrics.avg_session_duration.previous % 60)
          ).padStart(2, "0")}s`}
          previousLabel={period.previous_label}
          changePercent={metrics.avg_session_duration.change_percent}
          goodWhenUp={true}
          icon={Clock}
          accent="cyan"
        />
        <MetricCard
          title="Bounce Rate"
          value={`${metrics.bounce_rate.value}%`}
          previousFormatted={`${metrics.bounce_rate.previous}%`}
          previousLabel={period.previous_label}
          changePercent={metrics.bounce_rate.change_percent}
          goodWhenUp={false}
          icon={LogOut}
          accent="amber"
        />
        <MetricCard
          title="Conversion Rate"
          value={`${metrics.conversion_rate.value}%`}
          previousFormatted={`${metrics.conversion_rate.previous}%`}
          previousLabel={period.previous_label}
          changePercent={metrics.conversion_rate.change_percent}
          goodWhenUp={true}
          icon={TrendingUp}
          accent="emerald"
        />
      </div>

      {/* Main Traffic Overview + Sources */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="card-surface p-5 lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Traffic & Engagement Trend
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Visitors, sessions, and page views across {period.label.toLowerCase()}
              </p>
            </div>
            <button
              onClick={() => onNavigate("traffic")}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-violet-400"
            >
              Deep Dive <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={traffic_trend} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="dashPvGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="dashVisGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={false} minTickGap={22} />
                <YAxis tick={axisTick} tickLine={false} axisLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="page_views"
                  name="Page Views"
                  stroke="#2563eb"
                  strokeWidth={2.5}
                  fill="url(#dashPvGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="visitors"
                  name="Unique Visitors"
                  stroke="#7c3aed"
                  strokeWidth={2.5}
                  fill="url(#dashVisGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Traffic Sources Quick View */}
        <div className="card-surface p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Acquisition Channels
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Share of visitors by source</p>
            </div>
            <button
              onClick={() => onNavigate("sources")}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-violet-400"
            >
              View All <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={top_sources}
                layout="vertical"
                margin={{ top: 0, right: 12, left: 6, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
                <XAxis type="number" tick={axisTick} tickLine={false} axisLine={false} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={105}
                  tick={{ ...axisTick, fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="visitors" name="Visitors" radius={[0, 6, 6, 0]} barSize={18}>
                  {top_sources.map((_, idx) => (
                    <Cell key={idx} fill={SOURCE_COLORS[idx % SOURCE_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
            {top_sources.slice(0, 3).map((src, idx) => (
              <div key={src.name} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-300">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: SOURCE_COLORS[idx % SOURCE_COLORS.length] }}
                  />
                  {src.name}
                </span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {src.percentage}% ({src.visitors.toLocaleString()})
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Funnel Snapshot */}
      <div className="card-surface p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Conversion Funnel Snapshot
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              End-to-end visitor progression from landing to purchase
            </p>
          </div>
          <div className="flex items-center gap-3">
            {highest_dropoff_stage && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                <AlertTriangle className="h-3.5 w-3.5" />
                Biggest Drop-off: {highest_dropoff_stage.from_stage} → {highest_dropoff_stage.to_stage} (
                -{highest_dropoff_stage.drop_off_percentage}%)
              </span>
            )}
            <button
              onClick={() => onNavigate("journey")}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-violet-400"
            >
              Inspect Funnel <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {funnel_summary.map((stage) => (
            <div
              key={stage.step}
              className={`rounded-xl border p-3.5 transition ${
                stage.is_highest_dropoff
                  ? "border-rose-300 bg-rose-50/70 dark:border-rose-700/70 dark:bg-rose-950/30"
                  : "border-slate-200/80 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-800/40"
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <span>Step {stage.step}</span>
                <span>{stage.overall_conversion_rate}%</span>
              </div>
              <p className="mt-1 truncate text-xs font-bold text-slate-900 dark:text-white">
                {stage.name}
              </p>
              <p className="mt-2 text-lg font-extrabold text-blue-600 dark:text-violet-400">
                {stage.users.toLocaleString()}
              </p>
              {stage.step > 1 && (
                <p
                  className={`mt-1 text-[11px] font-medium ${
                    stage.is_highest_dropoff
                      ? "text-rose-600 dark:text-rose-400"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  -{stage.drop_off_percentage}% drop-off
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
