import { useMemo, useState } from "react";
import { ArrowUpDown, Compass, Search, TrendingUp } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "../api/client";
import { useApiData } from "../api/useApiData";
import ChartTooltip from "../components/ChartTooltip";
import { DemoBanner, EmptyState, ErrorState, LoadingSkeleton } from "../components/StateViews";
import { useFilters } from "../context/FilterContext";
import { useTheme } from "../context/ThemeContext";

export default function LandingPagesPage() {
  const { isDark } = useTheme();
  const { searchQuery, setSearchQuery } = useFilters();
  const [sortBy, setSortBy] = useState("sessions");
  const [sortDir, setSortDir] = useState("desc");

  const { data, loading, error, reload } = useApiData(api.getPages);

  const filtered = useMemo(() => {
    if (!data?.landing_pages) return [];
    const q = searchQuery.trim().toLowerCase();
    const list = q
      ? data.landing_pages.filter(
          (lp) => lp.page_path.toLowerCase().includes(q) || lp.page_title.toLowerCase().includes(q)
        )
      : [...data.landing_pages];

    list.sort((a, b) => {
      const av = a[sortBy];
      const bv = b[sortBy];
      if (typeof av === "string") {
        return sortDir === "asc" ? av.localeCompare(bv) : bv.localeCompare(av);
      }
      return sortDir === "asc" ? av - bv : bv - av;
    });
    return list;
  }, [data, searchQuery, sortBy, sortDir]);

  const handleSort = (key) => {
    if (sortBy === key) {
      setSortDir((d) => (d === "desc" ? "asc" : "desc"));
    } else {
      setSortBy(key);
      setSortDir("desc");
    }
  };

  if (loading && !data) return <LoadingSkeleton cards={2} charts={2} />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return null;

  const { period, dataset, landing_pages } = data;
  const gridStroke = isDark ? "#1e293b" : "#f1f5f9";
  const axisTick = { fill: isDark ? "#94a3b8" : "#64748b", fontSize: 11 };

  const topEntry = landing_pages[0];
  const bestConverter = [...landing_pages].sort((a, b) => b.conversion_rate - a.conversion_rate)[0];

  return (
    <div className="space-y-6 animate-fade-in">
      <DemoBanner dataset={dataset} periodLabel={period.label} />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="card-surface p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <Compass className="h-4 w-4 text-blue-600" /> Top Entry Page
          </div>
          <p className="mt-2 font-mono text-xl font-bold text-slate-900 dark:text-white">
            {topEntry ? topEntry.page_path : "-"}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {topEntry
              ? `${topEntry.sessions.toLocaleString()} entry sessions • ${topEntry.bounce_rate}% bounce rate`
              : "No landing page data"}
          </p>
        </div>

        <div className="card-surface p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <TrendingUp className="h-4 w-4 text-emerald-600" /> Highest Converting Entry Page
          </div>
          <p className="mt-2 font-mono text-xl font-bold text-slate-900 dark:text-white">
            {bestConverter ? bestConverter.page_path : "-"}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {bestConverter
              ? `${bestConverter.conversion_rate}% conversion rate (${bestConverter.conversions} conversions)`
              : "No conversion data"}
          </p>
        </div>
      </div>

      {/* Landing Pages Performance Chart */}
      <div className="card-surface p-5">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          Landing Page Sessions vs. Bounce Rate
        </h2>
        <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
          Compare entry volume with visitor bounce rate across top landing URLs
        </p>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={landing_pages.slice(0, 8)} margin={{ top: 8, right: 16, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis
                dataKey="page_path"
                tick={axisTick}
                tickLine={false}
                axisLine={false}
                tickFormatter={(val) => (val.length > 15 ? `${val.slice(0, 13)}…` : val)}
              />
              <YAxis tick={axisTick} tickLine={false} axisLine={false} />
              <Tooltip content={<ChartTooltip />} />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Bar dataKey="sessions" name="Entry Sessions" fill="#2563eb" radius={[6, 6, 0, 0]} />
              <Bar dataKey="bounce_rate" name="Bounce Rate (%)" fill="#f59e0b" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Table */}
      <div className="card-surface overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              All Landing Pages
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Entry page acquisition performance and downstream conversions
            </p>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search landing pages..."
              className="w-56 rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-sm text-slate-800 outline-none focus:border-blue-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState title="No matching landing pages" description="Try clearing the search query." />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                <tr>
                  {[
                    { key: "page_path", label: "Landing Page" },
                    { key: "sessions", label: "Sessions" },
                    { key: "unique_visitors", label: "Visitors" },
                    { key: "avg_duration_seconds", label: "Avg Duration" },
                    { key: "bounce_rate", label: "Bounce Rate" },
                    { key: "conversions", label: "Conversions" },
                    { key: "conversion_rate", label: "Conv. Rate" },
                  ].map((col) => (
                    <th
                      key={col.key}
                      onClick={() => handleSort(col.key)}
                      className="cursor-pointer select-none px-5 py-3.5 hover:text-blue-600"
                    >
                      <span className="inline-flex items-center gap-1">
                        {col.label}
                        <ArrowUpDown className="h-3 w-3 opacity-60" />
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((row) => (
                  <tr key={row.page_path} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                    <td className="px-5 py-3.5">
                      <span className="block font-mono text-xs font-semibold text-blue-600 dark:text-violet-400">
                        {row.page_path}
                      </span>
                      <span className="text-[11px] text-slate-500">{row.page_title}</span>
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-slate-900 dark:text-white">
                      {row.sessions.toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">
                      {row.unique_visitors.toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">
                      {row.avg_duration_formatted}
                    </td>
                    <td className="px-5 py-3.5 text-slate-700 dark:text-slate-300">
                      {row.bounce_rate}%
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-emerald-600 dark:text-emerald-400">
                      {row.conversions.toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5 font-bold text-slate-900 dark:text-white">
                      {row.conversion_rate}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
