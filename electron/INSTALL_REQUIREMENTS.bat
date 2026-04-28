@echo off
echo ============================================
echo   PharmaPOS - Installing Requirements
echo ============================================

echo Checking Node.js...
node --version >nul 2>&1
IF %ERRORLEVEL% NEQ 0 (
    echo Node.js not found. Opening download page...
    start https://nodejs.org/en/download
    echo Please install Node.js then run this file again.
    pause
    exit
)
echo Node.js found!

echo Checking MongoDB...
sc query MongoDB >nul 2>&1
IF %ERRORLEVEL% NEQ 0 (
    echo MongoDB not found. Opening download page...
    start https://www.mongodb.com/try/download/community
    echo Please install MongoDB as a service then run this file again.
    pause
    exit
)
echo MongoDB found!

echo Starting MongoDB service...
net start MongoDB

echo ============================================
echo   All requirements met! You can now run
echo   PharmaPOS.exe
echo ============================================
pause