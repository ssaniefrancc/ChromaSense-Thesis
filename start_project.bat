@echo off
echo Iniciando el proyecto Colorimetria...

:: Start Backend
echo Starting Backend (Flask)...
start "Backend - Flask" cmd /k "cd backend && py -3.12 app.py"

:: Start Frontend
echo Starting Frontend (Vite)...
start "Frontend - Vite" cmd /k "cd frontend && npm run dev"

echo Proyecto iniciado! Revisa las ventanas abiertas.
