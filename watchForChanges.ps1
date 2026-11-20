# watchForChanges.ps1
# Location: %APPDATA%\spicetify\Extensions\watchForChanges\watchForChanges.ps1
#
# Watches every file directly inside the Spicetify Extensions folder (not
# just trackTags.js). When any file's last-write time changes, or a new
# file appears, runs "spicetify apply".
#
# While running:
#   Ctrl+A  -> runs "spicetify apply" on demand (skipped if a spicetify
#              command is already in progress)
#   Ctrl+E  -> runs "spicetify enable-devtools" on demand (same guard)
#   Ctrl+C  -> stops the watcher
#
# Launch order:
#   1. Self-relaunch in a proper PowerShell window if double-clicked/blocked.
#   2. Stop any other copy of this script already running.
#   3. Run "spicetify enable-devtools" once.
#   4. Start watching.
#
# Easiest way to run: double-click watchForChanges.cmd (next to this file).

# --- 1. Self-relaunch if double-clicked or run without bypass ------------
if ($MyInvocation.MyCommand.Path -and -not $env:WATCHFORCHANGES_RELAUNCHED) {
    $env:WATCHFORCHANGES_RELAUNCHED = "1"
    $scriptPath = $MyInvocation.MyCommand.Path
    $pwsh = Get-Command pwsh -ErrorAction SilentlyContinue
    if ($pwsh) {
        Start-Process -FilePath $pwsh.Source `
            -ArgumentList @("-NoExit", "-ExecutionPolicy", "Bypass", "-File", $scriptPath)
    } else {
        Start-Process -FilePath "powershell.exe" `
            -ArgumentList @("-NoExit", "-ExecutionPolicy", "Bypass", "-File", $scriptPath)
    }
    exit
}

# --- 2. Single-instance check: stop any other copy already running -------
$myPid = $PID
$scriptName = Split-Path -Leaf $MyInvocation.MyCommand.Path
try {
    $others = Get-CimInstance Win32_Process -Filter "Name='powershell.exe' OR Name='pwsh.exe'" -ErrorAction Stop |
        Where-Object { $_.ProcessId -ne $myPid -and $_.CommandLine -and $_.CommandLine -like "*$scriptName*" }

    if ($others) {
        foreach ($proc in $others) {
            Write-Host "Found an existing watcher already running (PID $($proc.ProcessId)) - stopping it..." -ForegroundColor Yellow
            Stop-Process -Id $proc.ProcessId -Force -ErrorAction SilentlyContinue
        }
        Start-Sleep -Milliseconds 300
        Write-Host "Old instance stopped. Starting fresh." -ForegroundColor Green
    }
} catch {
    Write-Host "Could not check for existing instances: $_" -ForegroundColor DarkYellow
}

$folder = Join-Path $env:APPDATA "spicetify\Extensions"

if (-not (Test-Path $folder)) {
    Write-Host "Folder not found: $folder" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

# --- 3. Watch loop ----------------------------------------------------------
Write-Host "Watching every file in: $folder" -ForegroundColor Yellow
Write-Host "Ctrl+A = run 'spicetify apply' on demand. Ctrl+E = run 'spicetify enable-devtools' on demand. Ctrl+C = stop." -ForegroundColor Yellow
Write-Host ""

# Busy flag so the hotkey and the file-change trigger never run a spicetify
# command on top of another one still in progress.
$script:busy = $false

function Invoke-SpicetifyCommand {
    param([string[]]$SpicetifyArgs, [string]$Label)
    if ($script:busy) {
        Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Skipped '$Label' - a spicetify command is already running." -ForegroundColor DarkYellow
        return
    }
    $script:busy = $true
    try {
        Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Running: spicetify $($SpicetifyArgs -join ' ') ..." -ForegroundColor Cyan
        & spicetify @SpicetifyArgs
        Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Done: $Label" -ForegroundColor Green
    } finally {
        $script:busy = $false
    }
}

# Run enable-devtools once at launch.
Invoke-SpicetifyCommand -SpicetifyArgs @("enable-devtools") -Label "enable-devtools"

# Baseline snapshot so files that already existed don't trigger an apply on startup.
$fileStates = @{}
Get-ChildItem -Path $folder -File -ErrorAction SilentlyContinue | ForEach-Object {
    $fileStates[$_.FullName] = $_.LastWriteTimeUtc
}

while ($true) {
    Start-Sleep -Milliseconds 1000

    # --- Ctrl+E hotkey check (non-blocking) ---
    try {
        while ([Console]::KeyAvailable) {
            $key = [Console]::ReadKey($true)
            if ($key.Modifiers -band [ConsoleModifiers]::Control) {
                if ($key.Key -eq [ConsoleKey]::E) {
                    Invoke-SpicetifyCommand -SpicetifyArgs @("enable-devtools") -Label "enable-devtools"
                } elseif ($key.Key -eq [ConsoleKey]::A) {
                    Invoke-SpicetifyCommand -SpicetifyArgs @("apply") -Label "apply"
                }
            }
        }
    } catch {
        # Console input not available in this host (e.g. redirected input) - ignore.
    }

    # --- File change check: any file directly in the Extensions folder ---
    $current = Get-ChildItem -Path $folder -File -ErrorAction SilentlyContinue
    $changed = $false
    $currentPaths = @{}

    foreach ($item in $current) {
        $currentPaths[$item.FullName] = $true
        $prev = $fileStates[$item.FullName]
        if ($null -eq $prev -or $prev -ne $item.LastWriteTimeUtc) {
            $changed = $true
            $fileStates[$item.FullName] = $item.LastWriteTimeUtc
            Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Changed: $($item.Name)" -ForegroundColor DarkCyan
        }
    }

    # Drop deleted files from tracking so a later recreate still triggers.
    foreach ($key in @($fileStates.Keys)) {
        if (-not $currentPaths.ContainsKey($key)) {
            $fileStates.Remove($key)
        }
    }

    if ($changed) {
        Invoke-SpicetifyCommand -SpicetifyArgs @("apply") -Label "apply"
    }
}
