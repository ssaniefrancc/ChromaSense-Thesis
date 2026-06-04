import pandas as pd
from sqlalchemy import create_engine

engine = create_engine('postgresql://postgres:admin@localhost:5432/colorimetria')
query = "SELECT id, user_name, detected_season, final_rating, created_at FROM analysis_sessions WHERE user_name ILIKE '%%kat%%';"
df = pd.read_sql_query(query, engine)
print(df)
