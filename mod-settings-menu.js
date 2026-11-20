(function ModSettingsDropdown() {
    // Impede sublinhado em hover em qualquer texto dentro do menu "Mod
    // Settings" (o próprio cabeçalho + tudo o que for agrupado para dentro
    // do dropdown), já que o CSS nativo da Spotify sublinha texto de menu
    // em hover por default.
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
    `;
    document.head.appendChild(style);

    // Lista com palavras-chave dos mods (tudo em letras minúsculas)
    const modItemNames = [
        "moderneq",
        "experimental features",
        "youtube link",
        "cache config",
        "startup page",
        "syncify",
        "spicy lyrics",
        "track tags"
    ];

    function groupModItems() {
        const menuUl = document.querySelector('#context-menu ul[role="menu"]');
        if (!menuUl) return;

        // Vamos buscar apenas os itens que estão soltos no menu (ignorando os que já estão no dropdown)
        const directItems = Array.from(menuUl.children);

        directItems.forEach(item => {
            // Ignora o nosso próprio botão e o separador para não os mover
            if (item.classList.contains('mod-settings-item') || item.classList.contains('mod-menu-separator')) return;

            // Normaliza espaços (incl. non-breaking space que alguns itens
            // de contexto inserem entre o ícone e o texto) antes de comparar,
            // para que a comparação não falhe por diferenças de espaçamento.
            const itemText = item.textContent.toLowerCase().replace(/\s+/g, ' ').trim();
            const isModItem = modItemNames.some(modName => itemText.includes(modName));

            // Se encontrou um item de mod que está solto no menu
            if (isModItem) {
                let modHeaderLi = menuUl.querySelector('.mod-settings-item');
                let dropdownContainer;

                // Se o menu "Mod Settings" ainda não existir, cria-o
                if (!modHeaderLi) {
                    const separator = document.createElement('li');
                    separator.className = 'nXqk96fy6BDNYRvltieY mod-menu-separator';
                    separator.setAttribute('role', 'presentation');
                    separator.innerHTML = `<div style="height: 1px; background-color: rgba(255,255,255,0.1); margin: 6px 8px;"></div>`;

                    modHeaderLi = document.createElement('li');
                    modHeaderLi.className = 'nXqk96fy6BDNYRvltieY mod-settings-item';
                    modHeaderLi.setAttribute('role', 'presentation');

                    modHeaderLi.innerHTML = `
                        <button class="fmmygDM45MTS7I35OyLh" style="display: flex; align-items: center; justify-content: space-between; width: 100%; padding: 8px 12px; background: transparent; border: none; cursor: pointer;">
                            <span class="e-10860-text encore-text-body-small" style="color: #fff; font-weight: bold;">Mod Settings</span>
                            <span class="mod-arrow" style="transition: transform 0.2s ease; display: flex; align-items: center; color: #b3b3b3;">
                                <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor"><path d="M14 6l-6 6-6-6h12z"/></svg>
                            </span>
                        </button>
                        <div class="mod-dropdown-content" style="display: none; flex-direction: column; padding-left: 8px;"></div>
                    `;

                    // Insere no topo do menu
                    menuUl.insertBefore(separator, menuUl.firstChild);
                    menuUl.insertBefore(modHeaderLi, menuUl.firstChild);

                    // Adiciona o evento de clique para abrir/fechar
                    const button = modHeaderLi.querySelector('button');
                    const arrow = modHeaderLi.querySelector('.mod-arrow');
                    const dropdown = modHeaderLi.querySelector('.mod-dropdown-content');

                    button.addEventListener('click', (e) => {
                        e.stopPropagation();
                        const isExpanded = dropdown.style.display === 'flex';
                        dropdown.style.display = isExpanded ? 'none' : 'flex';
                        arrow.style.transform = isExpanded ? 'rotate(0deg)' : 'rotate(180deg)';
                    });
                }

                // Move o item do mod para dentro da nossa pasta dropdown
                dropdownContainer = modHeaderLi.querySelector('.mod-dropdown-content');
                dropdownContainer.appendChild(item);
            }
        });
    }

    // O Observer agora escuta todas as alterações no body.
    // Assim que um mod (como o ModernEQ) adicionar o seu botão no HTML, esta função puxa-o imediatamente.
    const observer = new MutationObserver(() => {
        groupModItems();
    });

    observer.observe(document.body, { childList: true, subtree: true });
})();
