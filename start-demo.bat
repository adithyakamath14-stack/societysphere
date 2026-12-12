@echo off
rem One-click demo: opens SocietySphere (and optionally Nivora) in separate windows.
rem Usage:  start-demo.bat          -> SocietySphere only (sample data, no database needed)
rem         start-demo.bat all      -> + the Express backend on :5000 + the Nivora frontend (MongoDB must be running)
rem                                    Sign in at /login with real accounts for live data (see societysphere\README.md).

set ROOT=%~dp0

if not exist "%ROOT%societysphere\node_modules" (
  echo Installing SocietySphere dependencies...
  pushd "%ROOT%societysphere" && call npm install && popd
)

start "SocietySphere :5174" cmd /k "cd /d %ROOT%societysphere && npm run dev"

if /i "%1"=="all" (
  if not exist "%ROOT%backend\node_modules"  ( pushd "%ROOT%backend"  && call npm install && popd )
  if not exist "%ROOT%frontend\node_modules" ( pushd "%ROOT%frontend" && call npm install && popd )
  start "Nivora backend :5000"  cmd /k "cd /d %ROOT%backend && npm start"
  start "Nivora frontend :5173" cmd /k "cd /d %ROOT%frontend && npm run dev"
)

timeout /t 4 >nul
start "" http://localhost:5174/
echo.
echo SocietySphere: http://localhost:5174/login
echo   live data (needs 'all'): resident2@example.com / resident123, security2@example.com / security123, admin1@society.com / admin123
echo   or press a Look around button for sample data
if /i "%1"=="all" echo Nivora:        http://localhost:5173/
