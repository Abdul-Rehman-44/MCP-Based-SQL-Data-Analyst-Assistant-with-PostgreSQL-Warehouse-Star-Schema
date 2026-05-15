@echo off
REM Retail Data Analyst - Quick Setup Script for Windows
REM This script helps set up environment files and install dependencies

setlocal enabledelayedexpansion

echo.
echo ==========================================
echo Retail Data Analyst - Project Setup
echo ==========================================
echo.

REM Check prerequisites
echo Checking prerequisites...

python --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python 3 not found
    echo Install from: https://www.python.org/downloads/
    pause
    exit /b 1
)
for /f "tokens=*" %%i in ('python --version') do set PYTHON_VERSION=%%i
echo [OK] %PYTHON_VERSION%

node --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js not found
    echo Install from: https://nodejs.org/
    pause
    exit /b 1
)
for /f "tokens=*" %%i in ('node --version') do set NODE_VERSION=%%i
echo [OK] Node.js %NODE_VERSION%

psql --version >nul 2>&1
if errorlevel 1 (
    echo [WARNING] PostgreSQL client not found
    echo Note: Make sure PostgreSQL server is running on localhost:5432
) else (
    echo [OK] PostgreSQL client found
)

echo.
echo ==========================================
echo Backend Setup
echo ==========================================
echo.

REM Backend setup
if not exist "backend\.env" (
    echo Creating backend\.env from template...
    copy backend\.env.example backend\.env >nul
    echo [OK] Created backend\.env
    echo [WARNING] Edit backend\.env and set:
    echo   - DB_PASSWORD: your PostgreSQL password
    echo   - GROQ_API_KEY: your Groq API key from https://console.groq.com/keys
) else (
    echo [OK] backend\.env already exists
)

REM Create virtual environment
if not exist "backend\venv" (
    echo Creating Python virtual environment...
    python -m venv backend\venv
    echo [OK] Virtual environment created
) else (
    echo [OK] Virtual environment already exists
)

REM Install Python dependencies
echo Installing Python dependencies...
call backend\venv\Scripts\activate.bat
python -m pip install --upgrade pip >nul 2>&1
pip install -q -r backend\requirements.txt
echo [OK] Python dependencies installed

echo.
echo ==========================================
echo Frontend Setup
echo ==========================================
echo.

REM Frontend setup
if not exist "frontend\.env.local" (
    echo Creating frontend\.env.local from template...
    copy frontend\.env.example frontend\.env.local >nul
    echo [OK] Created frontend\.env.local
) else (
    echo [OK] frontend\.env.local already exists
)

REM Install Node dependencies
if not exist "frontend\node_modules" (
    echo Installing Node.js dependencies...
    cd frontend
    call npm install >nul 2>&1
    cd ..
    echo [OK] Node.js dependencies installed
) else (
    echo [OK] Node.js dependencies already installed
)

echo.
echo ==========================================
echo Setup Complete!
echo ==========================================
echo.
echo Next steps:
echo.
echo 1. Update credentials:
echo    Edit backend\.env
echo    - Set DB_PASSWORD to your PostgreSQL password
echo    - Set GROQ_API_KEY to your Groq API key
echo.
echo 2. Start the backend:
echo    Open command prompt in backend\ folder and run:
echo    venv\Scripts\activate
echo    python main.py
echo    Backend will run on http://localhost:8000
echo    API docs available at http://localhost:8000/docs
echo.
echo 3. Start the frontend:
echo    Open another command prompt in frontend\ folder and run:
echo    npm run dev
echo    Frontend will run on http://localhost:3000
echo.
echo 4. Open your browser to http://localhost:3000
echo.
echo Happy analyzing!
echo.
pause
