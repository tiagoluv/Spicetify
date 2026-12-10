# Spicetify

**WatchForChanges** is a developer plugin to assist in applying custom extensions for testing purposes.

| Shortcut | What it does |
| --- | --- |
| A | Runs `spicetify apply` |
| E | Runs `spicetify enable-devtools` |
| D | Launch [Spotify Debuggable](#spotify-debuggable) |
| 0 -> 9 | Volume slider for change detected sound |
| S | Shushes change detected sound |

## What it does
You open watchForChanges with the .cmd file or thru powershell, then it does this:
- The script stops any other copy of it already running,
- It runs `spicetify enable-devtools` once on launch,
- It watches your files on `...\AppData\Roaming\spicetify\Extensions` for any change,
- When it detects a change, it automatically runs `spicetify apply` for you and plays a [sound](https://create.roblox.com/store/asset/17208361335/Roblox-GUI-Notification-High),

You can also open a port on your network with for agents to help you develop code by accessing your client's developer tools, read below.

## Spotify Debuggable
Pressing `D` gives agents live access to elements, console, logs, and the ability to run arbitrary code inside Spotify.

This mode switches on a developer door for it, listening at `127.0.0.1:9222` on your network only.

## Recommended

I recommend you create a folder under your `...\Extensions` called `watchForChanges` and then set all files on there.

Also, I guess you can ask Claude to open this script for you everytime you start vibecoding your extensions.

**Just watch out for rate-limiting in case you're doing manual editing.**
