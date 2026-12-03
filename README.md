# PulseMetric — Web Traffic Analytics System

A full-stack SaaS web analytics platform built with **React (Vite + Tailwind CSS + Recharts + Lucide React)**, **Python Flask REST API**, and **SQLite**. It helps website owners analyze visitor behavior, traffic trends, acquisition channels, landing page performance, and user journey conversion drop-offs.

## 🌐 Live Demo

🚀 **Live Website:** [PulseMetric – Web Traffic Analytics](https://webtrafficanalytics.netlify.app/)

Explore the live Web Traffic Analytics application here.

---

## 📌 Demo Dataset Notice

Out of the box, the application seeds 180 days of realistic sample analytics data into a local SQLite database (`backend/database/analytics.db`) and clearly labels it as demo data.

You can also import your own CSV traffic logs via the **Import CSV** feature or restore the demo dataset at any time.

---

## ✨ Features

- **Executive Dashboard:** 6 KPI cards (Total Page Views, Unique Visitors, Total Sessions, Avg. Session Duration, Bounce Rate, Conversion Rate) with previous-period comparison and percentage deltas.
- **Interactive Date Filters:** Today, Last 7 Days, Last 30 Days, Last 90 Days, and Custom Date Range.
- **Traffic Analytics:** Interactive Recharts visualizations for Visitors Over Time, Page Views Over Time, Sessions Over Time, Traffic Sources, Device Categories, and Visitor Locations.
- **User Behavior Analysis:** Searchable and sortable page-level metrics, including page views, unique visitors, average time on page, bounce rate, and exit rate.
- **User Journey & Conversion Funnel:** 6-stage visual funnel (Home Page → Products Page → Product Details → Add to Cart → Checkout → Purchase).
- **Traffic Sources Analysis:** Breakdown across Organic Search, Direct Traffic, Social Media, Referral, and Paid Advertising.
- **CSV Import & Export:** Upload custom CSV datasets (append or replace mode), download a CSV template, and export filtered reports.
- **Modern SaaS UI:** Light & Dark mode, responsive desktop/mobile sidebar, loading skeletons, error recovery states, and empty states.

---

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| React + Vite | Frontend |
| Tailwind CSS | Styling |
| Recharts | Data visualization |
| Lucide React | Icons |
| Python Flask | Backend REST API |
| SQLite | Database |
| Netlify | Frontend deployment |
| Render | Backend deployment |
| GitHub | Source code management |

---

## 📁 Folder Structure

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
│       └── seed.py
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
        ├── components/
        ├── context/
        └── pages/
```

---

## 🔗 REST API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Health check and database summary |
| GET | `/api/dashboard` | Dashboard KPIs and summaries |
| GET | `/api/traffic` | Traffic analytics |
| GET | `/api/pages` | Page-level metrics |
| GET | `/api/behavior` | User behavior analytics |
| GET | `/api/sources` | Traffic source metrics |
| GET | `/api/user-journey` | Conversion funnel analytics |
| POST | `/api/upload-csv` | Upload CSV dataset |
| GET | `/api/export-csv` | Export filtered CSV reports |
| GET | `/api/reports/history` | Upload history |
| POST | `/api/reset-demo` | Restore demo dataset |
| GET/POST | `/api/settings` | Read or update settings |

---

## 🚀 Installation & Setup

### Prerequisites

- Python 3.10+
- Node.js 18+
- npm
- Git

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd web-traffic-analytics
```

Replace `YOUR_GITHUB_REPOSITORY_URL` with your actual GitHub repository URL.

### 2. Backend Setup (Flask + SQLite)

```bash
cd backend
python -m venv .venv
```

**Windows PowerShell:**

```bash
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe app.py
```

**macOS / Linux:**

```bash
source .venv/bin/activate
pip install -r requirements.txt
python app.py
```

The backend runs on:

```text
http://127.0.0.1:5000
```

### 3. Frontend Setup (React + Vite + Tailwind)

Open a new terminal:

```bash
cd frontend
npm install
npm run dev
```

The frontend runs on:

```text
http://127.0.0.1:5173/
```

### 4. Type Checking (Optional)

From the backend directory:

```bash
python -m pyrefly check
```

---

## ☁️ Deployment

### Frontend — Netlify

The frontend is deployed using Netlify.

### Backend — Render

The Python Flask backend is deployed using Render with Gunicorn.

### API Connection

The frontend communicates with the deployed backend through the API client configuration.

---

## 👩‍💻 Project

**Project Name:** PulseMetric — Web Traffic Analytics System

**Technologies:** React, Tail