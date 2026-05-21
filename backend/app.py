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

load_dotenv()

app = Flask(__name__)
CORS(app)

# Configuración Base de Datos
app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv('DATABASE_URL')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
db.init_app(app)

# Configuración Carpeta Uploads
UPLOAD_FOLDER = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'uploads')
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER

# Crear base de datos
with app.app_context():
    db.create_all()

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
    new_session = AnalysisSession(
        user_name=data.get('userName'),
        initial_survey_data=data.get('surveyData')
    )
    db.session.add(new_session)
    db.session.commit()
    return jsonify({"success": True, "sessionId": new_session.id})

@app.route('/api/sessions/<int:session_id>/feedback', methods=['PATCH'])
def submit_feedback(session_id):
    analysis_session = db.session.get(AnalysisSession, session_id)
    if not analysis_session:
        return jsonify({"success": False, "error": "Sesion no encontrada"}), 404
        
    data = request.json or {}
    analysis_session.final_rating = data.get('rating')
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
    try:
        # Si hay sesión, guardar la imagen localmente y recuperar json de la encuesta
        if session_id:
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
        if session_id:
            analysis_session = db.session.get(AnalysisSession, session_id)
            if analysis_session and "prediction" in result:
                prediction = result["prediction"]
                if filepath_saved:
                    analysis_session.photo_filepath = f"uploads/{unique_name}"
                
                analysis_session.detected_season = prediction.get('season')
                analysis_session.color_palette = {
                    "seasonal": prediction.get('palette'),
                    "detected": prediction.get('detected_colors')
                }
                
                fashion_info = prediction.get('fashion', {})
                ai_text = f"Estilo: {fashion_info.get('style')} | Prendas: {', '.join(prediction.get('clothes', []))} | Consejo: {fashion_info.get('color_warning')}"
                analysis_session.ai_recommendations = ai_text
                
                db.session.commit()

        return jsonify(result)
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

if __name__ == '__main__':
    app.run(host='0.0.0.0', debug=True, port=5000)
