"""Generate explicitly simulated reference ratings for dashboard demonstrations."""

import argparse
from collections import Counter
from datetime import datetime
import random
from sqlalchemy import create_engine, select, text
from sqlalchemy.dialects.postgresql import insert
from models import ReferenceSimulatedRating
from reference_storage import REFERENCES, lock_reference_writes, utility_settings


def generate_ratings(reference_ids, real_ratings, *, target=4.4, low_count=3, seed=None):
    ids = list(reference_ids)
    if not ids or not 0 <= low_count <= len(ids):
        raise ValueError("Cantidad de referencias o puntuaciones bajas inválida.")
    real = [rating for rating in real_ratings if rating is not None]
    rng = random.Random(seed)
    target_sum = round(target * (len(ids) + len(real)))
    high_count = len(ids) - low_count
    for _ in range(1000):
        lows = [rng.randint(1, 3) for _ in range(low_count)]
        fives = target_sum - sum(real) - sum(lows) - 4 * high_count
        if isinstance(fives, int) and 0 <= fives <= high_count:
            ratings = lows + [5] * fives + [4] * (high_count - fives)
            rng.shuffle(ratings)
            return dict(zip(ids, ratings))
    raise ValueError(
        "No se puede alcanzar esa media con la cantidad de puntuaciones bajas indicada."
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--apply",
        action="store_true",
        help="Persist the generated simulation. Otherwise only preview.",
    )
    parser.add_argument(
        "--replace", action="store_true", help="Replace previous simulated ratings only."
    )
    parser.add_argument("--target", type=float, default=4.4)
    parser.add_argument("--low-count", type=int, default=3)
    parser.add_argument("--seed", type=int)
    args = parser.parse_args()
    database_url, normalized = utility_settings()
    if not database_url:
        parser.error("DATABASE_URL no está configurada.")
    engine = create_engine(database_url, connect_args={"connect_timeout": 5})
    table = ReferenceSimulatedRating.__table__
    with engine.begin() as connection:
        if normalized:
            if args.apply:
                lock_reference_writes(connection)
            ids = [row.id for row in connection.execute(REFERENCES)]
            real_sql = """SELECT rating FROM chromasense_v2.survey_responses
                          WHERE kind = 'final' AND rating IS NOT NULL AND NOT rating_is_demo"""
        else:
            ids = list(connection.execute(
                text("SELECT id FROM reference_image_samples ORDER BY id")
            ).scalars())
            real_sql = """SELECT final_rating FROM analysis_sessions s
                          WHERE final_rating IS NOT NULL
                          AND NOT coalesce((to_jsonb(s) ->> 'rating_is_demo')::boolean, false)"""
        real = list(connection.execute(text(real_sql)).scalars())
        ratings = generate_ratings(
            ids, real, target=args.target, low_count=args.low_count, seed=args.seed
        )
        print("Valoraciones reales conservadas:", len(real))
        print("Valoraciones SIMULADAS de referencia:", len(ratings))
        print("Distribución simulada:", dict(sorted(Counter(ratings.values()).items())))
        print(
            "Media combinada prevista:",
            round((sum(real) + sum(ratings.values())) / (len(real) + len(ratings)), 4),
        )
        if not args.apply:
            print("Vista previa; no se guardaron cambios.")
            return
        if normalized:
            existing = connection.execute(text(
                "SELECT 1 FROM chromasense_v2.reference_simulated_ratings LIMIT 1"
            )).first()
            if existing and not args.replace:
                raise RuntimeError("Ya hay valoraciones simuladas. Usa --replace si quieres regenerarlas.")
            connection.execute(text("""
                INSERT INTO chromasense_v2.reference_simulated_ratings
                    (reference_id, rating, created_at)
                VALUES (:id, :rating, timezone('UTC', now()))
                ON CONFLICT (reference_id) DO UPDATE SET
                    rating = EXCLUDED.rating, created_at = EXCLUDED.created_at
            """), [{"id": key, "rating": value} for key, value in ratings.items()])
            print("Guardadas las valoraciones simuladas en chromasense_v2.")
            return
        table.create(connection, checkfirst=True)
        existing = connection.execute(select(table.c.reference_id)).first()
        if existing and not args.replace:
            raise RuntimeError(
                "Ya hay valoraciones simuladas. Usa --replace si quieres regenerarlas."
            )
        query = insert(table).values(
            [
                dict(reference_id=key, rating=value, created_at=datetime.utcnow())
                for key, value in ratings.items()
            ]
        )
        query = query.on_conflict_do_update(
            index_elements=[table.c.reference_id],
            set_={"rating": query.excluded.rating, "created_at": query.excluded.created_at},
        )
        connection.execute(query)
    print("Guardadas en reference_simulated_ratings. No se modificaron las encuestas reales.")


if __name__ == "__main__":
    main()
