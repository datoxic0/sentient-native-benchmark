@echo off
setlocal
color 0A

echo ==========================================
echo    SENTIENT BOOTSTRAPPER (MILITARY GRADE)
echo ==========================================

:: 1. Analyze Project DNA & Ensure Dependencies
echo [*] Probing system for Rust Toolchain...
where cargo >nul 2>&1
if %errorlevel% neq 0 (
    echo [!] Rust/Cargo is missing from PATH.
    echo [*] Attempting automated installation via Winget...
    winget install Rustlang.Rustup --silent
    if %errorlevel% neq 0 (
        echo [CRITICAL] Winget installation failed. 
        echo Opening browser to https://rustup.rs for manual installation...
        start https://rustup.rs
        pause
        exit /b 1
    )
    echo [*] Rust installed successfully. Please restart your terminal and run this script again.
    pause
    exit /b 0
)

:MENU
echo.
echo Select Operational Mode:
echo [1] Run System Diagnostic (Doctor)
echo [2] Execute Native Benchmark Engine
echo [3] Force Clean Cache
echo [4] Exit
echo.
set /p choice=Enter choice: 

if "%choice%"=="1" (
    powershell -ExecutionPolicy Bypass -File .\doctor.ps1
    goto MENU
)
if "%choice%"=="2" (
    powershell -ExecutionPolicy Bypass -File .\run_benchmark.ps1
    goto MENU
)
if "%choice%"=="3" (
    echo [*] Purging target cache...
    cd sentient_bench
    cargo clean
    cd ..
    echo [OK] Cache purged.
    goto MENU
)
if "%choice%"=="4" (
    exit /b 0
)

echo [!] Invalid selection.
goto MENU
