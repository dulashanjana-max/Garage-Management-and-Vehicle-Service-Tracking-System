# Set the full path to Maven
$mavenPath = 'C:\Users\user\.maven\maven-3.9.12(4)\bin'
$backendPath = 'd:\year2 sem2\itp\Garage-Management-and-Vehicle-Service-Tracking-System\backend'

# Change to backend directory
Set-Location $backendPath

# Add Maven to PATH
$env:PATH = $mavenPath + ';' + $env:PATH

# Run Maven build
Write-Host "Building backend with CORS fix for localhost:3003..."
& "$mavenPath\mvn.cmd" package -DskipTests

if ($LASTEXITCODE -eq 0) {
    Write-Host "Build successful!"
} else {
    Write-Host "Build failed with error code: $LASTEXITCODE"
}
