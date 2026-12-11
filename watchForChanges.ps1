# watchForChanges.ps1
# Location: %APPDATA%\spicetify\Extensions\watchForChanges\watchForChanges.ps1
#
# AGENTS: before touching this file or anything in this toolset, read
# ..\docs\AGENTS.md first (one folder up, then into docs\). It explains the
# whole system (DevTools-over-network trick, folder layout, file purposes,
# known limitations) - don't guess at any of this from the code alone.
#
# Watches every file directly inside the Spicetify Extensions folder (not
# just trackTags.js). When any file's last-write time changes, or a new
# file appears, runs "spicetify apply" and plays a notification sound
# (assets\audio\17208361335.ogg).
#
# While running:
#   A        -> runs "spicetify apply" on demand (skipped if a spicetify
#               command is already in progress)
#   E        -> runs "spicetify enable-devtools" on demand (same guard).
#               If Spotify Debuggable (D) was active, this restores it
#               automatically afterwards, since enable-devtools restarts
#               Spotify the same way apply does and would otherwise drop
#               the debug port silently.
#   D        -> Launch Spotify Debuggable: relaunches Spotify
#               debuggable (--remote-debugging-port) and starts/ensures
#               spotifyConsoleLogger.ps1 is running, so Claude can read live
#               console/error output from logs\spotify-console.log. Kills
#               ALL Spotify.exe processes first (interrupts playback) - only
#               runs when you press D, never automatically.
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

# Everything this tool generates at runtime (console log, command/result
# files) lives under logs\ - keep it around even before anything's written
# to it (e.g. so a .gitignore rule on its contents still has a folder to
# apply to).
$script:logsDir = Join-Path $PSScriptRoot "logs"
if (-not (Test-Path $script:logsDir)) {
    New-Item -ItemType Directory -Path $script:logsDir -Force | Out-Null
}

# --- 3. Sound setup -----------------------------------------------------
# Needs STA apartment state (set above via -STA on relaunch) for
# System.Windows.Media.MediaPlayer, which supports per-play .Volume
# control (0.0-1.0) and plays .ogg natively via Media Foundation.
Add-Type -AssemblyName PresentationCore -ErrorAction SilentlyContinue

$soundPath = Join-Path $PSScriptRoot "assets\audio\17208361335.ogg"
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

# OSC-8 terminal hyperlink helper. Renders as a real ctrl-click-able link in
# terminals that support it (Windows Terminal, VS Code's terminal, etc.) -
# falls back to just printing the raw escape codes (harmless but ugly) on
# legacy conhost / older terminal hosts that don't support OSC-8.
$script:esc = [char]27
function Write-Hyperlink {
    param([string]$Url, [string]$Text, [string]$Color = "White")
    Write-Host "$script:esc]8;;$Url$script:esc\$Text$script:esc]8;;$script:esc\" -ForegroundColor $Color -NoNewline
}

Write-Host "Watching every file in: $folder" -ForegroundColor Yellow
Write-Host ""
Write-Host "Shortcuts:" -ForegroundColor Yellow
Write-Host "  A" -ForegroundColor Cyan -NoNewline
Write-Host "        = Runs spicetify apply"
Write-Host "  E" -ForegroundColor Cyan -NoNewline
Write-Host "        = Runs spicetify enable-devtools"
Write-Host "  D" -ForegroundColor DarkYellow -NoNewline
Write-Host "        = " -NoNewline
Write-Hyperlink -Url "https://github.com/tiagoluv/Spicetify/blob/watchforchanges/README.md#spotify-debuggable" -Text "Launch Spotify Debuggable"
Write-Host ""
Write-Host "  0 -> 9" -ForegroundColor Magenta -NoNewline
Write-Host "   = Set volume with number keys for change detected sound"
Write-Host "  S" -ForegroundColor Magenta -NoNewline
Write-Host "        = Toggle mute for change detected sound"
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

    # Both "apply" and "enable-devtools" restart Spotify through spicetify's
    # OWN relaunch - a plain launch with no --remote-debugging-port flag,
    # whatever flag the previous Spotify process was running with. If debug
    # mode was on (the user pressed D at some point), that restart silently
    # drops the debug port entirely: there's then no port left for
    # spotifyConsoleLogger.ps1 to ever reconnect to, no matter how long it
    # retries - this (not a flaky WebSocket) is why the live console used
    # to die for good on every single code-reload, and also on every manual
    # "enable-devtools" (E), until D was pressed again by hand. Since debug
    # mode was on, re-launch Spotify debuggable right away so it comes back
    # up the same way it was before this command, instead of leaving it as
    # a silent regression the user has to notice and manually fix every time.
    if (($Label -eq "apply" -or $Label -eq "enable-devtools") -and $script:debuggableActive) {
        Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Debug mode was on - restoring it after '$Label' restarted Spotify without it..." -ForegroundColor DarkCyan
        Start-SpotifyDebuggable
    }
}

# --- Spotify debug-port helpers (for live console/error logging) -----------
$script:debugPort = 9222
$script:loggerScript = Join-Path $PSScriptRoot "assets\scripts\spotifyConsoleLogger.ps1"
$script:spotifyExe = Join-Path $env:APPDATA "Spotify\Spotify.exe"

function Test-SpotifyDebugPort {
    param([int]$Port = $script:debugPort)
    try {
        $client = New-Object System.Net.Sockets.TcpClient
        $task = $client.ConnectAsync("127.0.0.1", $Port)
        $ok = $task.Wait(500) -and $client.Connected
        $client.Close()
        return $ok
    } catch {
        return $false
    }
}

function Get-SpotifyProcesses {
    try {
        Get-CimInstance Win32_Process -Filter "Name='Spotify.exe'" -ErrorAction Stop
    } catch {
        @()
    }
}

# The logger runs IN-PROCESS inside this same console window via a background
# runspace, instead of spawning its own PowerShell window - keep the handles
# alive at script scope or the runspace gets torn down.
$script:loggerPS = $null
$script:loggerRunspace = $null
$script:loggerHandle = $null

# Tracks whether Spotify is (meant to be) running with the debug port on,
# i.e. whether D was pressed and it actually came up. Used so a later
# "apply" knows to restore debug mode instead of silently dropping it -
# see the note in Invoke-SpicetifyCommand.
$script:debuggableActive = $false

function Start-ConsoleLoggerIfNeeded {
    if (-not (Test-Path $script:loggerScript)) {
        Write-Host "[$(Get-Date -Format 'HH:mm:ss')] spotifyConsoleLogger.ps1 not found next to this script - skipping." -ForegroundColor DarkYellow
        return
    }
    if ($script:loggerHandle -and -not $script:loggerHandle.IsCompleted) {
        # Already running in-process from an earlier D press.
        return
    }
    try {
        $script:loggerRunspace = [runspacefactory]::CreateRunspace()
        $script:loggerRunspace.ApartmentState = [System.Threading.ApartmentState]::MTA
        $script:loggerRunspace.Open()

        $script:loggerPS = [powershell]::Create()
        $script:loggerPS.Runspace = $script:loggerRunspace

        $loggerScriptText = Get-Content -Path $script:loggerScript -Raw
        [void]$script:loggerPS.AddScript($loggerScriptText)
        [void]$script:loggerPS.AddParameter("Port", $script:debugPort)
        [void]$script:loggerPS.AddParameter("BaseDir", $PSScriptRoot)

        $script:loggerHandle = $script:loggerPS.BeginInvoke()
        Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Now running spotifyConsoleLogger.ps1" -ForegroundColor DarkYellow
    } catch {
        Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Failed to start console logger in-process: $_" -ForegroundColor Red
    }
}

function Start-SpotifyDebuggable {
    Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Relaunching Spotify with debugging enabled..." -ForegroundColor Cyan
    $procs = Get-SpotifyProcesses
    if ($procs) {
        foreach ($p in $procs) {
            Stop-Process -Id $p.ProcessId -Force -ErrorAction SilentlyContinue
        }
        # Wait for every Spotify.exe to actually exit - if any helper process
        # survives, the next launch silently drops our custom flags.
        $waited = 0
        while ((Get-SpotifyProcesses) -and $waited -lt 10000) {
            Start-Sleep -Milliseconds 300
            $waited += 300
        }
    }
    if (-not (Test-Path $script:spotifyExe)) {
        Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Spotify.exe not found at $script:spotifyExe" -ForegroundColor Red
        return
    }
    Start-Process -FilePath $script:spotifyExe -ArgumentList @("--remote-debugging-port=$script:debugPort")

    $waited = 0
    while (-not (Test-SpotifyDebugPort) -and $waited -lt 15000) {
        Start-Sleep -Milliseconds 500
        $waited += 500
    }
    if (Test-SpotifyDebugPort) {
        Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Listening on 127.0.0.1:$script:debugPort" -ForegroundColor DarkYellow
        $script:debuggableActive = $true
        Start-ConsoleLoggerIfNeeded
    } else {
        Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Spotify started but debug port never came up - check manually." -ForegroundColor Red
        $script:debuggableActive = $false
    }
}

# Run enable-devtools once at launch.
Invoke-SpicetifyCommand -SpicetifyArgs @("enable-devtools") -Label "enable-devtools"

# NOTE: Spotify debug-port + console logger setup is NEVER touched or checked
# automatically at launch - it only runs when you explicitly press D. This
# avoids any surprise relaunch/interruption of Spotify on every watcher start.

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
            } elseif ($key.Key -eq [ConsoleKey]::D) {
                Start-SpotifyDebuggable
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
