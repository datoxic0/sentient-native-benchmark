Write-Host "==========================================" -ForegroundColor Green
Write-Host " SYSTEM DOCTOR: DIAGNOSTICS & TELEMETRY   " -ForegroundColor Green
Write-Host "==========================================" -ForegroundColor Green

$criticalError = $false

Write-Host "[*] Probing Hardware Limitations..." -ForegroundColor Cyan

# Memory Check
$memObj = Get-CimInstance Win32_OperatingSystem
$totalMemGb = [math]::Round($memObj.TotalVisibleMemorySize / 1024 / 1024, 2)
if ($totalMemGb -lt 4) {
    Write-Host "[WARNING] System Memory ($totalMemGb GB) is below 4GB. OOM risk high." -ForegroundColor Yellow
} else {
    Write-Host "[OK] System Memory: $totalMemGb GB" -ForegroundColor Green
}

# CPU Cores
$cores = (Get-CimInstance Win32_Processor).NumberOfLogicalProcessors
if ($cores -lt 2) {
    Write-Host "[WARNING] Only $cores logical core detected. Multi-threading restricted." -ForegroundColor Yellow
} else {
    Write-Host "[OK] Logical Cores: $cores" -ForegroundColor Green
}

# Disk Space Check
$drive = Get-WmiObject Win32_LogicalDisk -Filter "DeviceID='C:'"
$freeSpaceGb = [math]::Round($drive.FreeSpace / 1GB, 2)
if ($freeSpaceGb -lt 1) {
    Write-Host "[CRITICAL] Insufficient Disk Space ($freeSpaceGb GB) for I/O Benchmarking." -ForegroundColor Red
    $criticalError = $true
} else {
    Write-Host "[OK] Disk Space: $freeSpaceGb GB free." -ForegroundColor Green
}

# Compiler Check
if (!(Get-Command cargo -ErrorAction SilentlyContinue)) {
    Write-Host "[CRITICAL] Rust compiler (cargo) is NOT installed." -ForegroundColor Red
    $criticalError = $true
} else {
    Write-Host "[OK] Rust Native Compiler found." -ForegroundColor Green
}

if ($criticalError) {
    Write-Host "`n[!] DIAGNOSTIC FAILED. The system does not meet military-grade operational requirements." -ForegroundColor Red
    exit 1
}

Write-Host "`n[*] DIAGNOSTIC PASSED. Environment is fully operational." -ForegroundColor Green
