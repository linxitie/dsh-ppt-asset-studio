@echo off
rem Daily harvest wrapper. The scheduled task only calls this file: cd + redirection live here,
rem so no "&&"/quoting ever has to survive schtasks or ScheduledTask argument parsing.
rem Keep this file pure ASCII with CRLF endings: cmd.exe mis-splits UTF-8 multi-byte comments.
setlocal
cd /d "%~dp0..\..\.."
if not exist ".asset-studio\library" mkdir ".asset-studio\library"
node "packages\ppt-asset-studio\scripts\daily-harvest.mjs" %* >> ".asset-studio\library\harvest.cron.log" 2>&1
exit /b %ERRORLEVEL%
