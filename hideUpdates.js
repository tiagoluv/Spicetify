// NAME: Hide Updates
// AUTHOR: tiagoluv
// DESCRIPTION: Hides the friend-activity/"Your Updates" feed section in Spotify's account dropdown. Toggle it from the profile menu.

(function hideUpdates() {
    if (!(Spicetify?.Platform && Spicetify?.Menu && Spicetify?.LocalStorage)) {
        setTimeout(hideUpdates, 50);
        return;
    }

    const STORAGE_KEY = "hideUpdates:enabled";
    const OWN_TOGGLE_LABEL = "hide account updates"; // never hide our own menu item

    // Spotify doesn't expose a stable class/attribute for any of this (classes are
    // obfuscated and change between app versions), so we detect it by content:
    //  1) a text label ("Your Updates", "Update now", etc.) - for a possible header
    //  2) the "• 1w" / "• 9w" relative-time stamp every feed row carries - this is
    //     what actually identifies the activity feed itself (avatars, follow
    //     notices, concert alerts), locale-independent on the symbol+digit part.
    const LABEL_PATTERNS = [
        /your\s*update(s)?/i,
        /update\s*(now|available|spotify)?/i,
        /install\s*update/i,
        /download\s*update/i,
        /new\s*version/i,
        /atualiza(r|ç(ã|a)o)/i, // pt-PT / pt-BR
        /suas?\s*atualiza/i,
        /nova\s*vers(ã|a)o/i,
    ];
    const TIME_STAMP_PATTERN = /[•·]\s*\d+\s*(s|m|h|d|w|mo|y)\b/i;

    // Text that marks the boundary of the real menu (plain items like Account,
    // Settings, Log out) so we never climb past it into unrelated UI.
    const BOUNDARY_WORDS = ["log out", "sair", "terminar sess"];

    let enabled = Spicetify.LocalStorage.get(STORAGE_KEY) !== "false"; // default: on

    function containsBoundary(text) {
        const lower = text.toLowerCase();
        return BOUNDARY_WORDS.some((w) => lower.includes(w));
    }

    // Climb from a matched element up through its ancestors, stopping just before
    // we'd swallow a boundary element (an actual menu row like "Log out"), and
    // never past the subtree a single mutation added (keeps this scoped and safe).
    function expandToSection(el, root) {
        let node = el;
        while (node !== root && node.parentElement && node.parentElement !== root) {
            const parent = node.parentElement;
            const parentText = parent.innerText || parent.textContent || "";
            if (containsBoundary(parentText)) break;
            node = parent;
        }
        return node;
    }

    function hideMatches(root) {
        const targets = new Set();
        const candidates = root.querySelectorAll("*");
        for (const el of candidates) {
            if (el === root) continue;
            const text = (el.innerText || el.textContent || "").trim();
            if (!text) continue;

            const isLabelMatch =
                el.children.length <= 2 &&
                text.length <= 60 &&
                !text.toLowerCase().includes(OWN_TOGGLE_LABEL) &&
                LABEL_PATTERNS.some((re) => re.test(text));

            const isFeedRow = text.length <= 200 && TIME_STAMP_PATTERN.test(text);

            if (isLabelMatch || isFeedRow) {
                targets.add(expandToSection(el, root));
            }
        }
        targets.forEach((el) => {
            if (el !== root) hideAndCollapse(el, root);
        });
    }

    // Spotify's Encore design system marks its menu dividers with a stable
    // data-encore-id attribute (not an obfuscated class), so once we hide a
    // section we also hide any divider left stranded right next to it.
    function hideAdjacentDividers(el) {
        [el.previousElementSibling, el.nextElementSibling].forEach((sib) => {
            if (sib && sib.getAttribute("data-encore-id") === "menuDivider") {
                sib.style.display = "none";
            }
        });
    }

    // Hides the element, then walks up collapsing any parent wrapper that's left
    // with no visible content of its own (padding, dividers, empty flex boxes).
    function hideAndCollapse(el, root) {
        el.style.display = "none";
        hideAdjacentDividers(el);
        let node = el.parentElement;
        while (node && node !== root) {
            const stillVisible = Array.from(node.children).some(
                (child) => child.style.display !== "none"
            );
            if (stillVisible) break;
            node.style.display = "none";
            hideAdjacentDividers(node);
            node = node.parentElement;
        }
    }

    function scanNode(node) {
        if (!enabled || node.nodeType !== 1) return;
        const text = node.textContent || "";
        // Skip huge subtrees (full page re-renders) - a dropdown/menu is small.
        if (text.length > 4000) return;
        hideMatches(node);
    }

    // Dropdowns/popovers are mounted fresh each time they're opened, so we watch
    // the whole document for new small subtrees and sweep each one as it appears.
    const observer = new MutationObserver((mutations) => {
        if (!enabled) return;
        for (const m of mutations) {
            m.addedNodes.forEach(scanNode);
        }
    });

    observer.observe(document.body, { childList: true, subtree: true });

    // Toggle in the profile menu so it can be switched off without editing code.
    new Spicetify.Menu.Item("Hide account updates", enabled, (self) => {
        enabled = !enabled;
        self.setState(enabled);
        Spicetify.LocalStorage.set(STORAGE_KEY, String(enabled));
        if (!enabled) {
            // Simplest reliable way to bring back whatever we hid earlier.
            location.reload();
        }
    }).register();
})();
