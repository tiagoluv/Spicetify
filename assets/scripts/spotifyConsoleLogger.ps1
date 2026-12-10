# spotifyConsoleLogger.ps1
# Location: %APPDATA%\spicetify\Extensions\watchForChanges\assets\scripts\spotifyConsoleLogger.ps1
#
# AGENTS: before touching this file or anything in this toolset, read
# ..\..\docs\AGENTS.md first (two folders up from here, then into docs\). It
# explains the whole system (DevTools-over-network trick, folder layout,
# file purposes, known limitations) - don't guess at any of this from the
# code alone.
#
# Attaches directly to Spotify's Chromium DevTools debug port (started with
# --remote-debugging-port=<port>) over a raw WebSocket - NOT through a
# browser page, so no Origin header is sent and Spotify's CEF build never
# rejects the handshake (which it does for a browser-page-based DevTools
# frontend, regardless of --remote-allow-origins).
#
# Streams every console.log/warn/error, Log.entryAdded entry and uncaught
# exception from Spotify's renderer into a plain-text log file under
# watchForChanges\logs\spotify-console.log, so Claude (or anyone) can just
# read that file to see what's happening live, without needing a browser
# attached at all.
#
# Auto-reconnects whenever Spotify restarts (new debug target id each time) -
# just keep this running; it polls http://127.0.0.1:<port>/json until the
# Spotify page target reappears.
#
# Command channel: drop a JS expression as plain text into
# logs\spotify-console-cmd.txt and it gets evaluated in Spotify's own page
# context via Runtime.evaluate; the result (or error) is written to
# logs\spotify-console-result.txt as JSON and the cmd file is deleted once
# consumed. Lets Claude run one-off checks/commands through plain file I/O,
# no interactive terminal needed.
#
# Usage: spotifyConsoleLogger.ps1 [-Port 9222] [-BaseDir <path>] [-LogPath <path>]
#
# Can be run standalone (double-click/`& spotifyConsoleLogger.ps1`), OR
# embedded in-process inside watchForChanges.ps1 via a runspace + AddScript
# (where $PSScriptRoot isn't set at all, since the script runs as text, not
# as a file). Either way, -BaseDir must point at watchForChanges\ itself (two
# folders up from this script's own assets\scripts\ location), since logs\
# lives there, not next to this file. The default below works out that path
# from $PSScriptRoot for standalone runs; watchForChanges.ps1 passes -BaseDir
# explicitly when running this embedded, since $PSScriptRoot resolves to
# nothing in that case.

param(
    [int]$Port = 9222,
    [string]$BaseDir = (Split-Path -Parent (Split-Path -Parent $PSScriptRoot)),
    [string]$LogPath,
    [int]$MaxLogLines = 5000
)

$ErrorActionPreference = "Stop"

if (-not $LogPath) {
    $LogPath = Join-Path $BaseDir "logs\spotify-console.log"
}

# Make sure logs\ (and any parent folder a custom -LogPath points at) exists
# before the first Add-Content/Set-Content call.
$script:logsDirForThisPath = Split-Path -Path $LogPath -Parent
if ($script:logsDirForThisPath -and -not (Test-Path $script:logsDirForThisPath)) {
    New-Item -ItemType Directory -Path $script:logsDirForThisPath -Force | Out-Null
}

function Write-Status {
    param([string]$Text, [string]$Color = "Gray")
    # When this script is run embedded in-process (via a runspace + AddScript
    # from watchForChanges.ps1 rather than as its own console window), the
    # runspace's host may not support Write-Host at all and would throw under
    # $ErrorActionPreference = "Stop". Never let that kill the logger - the
    # log file is the source of truth either way.
    try {
        Write-Host "[$(Get-Date -Format 'HH:mm:ss')] $Text" -ForegroundColor $Color
    } catch {
        # Host doesn't support it (expected when running embedded) - ignore.
    }
}

function Format-RemoteObject {
    param($obj)
    if ($null -eq $obj) { return "undefined" }
    if ($obj.PSObject.Properties.Name -contains "value") {
        return ($obj.value | Out-String).Trim()
    }
    if ($obj.PSObject.Properties.Name -contains "description") {
        return $obj.description
    }
    if ($obj.PSObject.Properties.Name -contains "type") {
        return "<$($obj.type)>"
    }
    return "<unknown>"
}

function Format-ConsoleMessage {
    param($msg)
    $ts = Get-Date -Format "HH:mm:ss.fff"
    switch ($msg.method) {
        "Runtime.consoleAPICalled" {
            $p = $msg.params
            $argsText = ($p.args | ForEach-Object { Format-RemoteObject $_ }) -join " "
            return "[$ts] [console.$($p.type)] $argsText"
        }
        "Runtime.exceptionThrown" {
            $ed = $msg.params.exceptionDetails
            $desc = if ($ed.exception) { Format-RemoteObject $ed.exception } else { $ed.text }
            $loc = if ($ed.url) { " ($($ed.url):$($ed.lineNumber):$($ed.columnNumber))" } else { "" }
            return "[$ts] [EXCEPTION] $desc$loc"
        }
        "Log.entryAdded" {
            $e = $msg.params.entry
            return "[$ts] [log.$($e.level)] [$($e.source)] $($e.text)"
        }
        default { return $null }
    }
}

function Invoke-LogRotation {
    param([string]$Path, [int]$MaxLines)
    try {
        if (-not (Test-Path $Path)) { return }
        $lines = Get-Content -Path $Path -ErrorAction SilentlyContinue
        if ($lines.Count -gt $MaxLines) {
            $keep = $lines[-$MaxLines..-1]
            Set-Content -Path $Path -Value $keep -Encoding UTF8
        }
    } catch {
        # Non-fatal - skip rotation this cycle.
    }
}

function Get-SpotifyPageTarget {
    param([int]$Port)
    try {
        $targets = Invoke-RestMethod -Uri "http://127.0.0.1:$Port/json" -TimeoutSec 2
        return $targets | Where-Object {
            $_.type -eq "page" -and $_.url -like "*xpui.app.spotify.com*"
        } | Select-Object -First 1
    } catch {
        return $null
    }
}

Write-Status "Spotify console logger starting. Log file: $LogPath" "Yellow"
$msgCount = 0
$cmdPath = Join-Path $BaseDir "logs\spotify-console-cmd.txt"
$resultPath = Join-Path $BaseDir "logs\spotify-console-result.txt"
$nextCmdId = 1000

while ($true) {
    $target = Get-SpotifyPageTarget -Port $Port
    if (-not $target) {
        Start-Sleep -Seconds 2
        continue
    }

    $ws = $null
    try {
        $ws = New-Object System.Net.WebSockets.ClientWebSocket
        $uri = [Uri]$target.webSocketDebuggerUrl
        $cts = New-Object System.Threading.CancellationTokenSource
        $ws.ConnectAsync($uri, $cts.Token).Wait()

        if ($ws.State -ne [System.Net.WebSockets.WebSocketState]::Open) {
            Start-Sleep -Seconds 2
            continue
        }

        Write-Status "Connected to Spotify debug target $($target.id)" "Green"
        Add-Content -Path $LogPath -Value "[$(Get-Date -Format 'HH:mm:ss.fff')] --- connected (target $($target.id)) ---" -Encoding UTF8

        function Send-CdpCommand {
            param([System.Net.WebSockets.ClientWebSocket]$Socket, [string]$Method, [int]$Id)
            $payload = @{ id = $Id; method = $Method; params = @{} } | ConvertTo-Json -Compress
            $bytes = [System.Text.Encoding]::UTF8.GetBytes($payload)
            $seg = New-Object System.ArraySegment[byte] -ArgumentList @(,$bytes)
            $Socket.SendAsync($seg, [System.Net.WebSockets.WebSocketMessageType]::Text, $true, [System.Threading.CancellationToken]::None).Wait()
        }

        Send-CdpCommand -Socket $ws -Method "Runtime.enable" -Id 1
        Send-CdpCommand -Socket $ws -Method "Log.enable" -Id 2

        $recvBuf = New-Object byte[] 65536
        $pendingCmdId = $null
        $recvTask = $null

        while ($ws.State -eq [System.Net.WebSockets.WebSocketState]::Open) {

            # --- Command channel: pick up a pending command file, if any ---
            if (-not $pendingCmdId -and (Test-Path $cmdPath)) {
                try {
                    $expr = Get-Content -Path $cmdPath -Raw -ErrorAction Stop
                    Remove-Item -Path $cmdPath -Force -ErrorAction SilentlyContinue
                    $nextCmdId++
                    $thisId = $nextCmdId
                    $payload = @{
                        id = $thisId
                        method = "Runtime.evaluate"
                        params = @{ expression = $expr; returnByValue = $true; awaitPromise = $true }
                    } | ConvertTo-Json -Compress -Depth 6
                    $bytes = [System.Text.Encoding]::UTF8.GetBytes($payload)
                    $seg = New-Object System.ArraySegment[byte] -ArgumentList @(,$bytes)
                    $ws.SendAsync($seg, [System.Net.WebSockets.WebSocketMessageType]::Text, $true, [System.Threading.CancellationToken]::None).Wait()
                    $pendingCmdId = $thisId
                    Add-Content -Path $LogPath -Value "[$(Get-Date -Format 'HH:mm:ss.fff')] [cmd id=$thisId] $expr" -Encoding UTF8
                } catch {
                    @{ ok = $false; error = "$_" } | ConvertTo-Json -Compress | Set-Content -Path $resultPath -Encoding UTF8
                }
            }

            # --- Receive one message, but only wait briefly on the first
            #     frame so we keep polling for new commands even when
            #     Spotify's console is quiet. ClientWebSocket allows only
            #     ONE outstanding ReceiveAsync at a time, so on a timeout we
            #     must keep polling the SAME task next tick, never start a
            #     second one. ---
            if (-not $recvTask) {
                $segment = New-Object System.ArraySegment[byte] -ArgumentList @(,$recvBuf)
                $recvTask = $ws.ReceiveAsync($segment, [System.Threading.CancellationToken]::None)
            }
            if (-not $recvTask.Wait(300)) {
                continue
            }
            $result = $recvTask.Result
            $recvTask = $null
            if ($result.MessageType -eq [System.Net.WebSockets.WebSocketMessageType]::Close) {
                break
            }

            $ms = New-Object System.IO.MemoryStream
            $ms.Write($recvBuf, 0, $result.Count)
            $closed = $false
            while (-not $result.EndOfMessage) {
                $segment2 = New-Object System.ArraySegment[byte] -ArgumentList @(,$recvBuf)
                $result = $ws.ReceiveAsync($segment2, [System.Threading.CancellationToken]::None).Result
                if ($result.MessageType -eq [System.Net.WebSockets.WebSocketMessageType]::Close) {
                    $closed = $true
                    break
                }
                $ms.Write($recvBuf, 0, $result.Count)
            }
            if ($closed) { break }

            $text = [System.Text.Encoding]::UTF8.GetString($ms.ToArray())
            $ms.Dispose()

            try {
                $msg = $text | ConvertFrom-Json -ErrorAction Stop
            } catch {
                continue
            }

            # --- Is this the response to our pending command? ---
            if ($pendingCmdId -and $msg.PSObject.Properties.Name -contains "id" -and $msg.id -eq $pendingCmdId) {
                $resultObj = @{ ok = $true; ts = (Get-Date -Format "o") }
                if ($msg.PSObject.Properties.Name -contains "error") {
                    $resultObj.ok = $false
                    $resultObj.error = $msg.error.message
                } elseif ($msg.result.exceptionDetails) {
                    $resultObj.ok = $false
                    $resultObj.error = Format-RemoteObject $msg.result.exceptionDetails.exception
                } else {
                    $resultObj.value = Format-RemoteObject $msg.result.result
                }
                $resultObj | ConvertTo-Json -Compress -Depth 6 | Set-Content -Path $resultPath -Encoding UTF8
                Add-Content -Path $LogPath -Value "[$(Get-Date -Format 'HH:mm:ss.fff')] [cmd-result id=$pendingCmdId] $($resultObj | ConvertTo-Json -Compress -Depth 6)" -Encoding UTF8
                $pendingCmdId = $null
                continue
            }

            $line = Format-ConsoleMessage -msg $msg
            if ($line) {
                Add-Content -Path $LogPath -Value $line -Encoding UTF8
                $msgCount++
                if ($msgCount % 100 -eq 0) {
                    Invoke-LogRotation -Path $LogPath -MaxLines $MaxLogLines
                }
            }
        }

        Write-Status "Disconnected from Spotify debug target. Reconnecting..." "DarkYellow"
        Add-Content -Path $LogPath -Value "[$(Get-Date -Format 'HH:mm:ss.fff')] --- disconnected ---" -Encoding UTF8
    } catch {
        Write-Status "Connection error: $_ - retrying in 2s" "DarkYellow"
        try { Add-Content -Path $LogPath -Value "[$(Get-Date -Format 'HH:mm:ss.fff')] --- error: $_ ---" -Encoding UTF8 } catch {}
    } finally {
        if ($ws) { try { $ws.Dispose() } catch {} }
    }

    Start-Sleep -Seconds 2
}
