@echo off
setlocal enabledelayedexpansion

REM Kill running Java processes
taskkill /IM java.exe /F /T 2>nul

REM Navigate to backend
cd /d "d:\year2 sem2\itp\Garage-Management-and-Vehicle-Service-Tracking-System\backend"

REM Build with Maven using full path
echo Building Backend JAR...
"C:\Maven\apache-maven-3.9.6\bin\mvn.cmd" clean package -DskipTests -q

if %ERRORLEVEL% EQU 0 (
    echo SUCCESS: Backend built
    echo Jar file: %cd%\target\gvsts-1.0.0.jar
) else (
    echo ERROR: Build failed
    exit /b 1
)

cd /d "d:\year2 sem2\itp\Garage-Management-and-Vehicle-Service-Tracking-System\backend"
echo Starting backend server...
java -jar target/gvsts-1.0.0.jar
