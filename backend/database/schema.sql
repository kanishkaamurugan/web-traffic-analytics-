-- Web Traffic Analytics SQLite Schema

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS visitors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    visitor_key TEXT UNIQUE NOT NULL,
    first_seen TEXT NOT NULL,
    country TEXT NOT NULL,
    city TEXT NOT NULL,
    device_category TEXT NOT NULL,
    browser TEXT NOT NULL,
    os TEXT NOT NULL,
    is_demo INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS traffic_sources (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    category TEXT NOT NULL,
    description TEXT
);

CREATE TABLE IF NOT EXISTS sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_key TEXT UNIQUE NOT NULL,
    visitor_id INTEGER NOT NULL,
    source_id INTEGER NOT NULL,
    started_at TEXT NOT NULL,
    session_date TEXT NOT NULL,
    duration_seconds INTEGER NOT NULL,
    is_bounce INTEGER NOT NULL DEFAULT 0,
    converted INTEGER NOT NULL DEFAULT 0,
    landing_page TEXT NOT NULL,
    exit_page TEXT NOT NULL,
    device_category TEXT NOT NULL,
    country TEXT NOT NULL,
    is_demo INTEGER NOT NULL DEFAULT 1,
    FOREIGN KEY (visitor_id) REFERENCES visitors (id) ON DELETE CASCADE,
    FOREIGN KEY (source_id) REFERENCES traffic_sources (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS page_views (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL,
    visitor_id INTEGER NOT NULL,
    page_path TEXT NOT NULL,
    page_title TEXT NOT NULL,
    viewed_at TEXT NOT NULL,
    view_date TEXT NOT NULL,
    time_on_page_seconds INTEGER NOT NULL,
    is_landing INTEGER NOT NULL DEFAULT 0,
    is_exit INTEGER NOT NULL DEFAULT 0,
    is_demo INTEGER NOT NULL DEFAULT 1,
    FOREIGN KEY (session_id) REFERENCES sessions (id) ON DELETE CASCADE,
    FOREIGN KEY (visitor_id) REFERENCES visitors (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS user_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL,
    visitor_id INTEGER NOT NULL,
    event_name TEXT NOT NULL,
    funnel_step INTEGER NOT NULL,
    page_path TEXT NOT NULL,
    occurred_at TEXT NOT NULL,
    event_date TEXT NOT NULL,
    is_demo INTEGER NOT NULL DEFAULT 1,
    FOREIGN KEY (session_id) REFERENCES sessions (id) ON DELETE CASCADE,
    FOREIGN KEY (visitor_id) REFERENCES visitors (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS upload_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    filename TEXT NOT NULL,
    rows_imported INTEGER NOT NULL,
    uploaded_at TEXT NOT NULL,
    mode TEXT NOT NULL DEFAULT 'append'
);

CREATE TABLE IF NOT EXISTS app_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_date ON sessions (session_date);
CREATE INDEX IF NOT EXISTS idx_sessions_source ON sessions (source_id);
CREATE INDEX IF NOT EXISTS idx_sessions_visitor ON sessions (visitor_id);
CREATE INDEX IF NOT EXISTS idx_page_views_date ON page_views (view_date);
CREATE INDEX IF NOT EXISTS idx_page_views_path ON page_views (page_path);
CREATE INDEX IF NOT EXISTS idx_page_views_session ON page_views (session_id);
CREATE INDEX IF NOT EXISTS idx_user_events_date ON user_events (event_date);
CREATE INDEX IF NOT EXISTS idx_user_events_step ON user_events (funnel_step);
CREATE INDEX IF NOT EXISTS idx_user_events_session ON user_events (session_id);
