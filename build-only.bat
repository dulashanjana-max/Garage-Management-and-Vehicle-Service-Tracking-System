:: Simple rebuild batch
@echo off
title Building Backend...
cd /d "d:\year2 sem2\itp\Garage-Management-and-Vehicle-Service-Tracking-System\backend"
echo Killing Java processes...
taskkill /IM java.exe /F 2>nul

echo.
echo Building with Maven...
"C:\Maven\apache-maven-3.9.6\bin\mvn.cmd" clean package -DskipTests
echo Build complete. JAR ready at: %cd%\target\gvsts-1.0.0.jar
pause
