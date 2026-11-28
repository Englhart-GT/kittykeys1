@echo off
setlocal
cd /d "%~dp0"
title KittyKeys installer
echo.
echo  ==============  KittyKeys installer  ==============
echo.
where node >nul 2>nul
if errorlevel 1 (
  echo  [1/3] Node.js is not installed. Installing it now ^(a Windows prompt may appear - click Yes^)...
  winget install -e --id OpenJS.NodeJS.LTS --silent --accept-package-agreements --accept-source-agreements
  set "PATH=%PATH%;%ProgramFiles%\nodejs"
  where node >nul 2>nul
  if errorlevel 1 (
    echo.
    echo  Could not install Node.js automatically.
    echo  Opening nodejs.org: install the LTS version, then run this file again.
    start https://nodejs.org
    pause
    exit /b 1
  )
) else (
  echo  [1/3] Node.js found.
)
echo  [2/3] Installing components ^(1-3 minutes, needs internet^)...
call npm install --no-fund --no-audit
if errorlevel 1 (
  echo.
  echo  Install failed. Check your internet connection and run this file again.
  pause
  exit /b 1
)
set "EXE=%~dp0node_modules\electron\dist\electron.exe"
if not exist "%EXE%" (
  echo  electron.exe was not found. Run this file again.
  pause
  exit /b 1
)
echo  [3/3] Creating shortcuts...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$w=New-Object -ComObject WScript.Shell; foreach($d in @([Environment]::GetFolderPath('Desktop'),[Environment]::GetFolderPath('Programs'))){ $s=$w.CreateShortcut($d+'\KittyKeys.lnk'); $s.TargetPath='%EXE%'; $s.Arguments='\"%~dp0.\"'; $s.WorkingDirectory='%~dp0'; $s.IconLocation='%~dp0assets\icon.ico'; $s.Description='KittyKeys'; $s.Save() }"
echo.
echo  Done! Starting the cat. Next time use the KittyKeys shortcut on your Desktop.
echo  Keep this folder where it is - the shortcut points to it.
start "" "%EXE%" "%~dp0."
timeout /t 4 >nul
