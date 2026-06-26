@echo off
setlocal enabledelayedexpansion
cd /d "d:\year2 sem2\itp\Garage-Management-and-Vehicle-Service-Tracking-System\backend"
set JAVA_HOME=C:\Program Files\Java\jdk-21
set MAVEN_HOME=C:\Users\user\.maven\maven-3.9.12
set PATH=%MAVEN_HOME%\bin;%PATH%

echo Starting Backend Server on port 8080...
call mvn spring-boot:run

pause
