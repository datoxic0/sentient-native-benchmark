@echo off
setlocal
color 0A

echo ==========================================
echo    NATIVE SYSTEM BENCHMARK (PORTABLE)
echo ==========================================
echo.
echo This tool will execute military-grade stress tests on your hardware.
echo The Random IOPS File Swarm module aggressively tests your SSD.
echo Creating 10,000 files can take over an hour on some systems!
echo.
echo Please configure the File Swarm module:
echo [1] Deactivated (0 files - Safe, No freezing)
echo [2] Extreme (10,000 files - May freeze your PC)
echo [3] Custom (Enter your own number)
echo [4] Exit
echo.

set /p choice=Enter choice: 

if "%choice%"=="1" (
    set SWARM_SIZE=0
    goto RUN
)
if "%choice%"=="2" (
    set SWARM_SIZE=10000
    goto RUN
)
if "%choice%"=="3" (
    set /p SWARM_SIZE=Enter number of files to swarm: 
    goto RUN
)
if "%choice%"=="4" (
    exit /b 0
)

echo [!] Invalid selection. Exiting.
pause
exit /b 1

:RUN
echo.
echo [*] Executing Benchmark with Swarm Size: %SWARM_SIZE% ...
echo.

sentient_bench.exe %SWARM_SIZE%

echo.
echo [*] Benchmark completed!
echo [*] See report.txt, report.csv, and report.json for details.
pause
exit /b 0
