/* Inventory presentation only; all mutations belong to game-helpers.js. */
(function () {
    'use strict';
    let category = '武器', selected = null, previousNames = [], opener = null;
    let modal, viewport, bound = false, busy = false;
    const equipmentTypes = ['武器', '防具', '饰品'];
    const classify = item => equipmentTypes.includes(item?.装备类型) ? item.装备类型 : item?.可使用 ? '消耗品' : '其他';
    function node(tag, text, className) {
        const el = document.createElement(tag);
        if (text !== undefined) el.textContent = text;
        if (className) el.className = className;
        return el;
    }
    function formatEffectVI(effects) {
        if (!effects || typeof effects !== 'object') return 'Không';
        const entries = Object.entries(effects).filter(([, value]) => Number(value) !== 0);
        if (!entries.length) return 'Không';
        return entries.map(([attr, value]) => {
            const statKey = attr === 'playerMood' ? '体力' : attr;
            const label = typeof getStatLabelVI === 'function' ? getStatLabelVI(statKey) : statKey;
            const sign = Number(value) >= 0 ? '+' : '';
            return `${label} ${sign}${value}`;
        }).join(', ');
    }
    function size() {
        const style = getComputedStyle(viewport);
        const left = parseFloat(style.borderLeftWidth) || 0, top = parseFloat(style.borderTopWidth) || 0;
        // Absolute positioning uses the padding box; include the viewport border.
        modal.style.left = -left + 'px';
        modal.style.top = -top + 'px';
        const right = parseFloat(style.borderRightWidth) || 0, bottom = parseFloat(style.borderBottomWidth) || 0;
        modal.style.width = `calc(100% + ${left + right}px)`;
        modal.style.height = `calc(100% + ${top + bottom}px)`;
        modal.style.setProperty('--inventory-font', Math.max(11, Math.min(22, viewport.clientWidth / 42)) + 'px');
    }
    function init() {
        if (bound) return;
        modal = document.getElementById('inventory-modal');
        viewport = document.getElementById('main-viewport');
        viewport.appendChild(modal);
        modal.addEventListener('click', async event => {
            const button = event.target.closest('button');
            if (!button || !modal.contains(button)) return;
            if (button.hasAttribute('data-inventory-close')) { close(); return; }
            if (button.dataset.inventoryCategory) {
                category = button.dataset.inventoryCategory;
                selected = null; previousNames = []; render();
                document.getElementById('inventory-grid').scrollTop = 0;
            } else if (button.dataset.inventoryItem) {
                selected = button.dataset.inventoryItem; render();
            } else if (button.dataset.inventoryAction && !busy && selected) {
                busy = true;
                const name = selected;
                button.disabled = true;
                try {
                    if (button.dataset.inventoryAction === 'equip') await equipItem(name, true);
                    else await useItem(name);
                } finally {
                    busy = false;
                    render();
                }
            }
        });
        modal.addEventListener('keydown', event => {
            if (event.key === 'Escape') { event.preventDefault(); close(); }
            if (event.key === 'Tab') {
                const buttons = [...modal.querySelectorAll('button:not(:disabled)')];
                const first = buttons[0], last = buttons[buttons.length - 1];
                if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
                else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
            }
        });
        new ResizeObserver(size).observe(viewport);
        bound = true;
    }
    function render() {
        const names = Object.keys(inventory).filter(name => inventory[name] > 0 && classify(item_list[name]) === category);
        if (!names.includes(selected)) {
            const oldIndex = previousNames.indexOf(selected);
            selected = names[Math.min(Math.max(0, oldIndex), names.length - 1)] || null;
        }
        previousNames = names;
        modal.querySelectorAll('[data-inventory-category]').forEach(button => {
            button.setAttribute('aria-pressed', String(button.dataset.inventoryCategory === category));
        });
        const grid = document.getElementById('inventory-grid');
        const scroll = grid.scrollTop;
        const focusedItem = document.activeElement?.dataset.inventoryItem;
        grid.replaceChildren();
        names.forEach(name => {
            const button = node('button', undefined, 'inventory-panel-item');
            button.type = 'button';
            button.dataset.inventoryItem = name;
            button.setAttribute('aria-pressed', String(name === selected));
            const displayName = typeof getItemDisplayName === 'function' ? getItemDisplayName(name) : name;
            button.append(node('span', displayName), node('span', '×' + inventory[name], 'inventory-panel-quantity'));
            grid.append(button);
        });
        if (!names.length) grid.append(node('p', 'Mục này hiện chưa có vật phẩm', 'inventory-panel-empty'));
        grid.scrollTop = scroll;
        if (focusedItem) [...grid.children].find(el => el.dataset.inventoryItem === focusedItem)?.focus({ preventScroll: true });
        const detail = document.getElementById('inventory-detail');
        const actions = document.getElementById('inventory-actions');
        detail.replaceChildren(); actions.replaceChildren();
        if (!selected) { detail.append(node('h3', 'Chưa có vật phẩm'), node('p', 'Sau khi nhận được vật phẩm, có thể xem thuộc tính và mô tả tại đây.')); return; }
        const item = item_list[selected];
        const selectedDisplayName = typeof getItemDisplayName === 'function' ? getItemDisplayName(selected) : selected;
        detail.append(node('h3', selectedDisplayName));
        const stats = node('div', undefined, 'inventory-panel-stats');
        stats.append(node('p', 'Số lượng hiện có: ' + inventory[selected]));
        if (item?.可装备) {
            const slotLabel = typeof getEquipSlotLabelVI === 'function' ? getEquipSlotLabelVI(item.装备类型) : item.装备类型;
            stats.append(node('p', 'Loại trang bị: ' + slotLabel), node('p', 'Thuộc tính trang bị: ' + formatEffectVI(item.装备属性)));
            if (Object.values(equipment).includes(selected)) stats.append(node('p', 'Đã trang bị món cùng tên · Trong hành trang vẫn có thể trang bị'));
        }
        if (item?.可使用) stats.append(node('p', 'Hiệu quả sử dụng: ' + formatEffectVI(item.影响属性)));
        if (item?.可交易) stats.append(node('p', 'Giá mua vào: ' + item.买入价格 + ' Lượng'), node('p', 'Giá bán ra: ' + item.卖出价格 + ' Lượng'));
        detail.append(stats, node('p', item?.描述 || 'Chưa có mô tả vật phẩm.', 'inventory-panel-description'));
        const action = (text, kind) => {
            const button = node('button', text);
            button.type = 'button'; button.dataset.inventoryAction = kind; button.disabled = busy;
            actions.append(button);
        };
        if (item?.可装备 && equipmentTypes.includes(item.装备类型)) action('Trang Bị', 'equip');
        if (item?.可使用) action('Sử Dụng', 'use');
        detail.scrollTop = 0;
    }
    function open() {
        init();
        const alreadyOpen = modal.style.display === 'block';
        if (!alreadyOpen) {
            opener = document.activeElement?.closest('.dropdown-menu')?.previousElementSibling || document.activeElement;
            closeAllSpecialModals();
        }
        const dropdown = document.getElementById('attribute-dropdown');
        dropdown?.classList.remove('show');
        dropdown?.previousElementSibling?.classList.remove('active');
        modal.style.display = 'block';
        size(); render();
        if (!alreadyOpen) modal.querySelector('[data-inventory-close]').focus({ preventScroll: true });
    }
    function close() {
        if (!bound) return;
        modal.style.display = 'none';
        if (opener?.isConnected) opener.focus({ preventScroll: true });
    }
    window.InventoryPanel = { open, close };
}());
