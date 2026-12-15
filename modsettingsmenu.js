(function ModSettingsDropdown() {
    const STORAGE_KEY = "mod-settings-menu:config";
    const DEFAULT_KEYWORDS = [
        "moderneq",
        "experimental features",
        "youtube link",
        "cache config",
        "startup page",
        "syncify",
        "spicy lyrics",
        "track tags" 
    ];

    // Config is persisted in localStorage so it survives Spotify restarts.
    // Shape: { keywords: string[], hidden: string[], showIcons: boolean }
    function loadConfig() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return { keywords: DEFAULT_KEYWORDS.slice(), hidden: [], showIcons: false };
            const parsed = JSON.parse(raw);
            return {
                keywords: Array.isArray(parsed.keywords) && parsed.keywords.length
                    ? parsed.keywords
                    : DEFAULT_KEYWORDS.slice(),
                hidden: Array.isArray(parsed.hidden) ? parsed.hidden : [],
                showIcons: !!parsed.showIcons,
            };
        } catch (e) {
            return { keywords: DEFAULT_KEYWORDS.slice(), hidden: [], showIcons: false };
        }
    }
    function saveConfig(config) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    }
    let config = loadConfig();

    // Prevents hover underline on any text inside the "Mod Settings" menu
    // (the header itself + everything grouped into the dropdown), since
    // Spotify's native menu CSS underlines menu text on hover by default.
    // Also hides mod icons by default (toggleable from the config modal)
    // and styles the gear button + config modal.
    const style = document.createElement('style');
    style.textContent = `
        .mod-settings-item,
        .mod-settings-item *,
        .mod-dropdown-content,
        .mod-dropdown-content * {
            text-decoration: none !important;
        }
        .mod-settings-item:hover,
        .mod-settings-item *:hover,
        .mod-dropdown-content:hover,
        .mod-dropdown-content *:hover {
            text-decoration: none !important;
        }
        .mod-dropdown-content:not(.msm-show-icons) img,
        .mod-dropdown-content:not(.msm-show-icons) svg:not(.msm-gear-icon) {
            display: none !important;
        }
        .msm-gear-btn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            background: transparent;
            border: none;
            cursor: pointer;
            padding: 4px;
            border-radius: 4px;
            color: #b3b3b3;
        }
        .msm-gear-btn:hover {
            color: #fff;
            background: rgba(255,255,255,0.1);
        }
        .msm-header-row:hover,
        .msm-header-row:focus-visible {
            background: rgba(255,255,255,0.08);
            outline: none;
        }

        /* ── Settings modal — matches Track Tags' own settings modal      *
         * (same --tt-* tokens, same .tt-* component classes) so this     *
         * config panel reads as part of the same design system instead  *
         * of looking like a different, unrelated popup.                 */
        .msm-settings-modal {
            --tt-text-1: hsla(0, 0%, 100%, 0.92);
            --tt-text-2: hsla(0, 0%, 100%, 0.6);
            --tt-text-3: hsla(0, 0%, 100%, 0.35);
            --tt-hairline: rgba(255, 255, 255, 0.08);
            --tt-hairline-strong: rgba(255, 255, 255, 0.14);
            --tt-tint: rgba(255, 255, 255, 0.06);
            --tt-tint-hover: rgba(255, 255, 255, 0.12);
            --tt-radius-sm: 8px;
            --tt-radius-md: 12px;
            --tt-radius-pill: 999px;
            --tt-dur-fast: 0.15s;
            --tt-ease-out: cubic-bezier(0.23, 1, 0.32, 1);
            --tt-ease-std: cubic-bezier(0.4, 0, 0.2, 1);
            display: flex;
            flex-direction: column;
            width: 420px;
            max-width: 100%;
            max-height: 100%;
            box-sizing: border-box;
            color: var(--tt-text-1);
            font-family: inherit;
        }
        .msm-settings-modal .tt-pane-header {
            display: flex; align-items: center; gap: 12px;
            min-height: 34px;
            padding: 20px 20px 14px;
        }
        .msm-settings-modal .tt-pane-title {
            margin: 0;
            font-size: 1.25rem; font-weight: 700;
            line-height: 1.15; letter-spacing: -0.025em;
            color: var(--tt-text-1);
        }
        .msm-settings-modal .tt-close {
            display: flex; align-items: center; justify-content: center;
            flex-shrink: 0; width: 30px; height: 30px;
            margin-left: auto;
            border: 0; border-radius: var(--tt-radius-pill);
            background: var(--tt-tint);
            color: var(--tt-text-2);
            cursor: pointer;
            transition: background-color var(--tt-dur-fast) ease, color var(--tt-dur-fast) ease, transform 0.12s var(--tt-ease-out);
        }
        .msm-settings-modal .tt-close:hover { background: var(--tt-tint-hover); color: var(--tt-text-1); }
        .msm-settings-modal .tt-close:active { transform: scale(0.94); }
        .msm-settings-modal .tt-close svg { width: 14px; height: 14px; }
        .msm-settings-modal .tt-pane-scroll {
            flex: 1; min-height: 0;
            overflow-y: auto; overflow-x: hidden;
            padding: 0 20px 20px;
        }
        .msm-settings-modal .tt-intro {
            max-width: 62ch;
            margin: 0 0 16px;
            color: var(--tt-text-2);
            font-size: 0.82rem; line-height: 1.45;
        }
        .msm-settings-modal .tt-group-title {
            margin: 0 0 8px 4px;
            color: var(--tt-text-2);
            font-size: 0.82rem; font-weight: 600;
            letter-spacing: 0.01em;
        }
        .msm-settings-modal .tt-card {
            border-radius: var(--tt-radius-md);
            background: var(--tt-tint);
            box-shadow: inset 0 0 0 1px var(--tt-hairline);
            overflow: hidden;
        }
        .msm-settings-modal .tt-card + .tt-group-title { margin-top: 20px; }
        .msm-settings-modal .tt-row {
            position: relative;
            display: flex; align-items: center; justify-content: space-between;
            gap: 16px; padding: 13px 16px;
        }
        .msm-settings-modal .tt-row + .tt-row::before {
            content: ""; position: absolute;
            top: 0; left: 16px; right: 0; height: 1px;
            background: var(--tt-hairline);
        }
        .msm-settings-modal .tt-row--column {
            flex-direction: column; align-items: stretch; gap: 8px;
        }
        .msm-settings-modal .tt-label-wrap { display: flex; flex-direction: column; gap: 3px; flex: 1; min-width: 0; }
        .msm-settings-modal .tt-label { color: var(--tt-text-1); font-size: 0.875rem; font-weight: 500; line-height: 1.3; }
        .msm-settings-modal .tt-desc { max-width: 62ch; color: var(--tt-text-2); font-size: 0.82rem; font-weight: 400; line-height: 1.4; }
        .msm-settings-modal .tt-control { display: flex; align-items: center; flex-shrink: 0; }
        .msm-settings-modal textarea {
            width: 100%; height: 140px; resize: none; overflow-y: auto;
            background: rgba(0, 0, 0, 0.55);
            box-shadow: inset 0 0 0 1px var(--tt-hairline);
            border: none; border-radius: var(--tt-radius-sm);
            color: var(--tt-text-1); font-family: inherit;
            font-size: 0.82rem; line-height: 1.4;
            padding: 10px; box-sizing: border-box;
            transition: box-shadow var(--tt-dur-fast) var(--tt-ease-std);
        }
        .msm-settings-modal textarea:focus { outline: none; box-shadow: inset 0 0 0 1px var(--tt-hairline-strong); }

        /* iOS-style toggle, identical to Track Tags' .tt-toggle */
        .msm-settings-modal .tt-toggle {
            position: relative; display: inline-flex; align-items: center;
            width: 42px; height: 24px; cursor: pointer;
        }
        .msm-settings-modal .tt-toggle input { opacity: 0; width: 0; height: 0; position: absolute; }
        .msm-settings-modal .tt-toggle-track {
            position: relative; width: 42px; height: 24px; border-radius: 12px;
            background: rgba(0, 0, 0, 0.42);
            box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.45), inset 0 0 0 1px rgba(255, 255, 255, 0.06);
            transition: background 0.22s var(--tt-ease-out), box-shadow 0.22s var(--tt-ease-out);
        }
        .msm-settings-modal .tt-toggle-track::after {
            content: ""; position: absolute; top: 2px; left: 2px;
            width: 20px; height: 20px; border-radius: 50%;
            background: rgba(245, 245, 245, 0.78);
            box-shadow: 0 2px 5px rgba(0, 0, 0, 0.5), 0 0 0 0.5px rgba(0, 0, 0, 0.28);
            transition: transform 0.22s var(--tt-ease-out), background 0.22s var(--tt-ease-out), box-shadow 0.22s var(--tt-ease-out);
        }
        .msm-settings-modal .tt-toggle:hover .tt-toggle-track { background: rgba(0, 0, 0, 0.5); }
        .msm-settings-modal .tt-toggle:hover .tt-toggle-track::after { background: rgba(255, 255, 255, 0.9); }
        .msm-settings-modal .tt-toggle input:checked + .tt-toggle-track {
            background: rgba(255, 255, 255, 0.42);
            box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.3), inset 0 0 0 1px rgba(255, 255, 255, 0.24);
        }
        .msm-settings-modal .tt-toggle input:checked + .tt-toggle-track::after {
            transform: translateX(18px);
            background: #fff;
            box-shadow: 0 2px 6px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(0, 0, 0, 0.18);
        }
        .msm-settings-modal .tt-toggle:hover input:checked + .tt-toggle-track { background: rgba(255, 255, 255, 0.52); }

        /* Buttons, identical to Track Tags' .tt-btn */
        .msm-settings-modal .tt-actions {
            display: flex; justify-content: flex-end; gap: 8px;
            margin-top: 20px;
        }
        .msm-settings-modal .tt-btn {
            border: none; border-radius: var(--tt-radius-sm);
            padding: 8px 14px;
            font-size: 0.82rem; font-weight: 600;
            letter-spacing: 0.01em; font-family: inherit;
            cursor: pointer;
            background: var(--tt-tint);
            color: var(--tt-text-1);
            box-shadow: inset 0 0 0 1px var(--tt-hairline);
            transition: background var(--tt-dur-fast) var(--tt-ease-std), box-shadow var(--tt-dur-fast) var(--tt-ease-std), transform 0.12s var(--tt-ease-out);
        }
        .msm-settings-modal .tt-btn:hover { background: var(--tt-tint-hover); box-shadow: inset 0 0 0 1px var(--tt-hairline-strong); }
        .msm-settings-modal .tt-btn:active { transform: scale(0.97); }
        .msm-settings-modal .tt-btn--primary { background: rgba(255, 255, 255, 0.92); color: #000; box-shadow: none; }
        .msm-settings-modal .tt-btn--primary:hover { background: #fff; box-shadow: 0 0 20px -4px rgba(255, 255, 255, 0.35); }

        /* Fallback overlay, only used if Spicetify.PopupModal isn't ready yet */
        .msm-overlay {
            position: fixed; inset: 0;
            background: rgba(0,0,0,0.6);
            z-index: 999998;
            display: flex; align-items: center; justify-content: center;
        }
        .msm-overlay .msm-settings-modal {
            background: #282828;
            border-radius: var(--tt-radius-md, 12px);
            box-shadow: 0 16px 48px rgba(0,0,0,0.6);
            max-height: calc(100vh - 48px);
        }
    `;
    document.head.appendChild(style);

    const GEAR_SVG = `<svg class="msm-gear-icon" width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
        <path d="M9.1 1h-2.2l-.3 1.8a5.6 5.6 0 0 0-1.3.75L3.5 2.9 1.9 4.5l.65 1.8c-.3.4-.55.85-.75 1.3L0 8l1.8.3c.2.45.45.9.75 1.3L1.9 11.4l1.6 1.6 1.8-.65c.4.3.85.55 1.3.75L7 15h2.2l.3-1.8c.45-.2.9-.45 1.3-.75l1.8.65 1.6-1.6-.65-1.8c.3-.4.55-.85.75-1.3L16 8l-1.8-.3a5.6 5.6 0 0 0-.75-1.3l.65-1.8-1.6-1.6-1.8.65a5.6 5.6 0 0 0-1.3-.75L9.1 1zM8 10.5A2.5 2.5 0 1 1 8 5.5a2.5 2.5 0 0 1 0 5z"/>
    </svg>`;

    // Opens the config modal letting the user edit the match-keyword list
    // and toggle icon visibility. Uses Spicetify.PopupModal when available
    // (same mechanism Track Tags' own settings modal uses) so it behaves
    // consistently with the rest of the mod ecosystem; falls back to a
    // plain fixed overlay otherwise.
    // Spotify's PopupModal wraps our content in its own chrome: a header
    // row (title + its own close "X") above our content, even when title
    // is "". We draw our own header (with our own close button), so
    // Spotify's copy is dead weight — walk up from our modal to the window
    // frame, and at each level hide any sibling that does NOT contain our
    // modal (that sibling is Spotify's own chrome, never a wrapper we need).
    function hideNativeModalChrome(attempt) {
        attempt = attempt || 0;
        const ourModal = document.querySelector(".msm-settings-modal");
        if (!ourModal) {
            if (attempt < 20) setTimeout(() => hideNativeModalChrome(attempt + 1), 50);
            return;
        }
        const frame = getModalWindowFrame();
        let node = ourModal;
        let guard = 0;
        while (node && node.parentElement && node !== frame && guard < 12) {
            const parent = node.parentElement;
            Array.from(parent.children).forEach((sibling) => {
                if (sibling === node || sibling.contains(ourModal)) return;
                sibling.style.setProperty("display", "none", "important");
            });
            if (parent !== frame) {
                parent.style.setProperty("padding", "0", "important");
            }
            node = parent;
            guard++;
        }
    }

    // PopupModal gives the frame a default fixed size, independent of our
    // content's actual size — which is exactly the bigger, empty box around
    // our small 420px panel. Unlike Track Tags (whose settings modal is
    // large and needs the frame grown to fit), ours is small, so every
    // frame ancestor bigger than our content needs to shrink down to it
    // instead, then re-center at the new size.
    function shrinkModalToFit(attempt) {
        attempt = attempt || 0;
        const ourModal = document.querySelector(".msm-settings-modal");
        if (!ourModal) {
            if (attempt < 20) setTimeout(() => shrinkModalToFit(attempt + 1), 50);
            return;
        }
        const contentRect = ourModal.getBoundingClientRect();
        if (contentRect.width < 1 || contentRect.height < 1) {
            if (attempt < 20) setTimeout(() => shrinkModalToFit(attempt + 1), 50);
            return;
        }
        let node = ourModal.parentElement;
        let guard = 0;
        while (node && guard < 12 && node !== document.body) {
            const rect = node.getBoundingClientRect();
            const isBackdrop = rect.width >= window.innerWidth - 4 && rect.height >= window.innerHeight - 4;
            if (isBackdrop) break;

            if (rect.width > contentRect.width + 1) {
                node.style.setProperty("width", `${Math.ceil(contentRect.width)}px`, "important");
                node.style.setProperty("max-width", `${Math.ceil(contentRect.width)}px`, "important");
            }
            if (rect.height > contentRect.height + 1) {
                node.style.setProperty("height", `${Math.ceil(contentRect.height)}px`, "important");
                node.style.setProperty("max-height", `${Math.ceil(contentRect.height)}px`, "important");
            }
            node.style.setProperty("box-sizing", "border-box", "important");
            node.style.setProperty("overflow", "hidden", "important");
            node.style.setProperty("border-radius", "12px", "important");

            const computedPosition = getComputedStyle(node).position;
            if (computedPosition === "fixed" || computedPosition === "absolute") {
                const newWidth = Math.min(rect.width, contentRect.width);
                const newHeight = Math.min(rect.height, contentRect.height);
                node.style.setProperty("left", `${Math.round((window.innerWidth - newWidth) / 2)}px`, "important");
                node.style.setProperty("top", `${Math.round((window.innerHeight - newHeight) / 2)}px`, "important");
                node.style.setProperty("right", "auto", "important");
                node.style.setProperty("bottom", "auto", "important");
                node.style.setProperty("margin", "0", "important");
                node.style.setProperty("transform", "none", "important");
            }
            node = node.parentElement;
            guard++;
        }
    }

    function getModalWindowFrame() {
        const ourModal = document.querySelector(".msm-settings-modal");
        if (!ourModal) return null;
        let node = ourModal.parentElement;
        let frame = ourModal;
        let guard = 0;
        while (node && guard < 12 && node !== document.body) {
            const rect = node.getBoundingClientRect();
            const isBackdrop = rect.width >= window.innerWidth - 4 && rect.height >= window.innerHeight - 4;
            if (isBackdrop) break;
            if (rect.width > 0 && rect.height > 0) frame = node;
            node = node.parentElement;
            guard++;
        }
        return frame;
    }

    function openConfigModal() {
        // Structure mirrors Track Tags' own settings modal: a .tt-pane-header
        // (title + close), a .tt-pane-scroll body with .tt-intro copy and
        // .tt-card-wrapped .tt-row rows, iOS-style .tt-toggle, and .tt-btn /
        // .tt-btn--primary actions — same classes, same --tt-* tokens, just
        // scoped under .msm-settings-modal instead of
        // .track-tags-settings-modal, since this is a separate extension.
        const modal = document.createElement("div");
        modal.className = "msm-settings-modal";
        modal.addEventListener("mousedown", (e) => e.stopPropagation());
        modal.addEventListener("click", (e) => e.stopPropagation());

        const header = document.createElement("div");
        header.className = "tt-pane-header";
        const title = document.createElement("h2");
        title.className = "tt-pane-title";
        title.textContent = "Mod Settings";
        header.appendChild(title);
        const closeBtn = document.createElement("button");
        closeBtn.className = "tt-close";
        closeBtn.setAttribute("aria-label", "Close");
        closeBtn.innerHTML = `<svg viewBox="0 0 16 16" fill="currentColor"><path d="M3.28 2.22a.75.75 0 0 0-1.06 1.06L6.94 8l-4.72 4.72a.75.75 0 1 0 1.06 1.06L8 9.06l4.72 4.72a.75.75 0 1 0 1.06-1.06L9.06 8l4.72-4.72a.75.75 0 0 0-1.06-1.06L8 6.94 3.28 2.22z"/></svg>`;
        header.appendChild(closeBtn);
        modal.appendChild(header);

        const scroll = document.createElement("div");
        scroll.className = "tt-pane-scroll";
        modal.appendChild(scroll);

        const intro = document.createElement("p");
        intro.className = "tt-intro";
        intro.textContent = "One match per line. Any menu item whose text contains one of these (case-insensitive) gets grouped into the \"Mod Settings\" dropdown.";
        scroll.appendChild(intro);

        const matchCard = document.createElement("div");
        matchCard.className = "tt-card";
        const matchRow = document.createElement("div");
        matchRow.className = "tt-row tt-row--column";
        const matchLabelWrap = document.createElement("div");
        matchLabelWrap.className = "tt-label-wrap";
        const matchLabel = document.createElement("span");
        matchLabel.className = "tt-label";
        matchLabel.textContent = "Matched mod names";
        matchLabelWrap.appendChild(matchLabel);
        matchRow.appendChild(matchLabelWrap);
        const textarea = document.createElement("textarea");
        textarea.value = config.keywords.join("\n");
        matchRow.appendChild(textarea);
        matchCard.appendChild(matchRow);
        scroll.appendChild(matchCard);

        const hiddenGroupTitle = document.createElement("div");
        hiddenGroupTitle.className = "tt-group-title";
        hiddenGroupTitle.textContent = "Hidden items";
        scroll.appendChild(hiddenGroupTitle);

        const hiddenCard = document.createElement("div");
        hiddenCard.className = "tt-card";
        const hiddenRow = document.createElement("div");
        hiddenRow.className = "tt-row tt-row--column";
        const hiddenLabelWrap = document.createElement("div");
        hiddenLabelWrap.className = "tt-label-wrap";
        const hiddenLabel = document.createElement("span");
        hiddenLabel.className = "tt-label";
        hiddenLabel.textContent = "Hide from the menu entirely";
        const hiddenDesc = document.createElement("span");
        hiddenDesc.className = "tt-desc";
        hiddenDesc.textContent = "One match per line, same rules as above. A menu item matching one of these is removed from the account menu altogether — it's not just grouped into the dropdown, it never shows up at all.";
        hiddenLabelWrap.appendChild(hiddenLabel);
        hiddenLabelWrap.appendChild(hiddenDesc);
        hiddenRow.appendChild(hiddenLabelWrap);
        const hiddenTextarea = document.createElement("textarea");
        hiddenTextarea.value = config.hidden.join("\n");
        hiddenRow.appendChild(hiddenTextarea);
        hiddenCard.appendChild(hiddenRow);
        scroll.appendChild(hiddenCard);

        const iconsGroupTitle = document.createElement("div");
        iconsGroupTitle.className = "tt-group-title";
        iconsGroupTitle.textContent = "Appearance";
        scroll.appendChild(iconsGroupTitle);

        const iconsCard = document.createElement("div");
        iconsCard.className = "tt-card";
        const iconsRow = document.createElement("div");
        iconsRow.className = "tt-row";
        const iconsLabelWrap = document.createElement("div");
        iconsLabelWrap.className = "tt-label-wrap";
        const iconsLabel = document.createElement("span");
        iconsLabel.className = "tt-label";
        iconsLabel.textContent = "Show mod icons";
        const iconsDesc = document.createElement("span");
        iconsDesc.className = "tt-desc";
        iconsDesc.textContent = "Off by default.";
        iconsLabelWrap.appendChild(iconsLabel);
        iconsLabelWrap.appendChild(iconsDesc);
        iconsRow.appendChild(iconsLabelWrap);
        const iconsControl = document.createElement("div");
        iconsControl.className = "tt-control";
        const toggle = document.createElement("label");
        toggle.className = "tt-toggle";
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.setAttribute("role", "switch");
        checkbox.setAttribute("aria-label", "Show mod icons");
        checkbox.checked = !!config.showIcons;
        const track = document.createElement("span");
        track.className = "tt-toggle-track";
        toggle.appendChild(checkbox);
        toggle.appendChild(track);
        iconsControl.appendChild(toggle);
        iconsRow.appendChild(iconsControl);
        iconsCard.appendChild(iconsRow);
        scroll.appendChild(iconsCard);

        const actions = document.createElement("div");
        actions.className = "tt-actions";
        const cancelBtn = document.createElement("button");
        cancelBtn.className = "tt-btn";
        cancelBtn.textContent = "Cancel";
        const saveBtn = document.createElement("button");
        saveBtn.className = "tt-btn tt-btn--primary";
        saveBtn.textContent = "Save";
        actions.appendChild(cancelBtn);
        actions.appendChild(saveBtn);
        scroll.appendChild(actions);

        function close() {
            if (Spicetify.PopupModal && Spicetify.PopupModal.hide) Spicetify.PopupModal.hide();
            const overlay = document.querySelector(".msm-overlay");
            if (overlay) overlay.remove();
        }
        closeBtn.onclick = close;
        cancelBtn.onclick = close;
        saveBtn.onclick = () => {
            const keywords = textarea.value
                .split("\n")
                .map((s) => s.trim().toLowerCase())
                .filter(Boolean);
            const hidden = hiddenTextarea.value
                .split("\n")
                .map((s) => s.trim().toLowerCase())
                .filter(Boolean);
            config = {
                keywords: keywords.length ? keywords : DEFAULT_KEYWORDS.slice(),
                hidden: hidden,
                showIcons: checkbox.checked,
            };
            saveConfig(config);
            applyIconVisibility();
            applyHiddenItems();
            close();
        };

        if (Spicetify.PopupModal && Spicetify.PopupModal.display) {
            // title: "" still leaves Spotify's own header/close-button chrome
            // in the DOM on some versions (an empty bar + its own "X"), and
            // isLarge: false still gives the frame a default fixed size —
            // both bigger than our 420px-wide content, which is exactly the
            // bigger, empty frame around the actual panel. shrinkModalToFit()
            // and hideNativeModalChrome() below fix both, the same way Track
            // Tags' own settings modal does.
            Spicetify.PopupModal.display({ title: "", content: modal, isLarge: false });
            shrinkModalToFit();
            hideNativeModalChrome();
        } else {
            // Fallback: Spicetify.PopupModal isn't available yet (very early
            // load) — build a plain fixed overlay so the modal still works.
            const overlay = document.createElement("div");
            overlay.className = "msm-overlay";
            overlay.appendChild(modal);
            overlay.addEventListener("mousedown", (e) => { if (e.target === overlay) close(); });
            document.body.appendChild(overlay);
        }
    }

    // Applies the current showIcons setting to every dropdown already
    // built, so toggling it updates existing menus without needing a
    // fresh scan.
    function applyIconVisibility() {
        document.querySelectorAll(".mod-dropdown-content").forEach((el) => {
            el.classList.toggle("msm-show-icons", !!config.showIcons);
        });
    }

    // Re-applies the current hidden list to whatever's on screen right now
    // (both loose items still in the native menu and ones already grouped
    // into our dropdown), so saving a new hidden list takes effect
    // immediately without needing to close/reopen the account menu.
    function applyHiddenItems() {
        const items = document.querySelectorAll(
            '#context-menu [role="menu"] > *, .mod-dropdown-content > *'
        );
        items.forEach((item) => {
            if (item.classList.contains('mod-settings-item') || item.classList.contains('mod-menu-separator')) return;
            const itemText = item.textContent.toLowerCase().replace(/\s+/g, ' ').trim();
            const hide = config.hidden.some((k) => itemText.includes(k));
            if (hide) { item.style.setProperty('display', 'none', 'important'); return; }
            // A grouped item's native row is kept in the menu on purpose,
            // just hidden in place (see groupModItems) -- a proxy row in
            // the dropdown is what the user actually sees and clicks. Don't
            // un-hide the real row here, or it'd show up twice.
            if (item.hasAttribute('data-msm-grouped')) return;
            item.style.removeProperty('display');
        });
    }

    // groupModItems() mutates the exact subtree the MutationObserver below
    // watches (document.body, subtree:true, childList:true) — every
    // insertBefore/appendChild it does fires the observer again, which
    // calls groupModItems() again. With no guard against this
    // self-triggered re-entrancy and no throttling, opening the menu could
    // fire this synchronously many times in a tight feedback loop, which
    // is what froze Spotify. Two fixes:
    //   1. `grouping` re-entrancy guard: ignore calls that happen while
    //      we're already in the middle of grouping.
    //   2. rAF-debounce the observer callback below, so at most one
    //      grouping pass runs per animation frame no matter how many
    //      mutation records arrive.
    // Spicetify.Menu.Item (used by TrackTags, ModernEQ, etc. to register
    // their own entries) re-renders the whole account menu from its own
    // internal registry whenever ANY mod registers an item, which can
    // happen well after the menu first opened (mods load/register at
    // different times). That re-render wipes any `.mod-settings-item`
    // header we built on an earlier pass, since it isn't part of
    // Spicetify's own item list — leaving groupModItems() to build a
    // second header from scratch on the next pass. dedupeModHeaders()
    // folds any extras back into the first header (merging their
    // dropdown contents) so a stray duplicate "Mod Settings" row can
    // never stick around, whatever triggered the re-render.
    // Removes any already-duplicated rows inside a dropdown (same
    // normalized text), keeping the first one. This is for entries that
    // were duplicated BEFORE the append-time guard in groupModItems()
    // existed, or got duplicated some other way (a mod re-registering its
    // item is the known cause: since the account-menu DOM is persistent
    // across opens, Spotify doesn't dedupe repeat Spicetify.Menu.Item
    // registrations the way it would a fresh render) -- called on every
    // pass so a stuck duplicate self-heals instead of needing a new item
    // to trigger a fresh append.
    function dedupeDropdownChildren(dropdownContainer) {
        if (!dropdownContainer) return;
        const seen = new Set();
        Array.from(dropdownContainer.children).forEach((child) => {
            const text = (child.textContent || '').toLowerCase().replace(/\s+/g, ' ').trim();
            if (seen.has(text)) child.remove();
            else seen.add(text);
        });
    }

    function dedupeModHeaders(menuUl) {
        // IMPORTANT: `.mod-settings-item` alone is NOT proof an element is
        // really our header. Confirmed live: Spotify's own menu renderer
        // can patch a *native* row (e.g. a late-registering mod's menu
        // item) onto a DOM node position that still carries a class we
        // added earlier, without clearing it first -- almost certainly
        // because our header/separator shift every native item's index by
        // two, and whatever internal diffing Spotify uses to reuse row
        // nodes by position doesn't know about (and so doesn't strip)
        // classes it doesn't itself manage. A real header always has our
        // actual markup inside it (`.mod-dropdown-content`); anything
        // matching the class without that structure is a contaminated
        // NATIVE row, not a duplicate header -- and must never be
        // `.remove()`-d, or we'd be deleting a real menu item (this is
        // exactly what was making "Spicy Lyrics Settings" disappear).
        const candidates = Array.from(menuUl.querySelectorAll('.mod-settings-item'));
        const genuineHeaders = candidates.filter((el) => el.querySelector('.mod-dropdown-content'));
        candidates
            .filter((el) => !el.querySelector('.mod-dropdown-content'))
            .forEach((contaminated) => {
                contaminated.classList.remove('mod-settings-item', 'nXqk96fy6BDNYRvltieY');
            });
        if (genuineHeaders.length === 0) return null;
        const primary = genuineHeaders[0];
        const primaryDropdown = primary.querySelector('.mod-dropdown-content');
        for (let i = 1; i < genuineHeaders.length; i++) {
            const extra = genuineHeaders[i];
            const extraDropdown = extra.querySelector('.mod-dropdown-content');
            if (extraDropdown && primaryDropdown) {
                Array.from(extraDropdown.children).forEach((child) => primaryDropdown.appendChild(child));
            }
            const prevSibling = extra.previousElementSibling;
            if (prevSibling && prevSibling.classList.contains('mod-menu-separator')) prevSibling.remove();
            extra.remove();
        }
        dedupeDropdownChildren(primaryDropdown);
        return primary;
    }

    let grouping = false;
    function groupModItems() {
        if (grouping) return;
        const menuUl = document.querySelector('#context-menu [role="menu"]');
        if (!menuUl) return;

        ensureMenuAttrObserver();

        grouping = true;
        try {
            dedupeModHeaders(menuUl);
            // The account-menu DOM is persistent across opens (Spotify only
            // shows/hides it via tippy, never recreates it), so an item
            // grouped into our dropdown before the user added it to the
            // hidden list — or while the config modal's Save ran with the
            // menu already torn down — stays visible forever otherwise.
            // Re-applying the current hidden list on every pass (loose
            // items AND already-grouped ones, since applyHiddenItems()
            // scans both) keeps it self-correcting regardless of when the
            // hidden list was edited relative to when grouping happened.
            applyHiddenItems();

            // Reverse direction: an item we previously grouped, but that no
            // longer matches a keyword (the user removed it from the
            // include list) or the hidden list, must come back to looking
            // like a normal native row -- otherwise it stays stuck hidden
            // forever (applyHiddenItems() deliberately leaves a grouped
            // item's display alone, see above), with a dangling proxy left
            // behind in the dropdown too.
            Array.from(menuUl.querySelectorAll('[data-msm-grouped]')).forEach((grouped) => {
                const text = grouped.textContent.toLowerCase().replace(/\s+/g, ' ').trim();
                const stillModItem = config.keywords.some((modName) => text.includes(modName));
                const stillHidden = config.hidden.some((k) => text.includes(k));
                if (stillModItem || stillHidden) return;
                grouped.removeAttribute('data-msm-grouped');
                // Confirmed live: Spicy Lyrics ships its own CSS rule --
                // `#SpicyLyricsSettingsMenuItem { display: none !important; }`
                // -- hiding its menu item by default (presumably meant to be
                // shown only via some internal toggle of its own). Clearing
                // our inline style with removeProperty() just exposes the
                // item to that rule again, since an author !important
                // stylesheet rule beats a plain inline style. Only an inline
                // !important (higher specificity than almost anything) beats
                // it back, same as we already use to hide items -- so the
                // un-hide has to fight on equal terms too.
                grouped.style.setProperty('display', 'flex', 'important');
                document.querySelectorAll('.mod-dropdown-content [data-msm-proxy-for]').forEach((proxy) => {
                    if (proxy.getAttribute('data-msm-proxy-for') === text) proxy.remove();
                });
            });

            // Only look at items that are loose in the menu (ignoring ones
            // already inside our dropdown).
            const directItems = Array.from(menuUl.children);

            directItems.forEach(item => {
                // Skip our own button and separator so we don't move them.
                if (item.classList.contains('mod-settings-item') || item.classList.contains('mod-menu-separator')) return;

                // Normalize whitespace (including the non-breaking space some
                // context items insert between icon and text) before
                // comparing, so the comparison doesn't fail over spacing.
                const itemText = item.textContent.toLowerCase().replace(/\s+/g, ' ').trim();

                // "Hidden" items are removed from the menu entirely, before
                // they ever get a chance to be grouped — checked first so a
                // keyword in both lists hides rather than groups.
                if (config.hidden.some(k => itemText.includes(k))) {
                    item.style.setProperty('display', 'none', 'important');
                    return;
                }

                const isModItem = config.keywords.some(modName => itemText.includes(modName));

                // Not a mod item and not hidden -- this is meant to render
                // in its native position (where account/profile buttons
                // are), untouched. But some mods ship their own
                // `display: none !important` CSS rule on their own menu
                // entry (confirmed live: SpicyLyrics has
                // `#SpicyLyricsSettingsMenuItem { display: none !important; }`,
                // presumably meant to only be shown via some internal
                // toggle of its own). The ungroup path below already fights
                // that for an item that WAS grouped and is leaving scope,
                // by forcing an inline `!important` override back on --
                // but an item that was NEVER grouped this session (out of
                // scope from the very first pass, e.g. the user's saved
                // config already excludes it) never goes through that path
                // at all, so that external rule is never countered and the
                // row just silently never appears, with nothing here to
                // explain why. Clear any stale inline override we may have
                // left, then check what actually renders -- only force it
                // back with `!important` if something is still hiding it
                // after that, so items that are already visible (the
                // common case) are left completely alone.
                if (!isModItem) {
                    item.style.removeProperty('display');
                    if (getComputedStyle(item).display === 'none') {
                        item.style.setProperty('display', 'flex', 'important');
                    }
                    return;
                }

                // Found a mod item that's loose in the menu.
                if (isModItem) {
                    let modHeaderLi = menuUl.querySelector('.mod-settings-item');
                    let dropdownContainer;

                    // Create the "Mod Settings" header if it doesn't exist yet.
                    if (!modHeaderLi) {
                        const separator = document.createElement('li');
                        separator.className = 'nXqk96fy6BDNYRvltieY mod-menu-separator';
                        separator.setAttribute('role', 'presentation');
                        separator.innerHTML = `<div style="height: 1px; background-color: rgba(255,255,255,0.1); margin: 6px 8px;"></div>`;

                        modHeaderLi = document.createElement('li');
                        modHeaderLi.className = 'nXqk96fy6BDNYRvltieY mod-settings-item';
                        modHeaderLi.setAttribute('role', 'presentation');

                        // NOTE: the header row must NOT be a <button> — the
                        // gear control inside it has to be a real <button>
                        // (for accessibility/clickability), and a <button>
                        // nested inside another <button> is invalid HTML:
                        // the parser auto-closes the outer one as soon as it
                        // hits the inner one, which silently breaks the row
                        // out of its flex container (this is what caused the
                        // header to render as two stacked lines instead of
                        // one row). Using a plain <div role="button"> for the
                        // header avoids that entirely.
                        modHeaderLi.innerHTML = `
                            <div class="msm-header-row" role="button" tabindex="0" style="display: flex; align-items: center; justify-content: space-between; width: 100%; padding: 8px 12px; background: transparent; cursor: pointer; box-sizing: border-box;">
                                <span class="e-10860-text encore-text-body-small" style="color: #fff; font-weight: bold;">Mod Settings</span>
                                <span style="display:flex; align-items:center; gap:6px;">
                                    <button type="button" class="msm-gear-btn" title="Configure Mod Settings" aria-label="Configure Mod Settings">${GEAR_SVG}</button>
                                    <span class="mod-arrow" style="transition: transform 0.2s ease; display: flex; align-items: center; color: #b3b3b3;">
                                        <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor"><path d="M14 6l-6 6-6-6h12z"/></svg>
                                    </span>
                                </span>
                            </div>
                            <div class="mod-dropdown-content" style="display: none; flex-direction: column; padding-left: 8px;"></div>
                        `;

                        // Insert at the top of the menu.
                        menuUl.insertBefore(separator, menuUl.firstChild);
                        menuUl.insertBefore(modHeaderLi, menuUl.firstChild);

                        // Expand/collapse click handler.
                        const button = modHeaderLi.querySelector('.msm-header-row');
                        const arrow = modHeaderLi.querySelector('.mod-arrow');
                        const dropdown = modHeaderLi.querySelector('.mod-dropdown-content');
                        applyIconVisibility();

                        const toggleExpanded = () => {
                            const isExpanded = dropdown.style.display === 'flex';
                            dropdown.style.display = isExpanded ? 'none' : 'flex';
                            arrow.style.transform = isExpanded ? 'rotate(0deg)' : 'rotate(180deg)';
                        };
                        button.addEventListener('click', (e) => {
                            e.stopPropagation();
                            toggleExpanded();
                        });
                        // The header is a div (role="button"), not a real
                        // <button>, so it doesn't get free Enter/Space
                        // activation from the browser — wire it manually.
                        button.addEventListener('keydown', (e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                e.stopPropagation();
                                toggleExpanded();
                            }
                        });

                        // Gear button opens the config modal. stopPropagation
                        // so it doesn't also toggle the dropdown above.
                        const gearBtn = modHeaderLi.querySelector('.msm-gear-btn');
                        gearBtn.addEventListener('click', (e) => {
                            e.stopPropagation();
                            openConfigModal();
                        });
                        gearBtn.addEventListener('mousedown', (e) => e.stopPropagation());
                    }

                    // Mirror the mod's item into our dropdown WITHOUT moving
                    // it. Confirmed live with Spicy Lyrics: some mods run their
                    // own periodic internal re-render of their menu entry; if
                    // that re-render finds its row is no longer where it put
                    // it (because we reparented it into our dropdown), it
                    // concludes the row was removed and tears it down for
                    // good, so the mod never shows again. Leaving the native
                    // row exactly where Spotify put it (just hidden) means
                    // that re-render always finds what it expects and never
                    // has a reason to remove anything. A lightweight proxy
                    // row carries the visible content instead, and forwards
                    // clicks to the live native row looked up fresh by text
                    // each time (never a cached reference, since the mod can
                    // swap in a brand new DOM node between passes).
                    dropdownContainer = modHeaderLi.querySelector('.mod-dropdown-content');
                    item.style.setProperty('display', 'none', 'important');
                    item.setAttribute('data-msm-grouped', 'true');

                    let proxy = Array.from(dropdownContainer.children).find(
                        (c) => c.getAttribute('data-msm-proxy-for') === itemText
                    );
                    if (!proxy) {
                        proxy = document.createElement('div');
                        proxy.setAttribute('data-msm-proxy-for', itemText);
                        proxy.setAttribute('role', 'button');
                        proxy.tabIndex = 0;
                        const forwardClick = (e) => {
                            e.stopPropagation();
                            const live = Array.from(menuUl.children).find(
                                (c) => !c.classList.contains('mod-settings-item')
                                    && !c.classList.contains('mod-menu-separator')
                                    && (c.textContent || '').toLowerCase().replace(/\s+/g, ' ').trim() === itemText
                            );
                            if (live) live.click();
                        };
                        proxy.addEventListener('click', forwardClick);
                        proxy.addEventListener('keydown', (e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                forwardClick(e);
                            }
                        });
                        dropdownContainer.appendChild(proxy);
                    }
                    // Keep the proxy's visible content AND styling in sync
                    // with the live native row. A bare <div> has none of
                    // Spotify's own row classes (flex layout, padding,
                    // hover/cursor affordance), which is why it rendered as
                    // plain stacked text instead of a clickable row -- copy
                    // the native row's class list across too, every pass,
                    // so the proxy looks and behaves exactly like a normal
                    // menu row even if that class list changes.
                    // Only touch innerHTML/className when the native
                    // row's content actually changed. This runs on every
                    // debounced grouping pass (any body mutation can
                    // trigger one), and Spotify's current menu churns the
                    // DOM often enough (hover/focus state) that an
                    // unconditional overwrite could land mid-click -- the
                    // user's mousedown lands on a child node, the pass
                    // replaces that node via innerHTML before mouseup, and
                    // the browser silently drops the click entirely (no
                    // same node left to fire it on). Skipping the rewrite
                    // when nothing changed means a stray pass can't nuke
                    // whatever the user is mid-press on.
                    if (proxy.dataset.msmSrcHtml !== item.innerHTML) {
                        proxy.innerHTML = item.innerHTML;
                        proxy.dataset.msmSrcHtml = item.innerHTML;
                    }
                    if (proxy.className !== item.className) {
                        proxy.className = item.className;
                    }
                    proxy.style.cursor = 'pointer';
                }
            });
        } finally {
            grouping = false;
        }
    }

    // The observer listens for all changes on body. As soon as a mod (like
    // ModernEQ) adds its button to the HTML, this pulls it in immediately.
    // Debounced: caps this at one grouping pass per tick instead of running
    // synchronously once per mutation record (which, combined with
    // groupModItems() mutating that same subtree, was the feedback loop
    // that froze the app — see note above groupModItems()).
    //
    // This used requestAnimationFrame originally, which seemed like the
    // obvious choice for "run once, next frame" — but rAF callbacks are
    // fully suspended by the browser whenever the document isn't visible
    // (document.visibilityState === "hidden", e.g. Spotify's window is
    // minimized or simply not the focused/foreground window), confirmed
    // live: a directly-scheduled rAF call never fired at all in that state.
    // Since grouping only matters while the account menu is open — which
    // the user can very much do with Spotify in the background — rAF
    // silently broke the entire extension (nothing ever grouped, nothing
    // ever got hidden) any time the window wasn't in the foreground.
    // setTimeout keeps firing regardless of visibility, so it's used here
    // instead; a 0ms delay still coalesces a burst of mutation records into
    // one pass per tick, same as the rAF version intended.
    let debouncePending = false;
    function scheduleGroupPass() {
        if (debouncePending) return;
        debouncePending = true;
        setTimeout(() => {
            debouncePending = false;
            groupModItems();
        }, 0);
    }
    const observer = new MutationObserver(scheduleGroupPass);
    observer.observe(document.body, { childList: true, subtree: true });

    // Backstop poll: some mods (confirmed with Spicy Lyrics) run their own
    // periodic internal refresh that re-renders/re-owns their native menu
    // row well after we've moved it into our dropdown -- when that
    // happens, Spotify's own reconciliation removes the row from wherever
    // it currently lives (our dropdown included), since it still holds a
    // live reference to it. Our MutationObservers only re-run grouping
    // when they see a matching DOM change, which isn't guaranteed to catch
    // that removal promptly (or at all, if it falls outside what we
    // observe). A cheap periodic re-group closes that gap: within 2s of
    // any such external removal, the item (now loose and native again, or
    // simply missing from the dropdown) gets re-detected and re-grouped,
    // instead of staying invisible indefinitely.
    setInterval(scheduleGroupPass, 2000);

    // The account menu's DOM is persistent across opens (Spotify shows/hides
    // it via a popper, never recreates it -- confirmed live), so simply
    // reopening it often causes no childList mutation at all on body, which
    // would otherwise mean a pass never re-runs (and hidden-list / dedupe
    // fixes never get re-applied) between the first build and whenever
    // something new happens to register. Rather than watch style/class
    // attributes on the whole body (which Spotify changes constantly during
    // normal playback -- progress bar, hover states -- and would retrigger
    // this far more than needed), lazily attach a second observer scoped
    // only to #context-menu's own small subtree once it first exists.
    let menuAttrObserverAttached = false;
    function ensureMenuAttrObserver() {
        if (menuAttrObserverAttached) return;
        const contextMenu = document.getElementById('context-menu');
        if (!contextMenu) return;
        const attrObserver = new MutationObserver(scheduleGroupPass);
        attrObserver.observe(contextMenu, { attributes: true, attributeFilter: ['style', 'class'], subtree: true });
        menuAttrObserverAttached = true;
    }
})();
