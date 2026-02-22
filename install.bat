@echo off
REM Script to install Node.js dependencies
echo Installing dependencies...
npm install
if errorlevel 1 (
    echo.
    echo ERROR: npm install failed!
    echo Make sure Node.js and npm are installed on your system.
    echo Download from: https://nodejs.org/ (LTS version)
    pause
    exit /b 1
)
echo.
echo Dependencies installed successfully!
pause
