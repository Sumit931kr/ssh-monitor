@echo off
REM SSH Monitor System Startup Script for Windows

echo Starting SSH Monitor System...

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Node.js is not installed. Please install Node.js 14 or higher.
    pause
    exit /b 1
)

REM Install dependencies if node_modules doesn't exist
if not exist "node_modules" (
    echo Installing dependencies...
    npm install
    if %errorlevel% neq 0 (
        echo ERROR: Failed to install dependencies
        pause
        exit /b 1
    )
)

if not exist "frontend\node_modules" (
    echo Installing frontend dependencies...
    cd frontend
    npm install
    if %errorlevel% neq 0 (
        echo ERROR: Failed to install frontend dependencies
        pause
        exit /b 1
    )
    cd ..
)

REM Build frontend for production
echo Building frontend...
cd frontend
npm run build
if %errorlevel% neq 0 (
    echo ERROR: Failed to build frontend
    pause
    exit /b 1
)
cd ..

REM Start the server
echo Starting SSH Monitor server...
echo Backend: http://localhost:5000
echo Frontend: http://localhost:5000
echo.
echo Press Ctrl+C to stop the server
echo.

node backend/server.js
