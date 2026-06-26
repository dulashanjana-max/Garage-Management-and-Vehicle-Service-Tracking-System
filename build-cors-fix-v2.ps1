Set-Location "d:\year2 sem2\itp\Garage-Management-and-Vehicle-Service-Tracking-System\backend"

$mvnExe = "C:\Users\user\.maven\maven-3.9.12(4)\bin\mvn.cmd"
Write-Host "Building backend with Maven..."
Write-Host "Maven executable: $mvnExe"

# Use Start-Process to run Maven
$process = Start-Process -FilePath $mvnExe -ArgumentList "package", "-DskipTests" -NoNewWindow -PassThru -Wait

if ($process.ExitCode -eq 0) {
    Write-Host "Build successful! JAR file updated with CORS fix for localhost:3003"
    Write-Host "You can now restart the backend."
} else {
    Write-Host "Build failed with exit code: $($process.ExitCode)"
}
