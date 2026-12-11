# Spicetify

**WatchForChanges** is a developer tool to assist in applying custom extensions and help agents read and execute code inside Spotify.

## What it does
You open `watchForChanges.cmd`, then it does this:
1. The script stops any other copy of it already running,
2. It enables developer tools once on launch thru spicetify,
3. It watches your files on `...\AppData\Roaming\spicetify\Extensions` for any change,
4. When it detects a change, it automatically runs `spicetify apply` for you and plays a [sound](https://create.roblox.com/store/asset/17208361335/Roblox-GUI-Notification-High),

You can also open a port on your network with for agents to help you develop code by accessing your client's developer tools, read below.

## Spotify Debuggable
Pressing `D` gives agents live access to elements, console, logs, and the ability to run arbitrary code inside Spotify.

This mode switches on a developer door for it, listening at `127.0.0.1:9222` on your network only.

## Shortcuts

| Shortcut | What it does |
| --- | --- |
| A | Runs `spicetify apply` |
| E | Runs `spicetify enable-devtools` |
| D | Launches [Spotify Debuggable](#spotify-debuggable) |
| 0 -> 9 | Volume slider for change detected sound |
| S | Shushes change detected sound |

## Recommended

I recommend you create a folder under your `...\Extensions` called `watchForChanges` and then set all files on there.

Also, I guess you can ask Claude to open this script for you everytime you start vibecoding your extensions.

**Just watch out for rate-limiting in case you're doing manual editing.**
