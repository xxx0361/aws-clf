@echo off
cd /d "%~dp0\.."
python scripts\log_study.py %*
pause