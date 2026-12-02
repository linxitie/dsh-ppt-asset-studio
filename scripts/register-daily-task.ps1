# Register a daily 09:00 harvest task (runs even when the DSH session is closed).
# Usage (from D:/素材生成插件):
#   powershell -NoProfile -ExecutionPolicy Bypass -File packages/ppt-asset-studio/scripts/register-daily-task.ps1
#   ... -Time 21:30        # different time
#   ... -Remove            # unregister
# NOTE 1: keep this file pure ASCII (Windows PowerShell 5.1 reads .ps1 as ANSI without a BOM,
#         and non-ASCII then breaks string literals with "missing terminator").
# NOTE 2: do NOT pass a long "cmd /c cd && node ..." string to schtasks /TR or to
#         New-ScheduledTaskAction -Argument: schtasks re-parses on "&&" ("Invalid argument/option - '&&'"),
#         and PS 5.1's New-ScheduledTaskAction silently stored an empty Argument in testing.
#         The reliable form is a wrapper .cmd that owns the cd + redirection, task calls that file.
param(
  [string]$Time = '09:00',
  [string]$TaskName = 'PPT-Asset-Studio-DailyHarvest',
  [switch]$Remove
)
$ErrorActionPreference = 'Stop'
if ($Remove) {
  Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false -ErrorAction SilentlyContinue
  Write-Host "removed: $TaskName"
  return
}
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$wrapper = Join-Path $root 'packages\ppt-asset-studio\scripts\daily-harvest.cmd'
if (-not (Test-Path $wrapper)) { throw "not found: $wrapper" }
$action = New-ScheduledTaskAction -Execute $wrapper -WorkingDirectory $root
$trigger = New-ScheduledTaskTrigger -Daily -At $Time
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -DontStopIfGoingOnBatteries -AllowStartIfOnBatteries -ExecutionTimeLimit (New-TimeSpan -Hours 2)
Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger -Settings $settings -Force -Description 'PPT asset studio: daily photo/vector harvest (Pexafy quota)' | Out-Null
Write-Host "registered: $TaskName at $Time"
Write-Host "  wrapper: $wrapper"
Write-Host "  log:     $root\.asset-studio\library\harvest.cron.log"
$i = Get-ScheduledTaskInfo -TaskName $TaskName
Write-Host ("  state:   " + (Get-ScheduledTask -TaskName $TaskName).State + " / next: " + $i.NextRunTime)
