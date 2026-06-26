# Improved Backend Startup Script (PowerShell)
# Automatically detects Java and Maven installations

Clear-Host

Write-Host "====================================" -ForegroundColor Cyan
Write-Host "Garage Service Tracking System" -ForegroundColor Cyan
Write-Host "Backend Startup Script (PowerShell)" -ForegroundColor Cyan
Write-Host "====================================" -ForegroundColor Cyan
Write-Host ""

# Get the backend directory
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$backendDir = Join-Path $scriptDir "backend"

# Change to backend directory
Set-Location $backendDir

# Check if Java is available
try {
    $javaVersion = java -version 2>&1
    Write-Host "✓ Java found:" -ForegroundColor Green
    Write-Host $javaVersion[0]
    Write-Host ""
} catch {
    Write-Host "✗ ERROR: Java is not installed or not in PATH" -ForegroundColor Red
    Write-Host "Please install Java 17 or higher and add it to your PATH" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

# Check if Maven is available (try common locations)
$mavenPaths = @(
    "C:\Users\user\.maven\maven-3.9.12\bin",
    "C:\Maven\bin",
    "C:\Program Files\Apache\maven\bin"
)

$mavenFound = $false
foreach ($path in $mavenPaths) {
    if (Test-Path $path) {
        $env:PATH = "$path;$env:PATH"
        $mavenFound = $true
        break
    }
}

try {
    $mavenVersion = mvn --version 2>&1 | Select-Object -First 1
    Write-Host "✓ Maven found:" -ForegroundColor Green
    Write-Host $mavenVersion
    Write-Host ""
} catch {
    Write-Host "✗ ERROR: Maven is not installed or not in PATH" -ForegroundColor Red
    Write-Host "Please install Maven and add it to your PATH" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

# Database check reminder
Write-Host "⚠ Database Requirements:" -ForegroundColor Yellow
Write-Host "  • MySQL must be running" -ForegroundColor Yellow
Write-Host "  • Database 'gvsts_db' must exist" -ForegroundColor Yellow
Write-Host ""
Write-Host "If database doesn't exist, create it with:" -ForegroundColor Yellow
Write-Host "  CREATE DATABASE gvsts_db;" -ForegroundColor Yellow
Write-Host ""

# Confirm startup
$confirm = Read-Host "Do you want to proceed? (y/n)"
if ($confirm -ne "y" -and $confirm -ne "Y") {
    Write-Host "Startup cancelled." -ForegroundColor Yellow
    exit 0
}

Write-Host ""
Write-Host "Starting build process..." -ForegroundColor Cyan
mvn clean compile
if ($LASTEXITCODE -ne 0) {
    Write-Host "✗ Build failed" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host ""
Write-Host "====================================" -ForegroundColor Green
Write-Host "Starting Backend Server on port 8080" -ForegroundColor Green
Write-Host "API endpoint: http://localhost:8080/api" -ForegroundColor Green
Write-Host "====================================" -ForegroundColor Green
Write-Host ""

mvn spring-boot:run

Read-Host "Press Enter to exit"
