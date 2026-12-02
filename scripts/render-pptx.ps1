param(
  [Parameter(Mandatory=$true)][string]$Path,
  [string]$OutDir = "",
  [int]$Width = 1920,
  [int]$Height = 1080
)
# Render a .pptx to PNGs with the real PowerPoint engine.
# Why COM: LibreOffice is not installed here, and PowerPoint warps fonts exactly
# like the user's machine will, so what we verify is what they will open.
# Keep this file ASCII-only: PowerShell 5.1 reads BOM-less .ps1 as ANSI and
# Chinese comments break the parser (already cost an hour once).
$ErrorActionPreference = 'Stop'
$abs = (Resolve-Path $Path).Path
if (-not $OutDir) {
  $leaf = [System.IO.Path]::GetFileNameWithoutExtension($abs)
  $OutDir = Join-Path (Split-Path $abs) ("render-" + $leaf)
}
# PowerPoint resolves relative paths against its own CWD, not the shell's.
# Absolute paths must NOT go through Join-Path ("D:\a" + "D:\b" -> "D:\a\D:\b"),
# which is what GetFullPath rejects as an unsupported format.
if ([System.IO.Path]::IsPathRooted($OutDir)) {
  $OutDir = [System.IO.Path]::GetFullPath($OutDir)
} else {
  $OutDir = [System.IO.Path]::GetFullPath((Join-Path (Get-Location).Path $OutDir))
}
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
$app = $null; $pres = $null
try {
  $app = New-Object -ComObject PowerPoint.Application
  # -1 = msoTrue. Export refuses to run without a window on some builds.
  $pres = $app.Presentations.Open($abs, -1, 0, -1)
  $n = 0
  foreach ($slide in $pres.Slides) {
    $n++
    $f = Join-Path $OutDir ("slide-{0:d2}.png" -f $n)
    $slide.Export($f, "PNG", $Width, $Height)
  }
  Write-Output ("OK slides={0} dir={1}" -f $n, $OutDir)
}
finally {
  if ($pres -ne $null) { try { $pres.Close() } catch {} ; [void][Runtime.InteropServices.Marshal]::ReleaseComObject($pres) }
  if ($app -ne $null) { try { $app.Quit() } catch {} ; [void][Runtime.InteropServices.Marshal]::ReleaseComObject($app) }
  [GC]::Collect()
}
