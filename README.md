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

/* Oculta o botão duplicado do Spicy Lyrics que fica fora do dropdown */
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
/* Shift Marketplace container*/
.custom-navlinks-scrollable_container {
  position: relative !important;
  left: 113px !important; /* Adjust pixel value to shift further or less */
}

/* Hide the What's New / Notifications button */
button[aria-label="What's New"] {
  display: none !important;
}

/* Remove o retângulo luminoso/filtro de brilho da barra superior */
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

/* Aplica o reposicionamento APENAS ao botão do Syncify */
.spicetify-topbar-button:has(button[aria-label="Syncify"]) {
  position: relative !important;
  left: 52px !important;
}

/* Garante que o Syncify alinhado anteriormente não cause conflitos de sobreposição */
.spicetify-topbar-button:has(button[aria-label="Syncify"]) {
  position: static !important;
}

/* ============================================= */
/* PROFILE / USER MENU                            */
/* ============================================= */

/* Empurra o botão do perfil de utilizador totalmente para o lado direito */
.main-globalNav-navLink .pgsyS2CwxdQ10xfGMbt3 {
  margin-left: auto !important;
}

/* Desvincula o perfil do fluxo normal e fixa-o à direita */
.main-globalNav-contentRight {
  position: relative !important;
  transform: translateX(-10px) !important;
}

/* Remove o fundo preto em formato de pílula atrás do perfil */
.pgsyS2CwxdQ10xfGMbt3 {
  background: transparent !important;
  background-color: transparent !important;
  box-shadow: none !important;
}

/* Remove todos os ícones e logos do menu de contexto do perfil */
#context-menu .meq-menu-icon,
#context-menu .djsDgqLgMea1jkvv2gAS,
#context-menu .I4V66eDFnlUcMR7MUV_y {
  display: none !important;
}

/* Opcional: Garante que o texto se alinha corretamente à esquerda após remover os logos */
#context-menu .fmmygDM45MTS7I35OyLh {
  padding-left: 12px !important;
}

/* Alinhamento simétrico do item Mod Settings */
.mod-settings-item button {
  box-sizing: border-box !important;
}

/* Garante que os itens dentro do dropdown mantêm o aspeto nativo */
.mod-dropdown-content li {
  width: 100% !important;
  list-style: none !important;
}

/* Reduz a espessura para 0.5px e diminui a margem lateral de 8px para 2px */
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
 
/* Bloqueia a barra lateral esquerda na largura fixa de 360px */
#Desktop_LeftSidebar_Id.Root__nav-bar {
  width: 360px !important;
  min-width: 360px !important;
  max-width: 360px !important;

  /* Sobrescreve a variável dinâmica nativa do Spotify */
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

/* Hide Queue Button 
[data-testid="control-button-queue"] {
  display: none !important;
}
*/

/* Center now playing bar (center)*/
.main-nowPlayingBar-center {
  position: relative !important;
  left: 8px !important;
}

/* Hide the Lossless badge button */
.main-trackInfo-overlay button.HNzFeK50zqX2IHsc8XIA {
  display: none !important;
}
```
