# Spicetify

**WatchForChanges** is a developer plugin to assist in applying custom extensions for testing purposes.

The whole code runs on `watchForChanges.ps1`

| Shortcut | Action |
| --- | --- |
| Ctrl + A | `spicetify apply` |
| Ctrl + E | `spicetify enable-devtools` |
| 0..9 | Volume slider for change detected sound |
| S | Mutes change detected sound |

## What it does
- You open `watchForChanges.cmd`,
- It stops any other copy of this script already running,
- It runs `spicetify enable-devtools` once on launch,
- It watches for files on your `...\AppData\Roaming\spicetify\Extensions`,
- **Whenever it detects a change, it runs `spicetify apply` for you and plays a [sound](https://create.roblox.com/store/asset/17208361335/Roblox-GUI-Notification-High).**

## Recommended

I recommend you create a folder under your `...\Extensions` called `watchForChanges` and then set all files on there.

Also, I guess you can ask Claude to open this script for you everytime you start vibecoding your extensions.

**Just watch out for rate-limiting in case you're doing manual editing.**
