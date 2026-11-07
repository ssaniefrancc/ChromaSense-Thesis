"""Local administrator authentication for the Streamlit analytics panel."""
import hashlib
import hmac
import os
import threading
import time

import streamlit as st
from werkzeug.security import check_password_hash

from analytics_security import LoginLimiter, SESSION_SECONDS, credential_version, session_is_valid


@st.cache_resource
def login_limiter():
    return LoginLimiter()


def logout():
    st.session_state.pop('analytics_auth', None)
    st.rerun()


def require_analytics_login():
    username = os.getenv('ANALYTICS_USERNAME', '')
    password_hash = os.getenv('ANALYTICS_PASSWORD_HASH', '')
    if session_is_valid(st.session_state, username, password_hash):
        return
    st.session_state.pop('analytics_auth', None)
    with st.container(key='analytics_login'):
        st.markdown('<p class="login-eyebrow">CHROMASENSE / ACCESO PRIVADO</p><div class="login-symbol">✧</div><h1 class="login-title">Tu espacio de análisis.</h1><p class="login-subtitle">Inicia sesión para consultar los datos y los informes de ChromaSense.</p>', unsafe_allow_html=True)
        if not username or not password_hash:
            st.info('El acceso de administración todavía no está configurado. Contacta al responsable del sistema.')
        else:
            with st.form('analytics_login_form'):
                entered_user = st.text_input('Usuario', key='analytics_user', max_chars=100)
                entered_password = st.text_input('Contraseña', type='password', key='analytics_password', max_chars=256)
                submitted = st.form_submit_button('Iniciar sesión', type='primary', width='stretch')
            if submitted:
                if not entered_user.strip() or not entered_password:
                    st.error('Escribe tu usuario y contraseña.')
                else:
                    result = login_limiter().verify(entered_user.strip(), entered_password, username, password_hash)
                    if result == 'ok':
                        st.session_state['analytics_auth'] = dict(user=username, version=credential_version(username, password_hash), issued_at=time.time())
                        st.session_state.pop('analytics_password', None)
                        st.rerun()
                    elif result == 'locked':
                        st.error('Se alcanzó el límite de intentos. Vuelve a intentarlo en cinco minutos.')
                    else:
                        st.error('Usuario o contraseña incorrectos.')
        st.link_button('Volver al inicio', '/', width='stretch')
        st.caption('Acceso exclusivo para administración.')
    st.stop()
