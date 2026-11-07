"""Register confirmed participants without altering source images or survey responses."""

import argparse
from datetime import datetime, timezone
from sqlalchemy import create_engine, text
from sqlalchemy.dialects.postgresql import insert
from models import ParticipantSession
from reference_storage import REFERENCES, register_participants, utility_settings


def participant_plan(reference_ids, count=50):
    ids = sorted(reference_ids)
    if count < 1 or len(ids) < count:
        raise ValueError(
            "No hay suficientes imágenes para registrar esa cantidad de participantes."
        )
    return [
        dict(reference_id=reference_id, participant_code=f"P-{index:03}")
        for index, reference_id in enumerate(ids[:count], 1)
    ]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--count", type=int, default=50)
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    database_url, normalized = utility_settings()
    if not database_url:
        parser.error("DATABASE_URL no está configurada.")
    engine = create_engine(database_url, connect_args={"connect_timeout": 5})
    with engine.begin() as connection:
        if normalized:
            references = list(connection.execute(REFERENCES))
            ids = [row.public_id for row in references]
        else:
            ids = list(connection.execute(
                text("SELECT id FROM reference_image_samples ORDER BY id")
            ).scalars())
        plan = participant_plan(ids, args.count)
        print("Participantes por registrar:", len(plan))
        print("Referencias sin convertir:", len(ids) - len(plan))
        print("Criterio: primeras referencias por ID; un código por participante confirmado.")
        if not args.apply:
            print("Vista previa; no se guardaron cambios.")
            return
        if normalized:
            print("Sesiones registradas:", register_participants(connection, plan, references))
            return
        table = ParticipantSession.__table__
        table.create(connection, checkfirst=True)
        query = insert(table).values(
            [
                dict(**row, registered_at=datetime.now(timezone.utc).replace(tzinfo=None))
                for row in plan
            ]
        )
        result = connection.execute(
            query.on_conflict_do_nothing(index_elements=[table.c.reference_id])
        )
        print("Sesiones registradas:", result.rowcount)
    print("Imágenes originales, encuestas y valoraciones conservadas sin cambios.")


if __name__ == "__main__":
    main()
