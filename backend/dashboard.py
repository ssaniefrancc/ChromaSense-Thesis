import streamlit as st
import pandas as pd
import plotly.express as px
from sqlalchemy import create_engine
import os
from dotenv import load_dotenv

# --- Configuración de Página ---
st.set_page_config(
    page_title="ChromaSense Analytics",
    page_icon="✨",
    layout="wide",
    initial_sidebar_state="expanded"
)

# --- Cargar entorno ---
load_dotenv()
DATABASE_URL = os.getenv("DATABASE_URL")

# --- Estilo CSS para modo oscuro premium ---
st.markdown("""
    <style>
    .stApp {
        background-color: #0e1117;
    }
    div[data-testid="stMetricValue"] {
        color: #8b5cf6;
    }
    .main-header {
        font-family: 'Outfit', sans-serif;
        background: linear-gradient(to right, #fff, #94a3b8);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        font-size: 3rem;
        font-weight: 700;
        margin-bottom: 2rem;
    }
    </style>
    """, unsafe_allow_html=True)

# --- Conexión a Base de Datos ---
@st.cache_resource
def get_engine():
    """Crea el motor de conexión a la base de datos."""
    return create_engine(DATABASE_URL)

@st.cache_data(ttl=300) # Caché de 5 minutos
def load_data():
    """Lee las sesiones de la base de datos y las carga en un DataFrame."""
    try:
        engine = get_engine()
        # Leemos la tabla de sesiones
        df = pd.read_sql("SELECT * FROM analysis_sessions", engine)
        # Convertimos la fecha a datetime de pandas
        if 'created_at' in df.columns:
            df['created_at'] = pd.to_datetime(df['created_at'])
        return df
    except Exception as e:
        st.error(f"⚠️ No se pudo conectar a la base de datos: {e}")
        return pd.DataFrame()

# --- Sidebar ---
with st.sidebar:
    st.image("https://placehold.co/200x200/1e1e1e/8b5cf6?text=ChromaSense", width='stretch')
    st.markdown("### 📊 Panel de Control")
    st.info("Este dashboard permite analizar el comportamiento de los usuarios y la precisión de la IA en tiempo real.")
    
    if st.button("🔄 Refrescar Datos"):
        st.cache_data.clear()
        st.rerun()

# --- Dashboard Principal ---
st.markdown('<h1 class="main-header">✨ Analytics Dashboard</h1>', unsafe_allow_html=True)

df = load_data()

if df.empty:
    st.warning("📭 Todavía no hay sesiones registradas en la base de datos.")
    st.stop()

# --- Métricas Clave (KPIs) ---
kpi1, kpi2, kpi3, kpi4 = st.columns(4)

with kpi1:
    st.metric("Total de Análisis", len(df))
with kpi2:
    avg_rating = df['final_rating'].mean()
    st.metric("Satisfacción Promedio", f"{avg_rating:.1f} / 5" if not pd.isna(avg_rating) else "N/A")
with kpi3:
    if not df['detected_season'].isna().all():
        top_season = df['detected_season'].value_counts().idxmax()
        st.metric("Estación más Común", top_season)
    else:
        st.metric("Estación más Común", "N/A")
with kpi4:
    active_users = df['user_name'].nunique()
    st.metric("Usuarios Únicos", active_users)

st.divider()

# --- Visualizaciones ---
col_left, col_right = st.columns([1, 1])

with col_left:
    st.subheader("🌈 Distribución de Estaciones")
    if not df['detected_season'].isna().all():
        fig_pie = px.pie(
            df, 
            names='detected_season', 
            hole=0.5,
            color_discrete_sequence=px.colors.qualitative.Pastel
        )
        fig_pie.update_layout(paper_bgcolor='rgba(0,0,0,0)', plot_bgcolor='rgba(0,0,0,0)', font_color="white")
        st.plotly_chart(fig_pie, width='stretch')
    else:
        st.info("No hay datos de estaciones todavía.")

with col_right:
    st.subheader("⭐ Distribución de Calificaciones")
    if not df['final_rating'].isna().all():
        fig_bar = px.histogram(
            df, 
            x='final_rating',
            nbins=5,
            color_discrete_sequence=['#8b5cf6'],
            labels={'final_rating': 'Calificación', 'count': 'Frecuencia'}
        )
        fig_bar.update_layout(paper_bgcolor='rgba(0,0,0,0)', plot_bgcolor='rgba(0,0,0,0)', font_color="white")
        st.plotly_chart(fig_bar, width='stretch')
    else:
        st.info("No hay calificaciones registradas.")

st.divider()

# --- Tabla de Datos ---
st.subheader("📋 Registro de Sesiones")
# Limpiamos columnas pesadas para la vista de tabla
clean_df = df.drop(columns=['color_palette', 'initial_survey_data'], errors='ignore')
st.dataframe(
    clean_df.sort_values(by='created_at', ascending=False),
    use_container_width=True,
    column_config={
        "photo_filepath": st.column_config.ImageColumn("Foto"),
        "created_at": "Fecha y Hora"
    }
)

# --- Exportación ---
st.sidebar.markdown("---")
csv = df.to_csv(index=False).encode('utf-8')
st.sidebar.download_button(
    label="📥 Exportar Datos (CSV)",
    data=csv,
    file_name='reporte_colorimetria.csv',
    mime='text/csv',
    width='stretch'
)

st.sidebar.caption("ChromaSense v1.0 | Dashboard de Investigación")
