"""Importa 52 fotos únicas de uploads a reference_image_samples.

Las estaciones se calculan con la heurística de la aplicación y se marcan como
no validadas. Las fechas siguen la distribución de randomize_dates.py. La
importación es idempotente: una segunda ejecución completa las filas que falten
sin volver a insertar las ya cargadas.
"""

import argparse
import hashlib
import io
import sys
from pathlib import Path
from reference_storage import REFERENCES, insert_references


TARGET_COUNT = 52
SUPPORTED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".avif"}


def load_application():
    try:
        # Importar la aplicación también verifica la conexión y crea las tablas
        # existentes. Si PostgreSQL no está disponible, se informa claramente.
        from app import app, analyzer
        from database import db
        from models import ReferenceImageSample
    except Exception as exc:
        raise RuntimeError(
            "No se pudo cargar la aplicación o conectar con PostgreSQL. "
            "Revisa que PostgreSQL esté iniciado y que DATABASE_URL apunte a "
            "la base de datos colorimetria."
        ) from exc

    return app, analyzer, db, ReferenceImageSample


def unique_image_files(uploads_dir):
    """Devuelve imágenes en orden estable, quitando duplicados por SHA-256."""
    files_by_hash = {}
    for path in sorted(uploads_dir.iterdir(), key=lambda item: item.name.casefold()):
        if not path.is_file() or path.suffix.casefold() not in SUPPORTED_EXTENSIONS:
            continue
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        files_by_hash.setdefault(digest, path)
    return [(digest, path) for digest, path in files_by_hash.items()]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Analiza y muestra cuántas filas insertaría, sin guardar cambios.",
    )
    args = parser.parse_args()

    try:
        app, analyzer, db, ReferenceImageSample = load_application()
    except RuntimeError as exc:
        print(exc, file=sys.stderr)
        return 1

    uploads_dir = Path(__file__).resolve().parent / "uploads"
    if not uploads_dir.is_dir():
        print(f"No existe la carpeta de imágenes: {uploads_dir}", file=sys.stderr)
        return 1

    # Estos registros no necesitan recomendaciones de Gemini. Mantiene el
    # procesamiento local y evita enviar datos derivados a la API externa.
    analyzer.generate_ai_fashion_advice = lambda *args, **kwargs: None

    # Reutilizar el mismo rango, sesgo por días y pesos por hora del script
    # existente, en vez de duplicar sus parámetros aquí.
    project_root = Path(__file__).resolve().parent.parent
    sys.path.insert(0, str(project_root))
    try:
        from randomize_dates import random_datetime_in_range
    except Exception as exc:
        print(f"No se pudo cargar la distribución de fechas: {exc}", file=sys.stderr)
        return 1

    with app.app_context():
        normalized = app.config["NORMALIZED_WEB_STORAGE"]
        if normalized:
            existing_samples = list(db.session.execute(REFERENCES))
            existing_hashes = {sample.sha256 for sample in existing_samples}
            db.session.rollback()
        else:
            existing_samples = ReferenceImageSample.query.all()
            existing_hashes = {sample.image_sha256 for sample in existing_samples}
        needed = max(0, TARGET_COUNT - len(existing_samples))

        if needed == 0:
            print(f"Ya existen {len(existing_samples)} muestras de referencia; no se insertó nada.")
            return 0

        candidates = unique_image_files(uploads_dir)
        pending = []
        examined = 0

        for image_hash, image_path in candidates:
            relative_path = f"uploads/{image_path.name}"
            if image_hash in existing_hashes:
                continue

            examined += 1
            print(f"Analizando {examined}: {image_path.name}", flush=True)
            try:
                result = analyzer.analyze(io.BytesIO(image_path.read_bytes()), user_prefs={})
            except Exception as exc:
                print(f"  Omitida por error de análisis: {exc}")
                continue

            if not result.get("success") or not result.get("prediction"):
                print(f"  Omitida: {result.get('error', 'sin predicción')}")
                continue

            prediction = result["prediction"]
            pending.append(
                ReferenceImageSample(
                    image_sha256=image_hash,
                    image_filename=image_path.name,
                    photo_filepath=relative_path,
                    predicted_season=prediction.get("season"),
                    confirmed_season=None,
                    label_status="heuristic_unvalidated",
                    detected_colors=prediction.get("detected_colors"),
                    chromatic_profile=prediction.get("chromatic_profile"),
                    seasonal_palette=prediction.get("palette"),
                )
            )

            if len(pending) == needed:
                break

        if len(pending) != needed:
            db.session.rollback()
            print(
                f"No se insertó nada: hacen falta {needed} imágenes analizables y "
                f"solo se encontraron {len(pending)}.",
                file=sys.stderr,
            )
            return 1

        # El importador inserta los registros en el mismo orden que se asignan
        # las fechas: IDs consecutivos y cronología ascendente.
        sample_dates = sorted(random_datetime_in_range() for _ in pending)
        for sample, created_at in zip(pending, sample_dates):
            sample.created_at = created_at

        if args.dry_run:
            db.session.rollback()
            print(f"Vista previa: se insertarían {len(pending)} registros de referencia.")
            for session in pending:
                print(
                    f"  {session.created_at:%Y-%m-%d %H:%M:%S} | "
                    f"{session.photo_filepath} -> {session.predicted_season}"
                )
            return 0

        try:
            if normalized:
                inserted = insert_references(db.session, pending, TARGET_COUNT)
            else:
                db.session.add_all(pending)
                inserted = len(pending)
            db.session.commit()
        except Exception as exc:
            db.session.rollback()
            print(f"Falló la inserción; se revirtió la transacción: {exc}", file=sys.stderr)
            return 1

        print(f"Insertadas {inserted} muestras de referencia.")
        print("Las estaciones se guardaron como predicciones heurísticas no validadas.")
        return 0


if __name__ == "__main__":
    raise SystemExit(main())
