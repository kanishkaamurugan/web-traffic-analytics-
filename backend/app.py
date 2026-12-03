import os
from flask import Flask, jsonify
from flask_cors import CORS

from api import api_bp
from database import ensure_seeded


def create_app() -> Flask:
    app = Flask(__name__)
    CORS(app, resources={r"/api/*": {"origins": "*"}})

    # Initialize SQLite schema and ensure demo data is seeded
    ensure_seeded()

    app.register_blueprint(api_bp)

    @app.route("/")
    def index():
        return jsonify(
            {
                "service": "Web Traffic Analytics API",
                "version": "1.0.0",
                "endpoints": [
                    "/api/health",
                    "/api/dashboard",
                    "/api/traffic",
                    "/api/pages",
                    "/api/sources",
                    "/api/user-journey",
                    "/api/behavior",
                    "/api/upload-csv",
                    "/api/export-csv",
                    "/api/reports/history",
                    "/api/reset-demo",
                    "/api/settings",
                ],
            }
        )

    return app


app = create_app()

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="127.0.0.1", port=port, debug=False)
