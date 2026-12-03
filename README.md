# PulseMetric — Web Traffic Analytics System

A full-stack SaaS web analytics platform built with **React (Vite + Tailwind CSS + Recharts + Lucide React)**, **Python Flask REST API**, and **SQLite**. It helps website owners analyze visitor behavior, traffic trends, acquisition channels, landing page performance, and user journey conversion drop-offs.

> **Demo Dataset Notice:** Out of the box, the application seeds 180 days of realistic sample analytics data into a local SQLite database (`backend/database/analytics.db`) and clearly labels it as demo data. You can also import your own CSV traffic logs via the **Import CSV** feature or restore the demo dataset at any time.

---

## Features

- **Executive Dashboard:** 6 KPI cards (Total Page Views, Unique Visitors, Total Sessions, Avg. Session Duration, Bounce Rate, Conversion Rate) with previous-period comparison and percentage deltas.
- **Interactive Date Filters:** Today, Last 7 Days, Last 30 Days, Last 90 Days, and Custom Date Range — updating every metric, chart, and table across all pages.
- **Traffic Analytics:** Interactive Recharts visualizations for Visitors Over Time, Page Views Over Time, Sessions Over Time, Traffic Sources, Device Categories, and Visitor Locations.
- **User Behavior Analysis:** Searchable and sortable page-level metrics (page views, unique visitors, avg time on page, bounce rate, exit rate, top landing pages).
- **User Journey & Conversion Funnel:** 6-stage visual funnel (`Home Page → Products Page → Product Details → Add to Cart → Checkout → Purchase`) with user counts, conversion %, drop-off %, and automated highlighting of the highest drop-off bottleneck.
- **Traffic Sources Analysis:** Breakdown across Organic Search, Direct Traffic, Social Media, Referral, and Paid Advertising with interactive pie, bar, and stacked area charts.
- **CSV Import & Export:** Upload custom CSV datasets (append or replace mode), download a CSV template, and export filtered Page Behavior, Traffic Sources, or Session Log CSV reports.
- **Modern SaaS UI:** Light & Dark mode toggle, responsive desktop/mobile sidebar, loading skeletons, error recovery states, and empty states.

---

## Folder Structure

```text
web-traffic-analytics/
├── README.md
├── sample-data/
│   └── sample_traffic_data.csv
├── backend/
│   ├── app.py
│   ├── requirements.txt
│   ├── api/
│   │   ├── __init__.py
│   │   └── routes.py
│   └── database/
│       ├── __init__.py
│       ├── db.py
│       ├── schema.sql
│       ├── seed.py
│       └── analytics.db        # Auto-created and seeded on first run
└── frontend/
    ├── index.html
    ├── package.json
    ├── postcss.config.js
    ├── tailwind.config.js
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── index.css
        ├── main.jsx
        ├── api/
        │   ├── client.js
        │   └── useApiData.js
        ├── assets/
        │   └── logo.svg
        ├── components/
        │   ├── ChartTooltip.jsx
        │   ├── CsvUploadModal.jsx
        │   ├── MetricCard.jsx
        │   ├── Sidebar.jsx
        │   ├── StateViews.jsx
        │   └── TopBar.jsx
        ├── context/
        │   ├── FilterContext.jsx
        │   └── ThemeContext.jsx
        └── pages/
            ├── DashboardPage.jsx
            ├── LandingPagesPage.jsx
            ├── ReportsPage.jsx
            ├── SettingsPage.jsx
            ├── TrafficAnalyticsPage.jsx
            ├── TrafficSourcesPage.jsx
            ├── UserBehaviorPage.jsx
            └── UserJourneyPage.jsx
```

---

## REST API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health check and SQLite dataset summary |
| `GET` | `/api/dashboard` | 6 KPI cards with period comparison, trend series, top sources, funnel summary |
| `GET` | `/api/traffic` | Time-series charts, devices, locations, and channels |
| `GET` | `/api/pages` | Page-level metrics and landing page metrics |
| `GET` | `/api/behavior` | User behavior summary, most visited, landing, and sortable page table |
| `GET` | `/api/sources` | Traffic source metrics and daily channel breakdown |
| `GET` | `/api/user-journey` | 6-stage conversion funnel, drop-offs, and highest drop-off insight |
| `POST` | `/api/upload-csv` | Upload CSV file (`file`, `mode=append\|replace`) into SQLite |
| `GET` | `/api/export-csv` | Export filtered CSV (`type=pages\|sources\|funnel\|sessions`) |
| `GET` | `/api/reports/history` | Upload history and SQLite storage summary |
| `POST` | `/api/reset-demo` | Restore the seeded 180-day demo dataset |
| `GET`/`POST` | `/api/settings` | Read or update property settings |

---

## Installation & Setup

### Prerequisites
- **Python 3.10+**
- **Node.js 18+** & **npm**

### 1. Backend Setup (Flask + SQLite)

```bash
cd web-traffic-analytics/backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
# macOS / Linux:
# source .venv/bin/activate && pip install -r requirements.txt
```

Start the Flask API server (auto-initializes and seeds `database/analytics.db` on first run):

```bash
# Windows PowerShell:
.\.venv\Scripts\python.exe app.py
# macOS / Linux:
# python app.py
```

The backend runs on `http://127.0.0.1:5000`.

### 2. Frontend Setup (React + Vite + Tailwind)

Open a new terminal:

```bash
cd web-traffic-analytics/frontend
npm install
npm run dev
```

The frontend runs on `http://127.0.0.1:5173/` (or `5174` if `5173` is already in use) and proxies `/api/*` requests to `http://127.0.0.1:5000`.

### 3. Type Checking (Optional Dev Check)

```bash
# Windows PowerShell (from web-traffic-analytics/backend):
.\.venv\Scripts\python.exe -m pyrefly check
```
