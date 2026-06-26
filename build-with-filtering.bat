@echo off
REM Build script for user role filtering feature
setlocal enabledelayedexpansion

REM Set Maven path without parentheses
set MAVEN_HOME=C:\Users\user\.maven\maven-3.9.12
set PATH=%MAVEN_HOME%\bin;%PATH%

REM Navigate to backend
cd /d "d:\year2 sem2\itp\Garage-Management-and-Vehicle-Service-Tracking-System\backend"

echo.
echo ========================================
echo Building Backend with User Role Filtering
echo ========================================
echo.
echo Maven Home: %MAVEN_HOME%
echo Working Directory: %CD%
echo.

REM Build with Maven
"%MAVEN_HOME%\bin\mvn.cmd" clean package -DskipTests

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ========================================
    echo SUCCESS: Backend JAR built successfully!
    echo ========================================
    echo.
    echo JAR Location: %CD%\target\gvsts-1.0.0.jar
    echo.
    echo To start the server, run:
    echo java -jar target\gvsts-1.0.0.jar
    echo.
    pause
) else (
    echo.
    echo ========================================
    echo ERROR: Build failed with exit code %ERRORLEVEL%
    echo ========================================
    echo.
    pause
)
