@echo off
cd /d "%~dp0"
set "PYTHONPATH=%~dp0..\..\web_lib"
echo http://127.0.0.1:8765
python -B app.py
pause
