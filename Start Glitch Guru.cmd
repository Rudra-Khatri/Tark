@echo off
setlocal
cd /d "%~dp0"
if not exist .venv\Scripts\python.exe (
  python -m venv .venv
  if errorlevel 1 goto failed
)
if not exist .venv\ready (
  .venv\Scripts\python.exe -m pip install -r requirements.txt
  if errorlevel 1 goto failed
  echo installed>.venv\ready
)
if not exist dist\index.html (
  call npm ci
  if errorlevel 1 goto failed
  call npm run build
  if errorlevel 1 goto failed
)
echo Open http://127.0.0.1:8248
.venv\Scripts\python.exe -m uvicorn server:app --host 127.0.0.1 --port 8248 --no-access-log
if not errorlevel 1 exit /b
:failed
echo Check Python 3.12, Node 24 and your internet connection.
pause
exit /b 1
