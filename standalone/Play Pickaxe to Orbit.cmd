@echo off
set "HERE=%~dp0"
setlocal EnableDelayedExpansion
set "PAGE=file:///%HERE:\=/%index.html"
set "PAGE=!PAGE: =%%20!"
set "PAGE=!PAGE:#=%%23!"
set "OPT=--no-first-run --no-default-browser-check --force_high_performance_gpu --autoplay-policy=no-user-gesture-required --start-maximized"
set "SAVES=%LocalAppData%\Lone Engineer"
if defined LE_TEST_SAVES set "SAVES=%LE_TEST_SAVES%"
set "APP=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not exist "%APP%" set "APP=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if not exist "%APP%" set "APP=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not exist "%APP%" set "APP=%LocalAppData%\Google\Chrome\Application\chrome.exe"
if not exist "%APP%" (echo This needs Microsoft Edge or Google Chrome. & pause & exit /b 1)
start "" "%APP%" --app="!PAGE!" --user-data-dir="%SAVES%" %OPT% %*
