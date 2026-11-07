@echo off
setlocal
cd /d "%~dp0"
echo Iniciando el proyecto Colorimetria...

if not exist "backend\.venv\Scripts\python.exe" (
    echo ERROR: No se encontro backend\.venv. Instala las dependencias del backend primero.
    pause
    exit /b 1
)
if not exist "frontend\node_modules\.bin\vite.cmd" (
    echo ERROR: No se encontro Vite en frontend\node_modules. Instala las dependencias del frontend primero.
    pause
    exit /b 1
)
if exist "%ProgramFiles%\nodejs\npm.cmd" set "PATH=%ProgramFiles%\nodejs;%PATH%"
where npm >nul 2>&1
if errorlevel 1 (
    echo ERROR: No se encontro npm. Cierra y vuelve a abrir la terminal despues de instalar Node.js.
    pause
    exit /b 1
)

:: Start Backend
echo Starting Backend (Flask)...
start "Backend - Flask" /D "%~dp0backend" cmd /k run_backend.bat

:: Wait until Flask can receive API requests before launching Vite.
"%~dp0backend\.venv\Scripts\python.exe" "%~dp0backend\wait_for_backend.py"
if errorlevel 1 (
    echo El frontend no se inicio porque Flask todavia no esta disponible.
    pause
    exit /b 1
)

:: Start Frontend
echo Starting Frontend (Vite)...
start "Frontend - Vite" /D "%~dp0frontend" cmd /k npm run dev -- --host

echo Proyecto iniciado! Revisa las ventanas abiertas.
endlocal
