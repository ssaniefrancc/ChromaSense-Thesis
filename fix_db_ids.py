import os
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import create_engine, text

load_dotenv(Path(__file__).resolve().parent / 'backend' / '.env')
if os.getenv('NORMALIZED_WEB_STORAGE') == '1':
    raise SystemExit('La renumeración se deshabilitó para preservar los identificadores históricos.')

engine = create_engine('postgresql://postgres:admin@localhost:5432/colorimetria')
with engine.connect() as con:
    rs = con.execute(text('SELECT id FROM analysis_sessions ORDER BY id'))
    ids = [row[0] for row in rs]
    
    expected_id = 1
    for current_id in ids:
        if current_id != expected_id:
            con.execute(text('UPDATE analysis_sessions SET id = :new_id WHERE id = :old_id'), {'new_id': expected_id, 'old_id': current_id})
        expected_id += 1
        
    new_max_id = expected_id - 1
    # reset sequence
    con.execute(text(f"SELECT setval('analysis_sessions_id_seq', {new_max_id})"))
    con.commit()
    
    print(f"Successfully re-numbered IDs to be contiguous from 1 to {new_max_id}")
