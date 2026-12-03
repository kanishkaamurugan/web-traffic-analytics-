
const API_BASE = "https://web-traffic-analytics-xs2z.onrender.com/api";

function buildQuery(params = {}) {
  const sp = new URLSearchParams();

  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== "") {
      sp.set(key, String(val));
    }
  });

  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, options);
  const contentType = res.headers.get("content-type") || "";

  if (!res.ok) {
    let errorMessage = `Request failed (${res.status})`;

    if (contentType.includes("application/json")) {
      const errData = await res.json().catch(() => null);
      if (errData?.error) errorMessage = errData.error;
    }

    throw new Error(errorMessage);
  }

  if (contentType.includes("application/json")) {
    return res.json();
  }

  return res.text();
}

export const api = {
  getHealth: () => request("/health"),
  getDashboard: (filter) => request(`/dashboard${buildQuery(filter)}`),
  getTraffic: (filter) => request(`/traffic${buildQuery(filter)}`),
  getPages: (filter) => request(`/pages${buildQuery(filter)}`),
  getBehavior: (filter) => request(`/behavior${buildQuery(filter)}`),
  getSources: (filter) => request(`/sources${buildQuery(filter)}`),
  getUserJourney: (filter) => request(`/user-journey${buildQuery(filter)}`),
  getReportsHistory: () => request("/reports/history"),
  getSettings: () => request("/settings"),

  saveSettings: (payload) =>
    request("/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  resetDemo: () =>
    request("/reset-demo", {
      method: "POST",
    }),

  uploadCsv: (file, mode = "append") => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("mode", mode);

    return request("/upload-csv", {
      method: "POST",
      body: formData,
    });
  },

  getExportCsvUrl: (filter, type = "pages") =>
    `${API_BASE}/export-csv${buildQuery({ ...filter, type })}`,

  downloadCsv: async (filter, type = "pages") => {
    const url = `${API_BASE}/export-csv${buildQuery({ ...filter, type })}`;
    const res = await fetch(url);

    if (!res.ok) {
      throw new Error(`Export failed (${res.status})`);
    }

    const blob = await res.blob();
    const disposition = res.headers.get("content-disposition") || "";
    const match = disposition.match(/filename="?([^"]+)"?/i);
    const filename = match?.[1] || `analytics-${type}-report.csv`;

    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(blobUrl);
    return filename;
  },
};
