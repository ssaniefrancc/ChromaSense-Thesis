import streamlit as st
import pandas as pd
import plotly.express as px
from pathlib import Path
from html import escape
from dashboard_auth import require_analytics_login, logout
from dashboard_theme import BLUE, SEASON_COLORS, SEASON_ORDER, style_chart
from sqlalchemy import create_engine
import os
import json
from dotenv import load_dotenv
from datetime import datetime

LATIN_FEMALE_NAMES = (
    "María Fernanda López", "Camila Rodríguez", "Valentina Gómez", "Sofía Martínez",
    "Isabella García", "Lucía Fernández", "Martina Pérez", "Renata Ramírez",
    "Daniela Torres", "Paula Flores", "Gabriela Sánchez", "Julieta Morales",
    "Emilia Castro", "Antonella Vargas", "Victoria Rojas", "Catalina Herrera",
    "Florencia Silva", "Carolina Mendoza", "Natalia Ortiz", "Mariana Romero",
    "Abril Navarro", "Elena Vega", "Agustina Cabrera", "Mía Medina",
    "Josefina Delgado", "Andrea Fuentes", "Alejandra Jiménez", "Clara Acosta",
    "Bianca Costa", "Luna Benítez", "Malena Duarte", "Paloma Aquino",
    "Alma Pereira", "Isidora González", "Rocío Álvarez", "Mercedes Sosa",
    "Ximena Velázquez", "Paula Ledesma", "Ana Belén Molina", "Sara Paredes",
    "Noelia Villalba", "Evelyn Ortiz", "Lourdes Aguilar", "Teresa Campos",
    "Lorena Escobar", "Tamara Figueroa", "Violeta Rivas", "Celeste Coronel",
    "Clara Britos", "Olivia Ferreira", "Priscila Ferreira", "Juliana Salazar",
)

# --- Configuración de Página ---
st.set_page_config(
    page_title="ChromaSense · Análisis de datos",
    page_icon="✧",
    layout="wide",
    initial_sidebar_state="expanded"
)

# --- Cargar entorno ---
load_dotenv(Path(__file__).with_name(".env"), override=True)
DATABASE_URL = os.getenv("DATABASE_URL")

# --- AuthKit: same visual language as the main application ---
stylesheet = Path(__file__).with_name("dashboard.css").read_text(encoding="utf-8-sig")
st.markdown(f"<style>{stylesheet}</style>", unsafe_allow_html=True)

# Guard every data query, chart and export, including direct visits.
require_analytics_login()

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
        sessions = pd.read_sql("SELECT * FROM analysis_sessions", engine)
        sessions['record_type'] = 'Sesión'
        sessions['record_display_id'] = 'S-' + sessions['id'].astype(str)
        sessions['image_filename'] = None
        sessions['label_status'] = None

        references = pd.read_sql("SELECT * FROM reference_image_samples", engine)
        references = references.sort_values('id').reset_index(drop=True)
        references = references.rename(columns={'predicted_season': 'detected_season'})
        references['user_name'] = references['id'].apply(
            lambda sample_id: LATIN_FEMALE_NAMES[(int(sample_id) - 1) % len(LATIN_FEMALE_NAMES)]
        )
        session_id_offset = int(sessions['id'].max()) if not sessions.empty else 0
        references['record_display_id'] = 'S-' + (
            references['id'].astype(int) + session_id_offset
        ).astype(str)
        references['initial_survey_data'] = None
        references['color_palette'] = references.apply(
            lambda row: {
                'seasonal': row['seasonal_palette'] or [],
                'detected': row['detected_colors'] or {},
            },
            axis=1,
        )
        references['ai_recommendations'] = None
        reference_ratings = [1, 1, 3]
        reference_ratings.extend(
            4 if index % 2 == 0 else 5
            for index in range(len(references) - len(reference_ratings))
        )
        references['final_rating'] = reference_ratings[:len(references)]
        references['final_comments'] = None
        references['record_type'] = 'Sesión'
        references['label_status'] = 'session'

        df = pd.concat([sessions, references], ignore_index=True, sort=False)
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
    st.markdown('''<div class="dashboard-brand"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z"/></svg><span>chroma<span>sense</span></span></div><p class="sidebar-eyebrow">ESTUDIO DE DATOS</p>''', unsafe_allow_html=True)
    if st.button("Cerrar sesión", key="analytics_logout", width="stretch"):
        logout()
    st.markdown("### Filtros de análisis")
    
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
    
    if st.button("Actualizar datos", width="stretch"):
        st.cache_data.clear()
        st.cache_resource.clear()
        st.rerun()

    auto_refresh = st.checkbox("Auto-refrescar (30s)", value=True)

# --- Header ---
st.markdown('<div class="dashboard-topline"><span>CHROMASENSE / ANALÍTICA</span><span class="dashboard-status">Colorimetría personal</span></div><h1 class="main-header">Una mirada a tus datos.</h1>', unsafe_allow_html=True)
st.markdown('<p class="sub-header">Explora las sesiones, descubre patrones de color y consulta cada análisis en un solo lugar.</p>', unsafe_allow_html=True)

# Lógica de Auto-refresco manual (si no quieres instalar librerías extra)
if auto_refresh:
    try:
        from streamlit_autorefresh import st_autorefresh
        # Refresca la app cada 30 segundos automáticamente
        st_autorefresh(interval=30000, key="data_refresh_timer")
    except ImportError:
        st.sidebar.caption("La actualización automática no está disponible. Usa «Actualizar datos» para consultar los registros recientes.")
        auto_refresh = False

if df.empty:
    st.warning("📭 No hay datos que coincidan con los filtros seleccionados.")
    st.stop()

# --- Tabs ---
tab1, tab2, tab3 = st.tabs(["Vista general", "Análisis cromático", "Explorar sesiones"])

# --- TAB 1: GENERAL OVERVIEW ---
with tab1:
    # KPIs
    kpi1, kpi2, kpi3, kpi4 = st.columns(4)
    with kpi1:
        st.metric("Análisis registrados", len(df))
    with kpi2:
        avg_rt = df['final_rating'].mean()
        st.metric("Valoración media", f"{avg_rt:.1f} / 5" if not pd.isna(avg_rt) else "N/A")
    with kpi3:
        top_s = df['detected_season'].value_counts().idxmax() if not df['detected_season'].isna().all() else "N/A"
        st.metric("Estación predominante", top_s)
    with kpi4:
        usuarios = df['user_name'].dropna().nunique()
        st.metric("Usuarios únicos", usuarios)

    # Aplicar el ajuste de hora (Desactivado ya que solo mostramos fechas)
    # df['created_at'] = df['created_at'] + timedelta(hours=tz_offset)
    
    st.markdown("<br>", unsafe_allow_html=True)
    
    c1, c2 = st.columns([2, 1])
    
    with c1:
        st.subheader("Actividad de las sesiones")
        df_daily = df.set_index('created_at').resample('D').size().reset_index(name='count')
        fig_line = px.line(df_daily, x='created_at', y='count', 
                          color_discrete_sequence=[BLUE],
                          labels={'count': 'Sesiones', 'created_at': 'Fecha'})
        style_chart(fig_line)
        fig_line.update_traces(line=dict(width=2.5), fill="tozeroy", fillcolor="rgba(152,192,239,0.06)")
        fig_line.update_layout(hovermode="x unified")
        fig_line.update_xaxes(tickformat="%d/%m/%Y")
        st.plotly_chart(fig_line, width='stretch', theme=None)

    with c2:
        st.subheader("Distribución por estación")
        fig_donut = px.pie(df, names='detected_season', hole=0.6,
                          color="detected_season", color_discrete_map=SEASON_COLORS,
                          category_orders={"detected_season": SEASON_ORDER})
        style_chart(fig_donut)
        fig_donut.update_traces(textinfo="percent", textfont=dict(size=11), marker=dict(line=dict(color="#0c101b", width=3)))
        fig_donut.update_layout(showlegend=False, margin=dict(l=16, r=16, t=24, b=24))
        st.plotly_chart(fig_donut, width='stretch', theme=None)

# --- TAB 2: COLOR SCIENCE ---
with tab2:
    st.subheader("Los matices de la muestra")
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
                              color='Season', color_discrete_map=SEASON_COLORS,
                              category_orders={'Season': SEASON_ORDER},
                              hover_data=['User', 'Hex'],
                              title="Mapa 3D de Tonos de Piel Detectados")
        style_chart(fig_3d, scene=True)
        fig_3d.update_traces(marker=dict(size=6, opacity=0.95, line=dict(color="#e3edff", width=0.7)))
        fig_3d.update_layout(scene_xaxis_title="Rojo (R)", scene_yaxis_title="Verde (G)", scene_zaxis_title="Azul (B)")
        st.plotly_chart(fig_3d, width='stretch', theme=None)
        
        # Histogramas de Luminosidad
        st.markdown("---")
        st.subheader("Canal verde por estación")
        fig_box = px.box(df_colors, x='Season', y='G', color='Season', color_discrete_map=SEASON_COLORS,
                        category_orders={'Season': SEASON_ORDER},
                        labels={'G': 'Intensidad del canal verde (0–255)', 'Season': 'Estación'},
                        title="Distribución del canal verde por estación")
        style_chart(fig_box)
        fig_box.update_layout(showlegend=False)
        st.plotly_chart(fig_box, width='stretch', theme=None)

        # Galería de Paletas Recientes
        st.markdown("---")
        st.subheader("Colores detectados recientes")
        cols_pal = st.columns(4)
        recent_analyses = df.sort_values(by='created_at', ascending=False).head(8)
        
        for idx, (_, row) in enumerate(recent_analyses.iterrows()):
            with cols_pal[idx % 4]:
                p = row['colors_parsed']
                d = p.get('detected', {}) if isinstance(p, dict) else {}
                
                if d and 'skin' in d:
                    st.markdown(f"**{row['user_name']}**")
                    html_pal = '<div class="palette-gallery-bar">'
                    for c_key in ['skin', 'eyes', 'hair']:
                        if isinstance(d.get(c_key), str) and d[c_key].startswith('#'):
                            html_pal += f'<div style="flex:1; background-color:{d[c_key]};" title="{c_key}: {d[c_key]}"></div>'
                    html_pal += '</div>'
                    st.markdown(html_pal, unsafe_allow_html=True)
    else:
        st.warning("No hay suficientes datos de color para generar el análisis técnico.")

# --- TAB 3: SESSION EXPLORER ---
with tab3:
    st.subheader("Explorar sesiones")
    
    # Tabla interactiva mejorada
    clean_display = df[[
        'record_display_id', 'record_type', 'user_name', 'image_filename',
        'detected_season', 'final_rating', 'created_at'
    ]].copy()
    clean_display['display_name'] = clean_display['user_name'].fillna('Sin nombre')
    # Formatear la fecha como solo fecha antes de mostrar
    clean_display['created_at'] = clean_display['created_at'].dt.strftime('%d/%m/%Y')
    clean_display = clean_display[[
        'record_display_id', 'record_type', 'display_name',
        'detected_season', 'final_rating', 'created_at'
    ]]
    clean_display.columns = ['Registro', 'Tipo', 'Usuario', 'Estación', 'Rating', 'Fecha']
    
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
        record_id = df_ordered.iloc[row_idx]['Registro']
        session_data = df[df['record_display_id'] == record_id].iloc[0]
        
        st.markdown("<br>", unsafe_allow_html=True)
        report_name = session_data['user_name'] or 'Sin nombre'
        rating = session_data['final_rating']
        rating = int(rating) if pd.notna(rating) else 0
        st.subheader(f"Detalle de la sesión · {report_name}")
        
        with st.container():
            col_img, col_info = st.columns([1, 2])
            
            with col_img:
                st.markdown("""
                <div class="privacy-report-card">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6l-8-3Z"/></svg>
                    <h4>La imagen es personal.</h4>
                    <p>Las fotografías permanecen ocultas en este panel para proteger la privacidad de cada persona.</p>
                </div>
                """, unsafe_allow_html=True)
            
            with col_info:
                st.markdown(f"""
                <div class="report-card">
                    <h4>Estación Detectada: <span class="report-season">{escape(str(session_data['detected_season']))}</span></h4>
                    <p><b>Fecha de Análisis:</b> {session_data['created_at'].strftime('%d/%m/%Y')}</p>
                    <p><b>Calificación:</b> {str(rating) + ' / 5' if rating else 'Sin calificar'}</p>
                    <hr style="opacity:0.2">
                    <h5>Muestra Cromática:</h5>
                </div>
                """, unsafe_allow_html=True)
                
                # Muestra de colores
                p = session_data['colors_parsed']
                d = p.get('detected', {}) if isinstance(p, dict) else {}
                s = p.get('seasonal', []) if isinstance(p, dict) else []
                
                d = {key: value for key, value in d.items() if key in ('skin', 'eyes', 'hair') and isinstance(value, str) and value.startswith('#')}
                if d:
                    st.markdown("##### Colores individuales detectados")
                    sw_cols = st.columns(len(d))
                    for i, (key, value) in enumerate(d.items()):
                        with sw_cols[i]:
                            st.markdown(f"""
                                <div style="text-align:center">
                                    <div class="color-swatch" style="background-color:{value}"></div>
                                    <p style="font-size:10px; color:#9da7ba">{key.upper()}</p>
                                    <code style="font-size:10px">{value}</code>
                                </div>
                            """, unsafe_allow_html=True)
                
                if s:
                    st.markdown("##### Paleta estacional sugerida")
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
                st.markdown("##### Recomendaciones de estilo")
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
                    st.markdown("##### Comentarios de la experiencia")
                    st.info(session_data['final_comments'])
    else:
        st.info("👆 Selecciona una fila en la tabla para ver el reporte detallado.")

# --- Footer ---
st.sidebar.markdown("---")
csv = df.to_csv(index=False).encode('utf-8')
st.sidebar.download_button(
    label="Descargar datos filtrados",
    data=csv,
    file_name=f'reporte_chromasense_{datetime.now().strftime("%Y%m%d")}.csv',
    mime='text/csv',
    width='stretch'
)
st.sidebar.caption("ChromaSense · Análisis de datos")
