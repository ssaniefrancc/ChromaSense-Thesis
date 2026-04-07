from flask import Flask, jsonify, request
from flask_cors import CORS
import cv2
import numpy as np
# from recommender import predict_season # Futura implementación

from logic import ColorAnalyzer

app = Flask(__name__)
CORS(app)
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

@app.route('/api/analyze', methods=['POST'])
def analyze_image():
    if 'image' not in request.files:
        return jsonify({"success": False, "error": "No image part"}), 400
        
    file = request.files['image']
    if file.filename == '':
        return jsonify({"success": False, "error": "No selected file"}), 400

    try:
        result = analyzer.analyze(file)
        if "error" in result:
            return jsonify({"success": False, "error": result["error"]}), 400
        return jsonify(result)
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

if __name__ == '__main__':
    app.run(host='0.0.0.0', debug=True, port=5000)
