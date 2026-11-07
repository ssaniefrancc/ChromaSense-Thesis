import os
import io
from app import app
from database import db
from models import AnalysisSession
from logic import ColorAnalyzer
from web_storage import reanalysis_targets, update_analysis

def reanalyze_all():
    print("Iniciando reanálisis de todas las sesiones de la base de datos...")
    analyzer = ColorAnalyzer()

    with app.app_context():
        normalized = app.config["NORMALIZED_WEB_STORAGE"]
        if normalized:
            sessions = reanalysis_targets()
            db.session.rollback()
        else:
            sessions = AnalysisSession.query.filter(AnalysisSession.photo_filepath.isnot(None)).all()
        total = len(sessions)
        updated = 0
        
        for i, session in enumerate(sessions):
            print(f"[{i+1}/{total}] Procesando usuario: {session.user_name} (ID: {session.id})")
            
            if not session.photo_filepath:
                print("  -> Sin foto, omitiendo.")
                continue
                
            # Construir la ruta absoluta de la foto
            base_dir = os.path.dirname(os.path.abspath(__file__))
            photo_path = os.path.join(base_dir, session.photo_filepath)
            
            if not os.path.exists(photo_path):
                print(f"  -> Foto no encontrada en disco: {photo_path}")
                continue
                
            try:
                # Leer la imagen y crear un stream en memoria para el método analyze
                with open(photo_path, 'rb') as f:
                    file_bytes = f.read()
                
                # Simulamos un objeto file (similar a request.files)
                image_stream = io.BytesIO(file_bytes)
                
                user_prefs = session.initial_survey_data if session.initial_survey_data else None
                
                result = analyzer.analyze(image_stream, user_prefs=user_prefs)
                
                if "error" in result:
                    print(f"  -> Error analizando: {result['error']}")
                    continue
                    
                if "prediction" in result:
                    prediction = result["prediction"]
                    
                    old_season = session.detected_season
                    new_season = prediction.get('season')
                    
                    fashion_info = prediction.get('fashion', {})
                    ai_text = f"Estilo: {fashion_info.get('style')} | Prendas: {', '.join(prediction.get('clothes', []))} | Consejo: {fashion_info.get('color_warning')}"
                    if normalized:
                        if not update_analysis(session, prediction, ai_text):
                            print("  -> La sesión cambió durante el reanálisis. Se omitió.")
                            continue
                    else:
                        session.detected_season = new_season
                        session.color_palette = {
                            "seasonal": prediction.get('palette'),
                            "detected": prediction.get('detected_colors'),
                        }
                        session.ai_recommendations = ai_text
                        db.session.commit()
                    updated += 1
                    print(f"  -> ÉXITO: {old_season} -> {new_season}")
            except Exception as e:
                db.session.rollback()
                print(f"  -> Error inesperado: {str(e)}")
                
        print(f"Reanálisis completado. Se actualizaron {updated} sesiones.")

if __name__ == '__main__':
    reanalyze_all()
