@echo off
setlocal enabledelayedexpansion
cd /d "d:\year2 sem2\itp\Garage-Management-and-Vehicle-Service-Tracking-System\backend"

REM Try using the main maven directory without parentheses
set MAVEN_HOME=C:\Users\user\.maven\maven-3.9.12
set JAVA_HOME=C:\Program Files\Java\jdk-21
set PATH=%MAVEN_HOME%\bin;%PATH%

echo Building backend...
call %MAVEN_HOME%\bin\mvn.cmd clean package -DskipTests

echo.
echo Backend built successfully. JAR file location:
dir /B target\*.jar

echo.
echo Running backend...
java -jar target\gvsts-1.0.0.jar

pause
