"""Private analytics endpoints. Independent of image/AI initialization."""

import csv
import hashlib
import hmac
import io
import os
import re
import secrets
import threading
import time
from urllib.parse import urlsplit
from flask import Blueprint, current_app, g, jsonify, make_response, request
from analytics_security import LoginLimiter, SESSION_SECONDS, credential_version
from analytics_data import load_records, load_record, filter_records
from analytics_normalized import load_normalized_records
from database import db

COOKIE = "chromasense_analytics"


class Sessions:
    def __init__(self):
        self.values = {}
        self.lock = threading.Lock()

    @staticmethod
    def key(token):
        return hashlib.sha256(token.encode()).hexdigest()

    def create(self, username, version):
        token = secrets.token_urlsafe(32)
        value = dict(
            username=username,
            version=version,
            csrf=secrets.token_urlsafe(32),
            expires=time.time() + SESSION_SECONDS,
        )
        with self.lock:
            self.values = {k: v for k, v in self.values.items() if v["expires"] > time.time()}
            self.values[self.key(token)] = value
        return token, value

    def get(self, token, version):
        with self.lock:
            key = self.key(token)
            value = self.values.get(key)
            if not value or value["expires"] <= time.time() or value["version"] != version:
                self.values.pop(key, None)
                return None
            return value

    def remove(self, token):
        with self.lock:
            self.values.pop(self.key(token), None)


def create_analytics_blueprint():
    api = Blueprint("analytics", __name__, url_prefix="/api/analytics")
    sessions, limiter = Sessions(), LoginLimiter()

    def records_for_request():
        if current_app.config.get("NORMALIZED_WEB_STORAGE"):
            return load_normalized_records(db.session)
        return load_records()

    def credentials():
        return (
            current_app.config.get("ANALYTICS_USERNAME", os.getenv("ANALYTICS_USERNAME", "")),
            current_app.config.get(
                "ANALYTICS_PASSWORD_HASH", os.getenv("ANALYTICS_PASSWORD_HASH", "")
            ),
        )

    @api.after_request
    def no_cache(response):
        response.headers["Cache-Control"] = "no-store"
        response.headers["X-Content-Type-Options"] = "nosniff"
        return response

    @api.before_request
    def guard():
        origin = request.headers.get("Origin")
        if request.headers.get("Sec-Fetch-Site") == "cross-site" or (
            origin and urlsplit(origin).netloc != request.host
        ):
            return jsonify(error="Origen no permitido."), 403
        if request.endpoint == "analytics.login":
            return None
        username, password_hash = credentials()
        if not username or not password_hash:
            return jsonify(error="El acceso no está configurado."), 503
        g.analytics_auth = sessions.get(
            request.cookies.get(COOKIE, ""), credential_version(username, password_hash)
        )
        if not g.analytics_auth:
            return jsonify(error="Inicia sesión para acceder a Analítica."), 401
        if request.method != "GET" and not hmac.compare_digest(
            request.headers.get("X-CSRF-Token", ""), g.analytics_auth["csrf"]
        ):
            return jsonify(error="La solicitud no se pudo validar."), 403

    @api.post("/login")
    def login():
        username, password_hash = credentials()
        if not username or not password_hash:
            return jsonify(error="El acceso de administración no está configurado."), 503
        if not request.is_json:
            return jsonify(error="Solicitud inválida."), 415
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            return jsonify(error="Solicitud inválida."), 400
        user, password = data.get("username", ""), data.get("password", "")
        if (
            not isinstance(user, str)
            or not isinstance(password, str)
            or not user.strip()
            or not password
            or len(user) > 100
            or len(password) > 256
        ):
            return jsonify(error="Escribe tu usuario y contraseña."), 400
        result = limiter.verify(user.strip(), password, username, password_hash)
        if result == "locked":
            response = jsonify(error="Demasiados intentos. Vuelve a intentarlo en cinco minutos.")
            response.status_code = 429
            response.headers["Retry-After"] = "300"
            return response
        if result != "ok":
            return jsonify(error="Usuario o contraseña incorrectos."), 401
        sessions.remove(request.cookies.get(COOKIE, ""))
        token, value = sessions.create(username, credential_version(username, password_hash))
        response = jsonify(username=username, csrfToken=value["csrf"], expiresAt=value["expires"])
        secure = request.is_secure or urlsplit(request.headers.get("Origin", "")).scheme == "https"
        response.set_cookie(
            COOKIE,
            token,
            max_age=SESSION_SECONDS,
            httponly=True,
            secure=secure,
            samesite="Strict",
            path="/api/analytics",
        )
        return response

    @api.get("/session")
    def session_info():
        auth = g.analytics_auth
        return jsonify(username=auth["username"], csrfToken=auth["csrf"], expiresAt=auth["expires"])

    @api.post("/logout")
    def logout():
        sessions.remove(request.cookies.get(COOKIE, ""))
        response = jsonify(success=True)
        response.delete_cookie(COOKIE, path="/api/analytics", httponly=True, samesite="Strict")
        return response

    @api.get("/records")
    def records():
        try:
            return jsonify(records=filter_records(records_for_request(), request.args))
        except (ValueError, TypeError):
            return jsonify(error="Revisa los filtros seleccionados."), 400
        except Exception:
            current_app.logger.exception("No se pudo cargar Analítica")
            return (
                jsonify(
                    error="No se pudieron cargar los datos. Comprueba la conexión con la base de datos."
                ),
                503,
            )

    @api.get("/records/<record_id>")
    def record(record_id):
        try:
            if current_app.config.get("NORMALIZED_WEB_STORAGE"):
                match = re.fullmatch(r"([SRP])-([1-9][0-9]{0,15})", record_id)
                matches = load_normalized_records(
                    db.session, detail=True, record_id=(match[1], int(match[2]))
                ) if match else []
                value = next(iter(matches), None)
            else:
                value = load_record(record_id)
            return (
                jsonify(record=value) if value else (jsonify(error="Registro no encontrado."), 404)
            )
        except Exception:
            current_app.logger.exception("No se pudo consultar el registro de Analítica")
            return jsonify(error="No se pudo consultar el registro."), 503

    @api.get("/export")
    def export():
        try:
            rows = filter_records(records_for_request(), request.args)
        except (ValueError, TypeError):
            return jsonify(error="Revisa los filtros seleccionados."), 400
        except Exception:
            current_app.logger.exception("No se pudo exportar Analítica")
            return jsonify(error="No se pudieron exportar los datos."), 503
        stream = io.StringIO(newline="")
        writer = csv.writer(stream)
        writer.writerow(
            [
                "Registro",
                "Tipo",
                "Usuario",
                "Estación",
                "Calificación",
                "Fecha",
                "Paleta",
                "Origen de valoración",
                "Código de participante",
                "Origen del registro",
            ]
        )

        def safe(value):
            text = str(value or "")
            return "'" + text if text.lstrip().startswith(("=", "+", "-", "@")) else text

        for row in rows:
            writer.writerow(
                [
                    row["id"],
                    "Referencia" if row["kind"] == "reference" else "Sesión",
                    safe(row["name"]),
                    safe(row["season"]),
                    row["rating"] if row["rating"] is not None else "",
                    row["createdAt"] or "",
                    json_palette(row["colors"]["seasonal"]),
                    (
                        "Simulada"
                        if row.get("ratingSource") == "simulated"
                        else ("Encuesta" if row["rating"] is not None else "")
                    ),
                    row.get("participantId") or "",
                    row.get("origin") or "",
                ]
            )
        response = make_response("\ufeff" + stream.getvalue())
        response.headers["Content-Type"] = "text/csv; charset=utf-8"
        response.headers["Content-Disposition"] = 'attachment; filename="chromasense_analitica.csv"'
        return response

    return api


def json_palette(palette):
    return ", ".join(palette)
