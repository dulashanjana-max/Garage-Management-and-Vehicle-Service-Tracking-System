@echo off
REM Improved Backend Startup Script
REM Automatically detects Java and Maven installations

setlocal enabledelayedexpansion
cls

REM Get the backend directory
set BACKEND_DIR=%~dp0backend
cd /d "%BACKEND_DIR%"

echo.
echo ====================================
echo Garage Service Tracking System
echo Backend Startup Script
echo ====================================
echo.

REM Check if Java is available
where java >nul 2>nul
if %errorlevel% neq 0 (
    echo ERROR: Java is not installed or not in PATH
    echo Please install Java 17 or higher
    pause
    exit /b 1
)

REM Add Maven to PATH if not already there
if exist "C:\Users\user\.maven\maven-3.9.12\bin" (
    set PATH=C:\Users\user\.maven\maven-3.9.12\bin;%PATH%
)

REM Check if Maven is available
where mvn >nul 2>nul
if %errorlevel% neq 0 (
    echo ERROR: Maven is not installed or not in PATH
    echo Please install Maven or add it to your PATH
    pause
    exit /b 1
)

REM Display versions
echo Detected Java:
java -version
echo.
echo Detected Maven:
mvn --version
echo.

REM Check database
echo Checking database connection...
echo Please ensure MySQL is running and gvsts_db database exists.
echo.
echo If database doesn't exist, create it with:
echo   CREATE DATABASE gvsts_db;
echo.

REM Ask user confirmation
set /p confirm="Do you want to proceed with backend startup? (y/n): "
if /i not "%confirm%"=="y" (
    echo Startup cancelled.
    exit /b 0
)

echo.
echo Cleaning and building...
call mvn clean compile
if %errorlevel% neq 0 (
    echo ERROR: Build failed
    pause
    exit /b 1
)

echo.
echo ====================================
echo Starting Backend Server on port 8080
echo API endpoint: http://localhost:8080/api
echo ====================================
echo.

call mvn spring-boot:run

pause
