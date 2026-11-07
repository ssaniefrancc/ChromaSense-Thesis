"""Validate or populate the staging schema without changing legacy tables."""

import argparse
import os
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from analytics_data import load_records
from analytics_normalized import load_normalized_records


def verify_analytics(connection):
    with Session(bind=connection) as session:
        legacy = load_records(detail=True, session=session)
    normalized = load_normalized_records(connection, detail=True)
    previous = {record["id"]: record for record in legacy}
    migrated = {record["id"]: record for record in normalized}
    if len(previous) != len(legacy) or len(migrated) != len(normalized):
        raise ValueError("Analítica contiene identificadores duplicados.")
    changed = sorted(key for key in previous.keys() | migrated.keys()
                     if previous.get(key) != migrated.get(key))
    if changed:
        raise ValueError(
            f"Analítica difiere en {len(changed)} registros. Primeros ID: "
            + ", ".join(changed[:10])
        )
    print(f"Analítica: {len(legacy)} registros y detalles equivalentes.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true", help="Commit the staging schema and copy.")
    args = parser.parse_args()
    backend = Path(__file__).resolve().parent
    load_dotenv(backend / ".env")
    database_url = os.environ.get("DATABASE_URL")
    if not database_url:
        parser.error("Configura DATABASE_URL en backend/.env.")

    engine = create_engine(database_url)
    if engine.dialect.name != "postgresql":
        parser.error("Esta migración requiere PostgreSQL.")

    with engine.connect() as connection, connection.begin() as transaction:
        connection.exec_driver_sql("SET LOCAL lock_timeout = '5s'")
        for migration in ("001_normalize.sql", "002_web_storage.sql", "003_reference_storage.sql"):
            script = (backend / "migrations" / migration).read_text(encoding="utf-8")
            connection.exec_driver_sql(script)
        verify_analytics(connection)
        for table in (
            "users", "images", "image_references", "analysis_sessions",
            "color_analyses", "survey_responses", "reference_simulated_ratings",
        ):
            total = connection.exec_driver_sql(
                f"SELECT count(*) FROM chromasense_v2.{table}"
            ).scalar_one()
            print(f"{table}: {total}")
        if not args.apply:
            transaction.rollback()
    print("Copia guardada." if args.apply else "Validación finalizada. Se revirtió la transacción.")


if __name__ == "__main__":
    main()
