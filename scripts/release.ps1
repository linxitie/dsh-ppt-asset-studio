#Requires -Version 5.1
<#
  Cut a version, rebuild the plugin market index, tag and push.
  Usage:
    powershell -NoProfile -ExecutionPolicy Bypass -File scripts\release.ps1 -Bump patch
    powershell -NoProfile -ExecutionPolicy Bypass -File scripts\release.ps1 -Bump minor -NoPush
#>
param(
  [ValidateSet('patch', 'minor', 'major')][string]$Bump = 'patch',
  [switch]$NoPush,
  [switch]$SkipChecks
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

if (git status --porcelain) {
  throw 'Working tree is not clean. Commit or stash your changes before releasing.'
}

if (-not $SkipChecks) {
  node --check index.js
  if ($LASTEXITCODE -ne 0) { throw 'index.js syntax check failed' }
  node --check client.js
  if ($LASTEXITCODE -ne 0) { throw 'client.js syntax check failed' }
  node --check scripts/publish-market.mjs
  if ($LASTEXITCODE -ne 0) { throw 'publish-market.mjs syntax check failed' }
}

npm version $Bump --no-git-tag-version | Out-Host
if ($LASTEXITCODE -ne 0) { throw 'npm version failed' }
$version = (node -p "require('./package.json').version").Trim()

git add package.json
git commit -m "release: v$version" | Out-Host
if ($LASTEXITCODE -ne 0) { throw 'release commit failed' }

node scripts/publish-market.mjs
if ($LASTEXITCODE -ne 0) { throw 'market build failed' }

git add docs/market
$marketDiff = git status --porcelain -- docs/market
if ($marketDiff) {
  git commit -m "chore: market index for v$version" | Out-Host
  if ($LASTEXITCODE -ne 0) { throw 'market index commit failed' }
}

git tag "v$version"
if ($LASTEXITCODE -ne 0) { throw 'tag failed' }

if (-not $NoPush) {
  git push origin main
  if ($LASTEXITCODE -ne 0) { throw 'push main failed' }
  git push origin "v$version"
  if ($LASTEXITCODE -ne 0) { throw 'push tag failed' }
  Write-Host "Released v$version and pushed."
} else {
  Write-Host "Prepared v$version locally (not pushed)."
}
