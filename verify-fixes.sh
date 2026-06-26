#!/bin/bash
# Verification script for console error fixes

echo "=== CONSOLE ERROR FIX VERIFICATION ==="
echo ""

# Check 1: Verify AuthController has @CrossOrigin
echo "✓ Check 1: AuthController CORS Fix"
if grep -q "@CrossOrigin(origins = {\"http://localhost:3000\", \"http://localhost:3001\"})" "backend/src/main/java/com/garage/gvsts/controller/AuthController.java"; then
    echo "  ✅ PASS: @CrossOrigin annotation found in AuthController"
else
    echo "  ❌ FAIL: @CrossOrigin annotation NOT found"
fi
echo ""

# Check 2: Verify backend JAR exists
echo "✓ Check 2: Backend JAR Compilation"
if [ -f "backend/target/gvsts-1.0.0.jar" ]; then
    SIZE=$(du -h "backend/target/gvsts-1.0.0.jar" | cut -f1)
    echo "  ✅ PASS: JAR file exists ($SIZE)"
else
    echo "  ❌ FAIL: JAR file not found"
fi
echo ""

# Check 3: Verify documentation files
echo "✓ Check 3: Documentation Files"
if [ -f "ERROR_FIXES.md" ] && [ -f "CONSOLE_ERROR_TROUBLESHOOTING.md" ] && [ -f "CONSOLE_ERRORS_RESOLUTION_SUMMARY.md" ]; then
    echo "  ✅ PASS: All 3 documentation files created"
else
    echo "  ❌ FAIL: Missing documentation files"
fi
echo ""

echo "=== VERIFICATION COMPLETE ==="
