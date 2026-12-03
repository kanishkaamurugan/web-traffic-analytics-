import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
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

const SOURCE_COLORS = ["#2563eb", "#7c3aed", "#06b6d4", "#10b981", "#f59e0b"];

export default function TrafficSourcesPage() {
  const { isDark } = useTheme();
  const { data, loading, error, reload } = useApiData(api.getSources);

  if (loading && !data) return <LoadingSkeleton cards={5} charts={2} />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return null;

  const { period, dataset, sources, source_trends } = data;
  const totalVisitors = sources.reduce((acc, s) => acc + s.visitors, 0);

  if (totalVisitors === 0) {
    return (
      <div className="space-y-6">
        <DemoBanner dataset={dataset} periodLabel={period.label} />
        <EmptyState
          title="No traffic source data in this range"
          description="Try selecting Last 30 Days or Last 90 Days."
        />
      </div>
    );
  }

  const gridStroke = isDark ? "#1e293b" : "#f1f5f9";
  const axisTick = { fill: isDark ? "#94a3b8" : "#64748b", fontSize: 11 };

  return (
    <div className="space-y-6 animate-fade-in">
      <DemoBanner dataset={dataset} periodLabel={period.label} />

      {/* Channel Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {sources.map((src, idx) => (
          <div key={src.name} className="card-surface-hover p-4">
            <div className="flex items-center justify-between">
              <span
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: SOURCE_COLORS[idx % SOURCE_COLORS.length] }}
              />
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {src.percentage}%
              </span>
            </div>
            <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">{src.name}</h3>
            <p className="mt-1 text-2xl font-extrabold text-blue-600 dark:text-violet-400">
              {src.visitors.toLocaleString()}
            </p>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              {src.sessions.toLocaleString()} sessions • Conv {src.conversion_rate}%
            </p>
          </div>
        ))}
      </div>

      {/* Pie Chart + Bar Chart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card-surface p-5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Visitor Share by Traffic Source (Pie Chart)
          </h2>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Organic Search, Direct Traffic, Social Media, Referral, and Paid Advertising
          </p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={sources}
                  dataKey="visitors"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={3}
                >
                  {sources.map((_, idx) => (
                    <Cell key={idx} fill={SOURCE_COLORS[idx % SOURCE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltip />} />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-surface p-5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Visitors & Sessions Comparison (Bar Chart)
          </h2>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Channel volume and engagement side-by-side
          </p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sources} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="name" tick={{ ...axisTick, fontSize: 10 }} tickLine={false} axisLine={false} />
                <YAxis tick={axisTick} tickLine={false} axisLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="visitors" name="Visitors" fill="#2563eb" radius={[6, 6, 0, 0]} />
                <Bar dataKey="sessions" name="Sessions" fill="#7c3aed" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Stacked Trend Over Time */}
      <div className="card-surface p-5">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          Channel Acquisition Over Time
        </h2>
        <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
          Daily unique visitors segmented by acquisition channel
        </p>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={source_trends} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={false} minTickGap={22} />
              <YAxis tick={axisTick} tickLine={false} axisLine={false} />
              <Tooltip content={<ChartTooltip />} />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              {sources.map((src, idx) => (
                <Area
                  key={src.name}
                  type="monotone"
                  dataKey={src.name}
                  stackId="1"
                  stroke={SOURCE_COLORS[idx % SOURCE_COLORS.length]}
                  fill={SOURCE_COLORS[idx % SOURCE_COLORS.length]}
                  fillOpacity={0.35}
                />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Detailed Channel Table */}
      <div className="card-surface overflow-hidden">
        <div className="border-b border-slate-100 p-5 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Channel Quality & Conversion Breakdown
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3.5">Source</th>
                <th className="px-5 py-3.5">Visitors</th>
                <th className="px-5 py-3.5">Share</th>
                <th className="px-5 py-3.5">Sessions</th>
                <th className="px-5 py-3.5">Avg Duration</th>
                <th className="px-5 py-3.5">Bounce Rate</th>
                <th className="px-5 py-3.5">Conv. Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {sources.map((src, idx) => (
                <tr key={src.name} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                  <td className="px-5 py-3.5 font-semibold text-slate-900 dark:text-white">
                    <span className="inline-flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: SOURCE_COLORS[idx % SOURCE_COLORS.length] }}
                      />
                      {src.name}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 font-semibold">{src.visitors.toLocaleString()}</td>
                  <td className="px-5 py-3.5">{src.percentage}%</td>
                  <td className="px-5 py-3.5">{src.sessions.toLocaleString()}</td>
                  <td className="px-5 py-3.5">{src.avg_duration_formatted}</td>
                  <td className="px-5 py-3.5">{src.bounce_rate}%</td>
                  <td className="px-5 py-3.5 font-bold text-emerald-600 dark:text-emerald-400">
                    {src.conversion_rate}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
