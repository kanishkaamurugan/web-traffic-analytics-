import { useMemo, useState } from "react";
import { ArrowUpDown, Clock, Compass, Eye, LogOut, Search } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "../api/client";
import { useApiData } from "../api/useApiData";
import ChartTooltip from "../components/ChartTooltip";
import { DemoBanner, EmptyState, ErrorState, LoadingSkeleton } from "../components/StateViews";
import { useFilters } from "../context/FilterContext";
import { useTheme } from "../context/ThemeContext";

export default function UserBehaviorPage() {
  const { isDark } = useTheme();
  const { searchQuery, setSearchQuery } = useFilters();
  const [sortBy, setSortBy] = useState("page_views");
  const [sortDir, setSortDir] = useState("desc");

  const { data, loading, error, reload } = useApiData(api.getBehavior);

  const filteredPages = useMemo(() => {
    if (!data?.all_pages) return [];
    const q = searchQuery.trim().toLowerCase();
    const list = q
      ? data.all_pages.filter(
          (p) => p.page_path.toLowerCase().includes(q) || p.page_title.toLowerCase().includes(q)
        )
      : [...data.all_pages];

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

  if (loading && !data) return <LoadingSkeleton cards={4} charts={2} />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return null;

  const { period, dataset, summary, most_visited_pages, popular_landing_pages, frequently_visited_pages } =
    data;

  const gridStroke = isDark ? "#1e293b" : "#f1f5f9";
  const axisTick = { fill: isDark ? "#94a3b8" : "#64748b", fontSize: 11 };

  return (
    <div className="space-y-6 animate-fade-in">
      <DemoBanner dataset={dataset} periodLabel={period.label} />

      {/* Behavior Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card-surface p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <Eye className="h-4 w-4 text-blue-600" /> Pages / Session
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {summary.avg_pages_per_session}
          </p>
          <p className="mt-1 text-xs text-slate-500">Top: {summary.most_visited_page}</p>
        </div>

        <div className="card-surface p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <Clock className="h-4 w-4 text-violet-600" /> Avg Time on Page
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {summary.avg_time_on_page_formatted}
          </p>
          <p className="mt-1 text-xs text-slate-500">{summary.avg_time_on_page_seconds}s average</p>
        </div>

        <div className="card-surface p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <Compass className="h-4 w-4 text-amber-500" /> Overall Bounce Rate
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {summary.overall_bounce_rate}%
          </p>
          <p className="mt-1 text-xs text-slate-500">Top entry: {summary.top_landing_page}</p>
        </div>

        <div className="card-surface p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <LogOut className="h-4 w-4 text-rose-500" /> Overall Exit Rate
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {summary.overall_exit_rate}%
          </p>
          <p className="mt-1 text-xs text-slate-500">Final page in session</p>
        </div>
      </div>

      {/* Charts: Most Visited Pages + Popular Landing Pages */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card-surface p-5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Most Visited Pages
          </h2>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Top pages ranked by total page views
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={most_visited_pages}
                layout="vertical"
                margin={{ top: 0, right: 16, left: 10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
                <XAxis type="number" tick={axisTick} tickLine={false} axisLine={false} />
                <YAxis
                  type="category"
                  dataKey="page_path"
                  width={150}
                  tick={axisTick}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="page_views" name="Page Views" fill="#2563eb" radius={[0, 6, 6, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-surface p-5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Most Popular Landing & Frequently Visited Pages
          </h2>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Entry volume and unique visitor reach
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Top Landing Pages
              </h3>
              <div className="space-y-2">
                {popular_landing_pages.slice(0, 5).map((lp) => (
                  <div
                    key={lp.page_path}
                    className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-800/50"
                  >
                    <span className="truncate font-mono font-medium text-slate-800 dark:text-slate-200">
                      {lp.page_path}
                    </span>
                    <span className="ml-2 shrink-0 font-bold text-blue-600 dark:text-violet-400">
                      {lp.sessions}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Frequently Visited (Unique)
              </h3>
              <div className="space-y-2">
                {frequently_visited_pages.slice(0, 5).map((fp) => (
                  <div
                    key={fp.page_path}
                    className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-800/50"
                  >
                    <span className="truncate font-mono font-medium text-slate-800 dark:text-slate-200">
                      {fp.page_path}
                    </span>
                    <span className="ml-2 shrink-0 font-bold text-violet-600 dark:text-blue-400">
                      {fp.unique_visitors}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Searchable & Sortable Data Table */}
      <div className="card-surface overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Page-Level User Behavior Table
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Click any column header to sort; filter by page title or URL path
            </p>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter pages..."
              className="w-60 rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-sm text-slate-800 outline-none focus:border-blue-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
        </div>

        {filteredPages.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No pages match your search"
              description={`No URLs or titles matched "${searchQuery}".`}
              action={
                <button
                  onClick={() => setSearchQuery("")}
                  className="rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white"
                >
                  Clear Search
                </button>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                <tr>
                  {[
                    { key: "page_path", label: "Page Path" },
                    { key: "page_title", label: "Title" },
                    { key: "page_views", label: "Page Views" },
                    { key: "unique_visitors", label: "Unique Visitors" },
                    { key: "avg_time_seconds", label: "Avg Time" },
                    { key: "bounce_rate", label: "Bounce Rate" },
                    { key: "exit_rate", label: "Exit Rate" },
                  ].map((col) => (
                    <th
                      key={col.key}
                      onClick={() => handleSort(col.key)}
                      className="cursor-pointer select-none px-5 py-3.5 hover:text-blue-600 dark:hover:text-violet-400"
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
                {filteredPages.map((row) => (
                  <tr
                    key={row.page_path}
                    className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-blue-600 dark:text-violet-400">
                      {row.page_path}
                    </td>
                    <td className="px-5 py-3.5 font-medium text-slate-800 dark:text-slate-200">
                      {row.page_title}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-slate-900 dark:text-white">
                      {row.page_views.toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">
                      {row.unique_visitors.toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">
                      {row.avg_time_formatted}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          row.bounce_rate > 45
                            ? "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                            : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                        }`}
                      >
                        {row.bounce_rate}%
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          row.exit_rate > 40
                            ? "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                            : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                        }`}
                      >
                        {row.exit_rate}%
                      </span>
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
