@echo off
echo Iniciando Tunel de ngrok (Acceso Externo)...
echo Link publico: https://unloaded-simmering-condition.ngrok-free.dev
echo.

:: Ejecuta ngrok usando el binario en esta carpeta y tu dominio estatico
ngrok http https://localhost:5173 --domain=unloaded-simmering-condition.ngrok-free.dev

pause
