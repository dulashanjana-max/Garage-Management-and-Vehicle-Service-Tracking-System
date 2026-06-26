@echo off
REM Verification script for console error fixes

echo =================================
echo CONSOLE ERROR FIX VERIFICATION
echo =================================
echo.

REM Check 1: Verify AuthController has @CrossOrigin
echo Check 1: AuthController CORS Fix
findstr "@CrossOrigin" "backend\src\main\java\com\garage\gvsts\controller\AuthController.java" >nul
if %errorlevel% equ 0 (
    echo   [PASS] @CrossOrigin annotation found in AuthController
) else (
    echo   [FAIL] @CrossOrigin annotation NOT found
)
echo.

REM Check 2: Verify backend JAR exists
echo Check 2: Backend JAR Compilation
if exist "backend\target\gvsts-1.0.0.jar" (
    for %%F in ("backend\target\gvsts-1.0.0.jar") do (
        set size=%%~zF
        echo   [PASS] JAR file exists
    )
) else (
    echo   [FAIL] JAR file not found
)
echo.

REM Check 3: Verify documentation files
echo Check 3: Documentation Files
if exist "ERROR_FIXES.md" (
    if exist "CONSOLE_ERROR_TROUBLESHOOTING.md" (
        if exist "CONSOLE_ERRORS_RESOLUTION_SUMMARY.md" (
            echo   [PASS] All 3 documentation files created
        ) else (
            echo   [FAIL] Missing CONSOLE_ERRORS_RESOLUTION_SUMMARY.md
        )
    ) else (
        echo   [FAIL] Missing CONSOLE_ERROR_TROUBLESHOOTING.md
    )
) else (
    echo   [FAIL] Missing ERROR_FIXES.md
)
echo.

echo =================================
echo VERIFICATION COMPLETE
echo =================================
pause
