Write-Host "==========================================" -ForegroundColor Green
Write-Host " ADAPTIVE BUILD RESILIENCE: ACTIVE        " -ForegroundColor Green
Write-Host "==========================================" -ForegroundColor Green

Write-Host "[*] Compiling Engine..." -ForegroundColor Cyan

Set-Location -Path $PSScriptRoot\sentient_bench

# Adaptive Build Resilience Block
try {
    # Suppress output unless it errors, to avoid spam
    $buildOutput = cargo build --release 2>&1
    if ($LASTEXITCODE -ne 0) {
        throw "Compilation Failed"
    }
} catch {
    Write-Host "[SYSTEM] Immune system activated: Compilation crashed. Clearing cargo cache and retrying..." -ForegroundColor Yellow
    
    cargo clean
    
    Write-Host "[SYSTEM] Recompiling from clean state..." -ForegroundColor Cyan
    $buildOutput = cargo build --release 2>&1
    
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[FATAL] Adaptive recovery failed. Build is fundamentally broken." -ForegroundColor Red
        Write-Host $buildOutput
        exit 1
    }
}

Write-Host "[*] Execution Started.`n" -ForegroundColor Green

$exePath = ".\target\release\sentient_bench.exe"
& $exePath

if ($LASTEXITCODE -ne 0) {
    Write-Host "`n[FATAL] Sentient engine crashed during execution." -ForegroundColor Red
    exit 1
}

Write-Host "`n[*] Execution Finished Safely." -ForegroundColor Green
