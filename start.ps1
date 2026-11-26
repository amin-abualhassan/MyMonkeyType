<#
  MyMonkeyType one-click start (double-click start.cmd, or run .\start.ps1).
  Idempotent: if the app already answers on :4545 it just opens the browser.

  -NoBrowser   don't open a browser tab (used by .claude/launch.json)
  -NoShortcut  don't create the desktop shortcut on first run
#>
param([switch]$NoBrowser, [switch]$NoShortcut)
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

$Port = 4545
$Url = "http://localhost:$Port"

function Test-AppHealth {
  try {
    $health = Invoke-RestMethod -Uri "$Url/api/health" -TimeoutSec 2
    return $health.app -eq "mymonkeytype"
  } catch {
    return $false
  }
}

function Update-PathFromRegistry {
  $machine = [Environment]::GetEnvironmentVariable("Path", "Machine")
  $user = [Environment]::GetEnvironmentVariable("Path", "User")
  $env:Path = "$machine;$user"
}

function Install-WithWinget([string]$Id) {
  if (-not (Get-Command winget -ErrorAction SilentlyContinue)) {
    throw "winget not found; install $Id manually"
  }
  Write-Host "Installing $Id via winget (approve the admin prompt if one appears)..."
  winget install -e --id $Id --accept-package-agreements --accept-source-agreements
  Update-PathFromRegistry
}

function Get-NodeMajor {
  if (-not (Get-Command node -ErrorAction SilentlyContinue)) { return 0 }
  return [int]((node -v) -replace '^v(\d+).*', '$1')
}

function Test-Python {
  # tools/run_python.mjs finds py/python >= 3.11, the same way pnpm validate does.
  # PS 5.1 turns native stderr into terminating errors under "Stop", so relax it.
  $previous = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  try {
    & node tools/run_python.mjs -c "pass" *> $null
    return $LASTEXITCODE -eq 0
  } finally {
    $ErrorActionPreference = $previous
  }
}

# 1. already running: just open it
if (Test-AppHealth) {
  Write-Host "MyMonkeyType is already running at $Url"
  if (-not $NoBrowser) { Start-Process $Url }
  exit 0
}

# 2. Node 24+
if ((Get-NodeMajor) -lt 24) {
  Install-WithWinget "OpenJS.NodeJS.LTS"
  if ((Get-NodeMajor) -lt 24) { throw "Node 24+ required, found $(node -v)" }
}

# 3. pnpm
if (-not (Get-Command pnpm -ErrorAction SilentlyContinue)) {
  Write-Host "Installing pnpm..."
  npm install -g pnpm@11
  if ($LASTEXITCODE) { throw "pnpm install failed" }
  Update-PathFromRegistry
}

# 4. Python 3.11+ (only needed for pnpm validate; the app runs without it)
if (-not (Test-Python)) {
  try { Install-WithWinget "Python.Python.3.12" } catch { Write-Warning $_ }
  if (-not (Test-Python)) {
    Write-Warning "Python 3.11+ still missing: the app runs, but 'pnpm validate' won't."
  }
}

# 5. dependencies, when the lockfile changed since the last install
$hashFile = "node_modules/.lockhash"
$lockHash = (Get-FileHash pnpm-lock.yaml -Algorithm SHA256).Hash
$installedHash = if (Test-Path $hashFile) { (Get-Content $hashFile -Raw).Trim() } else { "" }
if ($lockHash -ne $installedHash) {
  Write-Host "Installing dependencies (first run takes a few minutes)..."
  pnpm install --frozen-lockfile --fetch-timeout=600000 --fetch-retries=6
  if ($LASTEXITCODE) { throw "pnpm install failed (rerun start.cmd to resume)" }
  Set-Content -Path $hashFile -Value $lockHash -NoNewline
}

# 6. desktop shortcut, once
if (-not $NoShortcut -and -not (Test-Path ".shortcut-created")) {
  try {
    $desktop = [Environment]::GetFolderPath("Desktop")
    $shell = New-Object -ComObject WScript.Shell
    $link = $shell.CreateShortcut((Join-Path $desktop "MyMonkeyType.lnk"))
    $link.TargetPath = Join-Path $PSScriptRoot "start.cmd"
    $link.WorkingDirectory = $PSScriptRoot
    $link.Description = "Start MyMonkeyType"
    $link.Save()
    Set-Content -Path ".shortcut-created" -Value (Get-Date -Format o)
    Write-Host "Created desktop shortcut MyMonkeyType.lnk"
  } catch {
    Write-Warning "Could not create desktop shortcut: $_"
  }
}

# 7. start the dev server; Vite opens the browser once it is listening
$env:MMT_OPEN = if ($NoBrowser) { "0" } else { "1" }
Write-Host "Starting MyMonkeyType at $Url (Ctrl+C to stop)"
pnpm dev
