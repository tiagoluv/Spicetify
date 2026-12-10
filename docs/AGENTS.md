# Spotify Live DevTools Access (watchForChanges + spotifyConsoleLogger)

This tool gives Claude (or anyone with file access to this machine) **live,
persistent access to Spotify's own Chromium DevTools** — console logs, thrown
exceptions, and the ability to run arbitrary JS in Spotify's page context
(including Spicetify's own injected API) — without ever needing a browser
attached, and without interrupting Spotify's own in-app "Inspect Element"
devtools.

It exists because Spotify's desktop client is a CEF (Chromium Embedded
Framework) app. Its debug protocol rejects a WebSocket connection made from
any browser-hosted DevTools frontend (even the official
`chrome-devtools-frontend.appspot.com`, and even with
`--remote-allow-origins=*` set) because it always sends an `Origin` header.
A **native** WebSocket client (no browser involved) never sends an `Origin`
header at all, so it connects fine. That's the whole trick this setup is
built on.

## Folder layout

```
watchForChanges/
  watchForChanges.cmd           <- double-click entry point
  watchForChanges.ps1           <- main watcher + hotkeys
  assets/
    audio/
      17208361335.ogg           <- file-change notification sound
    scripts/
      spotifyConsoleLogger.ps1  <- DevTools-over-network logger
  logs/
    (generated at runtime - see below; empty in the repo)
docs/
  AGENTS.md                     <- this file
```

Everything under `watchForChanges/logs/` is generated at runtime and is
**not meant to be committed** - see `watchForChanges/.gitignore`.

## Files

| File | Purpose |
|---|---|
| `watchForChanges.ps1` | Main watcher: auto-applies Spicetify extensions on file change, plus hotkeys (see below). |
| `watchForChanges.cmd` | Double-click entry point for the watcher. |
| `assets/scripts/spotifyConsoleLogger.ps1` | Connects to Spotify's debug port over a raw WebSocket, logs everything to `logs/spotify-console.log`, and executes commands dropped into `logs/spotify-console-cmd.txt`. Runs in-process inside `watchForChanges.ps1`'s own console window (see below), not as its own process/window. |
| `logs/spotify-console.log` | Plain-text, continuously appended. Every `console.log/warn/error/debug`, every `Log.entryAdded`, every uncaught exception from Spotify's renderer. Rotates to the last ~5000 lines. |
| `logs/spotify-console-cmd.txt` | **Write this file** to run a JS expression in Spotify's page context. Deleted once consumed. |
| `logs/spotify-console-result.txt` | **Read this file** after writing a command — holds the JSON result. |

## How to turn it on

1. Run `watchForChanges.cmd` (or `watchForChanges.ps1` directly in pwsh).
2. Press **D** in that console window ("Open Spotify DevTools to network").

Nothing related to Spotify debugging happens automatically — only pressing
`D` does anything, because step 2 **kills every `Spotify.exe` process and
relaunches it**, which interrupts playback. This is intentional: the watcher
never surprises the user by restarting their music on its own, whether on
launch or any other automatic trigger.

What `D` actually does (see `Start-SpotifyDebuggable` in `watchForChanges.ps1`):
1. Kills all `Spotify.exe` processes (main window + every helper — a
   surviving helper process silently causes the next launch to drop custom
   flags, so *all* of them must actually exit first).
2. Relaunches `Spotify.exe --remote-debugging-port=9222`.
3. Waits for port 9222 to come up (up to 15s).
4. Starts `assets/scripts/spotifyConsoleLogger.ps1` **in-process**, inside
   the same console window as the watcher itself (via a background
   PowerShell runspace, not `Start-Process`) — no second window ever opens.
   It only does this if it isn't already running from an earlier `D` press.

`spotifyConsoleLogger.ps1` can also still be run directly and independently
as its own process (`& assets\scripts\spotifyConsoleLogger.ps1`) any time
Spotify is *already* running debuggable — e.g. for manual testing, or if you
want it in its own window instead. The script's `-BaseDir` parameter always
needs to resolve to `watchForChanges/` itself (two folders up from
`assets/scripts/`, since that's where `logs/` lives) — its default handles
this automatically for a standalone run by walking up from its own
`$PSScriptRoot`. `watchForChanges.ps1` instead loads the script's text into
a runspace and passes `-BaseDir` explicitly (its own `$PSScriptRoot`), since
`$PSScriptRoot` isn't set at all when a script runs as text in a runspace
rather than as a file.

## Watcher hotkeys (full list)

| Key | Action |
|---|---|
| `A` | Run `spicetify apply` on demand |
| `E` | Run `spicetify enable-devtools` on demand (in-app Inspect Element — unrelated to the network debug port) |
| `D` | Open Spotify DevTools to network (kills Spotify first) |
| `0`-`9` | Set notification-sound volume (0=100%, 1=10%, ... 9=90%) |
| `S` | Toggle sound mute |
| `Ctrl+C` | Stop the watcher |

## For another Claude agent: reading live console output

Just read `watchForChanges/logs/spotify-console.log` (via whatever
device/file-bridge access you have to this machine). Each line is one event,
newest at the bottom:

```
[19:38:12.244] [console.log] some message
[19:38:12.300] [EXCEPTION] TypeError: x is not a function (https://xpui.app.spotify.com/xpui-modules.js:12:34)
[19:38:12.400] [log.warning] [console-api] some warning
```

No connection or setup needed on your end — the logger does all of that
continuously in the background, independent of whatever session reads the
file.

## For another Claude agent: running a command

1. **Write** the JS expression (plain text, not JSON-wrapped, no quotes
   needed around the whole thing) to `watchForChanges/logs/spotify-console-cmd.txt`.
2. **Wait** ~1-2 seconds (the logger polls for new commands roughly every
   300ms between console messages, and will defer picking a new one up if a
   previous command is still awaiting its response).
3. **Read** `watchForChanges/logs/spotify-console-result.txt`:
   ```json
   {"ok": true, "value": "2", "ts": "2026-12-10T19:38:43Z"}
   ```
   or on error:
   ```json
   {"ok": false, "error": "ReferenceError: foo is not defined", "ts": "..."}
   ```
4. The command file is deleted automatically once consumed. The result file
   is overwritten by the next command, so read it promptly.

Only **one command can be in flight at a time** — if you write a second
command file before the first one's result has landed, it will just sit
there until the logger is free to pick it up. The logger also appends every
command and its result into `spotify-console.log` (tagged
`[cmd id=...]` / `[cmd-result id=...]`), so you always have a paper trail
even if you miss the result file in time.

Example expression that reads Spicetify's own live player state (not just
`document.title`):
```js
Spicetify.Player.data.item.name + ' - ' + Spicetify.Player.data.item.artists.map(a=>a.name).join(', ')
```

The expression runs via CDP's `Runtime.evaluate` with `returnByValue: true`
and `awaitPromise: true`, so `await`-style async expressions and promises
resolve automatically before the result is returned. Primitive results
(strings/numbers/booleans) come back as their string form in `.value`;
non-primitive objects fall back to their JS `.description` (e.g. `"Object"`,
`"Array(3)"`) since they aren't serialized in full.

## Known limitations / things to watch for

- **Target ID changes on every Spotify restart.** The logger re-polls
  `http://127.0.0.1:9222/json` and reconnects automatically — nothing to do
  manually, just allow a couple of seconds after a restart.
- **ClientWebSocket allows only one outstanding `ReceiveAsync` call at a
  time.** If you ever modify the receive loop, never issue a second receive
  while a previous one hasn't completed — it throws and silently kills the
  loop (this bit us once; the current code is careful to reuse the same
  pending task across poll ticks instead of starting a new one on timeout).
- **If Spotify is already running without `--remote-debugging-port`**, there
  is no way to retroactively enable it without a restart — you must press
  `D` (or manually kill+relaunch with the flag).
- **`--remote-allow-origins` does nothing on this CEF build** — don't bother
  adding it back; it was tested both with and without and made no
  difference. The native-WebSocket approach is the only thing that works
  for an external (non in-app) DevTools connection.
