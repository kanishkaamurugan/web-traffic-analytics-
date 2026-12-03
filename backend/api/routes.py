import csv
import io
import uuid
from datetime import date, datetime, timedelta
from typing import TypedDict

from flask import Blueprint, Response, jsonify, request

from database import get_connection, seed_demo_data


class FunnelStage(TypedDict):
    step: int
    name: str
    page_path: str
    users: int
    overall_conversion_rate: float
    step_conversion_rate: float
    drop_off_count: int
    drop_off_percentage: float
    is_highest_dropoff: bool


class HighestDropoffInfo(TypedDict):
    from_stage: str
    to_stage: str
    step: int
    drop_off_count: int
    drop_off_percentage: float

api_bp = Blueprint("api", __name__, url_prefix="/api")

FUNNEL_STAGES = [
    (1, "Home Page", "/"),
    (2, "Products Page", "/products"),
    (3, "Product Details", "/products/analytics-pro"),
    (4, "Add to Cart", "/cart"),
    (5, "Checkout", "/checkout"),
    (6, "Purchase", "/purchase/confirmation"),
]

FUNNEL_STAGE_LOOKUP = {name.lower(): (step, name, path) for step, name, path in FUNNEL_STAGES}


def _parse_date_range(args) -> dict:
    """Resolve query range (today, 7d, 30d, 90d, custom) and previous comparison period."""
    range_key = (args.get("range") or "30d").lower()
    today = date.today()

    if range_key == "today":
        start_d = today
        end_d = today
        label = "Today"
        prev_label = "Yesterday"
    elif range_key == "7d":
        end_d = today
        start_d = today - timedelta(days=6)
        label = "Last 7 Days"
        prev_label = "Previous 7 Days"
    elif range_key == "90d":
        end_d = today
        start_d = today - timedelta(days=89)
        label = "Last 90 Days"
        prev_label = "Previous 90 Days"
    elif range_key == "custom":
        start_str = args.get("start_date")
        end_str = args.get("end_date")
        try:
            start_d = datetime.strptime(start_str, "%Y-%m-%d").date() if start_str else today - timedelta(days=29)
            end_d = datetime.strptime(end_str, "%Y-%m-%d").date() if end_str else today
            if start_d > end_d:
                start_d, end_d = end_d, start_d
        except ValueError:
            start_d = today - timedelta(days=29)
            end_d = today
        label = f"{start_d.strftime('%b %d, %Y')} - {end_d.strftime('%b %d, %Y')}"
        prev_label = "Previous Period"
    else:
        range_key = "30d"
        end_d = today
        start_d = today - timedelta(days=29)
        label = "Last 30 Days"
        prev_label = "Previous 30 Days"

    span_days = (end_d - start_d).days + 1
    prev_end_d = start_d - timedelta(days=1)
    prev_start_d = prev_end_d - timedelta(days=span_days - 1)

    return {
        "range": range_key,
        "start_date": start_d.strftime("%Y-%m-%d"),
        "end_date": end_d.strftime("%Y-%m-%d"),
        "previous_start": prev_start_d.strftime("%Y-%m-%d"),
        "previous_end": prev_end_d.strftime("%Y-%m-%d"),
        "label": label,
        "previous_label": prev_label,
        "span_days": span_days,
    }


def _calc_change(current: float, previous: float) -> tuple[float, str]:
    if previous == 0:
        if current == 0:
            return 0.0, "neutral"
        return 100.0, "up"
    pct = round(((current - previous) / previous) * 100.0, 1)
    if pct > 0:
        return pct, "up"
    if pct < 0:
        return pct, "down"
    return 0.0, "neutral"


def _format_duration(seconds: float) -> str:
    sec = round(seconds or 0)
    mins, rem = divmod(sec, 60)
    hours, mins = divmod(mins, 60)
    if hours > 0:
        return f"{hours}h {mins}m {rem}s"
    return f"{mins}m {rem:02d}s"


def _dataset_status(conn) -> dict:
    row = conn.execute(
        """
        SELECT
            COUNT(*) AS total_sessions,
            COALESCE(SUM(CASE WHEN is_demo = 1 THEN 1 ELSE 0 END), 0) AS demo_sessions,
            COALESCE(SUM(CASE WHEN is_demo = 0 THEN 1 ELSE 0 END), 0) AS imported_sessions
        FROM sessions
        """
    ).fetchone()
    demo_count = row["demo_sessions"] or 0
    imported_count = row["imported_sessions"] or 0
    return {
        "is_demo_data": demo_count > 0,
        "has_imported_data": imported_count > 0,
        "total_sessions_all_time": row["total_sessions"] or 0,
        "demo_sessions": demo_count,
        "imported_sessions": imported_count,
    }


def _query_kpis(conn, start_date: str, end_date: str) -> dict:
    sess_row = conn.execute(
        """
        SELECT
            COUNT(*) AS total_sessions,
            COUNT(DISTINCT visitor_id) AS unique_visitors,
            COALESCE(AVG(duration_seconds), 0) AS avg_duration,
            COALESCE(AVG(is_bounce) * 100.0, 0) AS bounce_rate,
            COALESCE(AVG(converted) * 100.0, 0) AS conversion_rate
        FROM sessions
        WHERE session_date BETWEEN ? AND ?
        """,
        (start_date, end_date),
    ).fetchone()

    pv_row = conn.execute(
        """
        SELECT COUNT(*) AS total_page_views
        FROM page_views
        WHERE view_date BETWEEN ? AND ?
        """,
        (start_date, end_date),
    ).fetchone()

    return {
        "total_page_views": int(pv_row["total_page_views"] or 0),
        "unique_visitors": int(sess_row["unique_visitors"] or 0),
        "total_sessions": int(sess_row["total_sessions"] or 0),
        "avg_session_duration": round(float(sess_row["avg_duration"] or 0), 1),
        "bounce_rate": round(float(sess_row["bounce_rate"] or 0), 1),
        "conversion_rate": round(float(sess_row["conversion_rate"] or 0), 2),
    }


def _query_time_series(conn, period: dict) -> list[dict]:
    start_date = period["start_date"]
    end_date = period["end_date"]

    if period["range"] == "today" or period["span_days"] == 1:
        rows = conn.execute(
            """
            SELECT
                SUBSTR(s.started_at, 12, 2) AS bucket,
                COUNT(DISTINCT s.visitor_id) AS visitors,
                COUNT(DISTINCT s.id) AS sessions,
                COALESCE(SUM(pv_counts.pv_count), 0) AS page_views,
                ROUND(COALESCE(AVG(s.is_bounce) * 100.0, 0), 1) AS bounce_rate,
                COALESCE(SUM(s.converted), 0) AS conversions
            FROM sessions s
            LEFT JOIN (
                SELECT session_id, COUNT(*) AS pv_count
                FROM page_views
                WHERE view_date = ?
                GROUP BY session_id
            ) pv_counts ON pv_counts.session_id = s.id
            WHERE s.session_date = ?
            GROUP BY bucket
            ORDER BY bucket ASC
            """,
            (start_date, start_date),
        ).fetchall()

        by_hour = {r["bucket"]: dict(r) for r in rows}
        series = []
        for h in range(24):
            key = f"{h:02d}"
            item = by_hour.get(key, {})
            series.append(
                {
                    "date": f"{start_date} {key}:00",
                    "label": f"{key}:00",
                    "visitors": int(item.get("visitors", 0)),
                    "sessions": int(item.get("sessions", 0)),
                    "page_views": int(item.get("page_views", 0)),
                    "bounce_rate": float(item.get("bounce_rate", 0.0)),
                    "conversions": int(item.get("conversions", 0)),
                }
            )
        return series

    sess_rows = conn.execute(
        """
        SELECT
            session_date AS day,
            COUNT(DISTINCT visitor_id) AS visitors,
            COUNT(*) AS sessions,
            ROUND(COALESCE(AVG(is_bounce) * 100.0, 0), 1) AS bounce_rate,
            COALESCE(SUM(converted), 0) AS conversions
        FROM sessions
        WHERE session_date BETWEEN ? AND ?
        GROUP BY session_date
        ORDER BY session_date ASC
        """,
        (start_date, end_date),
    ).fetchall()

    pv_rows = conn.execute(
        """
        SELECT view_date AS day, COUNT(*) AS page_views
        FROM page_views
        WHERE view_date BETWEEN ? AND ?
        GROUP BY view_date
        """,
        (start_date, end_date),
    ).fetchall()
    pv_by_day = {r["day"]: int(r["page_views"]) for r in pv_rows}
    sess_by_day = {r["day"]: dict(r) for r in sess_rows}

    start_d = datetime.strptime(start_date, "%Y-%m-%d").date()
    end_d = datetime.strptime(end_date, "%Y-%m-%d").date()
    series = []
    cur = start_d
    while cur <= end_d:
        day_str = cur.strftime("%Y-%m-%d")
        s = sess_by_day.get(day_str, {})
        series.append(
            {
                "date": day_str,
                "label": cur.strftime("%b %d"),
                "visitors": int(s.get("visitors", 0)),
                "sessions": int(s.get("sessions", 0)),
                "page_views": pv_by_day.get(day_str, 0),
                "bounce_rate": float(s.get("bounce_rate", 0.0)),
                "conversions": int(s.get("conversions", 0)),
            }
        )
        cur += timedelta(days=1)
    return series


def _query_sources(conn, start_date: str, end_date: str) -> list[dict]:
    rows = conn.execute(
        """
        SELECT
            ts.name,
            ts.category,
            ts.description,
            COUNT(DISTINCT s.visitor_id) AS visitors,
            COUNT(s.id) AS sessions,
            COALESCE(SUM(pv.pv_count), 0) AS page_views,
            ROUND(COALESCE(AVG(s.is_bounce) * 100.0, 0), 1) AS bounce_rate,
            ROUND(COALESCE(AVG(s.duration_seconds), 0), 1) AS avg_duration_seconds,
            COALESCE(SUM(s.converted), 0) AS conversions,
            ROUND(COALESCE(AVG(s.converted) * 100.0, 0), 2) AS conversion_rate
        FROM traffic_sources ts
        LEFT JOIN sessions s
            ON s.source_id = ts.id AND s.session_date BETWEEN ? AND ?
        LEFT JOIN (
            SELECT session_id, COUNT(*) AS pv_count
            FROM page_views
            WHERE view_date BETWEEN ? AND ?
            GROUP BY session_id
        ) pv ON pv.session_id = s.id
        GROUP BY ts.id
        ORDER BY visitors DESC, sessions DESC
        """,
        (start_date, end_date, start_date, end_date),
    ).fetchall()

    total_visitors = sum(int(r["visitors"] or 0) for r in rows)
    result = []
    for r in rows:
        vis = int(r["visitors"] or 0)
        pct = round((vis / total_visitors) * 100.0, 1) if total_visitors > 0 else 0.0
        result.append(
            {
                "name": r["name"],
                "category": r["category"],
                "description": r["description"],
                "visitors": vis,
                "sessions": int(r["sessions"] or 0),
                "page_views": int(r["page_views"] or 0),
                "percentage": pct,
                "bounce_rate": float(r["bounce_rate"] or 0.0),
                "avg_duration_seconds": float(r["avg_duration_seconds"] or 0.0),
                "avg_duration_formatted": _format_duration(r["avg_duration_seconds"] or 0),
                "conversions": int(r["conversions"] or 0),
                "conversion_rate": float(r["conversion_rate"] or 0.0),
            }
        )
    return result


def _query_funnel(conn, start_date: str, end_date: str) -> dict:
    rows = conn.execute(
        """
        SELECT
            funnel_step,
            event_name,
            COUNT(DISTINCT session_id) AS stage_users
        FROM user_events
        WHERE event_date BETWEEN ? AND ?
        GROUP BY funnel_step, event_name
        ORDER BY funnel_step ASC
        """,
        (start_date, end_date),
    ).fetchall()

    counts_by_step = {int(r["funnel_step"]): int(r["stage_users"]) for r in rows}
    top_users = counts_by_step.get(1, 0)

    stages: list[FunnelStage] = []
    for idx, (step_num, name, path) in enumerate(FUNNEL_STAGES):
        users = counts_by_step.get(step_num, 0)
        prev_users = counts_by_step.get(step_num - 1, users) if idx > 0 else users
        overall_pct = round((users / top_users) * 100.0, 1) if top_users > 0 else 0.0
        step_conv_pct = round((users / prev_users) * 100.0, 1) if (idx > 0 and prev_users > 0) else (100.0 if users > 0 else 0.0)
        drop_from_prev = max(0, prev_users - users) if idx > 0 else 0
        drop_from_prev_pct = round((drop_from_prev / prev_users) * 100.0, 1) if (idx > 0 and prev_users > 0) else 0.0

        stages.append(
            {
                "step": step_num,
                "name": name,
                "page_path": path,
                "users": users,
                "overall_conversion_rate": overall_pct,
                "step_conversion_rate": step_conv_pct,
                "drop_off_count": drop_from_prev,
                "drop_off_percentage": drop_from_prev_pct,
                "is_highest_dropoff": False,
            }
        )

    # Identify highest drop-off transition (from stage i-1 -> stage i)
    highest_stage_idx: int | None = None
    highest_drop_pct = -1.0
    for idx in range(1, len(stages)):
        if stages[idx]["drop_off_percentage"] > highest_drop_pct and stages[idx - 1]["users"] > 0:
            highest_drop_pct = stages[idx]["drop_off_percentage"]
            highest_stage_idx = idx

    highest_dropoff_info: HighestDropoffInfo | None = None
    if highest_stage_idx is not None and highest_drop_pct > 0:
        stages[highest_stage_idx]["is_highest_dropoff"] = True
        prev_stage = stages[highest_stage_idx - 1]
        cur_stage = stages[highest_stage_idx]
        highest_dropoff_info = {
            "from_stage": prev_stage["name"],
            "to_stage": cur_stage["name"],
            "step": cur_stage["step"],
            "drop_off_count": cur_stage["drop_off_count"],
            "drop_off_percentage": cur_stage["drop_off_percentage"],
        }

    # Build actionable data-driven insights
    insights = []
    if top_users > 0:
        final_users = stages[-1]["users"]
        overall_rate = round((final_users / top_users) * 100.0, 2)
        insights.append(
            f"Overall end-to-end funnel conversion is {overall_rate}% ({final_users:,} purchases out of {top_users:,} Home Page funnel entrants)."
        )
    if highest_dropoff_info:
        insights.append(
            f"Largest friction point: {highest_dropoff_info['drop_off_percentage']}% of users ({highest_dropoff_info['drop_off_count']:,} visitors) leave between {highest_dropoff_info['from_stage']} and {highest_dropoff_info['to_stage']}."
        )
    # Find second highest drop-off if available
    sorted_drops = sorted(
        [s for s in stages[1:] if s["drop_off_count"] > 0],
        key=lambda x: x["drop_off_percentage"],
        reverse=True,
    )
    if len(sorted_drops) > 1:
        sec = sorted_drops[1]
        sec_prev = stages[sec["step"] - 2]
        insights.append(
            f"Secondary drop-off occurs from {sec_prev['name']} to {sec['name']} ({sec['drop_off_percentage']}% drop-off, {sec['drop_off_count']:,} users lost)."
        )

    return {
        "stages": stages,
        "highest_dropoff_stage": highest_dropoff_info,
        "insights": insights,
    }


def _query_pages(conn, start_date: str, end_date: str) -> tuple[list[dict], list[dict]]:
    page_rows = conn.execute(
        """
        SELECT
            pv.page_path,
            MAX(pv.page_title) AS page_title,
            COUNT(*) AS page_views,
            COUNT(DISTINCT pv.visitor_id) AS unique_visitors,
            ROUND(COALESCE(AVG(pv.time_on_page_seconds), 0), 1) AS avg_time_seconds,
            SUM(pv.is_landing) AS landing_count,
            SUM(pv.is_exit) AS exit_count,
            SUM(CASE WHEN pv.is_landing = 1 AND s.is_bounce = 1 THEN 1 ELSE 0 END) AS landing_bounces,
            SUM(CASE WHEN s.converted = 1 THEN 1 ELSE 0 END) AS converted_views
        FROM page_views pv
        JOIN sessions s ON s.id = pv.session_id
        WHERE pv.view_date BETWEEN ? AND ?
        GROUP BY pv.page_path
        ORDER BY page_views DESC
        """,
        (start_date, end_date),
    ).fetchall()

    pages = []
    for r in page_rows:
        pv_count = int(r["page_views"] or 0)
        landings = int(r["landing_count"] or 0)
        exits = int(r["exit_count"] or 0)
        bounces = int(r["landing_bounces"] or 0)
        bounce_rate = round((bounces / landings) * 100.0, 1) if landings > 0 else 0.0
        exit_rate = round((exits / pv_count) * 100.0, 1) if pv_count > 0 else 0.0
        avg_time = float(r["avg_time_seconds"] or 0.0)
        pages.append(
            {
                "page_path": r["page_path"],
                "page_title": r["page_title"],
                "page_views": pv_count,
                "unique_visitors": int(r["unique_visitors"] or 0),
                "avg_time_seconds": avg_time,
                "avg_time_formatted": _format_duration(avg_time),
                "bounce_rate": bounce_rate,
                "exit_rate": exit_rate,
                "landing_count": landings,
                "exit_count": exits,
                "conversion_rate": round((int(r["converted_views"] or 0) / pv_count) * 100.0, 1)
                if pv_count > 0
                else 0.0,
            }
        )

    lp_rows = conn.execute(
        """
        SELECT
            s.landing_page AS page_path,
            COALESCE(MAX(pv.page_title), s.landing_page) AS page_title,
            COUNT(*) AS sessions,
            COUNT(DISTINCT s.visitor_id) AS unique_visitors,
            ROUND(COALESCE(AVG(s.is_bounce) * 100.0, 0), 1) AS bounce_rate,
            ROUND(COALESCE(AVG(s.duration_seconds), 0), 1) AS avg_duration_seconds,
            COALESCE(SUM(s.converted), 0) AS conversions,
            ROUND(COALESCE(AVG(s.converted) * 100.0, 0), 2) AS conversion_rate
        FROM sessions s
        LEFT JOIN page_views pv
            ON pv.session_id = s.id AND pv.is_landing = 1
        WHERE s.session_date BETWEEN ? AND ?
        GROUP BY s.landing_page
        ORDER BY sessions DESC
        """,
        (start_date, end_date),
    ).fetchall()

    landing_pages = [
        {
            "page_path": r["page_path"],
            "page_title": r["page_title"],
            "sessions": int(r["sessions"] or 0),
            "unique_visitors": int(r["unique_visitors"] or 0),
            "bounce_rate": float(r["bounce_rate"] or 0.0),
            "avg_duration_seconds": float(r["avg_duration_seconds"] or 0.0),
            "avg_duration_formatted": _format_duration(r["avg_duration_seconds"] or 0),
            "conversions": int(r["conversions"] or 0),
            "conversion_rate": float(r["conversion_rate"] or 0.0),
        }
        for r in lp_rows
    ]

    return pages, landing_pages


@api_bp.route("/health", methods=["GET"])
def health():
    with get_connection() as conn:
        status = _dataset_status(conn)
    return jsonify({"status": "ok", "database": "connected", **status})


@api_bp.route("/dashboard", methods=["GET"])
def get_dashboard():
    period = _parse_date_range(request.args)
    with get_connection() as conn:
        current = _query_kpis(conn, period["start_date"], period["end_date"])
        previous = _query_kpis(conn, period["previous_start"], period["previous_end"])
        time_series = _query_time_series(conn, period)
        sources = _query_sources(conn, period["start_date"], period["end_date"])
        funnel = _query_funnel(conn, period["start_date"], period["end_date"])
        status = _dataset_status(conn)

    def _metric_card(key: str, formatted_val=None, good_when_up=True):
        cur_v = current[key]
        prev_v = previous[key]
        pct, direction = _calc_change(cur_v, prev_v)
        return {
            "value": cur_v,
            "formatted": formatted_val if formatted_val is not None else cur_v,
            "previous": prev_v,
            "change_percent": pct,
            "direction": direction,
            "good_when_up": good_when_up,
        }

    metrics = {
        "total_page_views": _metric_card("total_page_views"),
        "unique_visitors": _metric_card("unique_visitors"),
        "total_sessions": _metric_card("total_sessions"),
        "avg_session_duration": _metric_card(
            "avg_session_duration",
            formatted_val=_format_duration(current["avg_session_duration"]),
        ),
        "bounce_rate": _metric_card("bounce_rate", good_when_up=False),
        "conversion_rate": _metric_card("conversion_rate"),
    }

    return jsonify(
        {
            "period": period,
            "dataset": status,
            "metrics": metrics,
            "traffic_trend": time_series,
            "top_sources": sources,
            "funnel_summary": funnel["stages"],
            "highest_dropoff_stage": funnel["highest_dropoff_stage"],
        }
    )


@api_bp.route("/traffic", methods=["GET"])
def get_traffic():
    period = _parse_date_range(request.args)
    start_date, end_date = period["start_date"], period["end_date"]

    with get_connection() as conn:
        time_series = _query_time_series(conn, period)
        sources = _query_sources(conn, start_date, end_date)

        dev_rows = conn.execute(
            """
            SELECT
                device_category AS name,
                COUNT(DISTINCT visitor_id) AS visitors,
                COUNT(*) AS sessions,
                ROUND(COALESCE(AVG(duration_seconds), 0), 1) AS avg_duration,
                ROUND(COALESCE(AVG(is_bounce) * 100.0, 0), 1) AS bounce_rate
            FROM sessions
            WHERE session_date BETWEEN ? AND ?
            GROUP BY device_category
            ORDER BY sessions DESC
            """,
            (start_date, end_date),
        ).fetchall()

        total_dev_sessions = sum(int(r["sessions"] or 0) for r in dev_rows)
        devices = [
            {
                "name": r["name"],
                "visitors": int(r["visitors"] or 0),
                "sessions": int(r["sessions"] or 0),
                "percentage": round((int(r["sessions"] or 0) / total_dev_sessions) * 100.0, 1)
                if total_dev_sessions > 0
                else 0.0,
                "avg_duration": float(r["avg_duration"] or 0.0),
                "avg_duration_formatted": _format_duration(r["avg_duration"] or 0),
                "bounce_rate": float(r["bounce_rate"] or 0.0),
            }
            for r in dev_rows
        ]

        loc_rows = conn.execute(
            """
            SELECT
                country,
                COUNT(DISTINCT visitor_id) AS visitors,
                COUNT(*) AS sessions,
                ROUND(COALESCE(AVG(is_bounce) * 100.0, 0), 1) AS bounce_rate,
                ROUND(COALESCE(AVG(converted) * 100.0, 0), 2) AS conversion_rate
            FROM sessions
            WHERE session_date BETWEEN ? AND ?
            GROUP BY country
            ORDER BY visitors DESC
            LIMIT 12
            """,
            (start_date, end_date),
        ).fetchall()

        total_loc_visitors = sum(int(r["visitors"] or 0) for r in loc_rows)
        locations = [
            {
                "country": r["country"],
                "visitors": int(r["visitors"] or 0),
                "sessions": int(r["sessions"] or 0),
                "percentage": round((int(r["visitors"] or 0) / total_loc_visitors) * 100.0, 1)
                if total_loc_visitors > 0
                else 0.0,
                "bounce_rate": float(r["bounce_rate"] or 0.0),
                "conversion_rate": float(r["conversion_rate"] or 0.0),
            }
            for r in loc_rows
        ]

        status = _dataset_status(conn)

    return jsonify(
        {
            "period": period,
            "dataset": status,
            "time_series": time_series,
            "traffic_sources": sources,
            "device_categories": devices,
            "visitor_locations": locations,
        }
    )


@api_bp.route("/pages", methods=["GET"])
def get_pages():
    period = _parse_date_range(request.args)
    search = (request.args.get("search") or "").strip().lower()
    sort_by = request.args.get("sort_by") or "page_views"
    sort_dir = (request.args.get("sort_dir") or "desc").lower()

    with get_connection() as conn:
        pages, landing_pages = _query_pages(conn, period["start_date"], period["end_date"])
        status = _dataset_status(conn)

    if search:
        pages = [
            p
            for p in pages
            if search in p["page_path"].lower() or search in p["page_title"].lower()
        ]
        landing_pages = [
            lp
            for lp in landing_pages
            if search in lp["page_path"].lower() or search in lp["page_title"].lower()
        ]

    valid_sort_keys = {
        "page_path",
        "page_title",
        "page_views",
        "unique_visitors",
        "avg_time_seconds",
        "bounce_rate",
        "exit_rate",
        "landing_count",
        "exit_count",
        "conversion_rate",
    }
    if sort_by in valid_sort_keys:
        pages.sort(key=lambda item: item[sort_by], reverse=(sort_dir == "desc"))

    return jsonify(
        {
            "period": period,
            "dataset": status,
            "pages": pages,
            "landing_pages": landing_pages,
        }
    )


@api_bp.route("/behavior", methods=["GET"])
def get_behavior():
    period = _parse_date_range(request.args)
    search = (request.args.get("search") or "").strip().lower()
    sort_by = request.args.get("sort_by") or "page_views"
    sort_dir = (request.args.get("sort_dir") or "desc").lower()

    with get_connection() as conn:
        pages, landing_pages = _query_pages(conn, period["start_date"], period["end_date"])
        kpis = _query_kpis(conn, period["start_date"], period["end_date"])
        status = _dataset_status(conn)

    total_sessions = kpis["total_sessions"]
    total_pv = kpis["total_page_views"]
    avg_pages_per_session = round(total_pv / total_sessions, 2) if total_sessions > 0 else 0.0
    avg_time_on_page = (
        round(sum(p["avg_time_seconds"] * p["page_views"] for p in pages) / total_pv, 1)
        if total_pv > 0
        else 0.0
    )
    total_exits = sum(p["exit_count"] for p in pages)
    overall_exit_rate = round((total_exits / total_pv) * 100.0, 1) if total_pv > 0 else 0.0

    filtered_pages = pages
    if search:
        filtered_pages = [
            p
            for p in pages
            if search in p["page_path"].lower() or search in p["page_title"].lower()
        ]

    valid_sort_keys = {
        "page_path",
        "page_title",
        "page_views",
        "unique_visitors",
        "avg_time_seconds",
        "bounce_rate",
        "exit_rate",
        "landing_count",
        "exit_count",
        "conversion_rate",
    }
    if sort_by in valid_sort_keys:
        filtered_pages.sort(key=lambda item: item[sort_by], reverse=(sort_dir == "desc"))

    frequently_visited = sorted(pages, key=lambda x: x["unique_visitors"], reverse=True)[:6]

    return jsonify(
        {
            "period": period,
            "dataset": status,
            "summary": {
                "avg_pages_per_session": avg_pages_per_session,
                "avg_time_on_page_seconds": avg_time_on_page,
                "avg_time_on_page_formatted": _format_duration(avg_time_on_page),
                "overall_bounce_rate": kpis["bounce_rate"],
                "overall_exit_rate": overall_exit_rate,
                "top_landing_page": landing_pages[0]["page_path"] if landing_pages else "-",
                "most_visited_page": pages[0]["page_path"] if pages else "-",
            },
            "most_visited_pages": pages[:6],
            "popular_landing_pages": landing_pages[:6],
            "frequently_visited_pages": frequently_visited,
            "all_pages": filtered_pages,
        }
    )


@api_bp.route("/sources", methods=["GET"])
def get_sources():
    period = _parse_date_range(request.args)
    start_date, end_date = period["start_date"], period["end_date"]

    with get_connection() as conn:
        sources = _query_sources(conn, start_date, end_date)
        source_names = [s["name"] for s in sources]

        if period["range"] == "today" or period["span_days"] == 1:
            rows = conn.execute(
                """
                SELECT
                    SUBSTR(s.started_at, 12, 2) AS bucket,
                    ts.name AS source_name,
                    COUNT(DISTINCT s.visitor_id) AS visitors
                FROM sessions s
                JOIN traffic_sources ts ON ts.id = s.source_id
                WHERE s.session_date = ?
                GROUP BY bucket, ts.name
                ORDER BY bucket ASC
                """,
                (start_date,),
            ).fetchall()
            status = _dataset_status(conn)

            trend_map: dict[str, dict[str, str | int]] = {}
            for h in range(24):
                key = f"{h:02d}"
                entry: dict[str, str | int] = {"date": f"{start_date} {key}:00", "label": f"{key}:00"}
                for s_name in source_names:
                    entry[s_name] = 0
                trend_map[key] = entry

            for r in rows:
                bucket = r["bucket"]
                if bucket in trend_map:
                    trend_map[bucket][r["source_name"]] = int(r["visitors"] or 0)
        else:
            rows = conn.execute(
                """
                SELECT
                    s.session_date AS day,
                    ts.name AS source_name,
                    COUNT(DISTINCT s.visitor_id) AS visitors
                FROM sessions s
                JOIN traffic_sources ts ON ts.id = s.source_id
                WHERE s.session_date BETWEEN ? AND ?
                GROUP BY s.session_date, ts.name
                ORDER BY s.session_date ASC
                """,
                (start_date, end_date),
            ).fetchall()
            status = _dataset_status(conn)

            # Pivot source_trends by day
            trend_map = {}
            start_d = datetime.strptime(start_date, "%Y-%m-%d").date()
            end_d = datetime.strptime(end_date, "%Y-%m-%d").date()
            cur = start_d
            while cur <= end_d:
                day_str = cur.strftime("%Y-%m-%d")
                entry = {"date": day_str, "label": cur.strftime("%b %d")}
                for s_name in source_names:
                    entry[s_name] = 0
                trend_map[day_str] = entry
                cur += timedelta(days=1)

            for r in rows:
                day_str = r["day"]
                if day_str in trend_map:
                    trend_map[day_str][r["source_name"]] = int(r["visitors"] or 0)

    return jsonify(
        {
            "period": period,
            "dataset": status,
            "sources": sources,
            "source_trends": list(trend_map.values()),
        }
    )


@api_bp.route("/user-journey", methods=["GET"])
def get_user_journey():
    period = _parse_date_range(request.args)
    with get_connection() as conn:
        funnel = _query_funnel(conn, period["start_date"], period["end_date"])
        status = _dataset_status(conn)

    return jsonify(
        {
            "period": period,
            "dataset": status,
            **funnel,
        }
    )


@api_bp.route("/upload-csv", methods=["POST"])
def upload_csv():
    if "file" not in request.files:
        return jsonify({"error": "No CSV file provided in form field 'file'."}), 400

    file = request.files["file"]
    if not file or not file.filename:
        return jsonify({"error": "Selected file is empty."}), 400
    if not file.filename.lower().endswith(".csv"):
        return jsonify({"error": "Invalid file type. Please upload a .csv file."}), 400

    mode = (request.form.get("mode") or "append").lower()
    if mode not in ("append", "replace"):
        mode = "append"

    try:
        raw_bytes = file.read()
        text = raw_bytes.decode("utf-8-sig")
    except UnicodeDecodeError:
        return jsonify({"error": "Unable to decode file as UTF-8 CSV."}), 400

    reader = csv.DictReader(io.StringIO(text))
    if not reader.fieldnames:
        return jsonify({"error": "CSV file is missing a header row."}), 400

    normalized_headers = {h.strip().lower(): h for h in reader.fieldnames if h}
    required_any = {"date", "page_path"}
    if not required_any.issubset(set(normalized_headers.keys())):
        return (
            jsonify(
                {
                    "error": "CSV must contain at least 'date' and 'page_path' columns.",
                    "expected_columns": [
                        "date",
                        "visitor_id",
                        "session_id",
                        "source",
                        "landing_page",
                        "page_path",
                        "page_title",
                        "time_on_page_seconds",
                        "device_category",
                        "country",
                        "city",
                        "is_bounce",
                        "converted",
                        "funnel_stage",
                    ],
                }
            ),
            400,
        )

    rows = list(reader)
    if not rows:
        return jsonify({"error": "CSV contains no data rows."}), 400

    def _col(row_dict, key, default=""):
        orig = normalized_headers.get(key)
        if not orig:
            return default
        val = row_dict.get(orig)
        return val.strip() if val is not None and val.strip() != "" else default

    with get_connection() as conn:
        if mode == "replace":
            conn.executescript(
                """
                DELETE FROM user_events;
                DELETE FROM page_views;
                DELETE FROM sessions;
                DELETE FROM visitors;
                """
            )

        # Ensure standard traffic sources exist
        source_map = {
            r["name"].lower(): r["id"]
            for r in conn.execute("SELECT id, name FROM traffic_sources").fetchall()
        }

        # Group rows by session_id (or generated session key)
        sessions_grouped = {}
        batch_id = uuid.uuid4().hex[:8]
        for idx, row in enumerate(rows):
            raw_date = _col(row, "date", date.today().strftime("%Y-%m-%d"))[:10]
            try:
                datetime.strptime(raw_date, "%Y-%m-%d")
            except ValueError:
                raw_date = date.today().strftime("%Y-%m-%d")

            visitor_key = _col(row, "visitor_id", f"csv-{batch_id}-vis-{idx + 1}")
            session_key = _col(row, "session_id", f"csv-{batch_id}-sess-{idx + 1}")
            source_name = _col(row, "source", "Direct Traffic")
            page_path = _col(row, "page_path", "/")
            page_title = _col(row, "page_title", page_path.strip("/").title() or "Home Page")
            landing_page = _col(row, "landing_page", page_path)
            device = _col(row, "device_category", "Desktop")
            country = _col(row, "country", "United States")
            city = _col(row, "city", "Unknown")

            try:
                time_sec = max(1, int(float(_col(row, "time_on_page_seconds", "45"))))
            except ValueError:
                time_sec = 45

            is_bounce = 1 if _col(row, "is_bounce", "0").lower() in ("1", "true", "yes") else 0
            converted = 1 if _col(row, "converted", "0").lower() in ("1", "true", "yes") else 0
            funnel_stage = _col(row, "funnel_stage", "")

            if source_name.lower() not in source_map:
                conn.execute(
                    "INSERT OR IGNORE INTO traffic_sources (name, category, description) VALUES (?, ?, ?)",
                    (source_name, "Custom", "Imported from CSV"),
                )
                new_id = conn.execute(
                    "SELECT id FROM traffic_sources WHERE name = ?", (source_name,)
                ).fetchone()["id"]
                source_map[source_name.lower()] = new_id

            if session_key not in sessions_grouped:
                sessions_grouped[session_key] = {
                    "visitor_key": visitor_key,
                    "session_key": f"imp-{batch_id}-{session_key}",
                    "source_id": source_map[source_name.lower()],
                    "date": raw_date,
                    "landing_page": landing_page,
                    "device": device,
                    "country": country,
                    "city": city,
                    "is_bounce": is_bounce,
                    "converted": converted,
                    "funnel_stage": funnel_stage,
                    "pages": [],
                }

            grp = sessions_grouped[session_key]
            grp["is_bounce"] = max(grp["is_bounce"], is_bounce)
            grp["converted"] = max(grp["converted"], converted)
            if funnel_stage:
                grp["funnel_stage"] = funnel_stage
            grp["pages"].append((page_path, page_title, time_sec))

        imported_pvs = 0
        imported_sessions = 0
        for grp in sessions_grouped.values():
            # Upsert visitor
            conn.execute(
                """
                INSERT OR IGNORE INTO visitors (
                    visitor_key, first_seen, country, city, device_category, browser, os, is_demo
                ) VALUES (?, ?, ?, ?, ?, ?, ?, 0)
                """,
                (
                    grp["visitor_key"],
                    f"{grp['date']} 12:00:00",
                    grp["country"],
                    grp["city"],
                    grp["device"],
                    "Chrome",
                    "Windows 11",
                ),
            )
            visitor_id = conn.execute(
                "SELECT id FROM visitors WHERE visitor_key = ?", (grp["visitor_key"],)
            ).fetchone()["id"]

            total_duration = sum(p[2] for p in grp["pages"])
            exit_page = grp["pages"][-1][0]
            cur = conn.execute(
                """
                INSERT INTO sessions (
                    session_key, visitor_id, source_id, started_at, session_date,
                    duration_seconds, is_bounce, converted, landing_page, exit_page,
                    device_category, country, is_demo
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
                """,
                (
                    grp["session_key"],
                    visitor_id,
                    grp["source_id"],
                    f"{grp['date']} 12:00:00",
                    grp["date"],
                    total_duration,
                    grp["is_bounce"],
                    grp["converted"],
                    grp["landing_page"],
                    exit_page,
                    grp["device"],
                    grp["country"],
                ),
            )
            session_id = cur.lastrowid
            imported_sessions += 1

            elapsed = 0
            for idx_p, (p_path, p_title, p_sec) in enumerate(grp["pages"]):
                ts = datetime.strptime(f"{grp['date']} 12:00:00", "%Y-%m-%d %H:%M:%S") + timedelta(
                    seconds=elapsed
                )
                elapsed += p_sec
                conn.execute(
                    """
                    INSERT INTO page_views (
                        session_id, visitor_id, page_path, page_title, viewed_at,
                        view_date, time_on_page_seconds, is_landing, is_exit, is_demo
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
                    """,
                    (
                        session_id,
                        visitor_id,
                        p_path,
                        p_title,
                        ts.strftime("%Y-%m-%d %H:%M:%S"),
                        grp["date"],
                        p_sec,
                        1 if idx_p == 0 else 0,
                        1 if idx_p == len(grp["pages"]) - 1 else 0,
                    ),
                )
                imported_pvs += 1

            # Create funnel events up to specified stage (or converted=1 -> stage 6)
            max_step = 0
            stage_key = grp["funnel_stage"].lower()
            if stage_key in FUNNEL_STAGE_LOOKUP:
                max_step = FUNNEL_STAGE_LOOKUP[stage_key][0]
            elif grp["converted"] == 1:
                max_step = 6

            for s_num in range(1, max_step + 1):
                st_step, st_name, st_path = FUNNEL_STAGES[s_num - 1]
                conn.execute(
                    """
                    INSERT INTO user_events (
                        session_id, visitor_id, event_name, funnel_step,
                        page_path, occurred_at, event_date, is_demo
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, 0)
                    """,
                    (
                        session_id,
                        visitor_id,
                        st_name,
                        st_step,
                        st_path,
                        f"{grp['date']} 12:00:00",
                        grp["date"],
                    ),
                )

        conn.execute(
            """
            INSERT INTO upload_history (filename, rows_imported, uploaded_at, mode)
            VALUES (?, ?, ?, ?)
            """,
            (file.filename, len(rows), datetime.now().strftime("%Y-%m-%d %H:%M:%S"), mode),
        )
        if mode == "replace":
            conn.execute("INSERT OR REPLACE INTO app_settings (key, value) VALUES ('demo_mode', 'false')")
        conn.commit()
        status = _dataset_status(conn)

    return jsonify(
        {
            "message": f"Successfully imported {len(rows)} rows across {imported_sessions} sessions.",
            "rows_imported": len(rows),
            "sessions_imported": imported_sessions,
            "page_views_imported": imported_pvs,
            "mode": mode,
            "dataset": status,
        }
    )


@api_bp.route("/export-csv", methods=["GET"])
def export_csv():
    period = _parse_date_range(request.args)
    report_type = (request.args.get("type") or "pages").lower()

    output = io.StringIO()
    writer = csv.writer(output)

    with get_connection() as conn:
        if report_type == "sessions":
            rows = conn.execute(
                """
                SELECT
                    s.session_date,
                    v.visitor_key,
                    s.session_key,
                    ts.name AS source,
                    s.landing_page,
                    s.exit_page,
                    s.duration_seconds,
                    s.device_category,
                    s.country,
                    s.is_bounce,
                    s.converted
                FROM sessions s
                JOIN visitors v ON v.id = s.visitor_id
                JOIN traffic_sources ts ON ts.id = s.source_id
                WHERE s.session_date BETWEEN ? AND ?
                ORDER BY s.started_at DESC
                LIMIT 5000
                """,
                (period["start_date"], period["end_date"]),
            ).fetchall()
            writer.writerow(
                [
                    "date",
                    "visitor_id",
                    "session_id",
                    "source",
                    "landing_page",
                    "exit_page",
                    "duration_seconds",
                    "device_category",
                    "country",
                    "is_bounce",
                    "converted",
                ]
            )
            for r in rows:
                writer.writerow(list(r))
            filename = f"web-traffic-sessions-{period['start_date']}-to-{period['end_date']}.csv"
        elif report_type == "sources":
            sources = _query_sources(conn, period["start_date"], period["end_date"])
            writer.writerow(
                [
                    "source",
                    "category",
                    "visitors",
                    "sessions",
                    "page_views",
                    "share_percent",
                    "bounce_rate_percent",
                    "avg_duration_seconds",
                    "conversions",
                    "conversion_rate_percent",
                ]
            )
            for s in sources:
                writer.writerow(
                    [
                        s["name"],
                        s["category"],
                        s["visitors"],
                        s["sessions"],
                        s["page_views"],
                        s["percentage"],
                        s["bounce_rate"],
                        s["avg_duration_seconds"],
                        s["conversions"],
                        s["conversion_rate"],
                    ]
                )
            filename = f"traffic-sources-report-{period['start_date']}-to-{period['end_date']}.csv"
        elif report_type == "funnel":
            funnel = _query_funnel(conn, period["start_date"], period["end_date"])
            writer.writerow(
                [
                    "step",
                    "stage_name",
                    "page_path",
                    "users",
                    "overall_conversion_percent",
                    "step_conversion_percent",
                    "drop_off_count",
                    "drop_off_percent",
                    "is_highest_dropoff",
                ]
            )
            for st in funnel["stages"]:
                writer.writerow(
                    [
                        st["step"],
                        st["name"],
                        st["page_path"],
                        st["users"],
                        st["overall_conversion_rate"],
                        st["step_conversion_rate"],
                        st["drop_off_count"],
                        st["drop_off_percentage"],
                        st["is_highest_dropoff"],
                    ]
                )
            filename = f"user-journey-funnel-{period['start_date']}-to-{period['end_date']}.csv"
        else:
            pages, _ = _query_pages(conn, period["start_date"], period["end_date"])
            writer.writerow(
                [
                    "page_path",
                    "page_title",
                    "page_views",
                    "unique_visitors",
                    "avg_time_seconds",
                    "bounce_rate_percent",
                    "exit_rate_percent",
                    "landing_count",
                ]
            )
            for p in pages:
                writer.writerow(
                    [
                        p["page_path"],
                        p["page_title"],
                        p["page_views"],
                        p["unique_visitors"],
                        p["avg_time_seconds"],
                        p["bounce_rate"],
                        p["exit_rate"],
                        p["landing_count"],
                    ]
                )
            filename = f"page-behavior-report-{period['start_date']}-to-{period['end_date']}.csv"

    csv_content = output.getvalue()
    return Response(
        csv_content,
        mimetype="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@api_bp.route("/reports/history", methods=["GET"])
def get_reports_history():
    with get_connection() as conn:
        status = _dataset_status(conn)
        uploads = [
            dict(r)
            for r in conn.execute(
                "SELECT id, filename, rows_imported, uploaded_at, mode FROM upload_history ORDER BY id DESC LIMIT 20"
            ).fetchall()
        ]
        bounds = conn.execute(
            "SELECT MIN(session_date) AS min_date, MAX(session_date) AS max_date FROM sessions"
        ).fetchone()
        pv_count = conn.execute("SELECT COUNT(*) FROM page_views").fetchone()[0]
        vis_count = conn.execute("SELECT COUNT(*) FROM visitors").fetchone()[0]

    return jsonify(
        {
            "dataset": status,
            "uploads": uploads,
            "summary": {
                "min_date": bounds["min_date"],
                "max_date": bounds["max_date"],
                "total_page_views": int(pv_count or 0),
                "total_visitors": int(vis_count or 0),
            },
        }
    )


@api_bp.route("/reset-demo", methods=["POST"])
def reset_demo():
    result = seed_demo_data(force_reset=True)
    return jsonify({"message": "Demo dataset restored successfully.", **result})


@api_bp.route("/settings", methods=["GET", "POST"])
def handle_settings():
    if request.method == "POST":
        payload = request.get_json(silent=True) or {}
        allowed = {"site_name", "site_url", "timezone", "currency", "bounce_threshold_seconds"}
        with get_connection() as conn:
            for key, val in payload.items():
                if key in allowed:
                    conn.execute(
                        "INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)",
                        (key, str(val)),
                    )
            conn.commit()
            rows = conn.execute("SELECT key, value FROM app_settings").fetchall()
        return jsonify({"message": "Settings saved.", "settings": {r["key"]: r["value"] for r in rows}})

    with get_connection() as conn:
        rows = conn.execute("SELECT key, value FROM app_settings").fetchall()
        status = _dataset_status(conn)
    return jsonify({"settings": {r["key"]: r["value"] for r in rows}, "dataset": status})
