@echo off
setlocal DisableDelayedExpansion
set "ELECTRON_RUN_AS_NODE=1"
"%~dp0mstruct editor.exe" "%~dp0resources\cli\install.mjs" %*
set "result=%errorlevel%"
if "%~1"=="" pause
exit /b %result%
