@echo off
setlocal
cd /d "%~dp0"
echo Fixing Database IDs...
if not exist "backend\.venv\Scripts\python.exe" (
    echo ERROR: No se encontro backend\.venv. Instala las dependencias del backend primero.
    pause
    exit /b 1
)
"backend\.venv\Scripts\python.exe" "fix_db_ids.py"
if errorlevel 1 echo ERROR: No se pudieron corregir los IDs. Revisa la conexion a PostgreSQL.
echo Done!
pause
endlocal
