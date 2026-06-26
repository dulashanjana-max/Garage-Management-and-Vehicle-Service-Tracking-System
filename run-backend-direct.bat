@echo off
REM Direct Maven Startup Script
REM Uses explicit Maven path

setlocal enabledelayedexpansion
cls

REM Set Maven and Java paths explicitly
set MAVEN_HOME=C:\Users\user\.maven\maven-3.9.12
set MAVEN_BIN=%MAVEN_HOME%\bin

REM Get the backend directory (parent of script)
cd /d "%~dp0backend"

echo.
echo ====================================
echo Garage Service Tracking System
echo Backend Startup
echo ====================================
echo.

REM Check if Maven exists
if not exist "%MAVEN_BIN%\mvn.cmd" (
    echo ERROR: Maven not found at %MAVEN_BIN%
    echo Please verify Maven installation
    pause
    exit /b 1
)

echo Detected Java:
java -version
echo.
echo Detected Maven:
"%MAVEN_BIN%\mvn.cmd" --version
echo.

echo Database Requirements:
echo  - MySQL must be running
echo  - Database 'gvsts_db' must exist
echo.

set /p confirm="Proceed with startup? (y/n): "
if /i not "%confirm%"=="y" (
    exit /b 0
)

echo.
echo Building...
call "%MAVEN_BIN%\mvn.cmd" clean compile
if %errorlevel% neq 0 (
    echo Build failed
    pause
    exit /b 1
)

echo.
echo ====================================
echo Starting Backend on http://localhost:8080/api
echo ====================================
echo.

call "%MAVEN_BIN%\mvn.cmd" spring-boot:run

pause
