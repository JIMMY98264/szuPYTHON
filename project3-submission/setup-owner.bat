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
"%PY%" manage.py setup_owner || goto fail
pause
exit /b 0
:fail
pause
exit /b 1
