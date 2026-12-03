import { useState } from "react";
import { CheckCircle2, FileUp, X } from "lucide-react";
import { api } from "../api/client";

const SAMPLE_CSV_CONTENT = `date,visitor_id,session_id,source,landing_page,page_path,page_title,time_on_page_seconds,device_category,country,city,is_bounce,converted,funnel_stage
${new Date().toISOString().slice(0, 10)},csv-vis-101,csv-sess-101,Organic Search,/,/,Home Page,45,Desktop,United States,Seattle,0,1,Purchase
${new Date().toISOString().slice(0, 10)},csv-vis-101,csv-sess-101,Organic Search,/,/products,Products Catalog,65,Desktop,United States,Seattle,0,1,Purchase
${new Date().toISOString().slice(0, 10)},csv-vis-101,csv-sess-101,Organic Search,/,/products/analytics-pro,Analytics Pro Details,115,Desktop,United States,Seattle,0,1,Purchase
${new Date().toISOString().slice(0, 10)},csv-vis-101,csv-sess-101,Organic Search,/,/cart,Shopping Cart,38,Desktop,United States,Seattle,0,1,Purchase
${new Date().toISOString().slice(0, 10)},csv-vis-101,csv-sess-101,Organic Search,/,/checkout,Checkout,75,Desktop,United States,Seattle,0,1,Purchase
${new Date().toISOString().slice(0, 10)},csv-vis-101,csv-sess-101,Organic Search,/,/purchase/confirmation,Order Confirmation,30,Desktop,United States,Seattle,0,1,Purchase
${new Date().toISOString().slice(0, 10)},csv-vis-102,csv-sess-102,Paid Advertising,/products,/products,Products Catalog,50,Mobile,United Kingdom,London,0,0,Add to Cart
`;

export default function CsvUploadModal({ open, onClose, onUploaded, notify }) {
  const [file, setFile] = useState(null);
  const [mode, setMode] = useState("append");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  const handleDownloadTemplate = () => {
    const blob = new Blob([SAMPLE_CSV_CONTENT], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sample_traffic_template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setError("Please select a CSV file to upload.");
      return;
    }
    setUploading(true);
    setError("");
    try {
      const res = await api.uploadCsv(file, mode);
      notify?.(res.message || "CSV imported successfully!", "success");
      setFile(null);
      onUploaded?.();
      onClose();
    } catch (err) {
      setError(err.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="card-surface w-full max-w-lg p-6 shadow-2xl animate-fade-in">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Import Traffic CSV Data
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Upload visitor sessions and page view records into SQLite
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center transition hover:border-blue-500 hover:bg-blue-50/40 dark:border-slate-700 dark:bg-slate-800/50 dark:hover:border-violet-500">
            <FileUp className="h-8 w-8 text-blue-600 dark:text-violet-400" />
            <span className="mt-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
              {file ? file.name : "Choose a CSV file"}
            </span>
            <span className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Required columns: date, page_path (optional: source, visitor_id, session_id, device_category, country, funnel_stage)
            </span>
            <input
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                setFile(e.target.files?.[0] || null);
                setError("");
              }}
            />
          </label>

          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 dark:bg-slate-800/60">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Import Mode
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setMode("append")}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                  mode === "append"
                    ? "bg-blue-600 text-white"
                    : "bg-white text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                }`}
              >
                Append to Existing
              </button>
              <button
                type="button"
                onClick={() => setMode("replace")}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                  mode === "replace"
                    ? "bg-violet-600 text-white"
                    : "bg-white text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                }`}
              >
                Replace Dataset
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="text-xs font-semibold text-blue-600 hover:underline dark:text-violet-400"
            >
              Download Sample CSV Template
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={uploading}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2 text-xs font-semibold text-white shadow-sm disabled:opacity-60"
              >
                <CheckCircle2 className="h-4 w-4" />
                {uploading ? "Importing..." : "Upload & Import"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
