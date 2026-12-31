@echo off
title Pickaxe to Orbit server
where node >nul 2>nul || (echo Install Node.js first: https://nodejs.org & pause & exit /b 1)
node "%~dp0server\start.js" %*
pause
