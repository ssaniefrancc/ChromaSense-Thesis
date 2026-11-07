from flask import Flask, jsonify, request
from flask_cors import CORS
import cv2
import numpy as np
import os
import uuid
from dotenv import load_dotenv
from werkzeug.utils import secure_filename

from database import db
from models import AnalysisSession
from logic import ColorAnalyzer
import web_storage

load_dotenv()

app = Flask(__name__)
# The private analytics API is same-origin only; public analysis keeps its existing CORS behavior.
CORS(app, resources={r"/api/(?!analytics(?:/|$)).*": {"origins": "*"}})
from analytics_api import create_analytics_blueprint
app.register_blueprint(create_analytics_blueprint())

# Configuración Base de Datos
app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv('DATABASE_URL')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['NORMALIZED_WEB_STORAGE'] = os.getenv('NORMALIZED_WEB_STORAGE') == '1'
db.init_app(app)

# Configuración Carpeta Uploads
UPLOAD_FOLDER = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'uploads')
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER

# Crear base de datos
with app.app_context():
    if app.config['NORMALIZED_WEB_STORAGE']:
        if db.engine.dialect.name != 'postgresql' or not web_storage.query(
            "SELECT to_regclass('chromasense_v2.uq_v2_reference_participant')"
        ).scalar_one():
            raise RuntimeError('Ejecuta la migración de ChromaSense antes de habilitar el esquema nuevo.')
    else:
        db.create_all()
        if db.engine.dialect.name == 'postgresql':
            web_storage.query("ALTER TABLE public.analysis_sessions ADD COLUMN IF NOT EXISTS rating_is_demo boolean NOT NULL DEFAULT false")
            web_storage.query("ALTER TABLE public.participant_sessions ADD COLUMN IF NOT EXISTS display_name varchar(100)")
            db.session.commit()

analyzer = ColorAnalyzer()

@app.route('/', methods=['GET'])
def index():
    return jsonify({"message": "Backend de Colorimetria funcionando correctamente"})

@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({"status": "healthy", "service": "Colorimetry Recommender"})

@app.route('/api/detect_face', methods=['POST'])
def detect_face():
    if 'image' not in request.files:
        return jsonify({"success": False, "error": "No image part"}), 400
        
    file = request.files['image']
    if file.filename == '':
        return jsonify({"success": False, "error": "No selected file"}), 400

    try:
        file_bytes = np.frombuffer(file.read(), np.uint8)
        image = cv2.imdecode(file_bytes, cv2.IMREAD_COLOR)
        if image is None: 
            return jsonify({"success": False})
            
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        faces = analyzer.face_cascade.detectMultiScale(gray, 1.3, 5)
        
        if len(faces) > 0:
            x, y, w, h = faces[0]
            # Devolvemos success: true si hay rostro
            return jsonify({"success": True, "face": [int(x), int(y), int(w), int(h)]})
        
        return jsonify({"success": False})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

@app.route('/api/sessions', methods=['POST'])
def create_session():
    data = request.json or {}
    if app.config['NORMALIZED_WEB_STORAGE']:
        name = data.get('userName') if isinstance(data, dict) else None
        survey = data.get('surveyData') if isinstance(data, dict) else None
        if (not isinstance(data, dict)
                or (name is not None and (not isinstance(name, str) or len(name) > 100))
                or (survey is not None and not isinstance(survey, dict))):
            return jsonify(success=False, error="Encuesta inicial inválida."), 400
        return jsonify(success=True, sessionId=web_storage.create_session(name, survey))
    new_session = AnalysisSession(
        user_name=data.get('userName'),
        initial_survey_data=data.get('surveyData')
    )
    db.session.add(new_session)
    db.session.commit()
    return jsonify({"success": True, "sessionId": new_session.id})

@app.route('/api/sessions/<int:session_id>/feedback', methods=['PATCH'])
def submit_feedback(session_id):
    if app.config['NORMALIZED_WEB_STORAGE']:
        data = request.get_json(silent=True)
        rating = data.get('rating') if isinstance(data, dict) else None
        comments = data.get('comments') if isinstance(data, dict) else None
        if type(rating) is not int or not 1 <= rating <= 5 or (
            comments is not None and not isinstance(comments, str)
        ):
            return jsonify(success=False, error="Valoración inválida."), 400
        session = web_storage.find_session(session_id) if session_id <= 2**63 - 1 else None
        if session is None:
            return jsonify(success=False, error="Sesión no encontrada."), 404
        web_storage.save_feedback(session.id, rating, comments)
        return jsonify(success=True)
    analysis_session = db.session.get(AnalysisSession, session_id)
    if not analysis_session:
        return jsonify({"success": False, "error": "Sesion no encontrada"}), 404
        
    data = request.json or {}
    analysis_session.final_rating = data.get('rating')
    analysis_session.rating_is_demo = False
    analysis_session.final_comments = data.get('comments')
    db.session.commit()
    return jsonify({"success": True})

@app.route('/api/analyze', methods=['POST'])
def analyze_image():
    if 'image' not in request.files:
        return jsonify({"success": False, "error": "No image part"}), 400
        
    file = request.files['image']
    session_id = request.form.get('sessionId')
    
    if file.filename == '':
        return jsonify({"success": False, "error": "No selected file"}), 400

    filepath_saved = None
    user_prefs = None
    normalized = app.config['NORMALIZED_WEB_STORAGE']
    analysis_session = None
    try:
        # Si hay sesión, guardar la imagen localmente y recuperar json de la encuesta
        if normalized and session_id:
            if not session_id.isascii() or not session_id.isdecimal() or len(session_id) > 16:
                return jsonify(success=False, error="Sesión inválida."), 400
            analysis_session = web_storage.find_session(int(session_id))
            if analysis_session is None:
                return jsonify(success=False, error="Sesión no encontrada."), 404
            user_prefs = analysis_session.answers
            db.session.rollback()
        elif session_id:
            analysis_session = db.session.get(AnalysisSession, session_id)
            if analysis_session:
                if analysis_session.initial_survey_data:
                    user_prefs = analysis_session.initial_survey_data
                    
            filename = secure_filename(file.filename)
            unique_name = f"{uuid.uuid4().hex}_{filename}"
            filepath_saved = os.path.join(app.config['UPLOAD_FOLDER'], unique_name)
            file.save(filepath_saved)
            # Resetear el puntero para que OpenCV / read() pueda leerla después
            file.seek(0)
            
        result = analyzer.analyze(file, user_prefs=user_prefs)
        if "error" in result:
            return jsonify({"success": False, "error": result["error"]}), 400
            
        # Si nos pasaron sessionId, actualizar el registro en la BD
        if analysis_session is not None and "prediction" in result:
            prediction = result["prediction"]
            fashion_info = prediction.get('fashion', {})
            ai_text = f"Estilo: {fashion_info.get('style')} | Prendas: {', '.join(prediction.get('clothes', []))} | Consejo: {fashion_info.get('color_warning')}"
            if normalized:
                web_storage.save_analysis(
                    analysis_session.id, file, prediction, ai_text, app.config['UPLOAD_FOLDER']
                )
            else:
                if filepath_saved:
                    analysis_session.photo_filepath = f"uploads/{unique_name}"
                
                analysis_session.detected_season = prediction.get('season')
                analysis_session.color_palette = {
                    "seasonal": prediction.get('palette'),
                    "detected": prediction.get('detected_colors')
                }
                
                analysis_session.ai_recommendations = ai_text
                
                db.session.commit()

        return jsonify(result)
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

if __name__ == '__main__':
    app.run(host='0.0.0.0', debug=True, port=5000)
