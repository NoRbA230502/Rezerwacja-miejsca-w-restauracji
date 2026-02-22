@echo off
REM Start the ResBook server using Node directly to avoid PowerShell execution policy issues
echo Starting ResBook server (node server.js)...
echo.
node server.js
pause
