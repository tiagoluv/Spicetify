// resizeOnStartup.js
// Spicetify extension: resizes the Spotify window to 2180x1000 and centers
// it on the current monitor on launch.

(function resizeOnStartup() {
  const TARGET_WIDTH = 2180;
  const TARGET_HEIGHT = 1000;

  function applyResizeAndCenter() {
    try {
      window.resizeTo(TARGET_WIDTH, TARGET_HEIGHT);
      console.log(`[resizeOnStartup] Resized to ${TARGET_WIDTH}x${TARGET_HEIGHT}`);
    } catch (e) {
      console.error("[resizeOnStartup] Failed to resize window:", e);
      return;
    }

    // Give the window a tick to actually apply the new size before we read
    // outerWidth/outerHeight to compute the centered position — resizeTo can
    // be a frame or two behind in some Chromium/CEF builds.
    setTimeout(() => {
      try {
        const left = Math.max(0, Math.round((screen.availWidth - window.outerWidth) / 2));
        const top = Math.max(0, Math.round((screen.availHeight - window.outerHeight) / 2));
        window.moveTo(left, top);
        console.log(`[resizeOnStartup] Moved to (${left}, ${top}) on a ${screen.availWidth}x${screen.availHeight} screen`);
      } catch (e) {
        console.error("[resizeOnStartup] Failed to center window:", e);
      }
    }, 150);
  }

  // Spicetify can inject extensions before Spotify's own JS globals exist yet,
  // so wait until Spicetify's API is confirmed ready before touching the window.
  if (!Spicetify?.showNotification) {
    const interval = setInterval(() => {
      if (Spicetify?.showNotification) {
        clearInterval(interval);
        applyResizeAndCenter();
      }
    }, 100);
  } else {
    applyResizeAndCenter();
  }
})();
