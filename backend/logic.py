import cv2
import numpy as np
from sklearn.cluster import KMeans
import mediapipe as mp
from mediapipe.tasks import python
from mediapipe.tasks.python import vision
import urllib.request
import tempfile
import stone
import json
import os
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
if GEMINI_API_KEY:
    genai.configure(api_key=GEMINI_API_KEY)

class ColorAnalyzer:
    def __init__(self):
        # Descargar el modelo si no existe
        self.model_path = 'face_landmarker.task'
        if not os.path.exists(self.model_path):
            print("Descargando modelo de MediaPipe Face Landmarker...")
            url = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task"
            urllib.request.urlretrieve(url, self.model_path)
            
        base_options = python.BaseOptions(model_asset_path=self.model_path)
        options = vision.FaceLandmarkerOptions(
            base_options=base_options,
            output_face_blendshapes=False,
            output_facial_transformation_matrixes=False,
            num_faces=1
        )
        self.face_landmarker = vision.FaceLandmarker.create_from_options(options)

        # Mantener Face Detection rápido para el endpoint ligero
        self.face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')

    def extract_dominant_color(self, image, k=1):
        """Extrae el color dominante usando K-Means"""
        pixels = image.reshape(-1, 3)
        if len(pixels) == 0:
            return np.array([0, 0, 0])
        kmeans = KMeans(n_clusters=k, n_init=10)
        kmeans.fit(pixels)
        dominant_color = kmeans.cluster_centers_[0]
        return dominant_color.astype(int)

    def get_color_name_and_hex(self, bgr_color):
        """Convierte BGR a Hex"""
        b, g, r = bgr_color
        hex_color = "#{:02x}{:02x}{:02x}".format(r, g, b)
        return hex_color

    def determine_season(self, skin_color, eye_color, hair_color):
        """
        Determina la sub-estación profesional (Sistema de 12 Estaciones).
        """
        skin_hsv = cv2.cvtColor(np.uint8([[skin_color]]), cv2.COLOR_BGR2HSV)[0][0]
        eye_hsv = cv2.cvtColor(np.uint8([[eye_color]]), cv2.COLOR_BGR2HSV)[0][0]
        hair_hsv = cv2.cvtColor(np.uint8([[hair_color]]), cv2.COLOR_BGR2HSV)[0][0]

        skin_hue = skin_hsv[0]
        skin_sat = skin_hsv[1]
        skin_val = int(skin_hsv[2])
        hair_val = int(hair_hsv[2])
        eye_val = int(eye_hsv[2])

        # Mejorar la detección de temperatura (cálido vs frío)
        # Hues menores a 11 suelen ser rosados/rojizos (Fríos)
        # Hues entre 11 y 22 suelen ser durazno/dorado (Cálidos)
        # Hues mayores a 22 suelen ser olivo/amarillento. El olivo a menudo se comporta como frío (Invierno) 
        # en colorimetría, pero el amarillo puro es cálido. 
        # Usaremos H entre 11 y 22 como cálido puro, y consideraremos la saturación.
        is_warm_skin = (11 <= skin_hue <= 22)
        
        # Si la saturación es muy baja (piel cetrina/grisácea), suele ser fría (Verano/Invierno Suave)
        if skin_sat < 40:
            is_warm_skin = False

        # Contrastes (principalmente piel vs cabello)
        contrast = abs(skin_val - hair_val)
        
        # Luminosidad general (promedio de piel y cabello)
        overall_lightness = (skin_val + hair_val) / 2

        # Decision Tree Profesional de 12 Estaciones
        if contrast > 85:
            # Personas con alto contraste (Inviernos y Primaveras Brillantes / Otoños Profundos)
            if is_warm_skin:
                if overall_lightness < 110:
                    season = "Otoño Profundo" # Contraste alto pero oscuros en general
                else:
                    season = "Primavera Brillante" if contrast > 115 else "Primavera Verdadera"
            else:
                if overall_lightness < 100:
                    season = "Invierno Profundo"
                else:
                    season = "Invierno Brillante" if contrast > 115 else "Invierno Verdadero"
        elif contrast < 45:
            # Personas con bajo contraste (Veranos, Primaveras Claras, Otoños Suaves)
            if overall_lightness > 160:
                # Predominancia de luz absoluta
                season = "Primavera Clara" if is_warm_skin else "Verano Claro"
            elif overall_lightness < 100:
                # Predominancia de oscuridad/profundidad absoluta
                season = "Otoño Profundo" if is_warm_skin else "Invierno Profundo"
            else:
                # Tonos medios o suaves
                season = "Otoño Suave" if is_warm_skin else "Verano Suave"
        else:
            # Contraste Medio (45 - 85)
            if is_warm_skin:
                if overall_lightness > 140:
                    season = "Primavera Verdadera"
                else:
                    season = "Otoño Verdadero"
            else:
                if overall_lightness > 140:
                    season = "Verano Verdadero"
                else:
                    season = "Invierno Verdadero"

        TENDENCIAS = {
            "Primavera Clara": {
                "palette": ["#FFB6C1", "#FFE4E1", "#98FB98", "#87CEFA", "#F0E68C", "#FFDAB9"],
                "clothes": ["Tonos pastel cálidos", "Durazno suave y verde menta", "Accesorios ligeros y oro claro"],
                "style": "Romántico Fresco", "trend": "Pastel Academia", "trend_desc": "La ligereza absoluta favorece tu falta de sombras.",
                "color_warning": "Atrevete con colores joya ultra-saturados; tu colorimetria soporta fucsias y esmeraldas perfectos."
            },
            "Primavera Verdadera": {
                "palette": ["#FF8A65", "#FFCA28", "#8BC34A", "#26C6DA", "#F44336", "#C68E58"],
                "clothes": ["Tonos cálidos y claros (coral, turquesa cálido)", "Amarillo dorado y rojo amapola", "Accesorios en oro amarillo brillante"],
                "style": "Preppy / Alegre", "trend": "Vibrant Core", "trend_desc": "Colores cálidos y nítidos sin rastros de gris o polvo te iluminan.",
                "color_warning": "Un collar dorado o un labial coral calido reavivara tu brillo primaveral al instante."
            },
            "Primavera Brillante": {
                "palette": ["#FF1493", "#00FF00", "#00FFFF", "#FF4500", "#FFFF00", "#1E90FF"],
                "clothes": ["Colores saturadísimos contrastantes", "Fucsia brillante y verde neón suave", "Dorado de alto brillo"],
                "style": "Avant-Garde / Urbano", "trend": "Neon Minimal", "trend_desc": "Tu intenso contraste natural permite llevar saturaciones al máximo.",
                "color_warning": "Usa el alto contraste a tu favor: bloquea un color vibrante como el fucsia con un turquesa."
            },
            "Verano Claro": {
                "palette": ["#E6E6FA", "#FFF0F5", "#F0F8FF", "#FFE4E1", "#E0FFFF", "#F5F5DC"],
                "clothes": ["Colores apolvados fríos", "Gris perla y lavanda pálido", "Plata brillante ligera"],
                "style": "Soft Chic", "trend": "Balletcore", "trend_desc": "Tejidos vaporosos se funden perfectamente con tu luz.",
                "color_warning": "Tus aliados son detalles en plata; haran brillar tus tonos frios sin endurecer tu rostro."
            },
            "Verano Verdadero": {
                "palette": ["#B0C4DE", "#FFB6C1", "#ADD8E6", "#778899", "#D8BFD8", "#6495ED"],
                "clothes": ["Colores frescos, gris medio", "Lavanda, azul empolvado y rosa", "Plata mate"],
                "style": "Minimalista Clásico", "trend": "Quiet Luxury", "trend_desc": "El equilibrio de temperatura fría resalta tu profesionalismo.",
                "color_warning": "Manten el contraste bajo combinando diferentes tonos de azul para una elegancia relajada."
            },
            "Verano Suave": {
                "palette": ["#8FBC8F", "#BC8F8F", "#708090", "#DDA0DD", "#B0E0E6", "#A9A9A9"],
                "clothes": ["Tonos ceniza y apagados", "Rosa viejo y verde salvia", "Metales mate oxidados"],
                "style": "Boho Desestructurado", "trend": "Earthy Soft", "trend_desc": "Mientras más suave el color, más resalta tu sofisticación.",
                "color_warning": "Un maquillaje en tonos malva polvo conectara perfectamente con la sutileza de tu mirada."
            },
            "Otoño Suave": {
                "palette": ["#D2B48C", "#C19A6B", "#8F9779", "#BDB76B", "#CD853F", "#A0522D"],
                "clothes": ["Mostaza suave, terracota claro", "Tweed, gamuza clara", "Bronce desgastado"],
                "style": "Cottagecore", "trend": "Vanilla Girl", "trend_desc": "Cero contraste genera un look suave, eterno y acogedor.",
                "color_warning": "Añade textura (como lino o gamuza) en colores terrosos para enriquecer tu bajo contraste."
            },
            "Otoño Verdadero": {
                "palette": ["#8B4513", "#556B2F", "#D2691E", "#DAA520", "#B22222", "#FF8C00"],
                "clothes": ["Verde musgo, óxido, calabaza", "Cafés oscuros ricos", "Oro cálido y bronce"],
                "style": "Safari / Vintage", "trend": "Old Money", "trend_desc": "Tonos tierra orgánicos armonizan perfectamente con tu piel cálida.",
                "color_warning": "El metal bronce avejentado en tus accesorios resaltara magicamente los matices calidos de tu piel."
            },
            "Otoño Profundo": {
                "palette": ["#5C4033", "#800000", "#006400", "#4B0082", "#2F4F4F", "#8B0000"],
                "clothes": ["Marrón chocolate y verde bosque profundo", "Berenjena oscuro", "Metales oscuros ahumados"],
                "style": "Dark Academia", "trend": "Grunge Chic", "trend_desc": "Colores densos y profundos no te apagan, sino que te iluminan.",
                "color_warning": "Aplica colores oscuros y ricos; un verde bosque profundo destacara tus ojos notablemente."
            },
            "Invierno Profundo": {
                "palette": ["#000000", "#4B0082", "#800080", "#00008B", "#8B0000", "#013220"],
                "clothes": ["Negro azabache profundo", "Azul noche oscuro, borgoña intenso", "Plata pesada y oro blanquecino"],
                "style": "Dramático Oscuro", "trend": "Vampy Core", "trend_desc": "La oscuridad saturada es tu lona; te ves enigmática y real.",
                "color_warning": "Al vestirte oscuro, acompañalo de un labial burdeos frio o joyas de plata pura."
            },
            "Invierno Verdadero": {
                "palette": ["#000000", "#FFFFFF", "#C21807", "#000080", "#FF00FF", "#00FFFF"],
                "clothes": ["Blanco puro brillante", "Rojo y azul real eléctrico", "Plata fina"],
                "style": "Minimalismo Estricto", "trend": "Corporate Core", "trend_desc": "Colores puros fuertes sin un ápice de calidez resaltan.",
                "color_warning": "El contraste es tu arma secreta: blanco puro y negro resaltaran tu claridad fria."
            },
            "Invierno Brillante": {
                "palette": ["#FF007F", "#1E90FF", "#00FA9A", "#FF1493", "#FFFF00", "#E0B0FF"],
                "clothes": ["Color fucsia puro", "Bloques de colores hielo", "Destellos plateados brillantes"],
                "style": "Homogeneidad Modernista", "trend": "Y2K / Bright Avant-Garde", "trend_desc": "Ese alto contraste soporta brillo intenso natural.",
                "color_warning": "Atrevete con colores joya ultra-saturados; tu colorimetria soporta fucsias y esmeraldas perfectos."
            }
        }

        info = TENDENCIAS[season]
        color_warning = info["color_warning"]

        # ─── Cálculo de confianza del árbol de decisiones (componente 2) ───
        # Factor A: margen del Hue respecto al rango cálido (11-22)
        hue_half_range = 5.5  # (22-11)/2
        if is_warm_skin:
            hue_margin = float(np.clip(min(skin_hue - 11, 22 - skin_hue) / hue_half_range, 0.0, 1.0))
        else:
            dist_from_warm = min(abs(int(skin_hue) - 11), abs(int(skin_hue) - 22))
            hue_margin = float(np.clip(dist_from_warm / hue_half_range, 0.0, 1.0))

        # Factor B: margen del contraste respecto a sus umbrales (45 y 85)
        if contrast > 85:
            contrast_margin = float(np.clip((contrast - 85) / 100.0, 0.0, 1.0))
        elif contrast < 45:
            contrast_margin = float(np.clip((45 - contrast) / 45.0, 0.0, 1.0))
        else:  # zona media: distancia al borde más cercano
            contrast_margin = float(np.clip(min(contrast - 45, 85 - contrast) / 20.0, 0.0, 1.0))

        # Factor C: margen de la luminosidad general respecto a sus umbrales
        if overall_lightness > 160:
            lightness_margin = float(np.clip((overall_lightness - 160) / 95.0, 0.0, 1.0))
        elif overall_lightness < 100:
            lightness_margin = float(np.clip((100 - overall_lightness) / 100.0, 0.0, 1.0))
        else:
            lightness_margin = float(np.clip(abs(overall_lightness - 140) / 40.0, 0.0, 1.0))

        threshold_score = (hue_margin * 0.40) + (contrast_margin * 0.40) + (lightness_margin * 0.20)
        threshold_score = float(np.clip(threshold_score, 0.0, 1.0))

        return season, info["palette"], info["clothes"], info["style"], info["trend"], info["trend_desc"], color_warning, threshold_score

    def generate_ai_fashion_advice(self, season, skin_tone_label, skin_hex, hair_hex, eye_hex, fav_color=None, fav_style=None):
        """Genera recomendaciones únicas usando Gemini"""
        if not GEMINI_API_KEY:
            return None
            
        preferences_text = ""
        if fav_color or fav_style:
            preferences_text = "\nPreferencias y contexto del cliente:"
            if fav_color:
                 preferences_text += f"\n- Su color favorito: {fav_color}"
            if fav_style:
                 preferences_text += f"\n- Su Estilo de Moda: {fav_style}"
            preferences_text += "\n\nCRÍTICO: Debes integrar TODO en tu consejo. Genera recomendaciones donde mezcles prendas clave de su 'Estilo de Moda', pero sugiere piezas o colores que enfaticen maravillosamente su 'Tono de piel'. Si es posible, incluye prendas en su 'color favorito' y explica por qué en ese color particular resalta los subtonos de su piel."

        prompt = f"""
        Actúa como un asesor de imagen personal amigable, cercano y fácil de entender.
        Tengo un cliente con las siguientes características:
        - Estación de Colorimetría: {season}
        - Tono de piel: {skin_tone_label}
        - Color de cabello (hex): {hair_hex}
        - Color de ojos (hex): {eye_hex}
        {preferences_text}
        
        Basado en su colorimetría natural y preferencias, genera una recomendación de estilo de ropa para su día a día.
        MUY IMPORTANTE: 
        1. NO uses términos académicos de moda ni jerga compleja de alta costura o vanguardia.
        2. BAJO NINGUNA CIRCUNSTANCIA uses o escribas códigos hexadecimales de colores (como #FFFFFF) en tu respuesta. Si te refieres a un color, usa sus nombres comunes y coloquiales en español (ej: verde esmeralda, azul marino, rojo cereza).
        
        Debes responder estrictamente con un JSON usando esta estructura:
        {{
            "clothes": [
                "Recomendación de prenda 1 (ropa de uso diario, amigable y clara)",
                "Recomendación de prenda 2 (casual y favorecedora para su contraste)",
                "Recomendación de prenda o accesorio 3 (un detalle que sume a su estación)"
            ],
            "style": "Nombre de un estilo cotidiano (ej: Casual Elegante, Urbano, Romántico)",
            "trend": "Una tendencia actual pero fácil de llevar",
            "trend_desc": "Breve explicación coloquial (en 2 líneas como a un amigo) de por qué esta sugerencia hace resaltar su piel y sus ojos naturalmente.",
            "color_warning": "Un 'Hack de Estilo' o consejo estrella único (1 o 2 líneas), enseñándole un truco secreto para hacer resaltar el color específico de sus ojos o su cabello utilizando uno de los tonos de su nueva estación."
        }}
        """
        try:
            model = genai.GenerativeModel("gemini-2.0-flash")
            response = model.generate_content(
                prompt,
                generation_config={"response_mime_type": "application/json"}
            )
            return json.loads(response.text)
        except Exception as e:
            print(f"Error generando IA: {e}")
            return None

    def get_roi_color(self, image, pt, size, h, w):
        """Extrae el color de un ROI seguro alrededor de un punto"""
        x, y = pt
        y1, y2 = max(0, y - size), min(h, y + size)
        x1, x2 = max(0, x - size), min(w, x + size)
        roi = image[y1:y2, x1:x2]
        if roi.size == 0: 
            return np.array([0, 0, 0])
        return self.extract_dominant_color(roi)

    def analyze(self, image_stream, user_prefs=None):
        file_bytes = np.frombuffer(image_stream.read(), np.uint8)
        image = cv2.imdecode(file_bytes, cv2.IMREAD_COLOR)
        
        if image is None: return {"error": "No se pudo decodificar la imagen"}

        image_rgb = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
        h, w, _ = image.shape

        skin_tone_label = None
        skin_color_stone = None
        # Integración con SkinToneClassifier
        try:
            with tempfile.NamedTemporaryFile(suffix=".jpg", delete=False) as tmp:
                temp_file_path = tmp.name
            
            cv2.imwrite(temp_file_path, image)
            stone_result = stone.process(temp_file_path, image_type="color", tone_palette="perla")
            
            if stone_result.get("faces") and len(stone_result["faces"]) > 0:
                face_data = stone_result["faces"][0]
                hex_skin = face_data.get("skin_tone")
                if hex_skin:
                    hex_color = hex_skin.lstrip('#')
                    r, g, b = tuple(int(hex_color[i:i+2], 16) for i in (0, 2, 4))
                    skin_color_stone = np.array([b, g, r])
                    skin_tone_label = f"{face_data.get('tone_label', '')} (Paleta PERLA)"
            
            os.remove(temp_file_path)
        except Exception as e:
            print(f"Advertencia: SkinToneClassifier falló ({e}), usando fallback.")

        # Procesar con MediaPipe Face Landmarker
        mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=image_rgb)
        detection_result = self.face_landmarker.detect(mp_image)

        if not detection_result.face_landmarks:
            return {"error": "No se detectó un rostro claro. Intenta inclinarte menos o mejorar la luz."}

        landmarks = detection_result.face_landmarks[0]

        def get_pt(idx):
            if idx >= len(landmarks): return (0, 0)
            return int(landmarks[idx].x * w), int(landmarks[idx].y * h)

        # Calculamos una escala de referencia basada en el tamaño real del rostro detectado
        # Usamos la distancia entre el mentón (152) y la frente (10)
        p10 = get_pt(10)
        p152 = get_pt(152)
        face_height = max(1, abs(p152[1] - p10[1]))

        try:
            # Piel
            if skin_color_stone is not None:
                skin_color = skin_color_stone
            else:
                # Opcional fallback de MediaPipe si stone falló
                skin_color1 = self.get_roi_color(image, get_pt(50), 10, h, w)
                skin_color2 = self.get_roi_color(image, get_pt(280), 10, h, w)
                skin_color_front = self.get_roi_color(image, get_pt(151), 10, h, w)
                skin_color = ((skin_color1 + skin_color2 + skin_color_front) / 3).astype(int)

            # Ojos: Extraer iris evitando la pupila central
            try:
                eye_samples = []
                # MediaPipe provee puntos detallados del iris (468-472 izq, 473-477 der)
                if len(landmarks) > 477:
                    # Muestreamos puntos desplazados del centro (468/473) hacia los bordes
                    # para capturar el color del iris y no de la pupila
                    for c_idx, e_idx in [(468, 469), (468, 471), (473, 474), (473, 476)]:
                        p_c = get_pt(c_idx)
                        p_e = get_pt(e_idx)
                        # Punto intermedio entre centro (pupila) y borde del iris
                        sample_pt = ((p_c[0] + p_e[0]) // 2, (p_c[1] + p_e[1]) // 2)
                        color = self.get_roi_color(image, sample_pt, 2, h, w)
                        
                        # Filtro: Ignorar muestras demasiado oscuras (pupila/sombras) o brillantes (reflejos)
                        if 30 < np.mean(color) < 225:
                            eye_samples.append(color)
                
                if eye_samples:
                    eyes_color = np.median(eye_samples, axis=0).astype(int)
                else:
                    # Fallback si no hay detección precisa: promediar zona central del ojo
                    p159 = get_pt(159)
                    p145 = get_pt(145)
                    p386 = get_pt(386)
                    p374 = get_pt(374)
                    c_l = ((p159[0]+p145[0])//2, (p159[1]+p145[1])//2)
                    c_r = ((p386[0]+p374[0])//2, (p386[1]+p374[1])//2)
                    eyes_color = ((self.get_roi_color(image, c_l, 4, h, w) + self.get_roi_color(image, c_r, 4, h, w)) / 2).astype(int)
            except:
                eyes_color = np.array([40, 30, 20]) # Marrón oscuro de seguridad

            # Cabello: Muestrear múltiples puntos por encima de la frente para evitar sombras o piel
            # Landmark 10 es el centro, 109 izquierda, 338 derecha (frente superior)
            hair_candidates = [10, 109, 338]
            hair_samples = []
            
            for idx in hair_candidates:
                base_pt = get_pt(idx)
                # Subimos un 15% del tamaño del rostro para entrar en el cabello
                sample_pt = (base_pt[0], max(0, base_pt[1] - int(face_height * 0.15)))
                color = self.get_roi_color(image, sample_pt, 10, h, w)
                
                # Ignorar si es demasiado oscuro (posible fondo) o demasiado claro (brillo extremo)
                if 15 < np.mean(color) < 245:
                    hair_samples.append(color)
            
            if hair_samples:
                # Usamos la mediana para evitar valores atípicos (como una mecha de otro color o fondo)
                hair_color = np.median(hair_samples, axis=0).astype(int)
            else:
                # Fallback al punto central original si los filtros fallan
                hair_pt = (p10[0], max(0, p10[1] - int(face_height * 0.10)))
                hair_color = self.get_roi_color(image, hair_pt, 12, h, w)

        except Exception as e:
            return {"error": f"Error al extraer colores precisos: {str(e)}"}

        # ─── Componente 1: Dispersión de muestras de cabello (50% del score final) ───
        # Std dev baja = muestras consistentes = alta confianza
        if len(hair_samples) >= 2:
            hair_std = float(np.mean(np.std(hair_samples, axis=0)))  # std promedio en BGR
            dispersion_score = float(np.clip(1.0 - (hair_std / 60.0), 0.0, 1.0))
        else:
            dispersion_score = 0.5  # solo 1 muestra: confianza media

        # ─── Componente 3: Calidad de landmarks (15% del score final) ───
        # MediaPipe detecta hasta 478 puntos; más puntos = rostro más visible
        MEDIAPIPE_MAX_LANDMARKS = 478
        landmark_score = float(np.clip(len(landmarks) / MEDIAPIPE_MAX_LANDMARKS, 0.0, 1.0))

        season, palette, clothes, style, trend, trend_desc, color_warning, threshold_score = self.determine_season(skin_color, eyes_color, hair_color)

        user_prefs = user_prefs or {}
        fav_color_raw = user_prefs.get('favoriteColor')
        fav_style_raw = user_prefs.get('favoriteStyle')
        # Soporte de selección múltiple: convertir array a string legible
        fav_color = ', '.join(fav_color_raw) if isinstance(fav_color_raw, list) else fav_color_raw
        fav_style = ', '.join(fav_style_raw) if isinstance(fav_style_raw, list) else fav_style_raw

        # Generación de IA
        ai_advice = self.generate_ai_fashion_advice(
            season=season,
            skin_tone_label=skin_tone_label,
            skin_hex=self.get_color_name_and_hex(skin_color),
            hair_hex=self.get_color_name_and_hex(hair_color),
            eye_hex=self.get_color_name_and_hex(eyes_color),
            fav_color=fav_color,
            fav_style=fav_style
        )
        
        if ai_advice:
            clothes = ai_advice.get("clothes", clothes)
            style = ai_advice.get("style", style)
            trend = ai_advice.get("trend", trend)
            trend_desc = ai_advice.get("trend_desc", trend_desc)
            if "color_warning" in ai_advice:
                color_warning = ai_advice["color_warning"]

        # ─── Score final de confianza ponderado ───
        # 50% dispersión de muestras + 35% distancia al umbral + 15% calidad landmarks
        confidence = round(
            (dispersion_score * 0.50) +
            (threshold_score  * 0.35) +
            (landmark_score   * 0.15),
            4
        )

        return {
            "success": True,
            "prediction": {
                "season": season,
                "confidence": confidence,
                "palette": palette,
                "clothes": clothes,
                "detected_colors": {
                    "skin": self.get_color_name_and_hex(skin_color),
                    "skin_tone_label": skin_tone_label,
                    "hair": self.get_color_name_and_hex(hair_color),
                    "eyes": self.get_color_name_and_hex(eyes_color)
                },
                "fashion": {
                    "style": style,
                    "trend": trend,
                    "trend_desc": trend_desc,
                    "color_warning": color_warning
                }
            }
        }
