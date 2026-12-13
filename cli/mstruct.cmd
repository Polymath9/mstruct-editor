@echo off
setlocal DisableDelayedExpansion
set "ELECTRON_RUN_AS_NODE=1"
"%~dp0mstruct editor.exe" "%~dp0resources\cli\mstruct.mjs" %*
exit /b %errorlevel%
