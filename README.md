# Spicetify

> [!CAUTION]
> This was made for MY convenience, with MY setup. **This may look bad on your end.**

## Installation

Install this custom CSS snippet in **Marketplace > Snippets > + Add CSS**
###### Yes, the button in the bottom right corner.

What you set as the name or image of the custom css snippet is up to you.

### Now, set this code:

``` css
/* Base styles */
:root {
  --album-art-size: 43px;
}
 
/* ============================================= */
/* ALBUM ART / COVER ART                          */
/* ============================================= */
 
.now-playing-widget .cover-art,
.main-nowPlayingWidget-coverArt .cover-art {
  width: var(--album-art-size) !important;
  height: var(--album-art-size) !important;
  min-width: var(--album-art-size) !important;
  min-height: var(--album-art-size) !important;
  transition: width 0.2s ease, height 0.2s ease;
}
 
.now-playing-widget .cover-art img.cover-art-image,
.main-nowPlayingWidget-coverArt .cover-art img.cover-art-image {
  width: 100% !important;
  height: 100% !important;
  object-fit: contain !important;
  border-radius: 4px;
}
 
/* ============================================= */
/* SPICY LYRICS                                   */
/* ============================================= */
 
/* Resize and lift SpicyLyrics SVG icon */
#SpicyLyricsPageSvg {
  width: 18px !important;
  height: 18px !important;
  transform: translateY(-0px) !important;
  transform: translateX(10px) !important;
}
 
/* Hide ONLY SpicyLyrics buttons (explicit ID targeting) */
#SpicyLyrics_PopupLyricsButton,
#SpicyLyrics_FullscreenButton {
  display: none !important;
  visibility: hidden !important;
  width: 0 !important;
  height: 0 !important;
  margin: 0 !important;
  padding: 0 !important;
  pointer-events: none !important;
}
 
/* Hide the duplicate SpicyLyrics button outside the dropdown */
#SpicyLyricsSettingsMenuItem {
    display: none !important;
}
 
/* ============================================= */
/* TOP NAV / GLOBAL NAV                           */
/* ============================================= */
 
/* Hide: Top nav right spacer */
.main-globalNav-contentRightSpacer {
  display: none !important;
}
 
/* Hide: Connect to a device button */
button[aria-label="Connect to a device"] {
  display: none !important;
}
 
/* Hide: Onboarding Checklist widget */
button[aria-label="Onboarding Checklist"] {
  display: none !important;
}
 
/* Move history buttons left without shifting Marketplace or other elements */
.main-globalNav-historyButtons {
  position: relative !important;
  left: -57px !important; /* Adjust pixel offset as needed */
}
/* Shift Marketplace container (now also holds the Jukebox custom app icon) */
.custom-navlinks-scrollable_container {
  position: relative !important;
  left: 67px !important; /* was 113px */
}
 
/* Shift only the Jukebox icon up a few px (not Marketplace) */
button[aria-label="Eternal Jukebox"] {
  position: relative !important;
  top: -3px !important;
}
 
/* Hide the What's New / Notifications button */
button[aria-label="What's New"] {
  display: none !important;
}
 
/* Remove the top bar's glow/blur overlay */
html:not(.spotify__container--is-desktop.fullscreen) body.global-nav-centered.windows:not(.video-full-window)::after {
  content: none !important;
  display: none !important;
  backdrop-filter: none !important;
  width: 0 !important;
  height: 0 !important;
}
 
/* ============================================= */
/* SYNCIFY BUTTON                                 */
/* ============================================= */
 
/* Reposition only the Syncify button */
.spicetify-topbar-button:has(button[aria-label="Syncify"]) {
  position: relative !important;
  left: 52px !important;
}
 
/* Prevent overlap after repositioning */
.spicetify-topbar-button:has(button[aria-label="Syncify"]) {
  position: static !important;
}
 
/* ============================================= */
/* PROFILE / USER MENU                            */
/* ============================================= */
 
/* Push the profile button fully to the right (data-testid is stable across updates) */
.main-topBar-topbarContentRight > div:has([data-testid="user-widget-link"]) {
  margin-left: auto !important;
}
 
/* Hide the empty placeholder div Spotify injects next to the profile — it was pushing it off the edge */
.main-globalNav-contentRight > div:empty {
  display: none !important;
  width: 0 !important;
}
 
/* Detach the profile from normal flow and pin it to the right */
.main-globalNav-contentRight {
  position: relative !important;
  transform: translateX(-10px) !important;
}
 
/* Remove the dark pill background behind the profile (hover/focus included) */
[data-testid="user-widget-link"],
[data-testid="user-widget-link"]:hover,
[data-testid="user-widget-link"]:focus,
[data-testid="user-widget-link"]:focus-visible {
  background: transparent !important;
  background-color: transparent !important;
  box-shadow: none !important;
}
 
/* Remove all icons and logos from the profile context menu */
#context-menu .meq-menu-icon,
#context-menu .djsDgqLgMea1jkvv2gAS,
#context-menu .I4V66eDFnlUcMR7MUV_y {
  display: none !important;
}
 
/* Left-align the text after removing the logos */
#context-menu .fmmygDM45MTS7I35OyLh {
  padding-left: 12px !important;
}
 
/* Symmetric alignment for the Mod Settings item */
.mod-settings-item button {
  box-sizing: border-box !important;
}
 
/* Keep dropdown items looking native */
.mod-dropdown-content li {
  width: 100% !important;
  list-style: none !important;
}
 
/* Thinner separator with a tighter side margin */
.mod-menu-separator div {
    height: 0.5px !important;
    margin: 6px 0px !important;
}
 
/* ============================================= */
/* SIDEBAR                                        */
/* ============================================= */
 
/* Hide the right sidebar completely
.Root__right-sidebar {
  display: none !important;
}
 */
 
/* Lock the left sidebar to a fixed 360px width */
#Desktop_LeftSidebar_Id.Root__nav-bar {
  width: 360px !important;
  min-width: 360px !important;
  max-width: 360px !important;
 
  /* Override Spotify's native dynamic width variable */
  --left-sidebar-width: 360 !important;
}
 
/* ============================================= */
/* HOMEPAGE                                       */
/* ============================================= */
 
/* Hide the Home Filters chips bar */
.search-searchCategory-contentArea {
  display: none !important;
}
 
/* Hide all existing child elements inside the homepage container */
section[data-testid="home-page"] > * {
  display: none !important;
}
 
/* Format the homepage container to center custom text */
section[data-testid="home-page"] {
  display: flex !important;
  justify-content: center !important;
  align-items: center !important;
  min-height: 82vh !important;
}
 
/* Display the "Homepage is Hidden." text in the middle */
section[data-testid="home-page"]::before {
  content: "Homepage is Hidden." !important;
  font-size: 38px !important;
  font-weight: 700 !important;
  color: var(--text-base, #ffffff) !important;
  text-align: center !important;
}
 
/* ============================================= */
/* NOW PLAYING BAR                                */
/* ============================================= */
 
/* Hide Queue Button */
[data-testid="control-button-queue"] {
  display: none !important;
}
 
/* Center now playing bar (center)*/
.main-nowPlayingBar-center {
  position: relative !important;
  left: 8px !important;
}
 
/* Hide the Lossless badge button */
.main-trackInfo-overlay button.HNzFeK50zqX2IHsc8XIA {
  display: none !important;
}
 
/* Center the Now Playing View panel's content now that Lyrics/Credits/Queue are hidden */
.main-nowPlayingView-panel {
  justify-content: center !important;
  min-height: 100% !important;
}
 
/* With a Canvas video playing, push the title down instead of centering it */
.main-nowPlayingView-panel:has(.main-nowPlayingView-canvasContainer) {
  justify-content: flex-start !important;
}
.main-nowPlayingView-panel:has(.main-nowPlayingView-canvasContainer) .abo3lmX4A73ipyjul1Zd {
  margin-top: auto !important;
}
 
/* ============================================= */
/* DECLUTTER NOW PLAYING VIEW (Marketplace snippet) */
/* ============================================= */
/* Marketplace > Snippets > "Declutter now playing bar", kept here for reference */
.main-nowPlayingView-section{ display:none; }
.main-nowPlayingView-aboutArtistV2{ display:none; }
.nw2W4ZMdICuBo08Tzxg9 { justify-content: center; height: 100%; width: 100%; }
.Loading{ display:none !important; }
.LoadingLyricsCard{ display:none !important; }
.f6_Fu_ei4TIJWR0wzvTk{ display:none !important; }
 
/* Hide the Credits card (standalone section, not .main-nowPlayingView-section) */
.bl1InWV_jfGCXZVygaOG section,
.bl1InWV_jfGCXZVygaOG section * {
  display: none !important;
  transition: none !important;
  animation: none !important;
  content-visibility: hidden !important;
}
 
/* Hide Next in queue (kills the loading flash on track skip too) */
.kRXkBvxKSwPJ4SamnOwC,
.kRXkBvxKSwPJ4SamnOwC * {
  display: none !important;
  transition: none !important;
  animation: none !important;
  content-visibility: hidden !important;
}
.kRXkBvxKSwPJ4SamnOwC {
  height: 0 !important;
  overflow: hidden !important;
}
 
/* Hide SpicyLyrics' own NPV lyrics card */
#SpicyLyricsNPVCard,
#SpicyLyricsNPVCard * {
  display: none !important;
  transition: none !important;
  animation: none !important;
}
 
/* ============================================= */
/* NOW PLAYING VIEW — KILL HOVER REVEAL           */
/* ============================================= */
/* Force the hidden/collapsed state so hovering the panel no longer reveals
   the More/Expand buttons or Copy link; Hide Now Playing view stays reachable,
   and Add to playlist isn't hover-gated anyway */
[data-npv-root] .main-nowPlayingView-headerButtonWrapper {
  opacity: 0 !important;
  pointer-events: none !important;
}
[data-npv-root] .main-nowPlayingView-headerButtonWrapperWrapper {
  inline-size: 0 !important;
  overflow: clip !important;
}
[data-npv-root] .main-watchFeed-shareButtonHidden {
  opacity: 0 !important;
  width: 0 !important;
  pointer-events: none !important;
}
[data-npv-root] .main-nowPlayingWidget-plusButtonWrapper [data-feedback-curated] {
  opacity: 0 !important;
}
```
