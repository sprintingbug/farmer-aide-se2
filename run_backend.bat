@echo off
cd /d "C:\farmer-aide-main"
call .\.venv\Scripts\activate
cd backend
python main.py
pause
