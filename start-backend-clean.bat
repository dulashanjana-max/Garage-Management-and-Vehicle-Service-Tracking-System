@echo off
setlocal enabledelayedexpansion

set JAVA_HOME=C:\Program Files\Java\jdk-21
set MAVEN_HOME=C:\Users\user\.maven\maven-3.9.12(4)

cd /d "%~dp0backend"

echo Starting Backend Server on port 8080...
"%MAVEN_HOME%\bin\mvn.cmd" spring-boot:run
