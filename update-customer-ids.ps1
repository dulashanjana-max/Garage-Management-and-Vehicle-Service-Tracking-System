# Update service jobs with correct customerId from vehicles
$ErrorActionPreference = "SilentlyContinue"

Write-Host "Fetching service jobs..."
$jobs = (Invoke-WebRequest -Uri "http://localhost:8080/api/service-jobs" -UseBasicParsing).Content | ConvertFrom-Json

Write-Host "Fetching vehicles..."
$vehicles = (Invoke-WebRequest -Uri "http://localhost:8080/api/vehicles" -UseBasicParsing).Content | ConvertFrom-Json

Write-Host "Found $($jobs.Count) jobs and $($vehicles.Count) vehicles"

$updateCount = 0
foreach ($job in $jobs) {
  if ($null -eq $job.customerId -or $job.customerId -eq 0) {
    $vehicle = $vehicles | Where-Object { $_.vehicleId -eq $job.vehicleId } | Select-Object -First 1
    if ($vehicle -and $vehicle.customerId) {
      # Create update payload
      $updatePayload = @{
        jobId = $job.jobId
        jobCode = $job.jobCode
        description = $job.description
        vehicleId = $job.vehicleId
        customerId = $vehicle.customerId
        technicianId = $job.technicianId
        status = $job.status
        priority = $job.priority
        startDate = $job.startDate
        completionDate = $job.completionDate
        estimatedCompletion = $job.estimatedCompletion
        totalHoursSpent = $job.totalHoursSpent
        totalCost = $job.totalCost
        replacedParts = $job.replacedParts
        replacePartPhotoUrl = $job.replacePartPhotoUrl
        removableSparePartsPhotoUrl = $job.removableSparePartsPhotoUrl
        customerNotes = $job.customerNotes
        technicianNotes = $job.technicianNotes
        isArchived = $job.isArchived
        tasks = $job.tasks
      } | ConvertTo-Json -Depth 10

      Invoke-WebRequest -Uri "http://localhost:8080/api/service-jobs/$($job.jobId)" `
        -Method PUT `
        -ContentType "application/json" `
        -Body $updatePayload `
        -UseBasicParsing | Out-Null
      
      Write-Host "✓ Updated job $($job.jobId) with customerId $($vehicle.customerId)"
      $updateCount++
    }
  }
}

Write-Host ""
Write-Host "Total updated: $updateCount jobs"
