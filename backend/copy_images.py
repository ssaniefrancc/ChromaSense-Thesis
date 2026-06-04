import pandas as pd
import shutil
import os
from sqlalchemy import create_engine

engine = create_engine('postgresql://postgres:admin@localhost:5432/colorimetria')
df = pd.read_sql_query("SELECT user_name, detected_season, photo_filepath FROM analysis_sessions WHERE detected_season = 'Primavera Verdadera';", engine)

artifact_dir = r'C:\Users\sanie\.gemini\antigravity\brain\67e6d970-c6fd-4a78-ba56-43bcf54b5ca5'
md_lines = ['# Evaluacion de Primavera Verdadera\n\n']

base_dir = r'C:\Users\sanie\OneDrive\Documentos\Proyectos Programacion\ColorimetriaTesis\backend'

for i, row in df.iterrows():
    photo_path = os.path.join(base_dir, row['photo_filepath'])
    if os.path.exists(photo_path):
        target_path = os.path.join(artifact_dir, os.path.basename(row['photo_filepath']))
        shutil.copy(photo_path, target_path)
        
        md_lines.append(f"## User: {row['user_name']}\n")
        # Ensure path format is correct for markdown embedding
        md_lines.append(f"![{row['user_name']}]({target_path.replace(os.sep, '/')})\n\n")

with open(os.path.join(artifact_dir, 'evaluation.md'), 'w') as f:
    f.writelines(md_lines)

print("Done")
