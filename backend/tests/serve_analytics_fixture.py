"""Disposable HTTP test server with synthetic data; never imports the ML app."""

from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from datetime import datetime
from flask import Flask
from flask_cors import CORS
from werkzeug.security import generate_password_hash
from analytics_api import create_analytics_blueprint
from database import db
from models import AnalysisSession, ReferenceImageSample

app = Flask(__name__)
app.config.update(
    SQLALCHEMY_DATABASE_URI="sqlite://",
    ANALYTICS_USERNAME="test-admin",
    ANALYTICS_PASSWORD_HASH=generate_password_hash("test-only-password"),
)
CORS(app, resources={r"/api/(?!analytics(?:/|$)).*": {"origins": "*"}})
db.init_app(app)
app.register_blueprint(create_analytics_blueprint())
with app.app_context():
    db.create_all()
    db.session.add_all(
        [
            AnalysisSession(
                user_name="Persona de prueba",
                detected_season="Verano Suave",
                final_rating=5,
                created_at=datetime(2026, 6, 1),
                color_palette={
                    "seasonal": ["#98c0ef"],
                    "detected": {"skin": "#cc9977", "hair": "#242424"},
                },
                ai_recommendations="Estilo: Casual",
            ),
            ReferenceImageSample(
                image_sha256="b" * 64,
                image_filename="test.jpg",
                photo_filepath="fixture/test.jpg",
                predicted_season="Otoño Suave",
                created_at=datetime(2026, 6, 2),
                detected_colors={"skin": "#ba9876"},
                seasonal_palette=["#c9b67a"],
            ),
        ]
    )
    db.session.commit()


@app.get("/health")
def health():
    return {"status": "ready"}


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5023, debug=False, use_reloader=False)
