// openAlbumWithCover.js
// Click the Now Playing cover art to jump to the currently playing album.

(function AlbumCoverClick() {
  if (!(Spicetify && Spicetify.Platform && Spicetify.Platform.History && Spicetify.Player)) {
    setTimeout(AlbumCoverClick, 300);
    return;
  }

  const SELECTOR = ".now-playing-widget .cover-art, .main-nowPlayingWidget-coverArt .cover-art";

  function getAlbumUri() {
    const data = Spicetify.Player.data;
    const item = data && data.item;
    if (!item) return null;

    // Prefer the explicit album URI if present on the metadata
    const albumUri = item.metadata && item.metadata.album_uri;
    if (albumUri) return albumUri;

    // Fallback: some item types (e.g. local files) carry no album_uri
    return null;
  }

  function openCurrentAlbum(e) {
    e.preventDefault();
    e.stopPropagation();

    const albumUri = getAlbumUri();
    if (!albumUri) return;

    try {
      const uriObj = Spicetify.URI.fromString(albumUri);
      Spicetify.Platform.History.push(`/album/${uriObj.id}`);
    } catch (err) {
      // Fallback if URI parsing ever changes shape
      const id = albumUri.split(":")[2];
      if (id) Spicetify.Platform.History.push(`/album/${id}`);
    }
  }

  function bind(el) {
    if (el.dataset.albumCoverClickBound) return;
    el.dataset.albumCoverClickBound = "1";
    el.style.cursor = "pointer";
    el.addEventListener("click", openCurrentAlbum);
  }

  function scan() {
    document.querySelectorAll(SELECTOR).forEach(bind);
  }

  scan();

  // Cover art element gets re-rendered on track change, so keep re-binding
  const observer = new MutationObserver(scan);
  observer.observe(document.body, { childList: true, subtree: true });
})();
