@echo off
echo Building Electron main process...
node node_modules/typescript/lib/tsc.js -p src/main/tsconfig.json
if %errorlevel% neq 0 (
    echo Build failed!
    exit /b %errorlevel%
)
echo Build successful!
