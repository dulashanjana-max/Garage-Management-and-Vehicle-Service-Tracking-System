# Kill any existing Java process
Get-Process java -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue

# Wait for port to be free
Start-Sleep -Seconds 2

# Start backend server
$backendPath = "d:\year2 sem2\itp\Garage-Management-and-Vehicle-Service-Tracking-System\backend"
Set-Location $backendPath

Write-Host "Starting backend server..."
Write-Host "JAR location: $(Get-Location)\target\gvsts-1.0.0.jar"
Write-Host ""

& java -jar target/gvsts-1.0.0.jar
