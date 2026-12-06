# watchForChanges.ps1
# Location: %APPDATA%\spicetify\Extensions\watchForChanges\watchForChanges.ps1
#
# Watches every file directly inside the Spicetify Extensions folder (not
# just trackTags.js). When any file's last-write time changes, or a new
# file appears, runs "spicetify apply" and plays a notification sound
# (17208361335.ogg, next to this script).
#
# While running:
#   A        -> runs "spicetify apply" on demand (skipped if a spicetify
#               command is already in progress)
#   E        -> runs "spicetify enable-devtools" on demand (same guard)
#   0        -> set sound volume to 100%
#   1..9     -> set sound volume to 10%..90% (digit x 10%)
#   S        -> toggle mute on/off
#   Ctrl+C   -> stops the watcher
#
# Default volume: 30%.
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
            -ArgumentList @("-NoExit", "-STA", "-ExecutionPolicy", "Bypass", "-File", $scriptPath)
    } else {
        Start-Process -FilePath "powershell.exe" `
            -ArgumentList @("-NoExit", "-STA", "-ExecutionPolicy", "Bypass", "-File", $scriptPath)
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

# --- 3. Sound setup -----------------------------------------------------
# Needs STA apartment state (set above via -STA on relaunch) for
# System.Windows.Media.MediaPlayer, which supports per-play .Volume
# control (0.0-1.0) and plays .ogg natively via Media Foundation.
Add-Type -AssemblyName PresentationCore -ErrorAction SilentlyContinue

$soundPath = Join-Path $PSScriptRoot "17208361335.ogg"
$script:soundAvailable = Test-Path $soundPath
if (-not $script:soundAvailable) {
    Write-Host "Warning: sound file not found at $soundPath - change sound disabled." -ForegroundColor DarkYellow
}

$script:volume = 0.30   # default 30%
$script:muted = $false

function Set-WatcherVolume {
    param([double]$Level)
    $script:volume = [Math]::Max(0.0, [Math]::Min(1.0, $Level))
    $pct = [int]([Math]::Round($script:volume * 100))
    $muteNote = if ($script:muted) { " (currently muted)" } else { "" }
    Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Volume set to $pct%$muteNote" -ForegroundColor Magenta
}

function Toggle-WatcherMute {
    $script:muted = -not $script:muted
    $state = if ($script:muted) { "MUTED" } else { "unmuted" }
    Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Sound $state" -ForegroundColor Magenta
}

function Play-ChangeSound {
    if (-not $script:soundAvailable) { return }
    if ($script:muted) { return }
    try {
        $player = New-Object System.Windows.Media.MediaPlayer
        $player.Volume = $script:volume
        $player.Open([Uri]$soundPath)
        # MediaFailed/MediaEnded handlers close and release the player once done.
        $player.add_MediaEnded({ $player.Close() })
        $player.add_MediaFailed({ $player.Close() })
        $player.Play()
    } catch {
        Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Could not play sound: $_" -ForegroundColor DarkYellow
    }
}

# --- 4. Watch loop ----------------------------------------------------------
Write-Host "Watching every file in: $folder" -ForegroundColor Yellow
Write-Host ""
Write-Host "Shortcuts:" -ForegroundColor Yellow
Write-Host "  A" -ForegroundColor Cyan -NoNewline
Write-Host "        = run 'spicetify apply' on demand"
Write-Host "  E" -ForegroundColor Cyan -NoNewline
Write-Host "        = run 'spicetify enable-devtools' on demand"
Write-Host "  0..9" -ForegroundColor Magenta -NoNewline
Write-Host "    = set volume (0=100%, 1=10%, ... 9=90%)"
Write-Host "  S" -ForegroundColor Magenta -NoNewline
Write-Host "        = toggle mute"
Write-Host "  Ctrl+C" -ForegroundColor Red -NoNewline
Write-Host "   = stop the watcher"
Write-Host ""
Set-WatcherVolume -Level $script:volume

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

# Map digit keys to volume fractions: 0 -> 100%, 1 -> 10%, ... 9 -> 90%.
$digitVolumes = @{
    [ConsoleKey]::D0 = 1.0;  [ConsoleKey]::D1 = 0.10; [ConsoleKey]::D2 = 0.20
    [ConsoleKey]::D3 = 0.30; [ConsoleKey]::D4 = 0.40; [ConsoleKey]::D5 = 0.50
    [ConsoleKey]::D6 = 0.60; [ConsoleKey]::D7 = 0.70; [ConsoleKey]::D8 = 0.80
    [ConsoleKey]::D9 = 0.90
    [ConsoleKey]::NumPad0 = 1.0;  [ConsoleKey]::NumPad1 = 0.10; [ConsoleKey]::NumPad2 = 0.20
    [ConsoleKey]::NumPad3 = 0.30; [ConsoleKey]::NumPad4 = 0.40; [ConsoleKey]::NumPad5 = 0.50
    [ConsoleKey]::NumPad6 = 0.60; [ConsoleKey]::NumPad7 = 0.70; [ConsoleKey]::NumPad8 = 0.80
    [ConsoleKey]::NumPad9 = 0.90
}

while ($true) {
    Start-Sleep -Milliseconds 1000

    # --- Hotkey check (non-blocking) ---
    try {
        while ([Console]::KeyAvailable) {
            $key = [Console]::ReadKey($true)
            if ($key.Key -eq [ConsoleKey]::E) {
                Invoke-SpicetifyCommand -SpicetifyArgs @("enable-devtools") -Label "enable-devtools"
            } elseif ($key.Key -eq [ConsoleKey]::A) {
                Invoke-SpicetifyCommand -SpicetifyArgs @("apply") -Label "apply"
            } elseif ($key.Key -eq [ConsoleKey]::S) {
                Toggle-WatcherMute
            } elseif ($digitVolumes.ContainsKey($key.Key)) {
                Set-WatcherVolume -Level $digitVolumes[$key.Key]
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
        Play-ChangeSound
        Invoke-SpicetifyCommand -SpicetifyArgs @("apply") -Label "apply"
    }
}
