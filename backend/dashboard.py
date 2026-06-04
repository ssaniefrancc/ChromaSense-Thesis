import streamlit as st
import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
from sqlalchemy import create_engine
import os
import json
from dotenv import load_dotenv
from datetime import datetime, timedelta

# --- Configuración de Página ---
st.set_page_config(
    page_title="ChromaSense Premium Analytics",
    page_icon="✨",
    layout="wide",
    initial_sidebar_state="expanded"
)

# --- Cargar entorno ---
load_dotenv()
DATABASE_URL = os.getenv("DATABASE_URL")

# --- Estilo CSS Premium ---
st.markdown("""
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;700&display=swap" rel="stylesheet">
    
    <style>
    /* Estilo General */
    .stApp {
        background-color: #0e1117;
        font-family: 'Outfit', sans-serif;
    }
    
    /* Headers */
    .main-header {
        background: linear-gradient(to right, #fff, #a855f7);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        font-size: 3.5rem;
        font-weight: 700;
        margin-bottom: 0.5rem;
    }
    .sub-header {
        color: #94a3b8;
        font-size: 1.1rem;
        margin-bottom: 2rem;
    }
    
    /* Tarjetas Glassmorphism */
    .glass-card {
        background: rgba(255, 255, 255, 0.03);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 15px;
        padding: 20px;
        backdrop-filter: blur(10px);
        margin-bottom: 20px;
    }
    
    /* Métricas */
    div[data-testid="stMetric"] {
        background: rgba(139, 92, 246, 0.05);
        border: 1px solid rgba(139, 92, 246, 0.2);
        border-radius: 12px;
        padding: 15px 20px;
    }
    div[data-testid="stMetricValue"] {
        color: #a855f7;
        font-size: 2rem !important;
    }
    div[data-testid="stMetricLabel"] {
        color: #94a3b8;
    }
    
    /* Tabs Customization */
    .stTabs [data-baseweb="tab-list"] {
        gap: 24px;
        background-color: transparent;
    }
    .stTabs [data-baseweb="tab"] {
        height: 50px;
        background-color: transparent;
        border: none;
        color: #94a3b8;
        font-weight: 600;
        font-size: 16px;
    }
    .stTabs [aria-selected="true"] {
        color: #a855f7 !important;
        border-bottom: 2px solid #a855f7 !important;
    }
    
    /* Swatches */
    .color-swatch {
        display: inline-block;
        width: 40px;
        height: 40px;
        border-radius: 8px;
        margin-right: 10px;
        border: 1px solid rgba(255,255,255,0.1);
    }
    
    /* Session Card */
    .report-card {
        background: linear-gradient(135deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.01) 100%);
        border-radius: 20px;
        padding: 30px;
        border: 1px solid rgba(255,255,255,0.1);
    }
    
    .report-card ul {
        padding-left: 20px;
        color: #e2e8f0;
    }
    
    .report-card li {
        margin-bottom: 8px;
    }
    
    .rec-label {
        color: #a855f7;
        font-weight: 600;
        margin-top: 15px;
        display: block;
    }
    </style>
    """, unsafe_allow_html=True)

# --- Helpers ---
def hex_to_rgb(hex_color):
    hex_color = hex_color.lstrip('#')
    return tuple(int(hex_color[i:i+2], 16) for i in (0, 2, 4))

@st.cache_resource
def get_engine():
    return create_engine(DATABASE_URL)

@st.cache_data(ttl=10) # Reducido a 10 segundos para que sea casi en tiempo real
def load_data():
    try:
        engine = get_engine()
        df = pd.read_sql("SELECT * FROM analysis_sessions", engine)
        if 'created_at' in df.columns:
            df['created_at'] = pd.to_datetime(df['created_at'])
        
        # Parsear JSON de color_palette
        def parse_colors(row):
            if isinstance(row, str):
                try: 
                    data = json.loads(row)
                    # Si es el nuevo formato {"detected": {...}, "seasonal": [...]}
                    if isinstance(data, dict) and "detected" in data:
                        return data
                    # Si es el formato viejo (lista directa)
                    elif isinstance(data, list):
                        return {"seasonal": data, "detected": {}}
                    return data
                except: return {"seasonal": [], "detected": {}}
            elif isinstance(row, dict):
                return row
            return {"seasonal": [], "detected": {}}
        
        df['colors_parsed'] = df['color_palette'].apply(parse_colors)
        return df
    except Exception as e:
        st.error(f"⚠️ Error de base de datos: {e}")
        return pd.DataFrame()

# --- Sidebar Filters ---
df_raw = load_data()

with st.sidebar:
    st.image("https://placehold.co/200x200/1e1e1e/a855f7?text=ChromaSense", width=200)
    st.markdown("### 🛠️ Filtros de Análisis")
    
    if not df_raw.empty:
        # Filtro de Fecha
        min_date = df_raw['created_at'].min().date()
        max_date = df_raw['created_at'].max().date()
        date_range = st.date_input("Rango de Fechas", [min_date, max_date])
        
        # Evitar IndexError si el usuario solo ha seleccionado la fecha de inicio
        start_date = date_range[0]
        end_date = date_range[1] if len(date_range) > 1 else max_date

        # Filtro de Estación
        seasons = sorted(df_raw['detected_season'].dropna().unique())
        selected_seasons = st.multiselect("Estaciones", seasons, default=seasons)
        
        # Filtro de Calificación
        min_rating = st.slider("Calificación Mínima (0 = Sin calificar)", 0, 5, 0)
        
        # Aplicar filtros
        df = df_raw[
            (df_raw['created_at'].dt.date >= start_date) & 
            (df_raw['created_at'].dt.date <= end_date) &
            (df_raw['detected_season'].isin(selected_seasons)) &
            (df_raw['final_rating'].fillna(0) >= min_rating)
        ]
    else:
        df = df_raw

    st.divider()
    # st.markdown("### ⏰ Ajuste Horario")
    # tz_offset = st.slider("Desfase (Horas)", -12, 12, 0)
    
    if st.button("🔄 Refrescar Dataset"):
        st.cache_data.clear()
        st.cache_resource.clear()
        st.rerun()

    auto_refresh = st.checkbox("Auto-refrescar (30s)", value=True)

# --- Header ---
st.markdown('<h1 class="main-header">✨ ChromaSense Analytics</h1>', unsafe_allow_html=True)
st.markdown('<p class="sub-header">Plataforma avanzada de investigación en colorimetría e inteligencia artificial.</p>', unsafe_allow_html=True)

# Lógica de Auto-refresco manual (si no quieres instalar librerías extra)
if auto_refresh:
    try:
        from streamlit_autorefresh import st_autorefresh
        # Refresca la app cada 30 segundos automáticamente
        st_autorefresh(interval=30000, key="data_refresh_timer")
    except ImportError:
        st.sidebar.warning("⚠️ La función de auto-refresco requiere una librería adicional. Ejecuta: `pip install streamlit-autorefresh` en tu terminal.")
        auto_refresh = False

if df.empty:
    st.warning("📭 No hay datos que coincidan con los filtros seleccionados.")
    st.stop()

# --- Tabs ---
tab1, tab2, tab3 = st.tabs(["🌍 General Overview", "🔬 Color Science", "🔍 Session Explorer"])

# --- TAB 1: GENERAL OVERVIEW ---
with tab1:
    # KPIs
    kpi1, kpi2, kpi3, kpi4 = st.columns(4)
    with kpi1:
        st.metric("Total Análisis", len(df))
    with kpi2:
        avg_rt = df['final_rating'].mean()
        st.metric("Satisfacción", f"{avg_rt:.1f} / 5" if not pd.isna(avg_rt) else "N/A")
    with kpi3:
        top_s = df['detected_season'].value_counts().idxmax() if not df['detected_season'].isna().all() else "N/A"
        st.metric("Estación Top", top_s)
    with kpi4:
        usuarios = df['user_name'].nunique()
        st.metric("Usuarios Únicos", usuarios)

    # Aplicar el ajuste de hora (Desactivado ya que solo mostramos fechas)
    # df['created_at'] = df['created_at'] + timedelta(hours=tz_offset)
    
    st.markdown("<br>", unsafe_allow_html=True)
    
    c1, c2 = st.columns([2, 1])
    
    with c1:
        st.subheader("📈 Crecimiento de Sesiones")
        df_daily = df.set_index('created_at').resample('D').size().reset_index(name='count')
        fig_line = px.line(df_daily, x='created_at', y='count', 
                          color_discrete_sequence=['#a855f7'],
                          labels={'count': 'Sesiones', 'created_at': 'Fecha'})
        fig_line.update_layout(paper_bgcolor='rgba(0,0,0,0)', plot_bgcolor='rgba(0,0,0,0)', 
                              font_color="white", hovermode="x unified")
        fig_line.update_xaxes(tickformat="%d/%m/%Y")
        st.plotly_chart(fig_line, width='stretch')

    with c2:
        st.subheader("🌈 Distribución")
        fig_donut = px.pie(df, names='detected_season', hole=0.6,
                          color_discrete_sequence=px.colors.qualitative.Vivid)
        fig_donut.update_layout(paper_bgcolor='rgba(0,0,0,0)', plot_bgcolor='rgba(0,0,0,0)', 
                               font_color="white", showlegend=False)
        st.plotly_chart(fig_donut, width='stretch')

# --- TAB 2: COLOR SCIENCE ---
with tab2:
    st.subheader("🧪 Análisis Técnico de la Muestra")
    st.info("Esta sección visualiza la distribución cromática de los usuarios analizados.")
    
    # Extraer colores para el gráfico 3D
    color_data = []
    for _, row in df.iterrows():
        p = row['colors_parsed']
        d = p.get('detected', {}) if isinstance(p, dict) else {}
        
        if d and 'skin' in d:
            rgb = hex_to_rgb(d['skin'])
            color_data.append({
                'R': rgb[0], 'G': rgb[1], 'B': rgb[2],
                'Hex': d['skin'],
                'Season': row['detected_season'],
                'User': row['user_name']
            })
    
    if color_data:
        df_colors = pd.DataFrame(color_data)
        
        # Gráfico 3D de Pieles
        fig_3d = px.scatter_3d(df_colors, x='R', y='G', z='B',
                              color='Season',
                              hover_data=['User', 'Hex'],
                              title="Mapa 3D de Tonos de Piel Detectados")
        fig_3d.update_layout(scene_bgcolor='#0e1117', paper_bgcolor='rgba(0,0,0,0)', 
                            font_color="white", margin=dict(l=0, r=0, b=0, t=40))
        st.plotly_chart(fig_3d, width='stretch')
        
        # Histogramas de Luminosidad
        st.markdown("---")
        st.subheader("亮度 Luminosidad por Estación")
        fig_box = px.box(df_colors, x='Season', y='G', color='Season',
                        labels={'G': 'Luminosidad (Canal Verde)'},
                        title="Distribución de Brillo por Estación")
        fig_box.update_layout(paper_bgcolor='rgba(0,0,0,0)', plot_bgcolor='rgba(0,0,0,0)', font_color="white")
        st.plotly_chart(fig_box, width='stretch')

        # Galería de Paletas Recientes
        st.markdown("---")
        st.subheader("🎨 Galería de Paletas Recientes")
        cols_pal = st.columns(4)
        recent_analyses = df.sort_values(by='created_at', ascending=False).head(8)
        
        for idx, (_, row) in enumerate(recent_analyses.iterrows()):
            with cols_pal[idx % 4]:
                p = row['colors_parsed']
                d = p.get('detected', {}) if isinstance(p, dict) else {}
                
                if d and 'skin' in d:
                    st.markdown(f"**{row['user_name']}**")
                    html_pal = '<div style="display:flex; gap:2px; height:20px; border-radius:4px; overflow:hidden; margin-bottom:15px;">'
                    for c_key in ['skin', 'eyes', 'hair']:
                        if c_key in d:
                            html_pal += f'<div style="flex:1; background-color:{d[c_key]};" title="{c_key}: {d[c_key]}"></div>'
                    html_pal += '</div>'
                    st.markdown(html_pal, unsafe_allow_html=True)
    else:
        st.warning("No hay suficientes datos de color para generar el análisis técnico.")

# --- TAB 3: SESSION EXPLORER ---
with tab3:
    st.subheader("🕵️ Inspector de Sesiones")
    
    # Tabla interactiva mejorada
    clean_display = df[['id', 'user_name', 'detected_season', 'final_rating', 'created_at']].copy()
    # Formatear la fecha como solo fecha antes de mostrar
    clean_display['created_at'] = clean_display['created_at'].dt.strftime('%d/%m/%Y')
    clean_display.columns = ['ID', 'Usuario', 'Estación', 'Rating', 'Fecha']
    
    # IMPORTANTE: Forzamos la carga fresca y el ordenamiento base por ID para estabilidad
    df_ordered = clean_display.sort_values(by='Fecha', ascending=False).reset_index(drop=True)
    
    selected_event = st.dataframe(
        df_ordered,
        width='stretch',
        hide_index=True,
        on_select="rerun",
        selection_mode="single-row"
    )

    if len(selected_event.selection.rows) > 0:
        # Obtenemos el índice seleccionado en la UI
        row_idx = selected_event.selection.rows[0]
        # Al usar .iloc sobre el mismo dataframe (df_ordered) que pasamos a st.dataframe, 
        # garantizamos que el ID coincida con lo que el usuario está viendo.
        session_id = df_ordered.iloc[row_idx]['ID']
        session_data = df[df['id'] == session_id].iloc[0]
        
        st.markdown("<br>", unsafe_allow_html=True)
        st.markdown(f"### 📄 Reporte Detallado: {session_data['user_name']}")
        
        with st.container():
            col_img, col_info = st.columns([1, 2])
            
            with col_img:
                st.markdown("""
                <div style="display: flex; justify-content: center; align-items: center; height: 100%; min-height: 400px; background-color: rgba(255, 255, 255, 0.03); border-radius: 20px; border: 1px dashed rgba(255, 255, 255, 0.2);">
                    <div style="text-align: center; padding: 20px;">
                        <div style="font-size: 4rem; margin-bottom: 10px;">🔒</div>
                        <h4 style="color: #e2e8f0; margin-bottom: 10px;">Protección de Datos</h4>
                        <p style="color: #94a3b8; font-size: 0.9em; margin-bottom: 0;">Las fotografías están ocultas por motivos de privacidad y seguridad.</p>
                    </div>
                </div>
                """, unsafe_allow_html=True)
            
            with col_info:
                st.markdown(f"""
                <div class="report-card">
                    <h4>Estación Detectada: <span style="color:#a855f7">{session_data['detected_season']}</span></h4>
                    <p><b>Fecha de Análisis:</b> {session_data['created_at'].strftime('%d/%m/%Y')}</p>
                    <p><b>Calificación:</b> {'⭐' * int(session_data['final_rating'] or 0)} ({session_data['final_rating'] or 'Sin calificar'})</p>
                    <hr style="opacity:0.2">
                    <h5>Muestra Cromática:</h5>
                </div>
                """, unsafe_allow_html=True)
                
                # Muestra de colores
                p = session_data['colors_parsed']
                d = p.get('detected', {}) if isinstance(p, dict) else {}
                s = p.get('seasonal', []) if isinstance(p, dict) else []
                
                if d:
                    st.markdown("##### 👤 Colores Individuales (IA):")
                    sw_cols = st.columns(len(d))
                    for i, (key, value) in enumerate(d.items()):
                        with sw_cols[i]:
                            st.markdown(f"""
                                <div style="text-align:center">
                                    <div class="color-swatch" style="background-color:{value}"></div>
                                    <p style="font-size:10px; color:#94a3b8">{key.upper()}</p>
                                    <code style="font-size:10px">{value}</code>
                                </div>
                            """, unsafe_allow_html=True)
                
                if s:
                    st.markdown("##### 🎨 Paleta Estacional Sugerida:")
                    sp_cols = st.columns(len(s))
                    for i, hex_val in enumerate(s):
                        with sp_cols[i]:
                            st.markdown(f"""
                                <div style="text-align:center">
                                    <div class="color-swatch" style="background-color:{hex_val}; width:30px; height:30px;"></div>
                                    <code style="font-size:9px">{hex_val}</code>
                                </div>
                            """, unsafe_allow_html=True)
                
                st.markdown("<br>", unsafe_allow_html=True)
                st.markdown("<br>", unsafe_allow_html=True)
                st.markdown("##### 💡 Recomendaciones de la IA:")
                rec_text = session_data['ai_recommendations']
                if rec_text:
                    parts = rec_text.split('|')
                    for part in parts:
                        if ':' in part:
                            label, content = part.split(':', 1)
                            st.markdown(f'<span class="rec-label">{label.strip()}</span>', unsafe_allow_html=True)
                            # Si son prendas, intentar ponerlas en lista
                            if "Prendas" in label:
                                items = content.strip().split(',')
                                list_html = "<ul>"
                                for item in items:
                                    list_html += f"<li>{item.strip().capitalize()}</li>"
                                list_html += "</ul>"
                                st.markdown(list_html, unsafe_allow_html=True)
                            else:
                                st.write(content.strip())
                        else:
                            st.write(part.strip())
                else:
                    st.write("No hay recomendaciones generadas.")
                
                if session_data['final_comments']:
                    st.markdown("##### 💬 Comentarios del Usuario:")
                    st.info(session_data['final_comments'])
    else:
        st.info("👆 Selecciona una fila en la tabla para ver el reporte detallado.")

# --- Footer ---
st.sidebar.markdown("---")
csv = df.to_csv(index=False).encode('utf-8')
st.sidebar.download_button(
    label="📥 Exportar Dataset Filtrado",
    data=csv,
    file_name=f'reporte_chromasense_{datetime.now().strftime("%Y%m%d")}.csv',
    mime='text/csv',
    width='stretch'
)
st.sidebar.caption("ChromaSense v1.2 | Powered by Gemini 2.5 Flash")
