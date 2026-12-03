import {
  Activity,
  BarChart3,
  Compass,
  FileSpreadsheet,
  GitBranch,
  Globe,
  LayoutDashboard,
  Settings,
  X,
} from "lucide-react";
import logoUrl from "../assets/logo.svg";

export const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "traffic", label: "Traffic Analytics", icon: Activity },
  { id: "behavior", label: "User Behavior", icon: BarChart3 },
  { id: "journey", label: "User Journey", icon: GitBranch },
  { id: "landing", label: "Landing Pages", icon: Compass },
  { id: "sources", label: "Traffic Sources", icon: Globe },
  { id: "reports", label: "Reports", icon: FileSpreadsheet },
  { id: "settings", label: "Settings", icon: Settings },
];

export default function Sidebar({ activePage, onNavigate, mobileOpen, onCloseMobile, dataset }) {
  const navContent = (
    <div className="flex h-full flex-col justify-between bg-white px-4 py-5 dark:bg-slate-900">
      <div>
        {/* Brand */}
        <div className="mb-7 flex items-center justify-between px-2">
          <div className="flex items-center gap-3">
            <img src={logoUrl} alt="PulseMetric Logo" className="h-9 w-9 rounded-xl shadow-sm" />
            <div>
              <span className="block text-base font-bold tracking-tight text-slate-900 dark:text-white">
                PulseMetric
              </span>
              <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Web Traffic Analytics
              </span>
            </div>
          </div>
          {mobileOpen && (
            <button
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <div className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Analytics Suite
        </div>
        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onNavigate(item.id);
                  onCloseMobile?.();
                }}
                className={`group flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? "bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-md shadow-blue-500/20"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white"
                }`}
              >
                <Icon
                  className={`h-4 w-4 transition-transform duration-150 ${
                    isActive
                      ? "text-white"
                      : "text-slate-400 group-hover:scale-105 group-hover:text-blue-600 dark:text-slate-400 dark:group-hover:text-violet-400"
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Dataset Status Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
            Data Source
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
              !dataset
                ? "bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                : dataset.is_demo_data
                ? "bg-blue-100 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300"
                : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300"
            }`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
            {!dataset ? "Connecting..." : dataset.is_demo_data ? "Demo + SQLite" : "CSV Imported"}
          </span>
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
          {dataset?.total_sessions_all_time
            ? `${dataset.total_sessions_all_time.toLocaleString()} sessions stored locally in SQLite.`
            : "Connected to local Flask + SQLite engine."}
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200/80 dark:border-slate-800 lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{navContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full w-72 max-w-[85vw] border-r border-slate-200 shadow-2xl dark:border-slate-800">
            {navContent}
          </div>
        </div>
      )}
    </>
  );
}
