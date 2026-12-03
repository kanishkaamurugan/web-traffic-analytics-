import { useCallback, useEffect, useState } from "react";
import { api } from "./api/client";
import CsvUploadModal from "./components/CsvUploadModal";
import Sidebar from "./components/Sidebar";
import Toast from "./components/Toast";
import TopBar from "./components/TopBar";
import { FilterProvider, useFilters } from "./context/FilterContext";
import { ThemeProvider } from "./context/ThemeContext";
import DashboardPage from "./pages/DashboardPage";
import LandingPagesPage from "./pages/LandingPagesPage";
import ReportsPage from "./pages/ReportsPage";
import SettingsPage from "./pages/SettingsPage";
import TrafficAnalyticsPage from "./pages/TrafficAnalyticsPage";
import TrafficSourcesPage from "./pages/TrafficSourcesPage";
import UserBehaviorPage from "./pages/UserBehaviorPage";
import UserJourneyPage from "./pages/UserJourneyPage";

const PAGE_META = {
  dashboard: {
    title: "Executive Overview",
    subtitle: "Core website traffic, engagement, and conversion KPIs",
  },
  traffic: {
    title: "Traffic Analytics",
    subtitle: "Time-series visitor trends, devices, and geographic reach",
  },
  behavior: {
    title: "User Behavior",
    subtitle: "Page engagement, time on page, bounce rate, and exit diagnostics",
  },
  journey: {
    title: "User Journey & Funnel",
    subtitle: "Step-by-step conversion funnel and drop-off bottleneck analysis",
  },
  landing: {
    title: "Landing Pages",
    subtitle: "Entry page performance, bounce rates, and conversion attribution",
  },
  sources: {
    title: "Traffic Sources",
    subtitle: "Acquisition performance across Organic, Direct, Social, Referral & Paid",
  },
  reports: {
    title: "Reports & Data Import",
    subtitle: "Export filtered CSV reports and manage imported SQLite datasets",
  },
  settings: {
    title: "Settings",
    subtitle: "Property configuration, theme preferences, and dataset controls",
  },
};

function AppShell() {
  const [activePage, setActivePage] = useState("dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [datasetInfo, setDatasetInfo] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [toast, setToast] = useState(null);
  const { getQueryParams, refreshTick, triggerRefresh } = useFilters();

  const notify = useCallback((message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((cur) => (cur?.message === message ? null : cur));
    }, 4000);
  }, []);

  useEffect(() => {
    let active = true;
    setIsRefreshing(true);
    api
      .getHealth()
      .then((res) => {
        if (active) setDatasetInfo(res);
      })
      .catch(() => {})
      .finally(() => {
        if (active) {
          setTimeout(() => setIsRefreshing(false), 300);
        }
      });
    return () => {
      active = false;
    };
  }, [refreshTick]);

  const handleExportCsv = async () => {
    const exportType =
      activePage === "sources"
        ? "sources"
        : activePage === "traffic"
        ? "sessions"
        : activePage === "journey"
        ? "funnel"
        : "pages";
    try {
      const filename = await api.downloadCsv(getQueryParams(), exportType);
      notify(`Exported ${filename}`, "success");
    } catch (err) {
      notify(err.message || "Failed to export CSV report", "error");
    }
  };

  const handleSearchSubmit = () => {
    if (activePage !== "behavior" && activePage !== "landing") {
      setActivePage("behavior");
    }
  };

  const meta = PAGE_META[activePage] || PAGE_META.dashboard;

  const renderPage = () => {
    switch (activePage) {
      case "dashboard":
        return <DashboardPage onNavigate={setActivePage} onDatasetUpdate={setDatasetInfo} />;
      case "traffic":
        return <TrafficAnalyticsPage />;
      case "behavior":
        return <UserBehaviorPage />;
      case "journey":
        return <UserJourneyPage />;
      case "landing":
        return <LandingPagesPage />;
      case "sources":
        return <TrafficSourcesPage />;
      case "reports":
        return <ReportsPage onOpenUpload={() => setUploadOpen(true)} notify={notify} />;
      case "settings":
        return <SettingsPage notify={notify} />;
      default:
        return <DashboardPage onNavigate={setActivePage} onDatasetUpdate={setDatasetInfo} />;
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        dataset={datasetInfo}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          title={meta.title}
          subtitle={meta.subtitle}
          onOpenMobile={() => setMobileOpen(true)}
          onOpenUpload={() => setUploadOpen(true)}
          onExportCsv={handleExportCsv}
          isRefreshing={isRefreshing}
          onSearchSubmit={handleSearchSubmit}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {renderPage()}
        </main>
      </div>

      <CsvUploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onUploaded={triggerRefresh}
        notify={notify}
      />
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <FilterProvider>
        <AppShell />
      </FilterProvider>
    </ThemeProvider>
  );
}
