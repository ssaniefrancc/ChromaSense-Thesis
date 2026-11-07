"""Analytics API tests use an isolated in-memory database, never PostgreSQL."""

import csv
import io
import sys
import time
import unittest
from pathlib import Path
from unittest.mock import patch
from datetime import datetime
from flask import Flask
from werkzeug.security import generate_password_hash

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from database import db
from models import (
    AnalysisSession,
    ReferenceImageSample,
    ReferenceSimulatedRating,
    ParticipantSession,
)
from analytics_api import create_analytics_blueprint


class AnalyticsAPITests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.password = "test-only-long-password"
        cls.password_hash = generate_password_hash(cls.password)

    def setUp(self):
        self.app = Flask(__name__)
        self.app.config.update(
            TESTING=True,
            SQLALCHEMY_DATABASE_URI="sqlite://",
            ANALYTICS_USERNAME="admin",
            ANALYTICS_PASSWORD_HASH=self.password_hash,
        )
        db.init_app(self.app)
        self.app.register_blueprint(create_analytics_blueprint())
        self.context = self.app.app_context()
        self.context.push()
        db.create_all()
        db.session.add_all(
            [
                AnalysisSession(
                    id=1,
                    user_name="Persona real",
                    detected_season="Invierno Verdadero",
                    final_rating=5,
                    created_at=datetime(2026, 6, 1),
                    color_palette={
                        "seasonal": ["#ffffff"],
                        "detected": {
                            "skin": "#cc9977",
                            "eyes": None,
                            "hair": "#242424",
                            "skin_tone_label": "PERLA",
                        },
                    },
                    final_comments="Comentario",
                    ai_recommendations="Estilo: Casual",
                ),
                AnalysisSession(
                    id=2,
                    user_name="=FORMULA()",
                    detected_season="Verano Suave",
                    created_at=datetime(2026, 6, 2),
                    color_palette=["#98c0ef"],
                ),
                ReferenceImageSample(
                    id=1,
                    image_sha256="a" * 64,
                    image_filename="fixture.jpg",
                    photo_filepath="uploads/fixture.jpg",
                    predicted_season="Otoño Suave",
                    created_at=datetime(2026, 6, 3),
                    detected_colors={"skin": "#aa9988"},
                    seasonal_palette=["#c9b67a"],
                ),
            ]
        )
        db.session.commit()
        self.client = self.app.test_client()

    def tearDown(self):
        db.session.remove()
        db.drop_all()
        self.context.pop()

    def login(self):
        return self.client.post(
            "/api/analytics/login", json={"username": "admin", "password": self.password}
        )

    def test_unauthenticated_requests_never_load_records(self):
        with patch("analytics_api.load_records") as load:
            for path in ["/records", "/records/S-1", "/export", "/session"]:
                self.assertEqual(self.client.get("/api/analytics" + path).status_code, 401)
            load.assert_not_called()

    def test_login_cookie_session_and_no_store(self):
        response = self.login()
        self.assertEqual(response.status_code, 200)
        cookie = response.headers["Set-Cookie"]
        self.assertIn("HttpOnly", cookie)
        self.assertIn("SameSite=Strict", cookie)
        self.assertIn("Path=/api/analytics", cookie)
        self.assertNotIn("password", response.get_data(as_text=True))
        response = self.client.get("/api/analytics/session")
        self.assertEqual(response.json["username"], "admin")
        self.assertEqual(response.headers["Cache-Control"], "no-store")

    def test_invalid_credentials_and_limit(self):
        for _ in range(5):
            self.assertEqual(
                self.client.post(
                    "/api/analytics/login", json={"username": "admin", "password": "wrong"}
                ).status_code,
                401,
            )
        self.assertEqual(self.login().status_code, 429)

    def test_origins_and_non_json_login_are_rejected(self):
        self.assertEqual(
            self.client.post(
                "/api/analytics/login", json={}, headers={"Origin": "https://evil.example"}
            ).status_code,
            403,
        )
        self.assertEqual(
            self.client.post("/api/analytics/login", data="username=admin").status_code, 415
        )
        self.assertEqual(self.client.post("/api/analytics/login", json={}).status_code, 400)

    def test_secure_cookie_with_https_same_origin(self):
        response = self.client.post(
            "/api/analytics/login",
            base_url="https://example.test",
            headers={"Origin": "https://example.test"},
            json={"username": "admin", "password": self.password},
        )
        self.assertEqual(response.status_code, 200)
        self.assertIn("Secure", response.headers["Set-Cookie"])

    def test_logout_requires_csrf_and_revokes_session(self):
        auth = self.login().json
        self.assertEqual(self.client.post("/api/analytics/logout").status_code, 403)
        self.assertEqual(self.client.get("/api/analytics/records").status_code, 200)
        self.assertEqual(
            self.client.post(
                "/api/analytics/logout", headers={"X-CSRF-Token": auth["csrfToken"]}
            ).status_code,
            200,
        )
        self.assertEqual(self.client.get("/api/analytics/records").status_code, 401)

    def test_expiry_and_password_rotation(self):
        self.login()
        with patch("analytics_api.time.time", return_value=time.time() + 3601):
            self.assertEqual(self.client.get("/api/analytics/records").status_code, 401)
        self.login()
        self.app.config["ANALYTICS_PASSWORD_HASH"] = generate_password_hash("new-test-password")
        self.assertEqual(self.client.get("/api/analytics/session").status_code, 401)

    def test_records_keep_reference_identity_and_null_ratings(self):
        self.login()
        records = self.client.get("/api/analytics/records").json["records"]
        self.assertEqual(len(records), 3)
        ref = next(r for r in records if r["id"] == "R-1")
        self.assertEqual(ref["name"], "Muestra de referencia 1")
        self.assertIsNone(ref["rating"])
        self.assertEqual(ref["kind"], "reference")
        session = next(r for r in records if r["id"] == "S-1")
        self.assertNotIn("skin_tone_label", session["colors"]["detected"])
        self.assertNotIn("eyes", session["colors"]["detected"])
        self.assertNotIn("photo_filepath", str(records))

    def test_date_season_rating_kind_and_search_filters(self):
        self.login()
        queries = [
            "kind=session&min_rating=5",
            "start=2026-06-01&end=2026-06-01",
            "season=Invierno%20Verdadero",
            "q=Persona",
        ]
        for query in queries:
            response = self.client.get("/api/analytics/records?" + query)
            self.assertEqual(response.status_code, 200)
            self.assertEqual([r["id"] for r in response.json["records"]], ["S-1"])
        self.assertEqual(
            self.client.get("/api/analytics/records?season=__none__").json["records"], []
        )
        for query in ["start=bad", "start=2026-06-03&end=2026-06-01", "min_rating=9", "kind=bad"]:
            self.assertEqual(self.client.get("/api/analytics/records?" + query).status_code, 400)

    def test_detail_is_protected_and_never_includes_photo_path(self):
        self.login()
        response = self.client.get("/api/analytics/records/S-1")
        self.assertEqual(response.json["record"]["comments"], "Comentario")
        self.assertNotIn("uploads/", response.get_data(as_text=True))
        self.assertEqual(self.client.get("/api/analytics/records/S-999").status_code, 404)
        self.assertEqual(self.client.get("/api/analytics/records/bad").status_code, 404)

    def test_csv_filters_and_formula_escaping(self):
        self.login()
        response = self.client.get("/api/analytics/export?kind=session")
        self.assertEqual(response.status_code, 200)
        rows = list(csv.reader(io.StringIO(response.get_data(as_text=True).lstrip("\ufeff"))))
        self.assertEqual(len(rows), 3)
        self.assertTrue(any("'=FORMULA()" in row for row in rows))
        filtered = self.client.get("/api/analytics/export?min_rating=5")
        self.assertEqual(
            len(list(csv.reader(io.StringIO(filtered.get_data(as_text=True).lstrip("\ufeff"))))), 2
        )

    def test_simulated_rating_keeps_provenance_in_records_detail_and_csv(self):
        db.session.add(ReferenceSimulatedRating(reference_id=1, rating=4))
        db.session.commit()
        self.login()
        records = self.client.get("/api/analytics/records").json["records"]
        reference = next(r for r in records if r["id"] == "R-1")
        self.assertEqual(reference["rating"], 4)
        self.assertEqual(reference["ratingSource"], "simulated")
        self.assertEqual(
            self.client.get("/api/analytics/records/R-1").json["record"]["ratingSource"],
            "simulated",
        )
        self.assertEqual(db.session.get(AnalysisSession, 1).final_rating, 5)
        self.assertIsNone(db.session.get(AnalysisSession, 2).final_rating)
        csv_rows = list(
            csv.reader(
                io.StringIO(
                    self.client.get("/api/analytics/export").get_data(as_text=True).lstrip("\ufeff")
                )
            )
        )
        self.assertEqual(next(row for row in csv_rows if row[0] == "R-1")[7], "Simulada")
        self.assertEqual(next(row for row in csv_rows if row[0] == "S-1")[7], "Encuesta")

    def test_participant_session_replaces_reference_without_duplicate_or_survey_changes(self):
        db.session.add_all(
            [
                ParticipantSession(reference_id=1, participant_code="P-001"),
                ReferenceSimulatedRating(reference_id=1, rating=4),
            ]
        )
        db.session.commit()
        self.login()
        records = self.client.get("/api/analytics/records").json["records"]
        self.assertEqual(len(records), 3)
        self.assertFalse(any(r["id"] == "R-1" for r in records))
        registered = next(r for r in records if r["id"].startswith("P-"))
        self.assertEqual(registered["kind"], "session")
        self.assertEqual(registered["participantId"], "P-001")
        self.assertEqual(registered["ratingSource"], "simulated")
        self.assertEqual(registered["origin"], "reference_import")
        detail = self.client.get("/api/analytics/records/" + registered["id"]).json["record"]
        self.assertIsNone(detail["survey"])
        self.assertEqual(detail["ratingSource"], "simulated")
        self.assertEqual(AnalysisSession.query.count(), 2)
        self.assertEqual(ReferenceImageSample.query.count(), 1)
        self.assertEqual(db.session.get(AnalysisSession, 1).final_rating, 5)
        self.assertEqual(self.client.get("/api/analytics/records/R-1").status_code, 404)


if __name__ == "__main__":
    unittest.main()
