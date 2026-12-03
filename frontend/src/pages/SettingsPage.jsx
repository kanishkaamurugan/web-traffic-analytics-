import { useEffect, useState } from "react";
import { Check, Info, Moon, RotateCcw, Save, Sun } from "lucide-react";
import { api } from "../api/client";
import { useApiData } from "../api/useApiData";
import { ErrorState, LoadingSkeleton } from "../components/StateViews";
import { useFilters } from "../context/FilterContext";
import { useTheme } from "../context/ThemeContext";

export default function SettingsPage({ notify }) {
  const { isDark, setTheme } = useTheme();
  const { triggerRefresh } = useFilters();
  const { data, loading, error, reload } = useApiData(api.getSettings);

  const [form, setForm] = useState({
    site_name: "PulseMetric SaaS Demo",
    site_url: "https://demo.pulsemetric.example",
    timezone: "UTC",
    currency: "USD",
    bounce_threshold_seconds: "15",
  });
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    if (data?.settings) {
      setForm((prev) => ({ ...prev, ...data.settings }));
    }
  }, [data]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.saveSettings(form);
      notify?.(res.message || "Settings saved to SQLite!", "success");
    } catch (err) {
      notify?.(err.message || "Failed to save settings", "error");
    } finally {
      setSaving(false);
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

  if (loading && !data) return <LoadingSkeleton cards={2} charts={1} />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Property Settings Form */}
        <form onSubmit={handleSave} className="card-surface p-6 lg:col-span-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Analytics Property Configuration
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Preferences are persisted in the SQLite `app_settings` table.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Property Name
              </label>
              <input
                type="text"
                value={form.site_name}
                onChange={(e) => setForm({ ...form, site_name: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Website URL
              </label>
              <input
                type="url"
                value={form.site_url}
                onChange={(e) => setForm({ ...form, site_url: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Reporting Timezone
              </label>
              <select
                value={form.timezone}
                onChange={(e) => setForm({ ...form, timezone: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="UTC">UTC (Coordinated Universal Time)</option>
                <option value="America/New_York">America/New_York (EST/EDT)</option>
                <option value="Europe/London">Europe/London (GMT/BST)</option>
                <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Bounce Threshold (Seconds)
              </label>
              <input
                type="number"
                min="5"
                max="120"
                value={form.bounce_threshold_seconds}
                onChange={(e) => setForm({ ...form, bounce_threshold_seconds: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <div className="mt-6 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save Configuration"}
            </button>
          </div>
        </form>

        {/* Appearance & Dataset Controls */}
        <div className="space-y-6">
          <div className="card-surface p-6">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Theme Appearance
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Switch between Light Mode and Dark Mode
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setTheme("light")}
                className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-xs font-semibold transition ${
                  !isDark
                    ? "border-blue-600 bg-blue-50 text-blue-700"
                    : "border-slate-700 text-slate-300 hover:bg-slate-800"
                }`}
              >
                <Sun className="h-4 w-4" /> Light
                {!isDark && <Check className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => setTheme("dark")}
                className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-xs font-semibold transition ${
                  isDark
                    ? "border-violet-500 bg-violet-950/50 text-violet-300"
                    : "border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                <Moon className="h-4 w-4" /> Dark
                {isDark && <Check className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>

          <div className="card-surface p-6">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Demo Dataset Management
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Reset SQLite back to the 180-day realistic sample analytics dataset at any time.
            </p>
            <button
              type="button"
              onClick={handleResetDemo}
              disabled={resetting}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <RotateCcw className={`h-4 w-4 ${resetting ? "animate-spin" : ""}`} />
              {resetting ? "Restoring Demo Data..." : "Restore Demo Dataset"}
            </button>
          </div>
        </div>
      </div>

      {/* Transparent Tracking Notice */}
      <div className="card-surface border-blue-200/80 bg-blue-50/40 p-5 dark:border-indigo-500/30 dark:bg-indigo-950/20">
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-blue-600 dark:text-violet-400" />
          <div className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
            <p className="font-bold text-slate-900 dark:text-white">
              Data Collection & Demo Transparency Notice
            </p>
            <p className="mt-1">
              This application currently analyzes <strong>seeded demo data</strong> and{" "}
              <strong>CSV-imported traffic datasets</strong> stored in your local SQLite database (
              <code>backend/database/analytics.db</code>). It does not run a live external website
              tracking beacon. To collect real visitor traffic in production, integrate a client-side
              event collector posting page views and session events to a dedicated ingestion endpoint.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
