@echo off
setlocal enabledelayedexpansion

REM Set Maven path
set PATH=C:\Users\user\.maven\maven-3.9.12(4)\bin;%PATH%

REM Navigate to backend
cd /d "d:\year2 sem2\itp\Garage-Management-and-Vehicle-Service-Tracking-System\backend"

REM Build with Maven
echo Building Backend JAR with Maven...
call mvn clean package -DskipTests

if %ERRORLEVEL% EQU 0 (
    echo.
    echo SUCCESS: Backend JAR built successfully!
    echo Starting backend server...
    echo.
    java -jar target/gvsts-1.0.0.jar
) else (
    echo ERROR: Build failed with exit code %ERRORLEVEL%
    pause
)
