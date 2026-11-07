@echo off
setlocal
cd /d "%~dp0"
echo Iniciando Tunel de ngrok (Acceso Externo)...
echo Link publico: https://unloaded-simmering-condition.ngrok-free.dev
echo.

:: Ejecuta ngrok usando el binario en esta carpeta y tu dominio estatico
if not exist "%~dp0ngrok.exe" (
    echo ERROR: No se encontro ngrok.exe junto a este archivo.
    pause
    exit /b 1
)
"%~dp0ngrok.exe" http https://localhost:5173 --domain=unloaded-simmering-condition.ngrok-free.dev

pause
endlocal
