import math
import random
from datetime import date, datetime, timedelta

from .db import get_connection, init_db

TRAFFIC_SOURCES = [
    ("Organic Search", "Search", "Visitors arriving via Google, Bing, and other search engines"),
    ("Direct Traffic", "Direct", "Visitors entering URL directly or using bookmarks"),
    ("Social Media", "Social", "Visitors referred from LinkedIn, X/Twitter, YouTube, and Reddit"),
    ("Referral", "Referral", "Visitors clicking backlinks from partner blogs and directories"),
    ("Paid Advertising", "Paid", "Visitors from Google Ads, Meta Ads, and sponsored campaigns"),
]

SOURCE_WEIGHTS = [0.36, 0.24, 0.18, 0.12, 0.10]

PAGES = [
    ("/", "Home Page"),
    ("/products", "Products Catalog"),
    ("/products/analytics-pro", "Analytics Pro Details"),
    ("/products/heatmap-suite", "Heatmap Suite Details"),
    ("/pricing", "Pricing & Plans"),
    ("/features", "Platform Features"),
    ("/cart", "Shopping Cart"),
    ("/checkout", "Checkout"),
    ("/purchase/confirmation", "Order Confirmation"),
    ("/blog/web-analytics-guide", "Web Analytics Guide"),
    ("/docs/quickstart", "Developer Quickstart"),
    ("/about", "About Us"),
    ("/contact", "Contact Sales"),
]

LANDING_PAGES = [
    ("/", 0.42),
    ("/products", 0.18),
    ("/blog/web-analytics-guide", 0.14),
    ("/pricing", 0.11),
    ("/features", 0.08),
    ("/docs/quickstart", 0.05),
    ("/contact", 0.02),
]

FUNNEL_STAGES = [
    (1, "Home Page", "/"),
    (2, "Products Page", "/products"),
    (3, "Product Details", "/products/analytics-pro"),
    (4, "Add to Cart", "/cart"),
    (5, "Checkout", "/checkout"),
    (6, "Purchase", "/purchase/confirmation"),
]

LOCATIONS = [
    ("United States", "New York", 0.34),
    ("United Kingdom", "London", 0.15),
    ("Germany", "Berlin", 0.11),
    ("India", "Bengaluru", 0.11),
    ("Canada", "Toronto", 0.08),
    ("Australia", "Sydney", 0.06),
    ("France", "Paris", 0.05),
    ("Netherlands", "Amsterdam", 0.04),
    ("Japan", "Tokyo", 0.03),
    ("Brazil", "Sao Paulo", 0.03),
]

DEVICES = [
    ("Desktop", 0.54),
    ("Mobile", 0.38),
    ("Tablet", 0.08),
]

BROWSERS = ["Chrome", "Safari", "Firefox", "Edge"]
OS_BY_DEVICE = {
    "Desktop": ["Windows 11", "macOS", "Linux"],
    "Mobile": ["iOS", "Android"],
    "Tablet": ["iPadOS", "Android"],
}

DEFAULT_SETTINGS = {
    "site_name": "PulseMetric SaaS Demo",
    "site_url": "https://demo.pulsemetric.example",
    "timezone": "UTC",
    "currency": "USD",
    "demo_mode": "true",
    "bounce_threshold_seconds": "15",
}


def _weighted_choice(rng: random.Random, items_with_weights):
    items = [item[:-1] if len(item) > 2 else item[0] for item in items_with_weights]
    weights = [item[-1] for item in items_with_weights]
    return rng.choices(items, weights=weights, k=1)[0]


def seed_demo_data(force_reset: bool = False) -> dict:
    """Seed SQLite database with 180 days of realistic demo analytics data."""
    init_db()
    with get_connection() as conn:
        existing_sessions = conn.execute("SELECT COUNT(*) FROM sessions").fetchone()[0]
        if existing_sessions > 0 and not force_reset:
            return {"seeded": False, "sessions": existing_sessions}

        if force_reset:
            conn.executescript(
                """
                DELETE FROM user_events;
                DELETE FROM page_views;
                DELETE FROM sessions;
                DELETE FROM visitors;
                DELETE FROM traffic_sources;
                DELETE FROM upload_history;
                """
            )

        for name, category, desc in TRAFFIC_SOURCES:
            conn.execute(
                """
                INSERT OR IGNORE INTO traffic_sources (name, category, description)
                VALUES (?, ?, ?)
                """,
                (name, category, desc),
            )

        for key, value in DEFAULT_SETTINGS.items():
            conn.execute(
                "INSERT OR IGNORE INTO app_settings (key, value) VALUES (?, ?)",
                (key, value),
            )

        source_rows = conn.execute("SELECT id, name FROM traffic_sources").fetchall()
        source_id_by_name = {row["name"]: row["id"] for row in source_rows}
        source_names = [s[0] for s in TRAFFIC_SOURCES]

        rng = random.Random(42)
        today = date.today()
        total_days = 180
        start_day = today - timedelta(days=total_days - 1)

        visitor_pool_size = 2400
        visitors_to_insert = []
        visitor_meta = []

        for idx in range(visitor_pool_size):
            visitor_key = f"demo-vis-{idx + 1:05d}"
            loc = _weighted_choice(rng, LOCATIONS)
            country, city = loc[0], loc[1]
            device = _weighted_choice(rng, DEVICES)
            browser = rng.choices(BROWSERS, weights=[0.58, 0.22, 0.11, 0.09], k=1)[0]
            os_name = rng.choice(OS_BY_DEVICE[device])
            first_seen_offset = rng.randint(0, total_days - 1)
            first_seen_dt = datetime.combine(
                start_day + timedelta(days=first_seen_offset),
                datetime.min.time(),
            ) + timedelta(hours=rng.randint(0, 23), minutes=rng.randint(0, 59))
            visitors_to_insert.append(
                (
                    visitor_key,
                    first_seen_dt.strftime("%Y-%m-%d %H:%M:%S"),
                    country,
                    city,
                    device,
                    browser,
                    os_name,
                    1,
                )
            )
            visitor_meta.append((country, device, first_seen_offset))

        conn.executemany(
            """
            INSERT INTO visitors (
                visitor_key, first_seen, country, city, device_category, browser, os, is_demo
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            visitors_to_insert,
        )

        visitor_ids = [
            row["id"]
            for row in conn.execute("SELECT id FROM visitors ORDER BY id ASC").fetchall()
        ]

        page_title_map = dict(PAGES)
        sessions_data = []
        page_views_buffer = []
        user_events_buffer = []

        session_counter = 0
        # Pre-generate sessions across 180 days with realistic growth & weekly cadence
        for day_offset in range(total_days):
            current_day = start_day + timedelta(days=day_offset)
            day_str = current_day.strftime("%Y-%m-%d")
            weekday = current_day.weekday()

            # Growth trend: ~24 sessions/day 180 days ago -> ~44 sessions/day recently
            trend = 24 + (day_offset / total_days) * 20
            weekday_factor = 1.14 if weekday < 5 else 0.78
            wave = math.sin(day_offset * 0.45) * 3.0
            daily_sessions = max(16, round(trend * weekday_factor + wave + rng.randint(-3, 4)))

            # Ensure today has strong representative data regardless of weekday
            if current_day == today:
                daily_sessions = max(daily_sessions, 38)

            for _ in range(daily_sessions):
                session_counter += 1
                session_key = f"demo-sess-{session_counter:06d}"

                v_idx = rng.randint(0, visitor_pool_size - 1)
                visitor_id = visitor_ids[v_idx]
                country, device, _ = visitor_meta[v_idx]

                source_name = rng.choices(source_names, weights=SOURCE_WEIGHTS, k=1)[0]
                source_id = source_id_by_name[source_name]

                hour = rng.choices(
                    list(range(24)),
                    weights=[1, 1, 1, 1, 1, 2, 3, 5, 7, 9, 10, 10, 9, 9, 10, 10, 9, 8, 7, 6, 5, 4, 3, 2],
                    k=1,
                )[0]
                minute = rng.randint(0, 59)
                second = rng.randint(0, 59)
                started_dt = datetime.combine(current_day, datetime.min.time()) + timedelta(
                    hours=hour, minutes=minute, seconds=second
                )

                landing_page = _weighted_choice(rng, LANDING_PAGES)

                # Bounce probability varies by source & landing page
                base_bounce = 0.36
                if source_name == "Social Media":
                    base_bounce = 0.45
                elif source_name == "Direct Traffic":
                    base_bounce = 0.30
                elif source_name == "Organic Search":
                    base_bounce = 0.33
                if landing_page == "/blog/web-analytics-guide":
                    base_bounce += 0.12

                # Slightly improved engagement in the most recent 30 days
                if day_offset >= total_days - 30:
                    base_bounce -= 0.04

                is_bounce = 1 if rng.random() < base_bounce else 0

                # Build page path sequence & funnel progression
                viewed_pages = [landing_page]
                funnel_depth = 0
                converted = 0

                if not is_bounce:
                    # Determine whether this session enters the product purchase funnel
                    if landing_page in ("/", "/products", "/pricing", "/features"):
                        # Stage 1: Home Page (all non-bounced or home-entry sessions)
                        funnel_depth = 1
                        if rng.random() < (0.72 if day_offset >= total_days - 30 else 0.68):
                            funnel_depth = 2
                            if "/products" not in viewed_pages:
                                viewed_pages.append("/products")
                            if rng.random() < 0.69:
                                funnel_depth = 3
                                detail_page = rng.choice(["/products/analytics-pro", "/products/heatmap-suite"])
                                viewed_pages.append(detail_page)
                                # Highest drop-off stage: Product Details -> Add to Cart (~48% drop-off)
                                if rng.random() < 0.52:
                                    funnel_depth = 4
                                    viewed_pages.append("/cart")
                                    # Second notable drop-off: Add to Cart -> Checkout (~44% drop-off)
                                    if rng.random() < 0.56:
                                        funnel_depth = 5
                                        viewed_pages.append("/checkout")
                                        if rng.random() < 0.62:
                                            funnel_depth = 6
                                            converted = 1
                                            viewed_pages.append("/purchase/confirmation")
                    else:
                        # Content / docs / contact visitors browse 2-4 pages
                        extra_count = rng.randint(1, 3)
                        candidates = ["/features", "/pricing", "/products", "/about", "/contact", "/docs/quickstart"]
                        for _extra in range(extra_count):
                            nxt = rng.choice(candidates)
                            if nxt != viewed_pages[-1]:
                                viewed_pages.append(nxt)
                        if rng.random() < 0.35:
                            funnel_depth = 1
                            if "/products" in viewed_pages:
                                funnel_depth = 2

                # Compute page durations and total session duration
                pv_records = []
                elapsed = 0
                for p_idx, path in enumerate(viewed_pages):
                    if is_bounce:
                        dwell = rng.randint(6, 22)
                    elif path == "/blog/web-analytics-guide":
                        dwell = rng.randint(95, 240)
                    elif path == "/docs/quickstart":
                        dwell = rng.randint(80, 210)
                    elif path == "/checkout":
                        dwell = rng.randint(55, 160)
                    elif path in ("/products/analytics-pro", "/products/heatmap-suite"):
                        dwell = rng.randint(65, 185)
                    elif path == "/pricing":
                        dwell = rng.randint(45, 130)
                    else:
                        dwell = rng.randint(25, 95)

                    pv_dt = started_dt + timedelta(seconds=elapsed)
                    elapsed += dwell
                    pv_records.append(
                        (
                            session_key,
                            visitor_id,
                            path,
                            page_title_map.get(path, "Page"),
                            pv_dt.strftime("%Y-%m-%d %H:%M:%S"),
                            day_str,
                            dwell,
                            1 if p_idx == 0 else 0,
                            1 if p_idx == len(viewed_pages) - 1 else 0,
                            1,
                        )
                    )

                exit_page = viewed_pages[-1]
                sessions_data.append(
                    (
                        session_key,
                        visitor_id,
                        source_id,
                        started_dt.strftime("%Y-%m-%d %H:%M:%S"),
                        day_str,
                        elapsed,
                        is_bounce,
                        converted,
                        landing_page,
                        exit_page,
                        device,
                        country,
                        1,
                    )
                )
                page_views_buffer.extend(pv_records)

                # Create funnel user_events for this session
                for step_num in range(1, funnel_depth + 1):
                    stage_num, stage_name, stage_path = FUNNEL_STAGES[step_num - 1]
                    ev_dt = started_dt + timedelta(seconds=(step_num - 1) * 28 + rng.randint(2, 15))
                    user_events_buffer.append(
                        (
                            session_key,
                            visitor_id,
                            stage_name,
                            stage_num,
                            stage_path,
                            ev_dt.strftime("%Y-%m-%d %H:%M:%S"),
                            day_str,
                            1,
                        )
                    )

        conn.executemany(
            """
            INSERT INTO sessions (
                session_key, visitor_id, source_id, started_at, session_date,
                duration_seconds, is_bounce, converted, landing_page, exit_page,
                device_category, country, is_demo
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            sessions_data,
        )

        # Map session_key -> id for page_views and user_events foreign keys
        session_id_map = {
            row["session_key"]: row["id"]
            for row in conn.execute("SELECT id, session_key FROM sessions").fetchall()
        }

        pv_rows = [
            (
                session_id_map[rec[0]],
                rec[1],
                rec[2],
                rec[3],
                rec[4],
                rec[5],
                rec[6],
                rec[7],
                rec[8],
                rec[9],
            )
            for rec in page_views_buffer
        ]
        conn.executemany(
            """
            INSERT INTO page_views (
                session_id, visitor_id, page_path, page_title, viewed_at,
                view_date, time_on_page_seconds, is_landing, is_exit, is_demo
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            pv_rows,
        )

        ev_rows = [
            (
                session_id_map[rec[0]],
                rec[1],
                rec[2],
                rec[3],
                rec[4],
                rec[5],
                rec[6],
                rec[7],
            )
            for rec in user_events_buffer
        ]
        conn.executemany(
            """
            INSERT INTO user_events (
                session_id, visitor_id, event_name, funnel_step,
                page_path, occurred_at, event_date, is_demo
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            ev_rows,
        )

        conn.execute(
            "INSERT OR REPLACE INTO app_settings (key, value) VALUES ('demo_mode', 'true')"
        )
        conn.commit()

        return {
            "seeded": True,
            "visitors": len(visitors_to_insert),
            "sessions": len(sessions_data),
            "page_views": len(pv_rows),
            "user_events": len(ev_rows),
        }


def ensure_seeded() -> dict:
    """Seed demo data if the database is empty."""
    return seed_demo_data(force_reset=False)
