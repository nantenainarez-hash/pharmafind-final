@echo off
echo ================================
echo   PHARMAFIND - Demarrage
echo ================================

echo.
echo [1/2] Demarrage du Backend Django...
cd backend
call venv\Scripts\activate
start cmd /k "venv\Scripts\activate && python manage.py runserver"

echo.
echo [2/2] Demarrage du Frontend Next.js...
cd ..\frontend
start cmd /k "npm run dev"

echo.
echo ================================
echo   Backend  : http://localhost:8000
echo   Frontend : http://localhost:3000
echo   Admin    : http://localhost:8000/admin
echo ================================
pause
