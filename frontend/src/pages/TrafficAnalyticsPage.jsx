import { Monitor, Smartphone, Tablet } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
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

const COLORS = ["#2563eb", "#7c3aed", "#06b6d4", "#10b981", "#f59e0b", "#ec4899"];

export default function TrafficAnalyticsPage() {
  const { isDark } = useTheme();
  const { data, loading, error, reload } = useApiData(api.getTraffic);

  if (loading && !data) return <LoadingSkeleton cards={3} charts={4} />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return null;

  const { period, dataset, time_series, traffic_sources, device_categories, visitor_locations } = data;
  const hasTraffic = time_series.some((d) => d.sessions > 0);

  if (!hasTraffic) {
    return (
      <div className="space-y-6">
        <DemoBanner dataset={dataset} periodLabel={period.label} />
        <EmptyState
          title="No traffic recorded in this date range"
          description="Try expanding your date filter or importing a CSV traffic dataset."
        />
      </div>
    );
  }

  const gridStroke = isDark ? "#1e293b" : "#f1f5f9";
  const axisTick = { fill: isDark ? "#94a3b8" : "#64748b", fontSize: 11 };

  const deviceIcon = (name) => {
    if (name === "Mobile") return Smartphone;
    if (name === "Tablet") return Tablet;
    return Monitor;
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <DemoBanner dataset={dataset} periodLabel={`${period.label} (${period.start_date} to ${period.end_date})`} />

      {/* 1. Website Visitors Over Time & 2. Page Views Over Time */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card-surface p-5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            1. Website Visitors Over Time
          </h2>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Unique visitors per {period.range === "today" ? "hour" : "day"}
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={time_series} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="visGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={false} minTickGap={22} />
                <YAxis tick={axisTick} tickLine={false} axisLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="visitors"
                  name="Unique Visitors"
                  stroke="#2563eb"
                  strokeWidth={2.5}
                  fill="url(#visGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-surface p-5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            2. Page Views Over Time
          </h2>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Total page impressions across the selected window
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={time_series} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={false} minTickGap={22} />
                <YAxis tick={axisTick} tickLine={false} axisLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Line
                  type="monotone"
                  dataKey="page_views"
                  name="Page Views"
                  stroke="#7c3aed"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 3. Sessions Over Time & 4. Traffic Sources */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card-surface p-5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            3. Sessions Over Time
          </h2>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Session volume distribution
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={time_series} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={false} minTickGap={22} />
                <YAxis tick={axisTick} tickLine={false} axisLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="sessions" name="Sessions" fill="#4f46e5" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-surface p-5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            4. Traffic Sources Breakdown
          </h2>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Acquisition channel share by unique visitors
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={traffic_sources}
                  dataKey="visitors"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={90}
                  paddingAngle={3}
                >
                  {traffic_sources.map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltip />} />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 5. Device Categories & 6. Visitor Locations */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card-surface p-5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            5. Device Categories
          </h2>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Sessions and engagement across Desktop, Mobile, and Tablet
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={device_categories}
                    dataKey="sessions"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={76}
                    paddingAngle={4}
                  >
                    {device_categories.map((_, idx) => (
                      <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-col justify-center space-y-3">
              {device_categories.map((dev, idx) => {
                const DevIcon = deviceIcon(dev.name);
                return (
                  <div
                    key={dev.name}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-white"
                        style={{ backgroundColor: COLORS[idx % COLORS.length] }}
                      >
                        <DevIcon className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-white">{dev.name}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Avg {dev.avg_duration_formatted} • Bounce {dev.bounce_rate}%
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {dev.percentage}%
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {dev.sessions.toLocaleString()} sess
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="card-surface p-5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            6. Visitor Locations
          </h2>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Top countries by unique visitors
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={visitor_locations.slice(0, 8)}
                layout="vertical"
                margin={{ top: 0, right: 16, left: 10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
                <XAxis type="number" tick={axisTick} tickLine={false} axisLine={false} />
                <YAxis
                  type="category"
                  dataKey="country"
                  width={100}
                  tick={axisTick}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="visitors" name="Visitors" fill="#06b6d4" radius={[0, 6, 6, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
