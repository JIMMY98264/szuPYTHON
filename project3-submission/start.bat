@echo off
setlocal
cd /d "%~dp0"
set "PYTHONPATH="
set "PY=.venv\Scripts\python.exe"
if not exist "%PY%" (
  python -m venv .venv || goto fail
)
"%PY%" -c "import django,sys;sys.exit(django.get_version()!='6.1.4')" 2>nul || (
  "%PY%" -m pip install -r requirements.txt || goto fail
)
"%PY%" manage.py migrate || goto fail
"%PY%" manage.py seed_demo || goto fail
echo Open http://127.0.0.1:8033/   Press Ctrl+C to stop.
"%PY%" launch.py
if errorlevel 1 goto fail
exit /b 0
:fail
echo Startup failed. Check Python 3.12+ and the network.
pause
exit /b 1
