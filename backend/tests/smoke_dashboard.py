"""Read-only UI smoke test with synthetic rows; never opens PostgreSQL."""
from pathlib import Path
from unittest.mock import patch, MagicMock
from types import SimpleNamespace
import sys
import pandas as pd
import streamlit as st
from streamlit.testing.v1 import AppTest
from werkzeug.security import generate_password_hash

backend = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(backend))

def fake_query(query, engine):
    if 'reference_image_samples' in query:
        return pd.DataFrame([dict(id=1, image_filename='fixture.jpg', photo_filepath='fixture.jpg', predicted_season='Verano Suave', seasonal_palette=['#98c0ef'], detected_colors={'skin':'#ba9876', 'eyes':None, 'hair':'#242424'}, created_at=pd.Timestamp('2026-06-03'))])
    return pd.DataFrame([
        dict(id=1,user_name='Prueba A',detected_season='Invierno Verdadero',final_rating=5,created_at=pd.Timestamp('2026-06-01'),color_palette={'seasonal':['#000000','#ffffff'], 'detected':{'skin':'#cc9977','eyes':None,'hair':'#242424','skin_tone_label':'PERLA'}},ai_recommendations='Estilo: Casual | Prendas: camisa azul, abrigo gris',final_comments=None),
        dict(id=2,user_name='Prueba B',detected_season='Verano Suave',final_rating=None,created_at=pd.Timestamp('2026-06-02'),color_palette={'seasonal':['#98c0ef'],'detected':{'skin':'#bbaa99','hair':'#332211'}},ai_recommendations=None,final_comments=None),
    ])

test_password = 'Local-Smoke-Test-Password'
with patch.dict('os.environ', {'ANALYTICS_USERNAME': 'test-admin', 'ANALYTICS_PASSWORD_HASH': generate_password_hash(test_password)}), patch('dotenv.load_dotenv'), patch('sqlalchemy.create_engine', return_value=MagicMock()) as engine, patch('pandas.read_sql', side_effect=fake_query) as queries:
    st.cache_data.clear()
    st.cache_resource.clear()
    app=AppTest.from_file(str(backend/'dashboard.py'), default_timeout=30).run()
    assert not app.exception, [e.message for e in app.exception]
    assert len(app.tabs) == 0 and len(app.metric) == 0
    assert len(app.get('download_button')) == 0
    queries.assert_not_called()
    engine.assert_not_called()
    print('PASS: anonymous/direct access cannot read data or download exports')
    app.text_input(key='analytics_user').set_value('test-admin')
    app.text_input(key='analytics_password').set_value('incorrect')
    next(b for b in app.button if b.label == 'Iniciar sesión').click().run()
    assert not app.exception, [e.message for e in app.exception]
    assert any('incorrectos' in error.value for error in app.error)
    queries.assert_not_called()
    app.text_input(key='analytics_password').set_value(test_password)
    next(b for b in app.button if b.label == 'Iniciar sesión').click().run()
    assert not app.exception, [e.message for e in app.exception]
    assert [t.label for t in app.tabs]==['Vista general','Análisis cromático','Explorar sesiones']
    assert len(app.metric)==4
    assert app.metric[0].value=='3'
    assert len(app.get('plotly_chart'))==4
    assert len(app.dataframe)==1
    assert app.dataframe[0].value.shape[0]==3
    print('PASS: tabs, four metrics, four charts, and session table')
    app.multiselect[0].set_value(['Invierno Verdadero'])
    app.slider[0].set_value(4)
    app.run()
    assert not app.exception, [e.message for e in app.exception]
    assert app.metric[0].value=='1'
    print('PASS: season/rating filters and charts after filtering')
    real_dataframe=st.dataframe
    def selected(*args,**kwargs):
        real_dataframe(*args,**kwargs)
        return SimpleNamespace(selection=SimpleNamespace(rows=[0]))
    with patch.object(st, 'dataframe', side_effect=selected):
        app.run()
        assert not app.exception, [e.message for e in app.exception]
        assert any('Detalle de la sesión' in item.value for item in app.subheader)
        print('PASS: detail report, color swatches, recommendations')
    app.multiselect[0].set_value([]).run()
    assert not app.exception
    assert len(app.metric)==0
    assert any('No hay datos' in w.value for w in app.warning)
    print('PASS: empty-filter state')


    next(b for b in app.button if b.label == 'Cerrar sesión').click().run()
    assert not app.exception, [e.message for e in app.exception]
    assert len(app.metric) == 0 and len(app.tabs) == 0
    assert any(b.label == 'Iniciar sesión' for b in app.button)
    print('PASS: logout returns to the login screen')
