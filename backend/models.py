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
