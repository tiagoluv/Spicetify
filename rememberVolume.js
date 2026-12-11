// rememberVolume.js
// Spicetify extension: remembers the last volume level set before Spotify
// was closed/restarted, and restores it on the next launch.

(function rememberVolume() {
  const STORAGE_KEY = "rememberVolume:lastVolume";
  const POLL_MS = 100;

  // How long to keep re-asserting the restored volume, since Spotify's own
  // startup routine sets volume (e.g. to 100%) *after* extensions load,
  // silently overwriting a one-shot restore.
  const ENFORCE_DURATION_MS = 8000;
  const ENFORCE_INTERVAL_MS = 300;

  function restoreVolume() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === null) return null;
      const volume = parseFloat(saved);
      if (Number.isNaN(volume) || volume < 0 || volume > 1) return null;
      Spicetify.Player.setVolume(volume);
      return volume;
    } catch (e) {
      console.error("[rememberVolume] Failed to restore volume:", e);
      return null;
    }
  }

  function init() {
    const target = restoreVolume();

    if (target !== null) {
      console.log(`[rememberVolume] Restoring volume to ${target}`);
      // Keep re-applying for a while: Spotify's own startup code can reset
      // the volume shortly after we do, so a single setVolume() call loses
      // that race. Stop as soon as the live volume matches, or after the
      // enforce window elapses.
      const start = Date.now();
      const enforceInterval = setInterval(() => {
        let current = null;
        try {
          current = Spicetify.Player.getVolume();
        } catch (e) {
          // ignore, retry next tick
        }
        if (current !== null && Math.abs(current - target) < 0.001) {
          clearInterval(enforceInterval);
          return;
        }
        if (Date.now() - start > ENFORCE_DURATION_MS) {
          clearInterval(enforceInterval);
          return;
        }
        restoreVolume();
      }, ENFORCE_INTERVAL_MS);
    }

    // Save the volume every time it changes, so we always have the latest
    // value on hand whenever Spotify happens to close.
    Spicetify.Player.addEventListener("onvolumechange", (event) => {
      try {
        const volume = event?.data ?? Spicetify.Player.getVolume();
        localStorage.setItem(STORAGE_KEY, String(volume));
      } catch (e) {
        console.error("[rememberVolume] Failed to save volume:", e);
      }
    });

    console.log("[rememberVolume] Ready");
  }

  // Spicetify can inject extensions before its Player API exists yet, so wait
  // until it's confirmed ready before touching it.
  if (!Spicetify?.Player?.addEventListener) {
    const interval = setInterval(() => {
      if (Spicetify?.Player?.addEventListener) {
        clearInterval(interval);
        init();
      }
    }, POLL_MS);
  } else {
    init();
  }
})();
