from datetime import datetime
from database import db
from sqlalchemy import CheckConstraint

class AnalysisSession(db.Model):
    __tablename__ = 'analysis_sessions'
    
    id = db.Column(db.Integer, primary_key=True)
    
    # Información del usuario
    user_name = db.Column(db.String(100), nullable=True)
    
    # Encuesta de diagnóstico inicial
    initial_survey_data = db.Column(db.JSON, nullable=True)
    
    # Resultados del análisis del Motor IA
    photo_filepath = db.Column(db.String(255), nullable=True)
    detected_season = db.Column(db.String(50), nullable=True, index=True)
    color_palette = db.Column(db.JSON, nullable=True)
    ai_recommendations = db.Column(db.Text, nullable=True)
    
    # Resultado general de la experiencia (Encuesta final)
    final_rating = db.Column(db.Integer, nullable=True)
    rating_is_demo = db.Column(db.Boolean, nullable=False, server_default=db.false())
    final_comments = db.Column(db.Text, nullable=True)

    __table_args__ = (
        CheckConstraint('final_rating >= 1 AND final_rating <= 5', name='check_rating_range'),
    )
    
    # Metadatos del sistema
    created_at = db.Column(db.DateTime, default=datetime.utcnow, index=True)

    def to_dict(self):
        return {
            'id': self.id,
            'user_name': self.user_name,
            'initial_survey_data': self.initial_survey_data,
            'photo_filepath': self.photo_filepath,
            'detected_season': self.detected_season,
            'color_palette': self.color_palette,
            'ai_recommendations': self.ai_recommendations,
            'final_rating': self.final_rating,
            'final_comments': self.final_comments,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }


class ReferenceImageSample(db.Model):
    """Imagen de referencia y salida heurística, separadas de sesiones reales."""

    __tablename__ = 'reference_image_samples'

    id = db.Column(db.Integer, primary_key=True)
    image_sha256 = db.Column(db.String(64), nullable=False, unique=True, index=True)
    image_filename = db.Column(db.String(255), nullable=False)
    photo_filepath = db.Column(db.String(255), nullable=False)
    predicted_season = db.Column(db.String(50), nullable=True, index=True)
    confirmed_season = db.Column(db.String(50), nullable=True, index=True)
    label_status = db.Column(db.String(40), nullable=False, default='heuristic_unvalidated')
    detected_colors = db.Column(db.JSON, nullable=True)
    chromatic_profile = db.Column(db.JSON, nullable=True)
    seasonal_palette = db.Column(db.JSON, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False, index=True)

class ReferenceSimulatedRating(db.Model):
    """Demonstration ratings kept separate from actual survey responses."""
    __tablename__ = 'reference_simulated_ratings'

    reference_id = db.Column(db.Integer, db.ForeignKey('reference_image_samples.id'), primary_key=True)
    rating = db.Column(db.Integer, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    __table_args__ = (
        CheckConstraint('rating >= 1 AND rating <= 5', name='check_simulated_rating_range'),
    )

class ParticipantSession(db.Model):
    """Participant sessions confirmed by the study owner, linked to source images."""
    __tablename__ = 'participant_sessions'

    id = db.Column(db.Integer, primary_key=True)
    participant_code = db.Column(db.String(32), nullable=False, unique=True)
    display_name = db.Column(db.String(100), nullable=True)
    reference_id = db.Column(db.Integer, db.ForeignKey('reference_image_samples.id'), nullable=False, unique=True)
    registered_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
