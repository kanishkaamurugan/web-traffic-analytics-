import { useState } from "react";
import { Database, Download, FileSpreadsheet, RotateCcw, Upload } from "lucide-react";
import { api } from "../api/client";
import { useApiData } from "../api/useApiData";
import { DemoBanner, EmptyState, ErrorState, LoadingSkeleton } from "../components/StateViews";
import { useFilters } from "../context/FilterContext";

export default function ReportsPage({ onOpenUpload, notify }) {
  const { getQueryParams, triggerRefresh } = useFilters();
  const { data, loading, error, reload } = useApiData(api.getReportsHistory);
  const [resetting, setResetting] = useState(false);

  const handleExport = async (type) => {
    try {
      const filename = await api.downloadCsv(getQueryParams(), type);
      notify?.(`Exported ${filename}`, "success");
    } catch (err) {
      notify?.(err.message || `Failed to export ${type} CSV`, "error");
    }
  };

  const handleResetDemo = async () => {
    setResetting(true);
    try {
      const res = await api.resetDemo();
      notify?.(res.message || "Demo dataset restored!", "success");
      triggerRefresh();
      reload();
    } catch (err) {
      notify?.(err.message || "Failed to reset demo data", "error");
    } finally {
      setResetting(false);
    }
  };

  if (loading && !data) return <LoadingSkeleton cards={3} charts={1} />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return null;

  const { dataset, uploads, summary } = data;

  return (
    <div className="space-y-6 animate-fade-in">
      <DemoBanner dataset={dataset} />

      {/* Export Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            type: "pages",
            title: "Page Behavior Report",
            desc: "Page views, unique visitors, average time on page, bounce rate, and exit rate.",
          },
          {
            type: "sources",
            title: "Traffic Sources Report",
            desc: "Organic, Direct, Social, Referral, and Paid acquisition metrics & conversion rates.",
          },
          {
            type: "funnel",
            title: "User Journey Funnel",
            desc: "Stage-by-stage user counts, conversion rates, and drop-off percentages.",
          },
          {
            type: "sessions",
            title: "Raw Session Log Export",
            desc: "Session-level records with visitor ID, device, country, duration, and conversion.",
          },
        ].map((rep) => (
          <div key={rep.type} className="card-surface-hover flex flex-col justify-between p-5">
            <div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-violet-400">
                <FileSpreadsheet className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                {rep.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {rep.desc}
              </p>
            </div>
            <button
              onClick={() => handleExport(rep.type)}
              className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:opacity-95"
            >
              <Download className="h-4 w-4" />
              Download CSV
            </button>
          </div>
        ))}
      </div>

      {/* Database Summary & Import Actions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="card-surface p-5">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Database className="h-4 w-4 text-blue-600" />
            SQLite Storage Summary
          </div>
          <dl className="mt-4 space-y-3 text-xs">
            <div className="flex justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
              <dt className="text-slate-500">Date Coverage</dt>
              <dd className="font-semibold text-slate-900 dark:text-white">
                {summary.min_date || "-"} → {summary.max_date || "-"}
              </dd>
            </div>
            <div className="flex justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
              <dt className="text-slate-500">Total Sessions</dt>
              <dd className="font-semibold text-slate-900 dark:text-white">
                {dataset.total_sessions_all_time.toLocaleString()}
              </dd>
            </div>
            <div className="flex justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
              <dt className="text-slate-500">Total Visitors</dt>
              <dd className="font-semibold text-slate-900 dark:text-white">
                {summary.total_visitors.toLocaleString()}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Total Page Views</dt>
              <dd className="font-semibold text-slate-900 dark:text-white">
                {summary.total_page_views.toLocaleString()}
              </dd>
            </div>
          </dl>

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              onClick={onOpenUpload}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-violet-700/60 dark:bg-violet-950/50 dark:text-violet-300"
            >
              <Upload className="h-3.5 w-3.5" />
              Upload CSV
            </button>
            <button
              onClick={handleResetDemo}
              disabled={resetting}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <RotateCcw className={`h-3.5 w-3.5 ${resetting ? "animate-spin" : ""}`} />
              {resetting ? "Restoring..." : "Restore Demo"}
            </button>
          </div>
        </div>

        {/* Upload History */}
        <div className="card-surface overflow-hidden lg:col-span-2">
          <div className="border-b border-slate-100 p-5 dark:border-slate-800">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              CSV Import History
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Audit log of CSV datasets uploaded into SQLite
            </p>
          </div>
          {uploads.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="No CSV files imported yet"
                description="Use the Import CSV button to append or replace analytics records from your own CSV file."
                action={
                  <button
                    onClick={onOpenUpload}
                    className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
                  >
                    Import First CSV
                  </button>
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-3">Filename</th>
                    <th className="px-5 py-3">Rows</th>
                    <th className="px-5 py-3">Mode</th>
                    <th className="px-5 py-3">Imported At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {uploads.map((u) => (
                    <tr key={u.id}>
                      <td className="px-5 py-3 font-medium text-slate-900 dark:text-white">
                        {u.filename}
                      </td>
                      <td className="px-5 py-3">{u.rows_imported.toLocaleString()}</td>
                      <td className="px-5 py-3">
                        <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold capitalize text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                          {u.mode}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-500">{u.uploaded_at}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
