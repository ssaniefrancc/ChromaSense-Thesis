@echo off
title ChromaSense Analytics Dashboard
echo ==========================================
echo   CARRETAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA
echo ==========================================
echo Configurando acceso para Radmin VPN...
echo Acceso local: http://localhost:8501
echo Acceso remoto: Usa tu IP de Radmin y el puerto 8501
echo ==========================================
streamlit run backend/dashboard.py --server.address 0.0.0.0 --server.port 8501
pause