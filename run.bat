@echo off
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Get it from https://nodejs.org
  goto :failed
)
docker info >nul 2>nul
if errorlevel 1 (
  echo Docker is not running. Open Docker Desktop, wait for it to start, then try again.
  goto :failed
)

if not exist node_modules (
  echo Installing packages. This takes a minute or two the first time.
  call npm install || goto :failed
)
call npm run setup || goto :failed
call npm run build || goto :failed

start "" cmd /c "timeout /t 3 >nul & start http://localhost:4100"
echo.
echo Close this window to stop ClaimCheck.
call npm start -w server || goto :failed
exit /b

:failed
echo.
echo ClaimCheck did not start. See the message above.
pause
exit /b 1
