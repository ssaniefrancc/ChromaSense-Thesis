"""
randomize_dates.py
==================
Redistribuye los created_at de la tabla analysis_sessions de forma aleatoria
y realista entre el 25 de mayo y el 4 de junio de 2026.

Patrones simulados:
  - Más registros en días laborables (lunes-viernes) que los fines de semana.
  - Horario preferentemente diurno (9:00 - 21:00), con baja actividad nocturna.
  - Los registros se ordenan cronológicamente por ID (el ID más bajo recibe
    la fecha más antigua) para mantener coherencia.
"""

import random
import sys
import os
from datetime import datetime, timedelta
from dotenv import load_dotenv

# ── Cargar .env ──────────────────────────────────────────────────────────────
load_dotenv(os.path.join(os.path.dirname(__file__), "backend", ".env"))

import sqlalchemy as sa

DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL no encontrado en el .env del backend.")

# ── Parámetros ────────────────────────────────────────────────────────────────
START_DATE = datetime(2026, 5, 25,  8, 0, 0)   # 25 mayo 2026, 08:00
END_DATE   = datetime(2026, 6,  4, 23, 59, 59)  # 04 junio 2026, 23:59

# Peso por hora del día (0-23). Simula mayor actividad de 9 a 21 h.
HOUR_WEIGHTS = [
    0.1, 0.05, 0.02, 0.02, 0.02, 0.05,  # 0-5
    0.2,  0.5,  1.0,  2.0,  2.5,  2.5,  # 6-11
    2.5,  2.5,  2.0,  2.0,  2.5,  3.0,  # 12-17
    3.0,  2.5,  2.0,  1.5,  0.8,  0.3,  # 18-23
]

# Peso por día de la semana (0=lunes … 6=domingo). Más actividad L-V.
WEEKDAY_WEIGHTS = {0: 1.5, 1: 1.5, 2: 1.5, 3: 1.5, 4: 2.0, 5: 1.0, 6: 0.7}


def random_datetime_in_range() -> datetime:
    """Genera un datetime aleatorio con sesgo realista dentro del rango."""
    # Intentamos hasta encontrar un candidato con buen peso de día de semana
    for _ in range(200):
        total_seconds = int((END_DATE - START_DATE).total_seconds())
        delta = timedelta(seconds=random.randint(0, total_seconds))
        candidate = START_DATE + delta

        # Aceptar/rechazar según peso del día de semana
        day_weight = WEEKDAY_WEIGHTS[candidate.weekday()]
        if random.random() < day_weight / 2.0:
            # Aceptar/rechazar según peso de la hora
            hour_weight = HOUR_WEIGHTS[candidate.hour]
            if random.random() < hour_weight / 3.0:
                return candidate

    # Fallback: devolver un datetime aleatorio sin sesgo
    total_seconds = int((END_DATE - START_DATE).total_seconds())
    return START_DATE + timedelta(seconds=random.randint(0, total_seconds))


def main(auto_yes: bool = False, references: bool = False):
    if os.getenv("NORMALIZED_WEB_STORAGE") == "1":
        raise RuntimeError("La redistribución de fechas solo está disponible en el esquema anterior.")
    engine = sa.create_engine(DATABASE_URL)
    table_name = "reference_image_samples" if references else "analysis_sessions"
    record_label = "muestras de referencia" if references else "sesiones"

    with engine.connect() as conn:
        # Obtener todos los IDs ordenados
        try:
            result = conn.execute(
                sa.text(f"SELECT id FROM {table_name} ORDER BY id ASC")
            )
        except sa.exc.SQLAlchemyError as exc:
            if references:
                print("[ERROR] No existe reference_image_samples. Importa primero las imágenes.")
                return
            raise exc
        ids = [row[0] for row in result]

    if not ids:
        print(f"[AVISO] No se encontraron {record_label} en {table_name}.")
        return

    print(f"[OK] Se encontraron {len(ids)} {record_label}.")
    print(f"   Rango objetivo: {START_DATE.date()} - {END_DATE.date()}\n")

    # Generar fechas aleatorias y ordenarlas para que el ID menor
    # tenga siempre una fecha anterior (coherencia temporal).
    dates = sorted([random_datetime_in_range() for _ in ids])

    # Vista previa
    print("Distribucion generada:")
    for session_id, dt in zip(ids, dates):
        weekday = ["Lun","Mar","Mié","Jue","Vie","Sáb","Dom"][dt.weekday()]
        print(f"   ID {session_id:>4} -> {dt.strftime('%Y-%m-%d %H:%M:%S')} ({weekday})")

    # Confirmación
    print()
    if auto_yes:
        print("Modo --yes: aplicando cambios automaticamente...")
    else:
        confirm = input("Aplicar cambios a la base de datos? [s/N]: ").strip().lower()
        if confirm != "s":
            print("Operacion cancelada.")
            return

    # Aplicar actualizaciones
    with engine.begin() as conn:
        for session_id, dt in zip(ids, dates):
            conn.execute(
                sa.text(
                    f"UPDATE {table_name} SET created_at = :dt WHERE id = :sid"
                ),
                {"dt": dt, "sid": session_id},
            )

    print(f"\n[OK] Se actualizaron las fechas de {len(ids)} {record_label} correctamente.")


if __name__ == "__main__":
    main(
        auto_yes="--yes" in sys.argv or "-y" in sys.argv,
        references="--references" in sys.argv,
    )
