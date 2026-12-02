/**
 * game-skills.js - 技能学习与装备界面（背包式三栏面板）
 *
 * 负责：
 * 1. 在藏经阁注入“技能习得”按钮
 * 2. 在属性查看下拉菜单注入“查看技能”按钮（静态 HTML 在 index.html）
 * 3. 创建两个视窗内三栏面板：技能习得（藏经阁）、技能管理（查看技能）
 * 4. 处理技能学习、装备、卸下与界面渲染
 *
 * 依赖：
 * - skillList / learnedSkills / equippedSkills / playerStats / npcs
 * - getSkillLevelData / getUsedMemorySlots / getMaxMemorySlots / getSkillMemorySlots / checkSkillRequirements
 * - DialogPanel（module/dialog-panel.js）
 * - showModal / showConfirmModal / closeAllSpecialModals / toggleDropdown
 * - saveGameData / checkAllValueRanges / updateAllDisplays
 */

let currentSkillLibraryTab = '攻击';
let currentSkillEquipTab = 'equipped';
let selectedLibrarySkill = null;
let selectedEquipSkill = null;

const skillEquipPanel = { modal: null, api: null };
const skillLibraryPanel = { modal: null, api: null };

function initSkillUi() {
    injectSkillEntryButtons();
    ensureSkillModals();
    exposeSkillFunctions();
}

function node(tag, text, className) {
    const el = document.createElement(tag);
    if (text !== undefined && text !== null) el.textContent = text;
    if (className) el.className = className;
    return el;
}

function injectSkillEntryButtons() {
    const cangjinggeScene = document.getElementById('cangjingge-scene');
    const actions = cangjinggeScene ? cangjinggeScene.querySelector('.scene-actions') : null;
    if (actions && !document.getElementById('show-skill-library-btn')) {
        const btn = document.createElement('button');
        btn.id = 'show-skill-library-btn';
        btn.className = 'scene-btn';
        btn.textContent = 'Lĩnh Ngộ Võ Công';
        btn.onclick = () => showSkillLibrary();
        actions.appendChild(btn);
    }
}

function ensureSkillModals() {
    const catLabel = cat => typeof getSkillCategoryLabelVI === 'function' ? getSkillCategoryLabelVI(cat) : cat;
    if (!document.getElementById('skill-library-modal')) {
        document.body.insertAdjacentHTML('beforeend', `
            <div id="skill-library-modal" class="dialog-panel" style="display:none">
                <section class="dialog-panel-shell" role="dialog" aria-modal="true" aria-labelledby="skill-library-title">
                    <header class="dialog-panel-header">
                        <h2 id="skill-library-title">Lĩnh Ngộ Võ Công</h2>
                        <button type="button" data-dialog-close>Thoát</button>
                    </header>
                    <div class="dialog-panel-columns">
                        <nav class="dialog-tabs" aria-label="Loại võ công">
                            <button type="button" data-dialog-tab="攻击">${catLabel('攻击')}</button>
                            <button type="button" data-dialog-tab="防御">${catLabel('防御')}</button>
                            <button type="button" data-dialog-tab="辅助">${catLabel('辅助')}</button>
                            <button type="button" data-dialog-tab="控制">${catLabel('控制')}</button>
                        </nav>
                        <div id="skill-library-list" class="dialog-list" aria-label="Võ công có thể học"></div>
                        <section class="dialog-detail" aria-label="Chi tiết võ công">
                            <div id="skill-library-detail" class="dialog-detail-body" aria-live="polite"></div>
                            <div id="skill-library-actions" class="dialog-detail-actions"></div>
                        </section>
                    </div>
                </section>
            </div>
        `);
    }

    if (!document.getElementById('skill-equipment-modal')) {
        document.body.insertAdjacentHTML('beforeend', `
            <div id="skill-equipment-modal" class="dialog-panel" style="display:none">
                <section class="dialog-panel-shell" role="dialog" aria-modal="true" aria-labelledby="skill-equipment-title">
                    <header class="dialog-panel-header">
                        <h2 id="skill-equipment-title">Quản Lý Võ Công</h2>
                        <button type="button" data-dialog-close>Thoát</button>
                    </header>
                    <div class="dialog-memorybar" aria-label="Điểm Ký Ức đã dùng">
                        <span class="dialog-memory-label">Điểm Ký Ức</span>
                        <div class="dialog-memory-track"><div class="dialog-memory-fill" id="skill-memory-fill"></div></div>
                        <span class="dialog-memory-text" id="skill-equipment-memory-summary">0 / 0</span>
                    </div>
                    <div class="dialog-panel-columns">
                        <nav class="dialog-tabs" aria-label="Phân loại võ công">
                            <button type="button" data-dialog-tab="equipped">Đã Trang Bị</button>
                            <button type="button" data-dialog-tab="learned">Đã Lĩnh Ngộ</button>
                        </nav>
                        <div id="skill-equipment-list" class="dialog-list" aria-label="Danh sách võ công"></div>
                        <section class="dialog-detail" aria-label="Chi tiết võ công">
                            <div id="skill-equipment-detail" class="dialog-detail-body" aria-live="polite"></div>
                            <div id="skill-equipment-actions" class="dialog-detail-actions"></div>
                        </section>
                    </div>
                </section>
            </div>
        `);
    }

    // 挂载进 #main-viewport 并绑定点击委托（只做一次）。
    if (!skillLibraryPanel.api) {
        skillLibraryPanel.modal = document.getElementById('skill-library-modal');
        skillLibraryPanel.api = DialogPanel.mount(skillLibraryPanel.modal);
        skillLibraryPanel.modal.addEventListener('click', onLibraryClick);
    }
    if (!skillEquipPanel.api) {
        skillEquipPanel.modal = document.getElementById('skill-equipment-modal');
        skillEquipPanel.api = DialogPanel.mount(skillEquipPanel.modal);
        skillEquipPanel.modal.addEventListener('click', onEquipClick);
    }
}

function exposeSkillFunctions() {
    window.showSkillLibrary = showSkillLibrary;
    window.closeSkillLibraryModal = closeSkillLibraryModal;
    window.learnSkill = learnSkill;
    window.showSkillEquipment = showSkillEquipment;
    window.closeSkillEquipmentModal = closeSkillEquipmentModal;
    window.equipSkill = equipSkill;
    window.unequipSkill = unequipSkill;
}

function getSkillCategories() {
    return ['攻击', '防御', '辅助', '控制'];
}

function getLearnedSkillLevel(skillId) {
    return Number(learnedSkills?.[skillId] || 0);
}

function getEquippedSkillLevel(skillId) {
    return Number(equippedSkills?.[skillId] || 0);
}

function getNextLearnableLevel(skillId) {
    const learnedLevel = getLearnedSkillLevel(skillId);
    const skill = skillList?.[skillId];
    if (!skill) return null;
    const nextLevel = learnedLevel + 1;
    return nextLevel <= skill.levels.length ? nextLevel : null;
}

function getSkillRequirementLabel(path) {
    const statLabel = key => typeof getStatLabelVI === 'function' ? getStatLabelVI(key) : key;
    const labelMap = {
        'playerStats.武学': statLabel('武学'),
        'playerStats.学识': statLabel('学识'),
        'playerStats.声望': statLabel('声望'),
        'playerStats.金钱': statLabel('金钱'),
        'playerTalents.根骨': statLabel('根骨'),
        'playerTalents.悟性': statLabel('悟性'),
        'playerTalents.心性': statLabel('心性'),
        'playerTalents.魅力': statLabel('魅力'),
        'currentWeek': 'Số Tuần'
    };
    if (typeof path === 'string' && path.startsWith('npcFavorability.')) {
        const npcId = path.split('.')[1];
        const npcName = typeof getNpcDisplayName === 'function' ? getNpcDisplayName(npcId) : npcs?.[npcId]?.name;
        return npcName && npcName !== npcId ? `Hảo cảm ${npcName}` : 'Hảo cảm NPC';
    }
    return labelMap[path] || path;
}

function formatSkillRequirement(condition) {
    if (!condition || typeof condition !== 'object') return '';
    if (Object.prototype.hasOwnProperty.call(condition, 'min')) return `≥ ${condition.min}`;
    if (Object.prototype.hasOwnProperty.call(condition, 'max')) return `≤ ${condition.max}`;
    if (Object.prototype.hasOwnProperty.call(condition, 'equals')) return `= ${condition.equals}`;
    if (Array.isArray(condition.in)) return `Thuộc ${condition.in.join(' / ')}`;
    return '';
}

function getSkillSummaryText(skillId, level) {
    const levelData = getSkillLevelData(skillId, level);
    return levelData ? levelData.effectDesc : 'Chưa có mô tả hiệu quả';
}

/* ============ 技能习得（藏经阁） ============ */

function onLibraryClick(event) {
    const button = event.target.closest('button');
    if (!button || !skillLibraryPanel.modal.contains(button)) return;
    if (button.hasAttribute('data-dialog-close')) return; // 由 DialogPanel 处理
    if (button.dataset.dialogTab) {
        currentSkillLibraryTab = button.dataset.dialogTab;
        selectedLibrarySkill = null;
        renderSkillLibrary();
    } else if (button.dataset.libraryItem) {
        selectedLibrarySkill = button.dataset.libraryItem;
        renderSkillLibrary();
    } else if (button.dataset.libraryAction === 'learn' && selectedLibrarySkill) {
        learnSkill(selectedLibrarySkill);
    }
}

function renderSkillLibrary() {
    const list = document.getElementById('skill-library-list');
    const detail = document.getElementById('skill-library-detail');
    const actions = document.getElementById('skill-library-actions');
    if (!list || !detail || !actions) return;

    skillLibraryPanel.modal.querySelectorAll('[data-dialog-tab]').forEach(b => {
        b.setAttribute('aria-pressed', String(b.dataset.dialogTab === currentSkillLibraryTab));
    });

    const ids = Object.keys(skillList || {}).filter(id => skillList[id].category === currentSkillLibraryTab);
    if (selectedLibrarySkill && !ids.includes(selectedLibrarySkill)) selectedLibrarySkill = null;

    list.replaceChildren();
    if (!ids.length) {
        list.append(node('p', 'Hiện chưa có võ công thuộc loại này.', 'dialog-empty'));
    } else {
        ids.forEach(id => {
            const skill = skillList[id];
            const learned = getLearnedSkillLevel(id);
            const next = getNextLearnableLevel(id);
            const badge = next == null ? 'Đã Mãn Cấp' : `Lv${learned} → Lv${next}`;
            const btn = node('button', undefined, 'dialog-item');
            btn.type = 'button';
            btn.dataset.libraryItem = id;
            btn.setAttribute('aria-pressed', String(id === selectedLibrarySkill));
            btn.append(node('span', skill.name, 'dialog-item-name'), node('span', badge, 'dialog-item-badge'));
            list.append(btn);
        });
    }

    detail.replaceChildren(); actions.replaceChildren();
    if (!selectedLibrarySkill) {
        const catLabel = typeof getSkillCategoryLabelVI === 'function' ? getSkillCategoryLabelVI(currentSkillLibraryTab) : currentSkillLibraryTab;
        detail.append(node('h3', 'Võ Công ' + catLabel), node('p', 'Chọn một môn võ công để xem chi phí, điều kiện và hiệu quả ở tầng tiếp theo.'));
        return;
    }

    const skill = skillList[selectedLibrarySkill];
    const learned = getLearnedSkillLevel(selectedLibrarySkill);
    const next = getNextLearnableLevel(selectedLibrarySkill);
    detail.append(node('h3', skill.name));

    if (next == null) {
        detail.append(node('p', `Môn võ công này đã đạt cấp tối đa (Lv${learned}).`));
        return;
    }

    const levelData = getSkillLevelData(selectedLibrarySkill, next);
    const check = checkSkillRequirements(selectedLibrarySkill, next);
    const canAfford = (playerStats?.金钱 || 0) >= (levelData?.cost || 0);

    const meta = node('div', undefined, 'dialog-meta');
    meta.append(
        node('p', `Cấp mục tiêu: Lv${next}`),
        node('p', `Phí lĩnh ngộ: ${levelData.cost} Lượng`),
        node('p', `Điểm Ký Ức: ${getSkillMemorySlots(selectedLibrarySkill)} điểm`)
    );
    detail.append(meta);

    // Điều kiện lĩnh ngộ (nếu chưa đạt sẽ tô đỏ)
    const entries = Object.entries(levelData.requires || {});
    if (!entries.length) {
        detail.append(node('p', 'Điều kiện lĩnh ngộ: Không cần điều kiện trước', 'dialog-req ok'));
    } else {
        detail.append(node('p', 'Điều kiện lĩnh ngộ:'));
        entries.forEach(([path, condition]) => {
            const failed = check.failed.includes(path);
            detail.append(node('div', `${getSkillRequirementLabel(path)} ${formatSkillRequirement(condition)}`, `dialog-req ${failed ? 'failed' : 'ok'}`));
        });
    }

    detail.append(node('p', 'Hiệu quả: ' + levelData.effectDesc));

    const learnBtn = node('button');
    learnBtn.type = 'button';
    learnBtn.dataset.libraryAction = 'learn';
    if (check.ok && canAfford) {
        learnBtn.textContent = 'Lĩnh Ngộ';
    } else if (!canAfford) {
        learnBtn.textContent = 'Không Đủ Ngân Lượng';
        learnBtn.disabled = true;
    } else {
        learnBtn.textContent = 'Chưa Đủ Điều Kiện';
        learnBtn.disabled = true;
    }
    actions.append(learnBtn);
}

function showSkillLibrary() {
    closeAllSpecialModals();
    selectedLibrarySkill = null;
    renderSkillLibrary();
    skillLibraryPanel.api.open(document.activeElement);
}

function closeSkillLibraryModal() {
    skillLibraryPanel.api && skillLibraryPanel.api.close();
}

async function learnSkill(skillId) {
    const skill = skillList?.[skillId];
    if (!skill) return;

    const learnedLevel = getLearnedSkillLevel(skillId);
    const nextLevel = learnedLevel + 1;
    const levelData = getSkillLevelData(skillId, nextLevel);
    if (!levelData) {
        showModal('Môn võ công này đã đạt cấp tối đa.');
        return;
    }

    const requirementCheck = checkSkillRequirements(skillId, nextLevel);
    if (!requirementCheck.ok) {
        showModal('Điều kiện tiên quyết chưa đáp ứng, tạm thời chưa thể lĩnh ngộ tầng này.');
        return;
    }
    if ((playerStats?.金钱 || 0) < levelData.cost) {
        showModal('Ngân lượng không đủ, không thể lĩnh ngộ môn võ công này.');
        return;
    }

    showConfirmModal(
        'Xác Nhận Lĩnh Ngộ',
        `Xác nhận tiêu hao ${levelData.cost} Lượng để lĩnh ngộ ${skill.name} Lv${nextLevel} chăng?<br><br>${levelData.effectDesc}`,
        async () => {
            playerStats.金钱 -= levelData.cost;
            learnedSkills[skillId] = nextLevel;
            if (equippedSkills?.[skillId]) {
                equippedSkills[skillId] = nextLevel;
            }
            checkAllValueRanges();
            updateAllDisplays();
            await persistSkillState();
            selectedLibrarySkill = skillId;
            renderSkillLibrary();
            if (skillEquipPanel.api && skillEquipPanel.api.isOpen()) renderSkillEquipment();
            showModal(`${skill.name} đã thăng tiến tới Lv${nextLevel}.`);
        }
    );
}

/* ============ 技能管理（查看技能） ============ */

function onEquipClick(event) {
    const button = event.target.closest('button');
    if (!button || !skillEquipPanel.modal.contains(button)) return;
    if (button.hasAttribute('data-dialog-close')) return; // 由 DialogPanel 处理
    if (button.dataset.dialogTab) {
        currentSkillEquipTab = button.dataset.dialogTab;
        selectedEquipSkill = null;
        renderSkillEquipment();
    } else if (button.dataset.skillItem) {
        selectedEquipSkill = button.dataset.skillItem;
        renderSkillEquipment();
    } else if (button.dataset.skillAction === 'equip' && selectedEquipSkill) {
        equipSkill(selectedEquipSkill);
    } else if (button.dataset.skillAction === 'unequip' && selectedEquipSkill) {
        unequipSkill(selectedEquipSkill);
    }
}

function renderSkillEquipment() {
    const summary = document.getElementById('skill-equipment-memory-summary');
    const fill = document.getElementById('skill-memory-fill');
    const list = document.getElementById('skill-equipment-list');
    const detail = document.getElementById('skill-equipment-detail');
    const actions = document.getElementById('skill-equipment-actions');
    if (!summary || !fill || !list || !detail || !actions) return;

    const maxMemory = getMaxMemorySlots();
    const usedMemory = getUsedMemorySlots();
    summary.textContent = `${usedMemory} / ${maxMemory}`;
    fill.style.width = (maxMemory > 0 ? Math.min(100, usedMemory / maxMemory * 100) : 0) + '%';

    skillEquipPanel.modal.querySelectorAll('[data-dialog-tab]').forEach(b => {
        b.setAttribute('aria-pressed', String(b.dataset.dialogTab === currentSkillEquipTab));
    });

    const isEquippedTab = currentSkillEquipTab === 'equipped';
    const equippedIds = Object.keys(equippedSkills || {}).filter(id => getEquippedSkillLevel(id) > 0);
    const learnedIds = Object.keys(learnedSkills || {}).filter(id => getLearnedSkillLevel(id) > 0);
    // 已装备选项卡 = 已装备技能；已学习选项卡 = 已学但未装备的技能。
    const ids = isEquippedTab ? equippedIds : learnedIds.filter(id => !equippedSkills?.[id]);
    // 按 skillList 配置顺序排列
    const ordered = Object.keys(skillList || {}).filter(id => ids.includes(id));

    if (selectedEquipSkill && !ordered.includes(selectedEquipSkill)) selectedEquipSkill = null;

    list.replaceChildren();
    if (!ordered.length) {
        list.append(node('p', isEquippedTab ? 'Hiện chưa trang bị võ công nào.' : 'Hiện chưa có võ công đã lĩnh ngộ để trang bị.', 'dialog-empty'));
    } else {
        ordered.forEach(id => {
            const skill = skillList[id];
            const level = isEquippedTab ? getEquippedSkillLevel(id) : getLearnedSkillLevel(id);
            const btn = node('button', undefined, 'dialog-item');
            btn.type = 'button';
            btn.dataset.skillItem = id;
            btn.setAttribute('aria-pressed', String(id === selectedEquipSkill));
            btn.append(node('span', skill.name, 'dialog-item-name'), node('span', 'Lv' + level, 'dialog-item-badge'));
            list.append(btn);
        });
    }

    detail.replaceChildren(); actions.replaceChildren();
    if (!selectedEquipSkill) {
        detail.append(node('h3', isEquippedTab ? 'Đã Trang Bị' : 'Đã Lĩnh Ngộ'), node('p', 'Chọn một môn võ công để xem chi tiết.'));
        return;
    }

    const skill = skillList[selectedEquipSkill];
    const level = isEquippedTab ? getEquippedSkillLevel(selectedEquipSkill) : getLearnedSkillLevel(selectedEquipSkill);
    detail.append(node('h3', skill.name));
    const catLabel = typeof getSkillCategoryLabelVI === 'function' ? getSkillCategoryLabelVI(skill.category) : skill.category;
    const meta = node('div', undefined, 'dialog-meta');
    meta.append(
        node('p', `Cấp hiện tại: Lv${level}`),
        node('p', `Điểm Ký Ức: ${getSkillMemorySlots(selectedEquipSkill)} điểm`),
        node('p', `Loại hình: ${catLabel}`)
    );
    detail.append(meta, node('p', getSkillSummaryText(selectedEquipSkill, level)));

    const btn = node('button');
    btn.type = 'button';
    if (isEquippedTab) {
        btn.textContent = 'Gỡ Bỏ';
        btn.dataset.skillAction = 'unequip';
    } else {
        btn.textContent = 'Trang Bị';
        btn.dataset.skillAction = 'equip';
    }
    actions.append(btn);
}

function showSkillEquipment() {
    closeAllSpecialModals();
    selectedEquipSkill = null;
    renderSkillEquipment();
    skillEquipPanel.api.open(document.activeElement);
    toggleDropdown('attribute-dropdown');
}

function closeSkillEquipmentModal() {
    skillEquipPanel.api && skillEquipPanel.api.close();
}

async function persistSkillState() {
    if (typeof saveGameData === 'function') {
        await saveGameData();
    } else if (typeof syncGameDataFromVariables === 'function') {
        syncGameDataFromVariables();
    }
}

async function equipSkill(skillId) {
    const skill = skillList?.[skillId];
    const learnedLevel = getLearnedSkillLevel(skillId);
    const targetLevel = learnedLevel;
    const levelData = getSkillLevelData(skillId, targetLevel);
    if (!skill || !levelData || targetLevel < 1) {
        showModal('Chưa lĩnh ngộ môn võ công này, không thể trang bị.');
        return;
    }

    const currentLevel = getEquippedSkillLevel(skillId);
    const currentCost = currentLevel ? getSkillMemorySlots(skillId) : 0;
    const nextCost = getSkillMemorySlots(skillId);
    const projectedUsed = getUsedMemorySlots() - currentCost + nextCost;

    if (projectedUsed > getMaxMemorySlots()) {
        showModal('Điểm Ký Ức không đủ, không thể trang bị môn võ công này.');
        return;
    }

    equippedSkills[skillId] = targetLevel;
    await persistSkillState();
    selectedEquipSkill = skillId;
    renderSkillEquipment();
    if (skillLibraryPanel.api && skillLibraryPanel.api.isOpen()) renderSkillLibrary();
}

async function unequipSkill(skillId) {
    if (!equippedSkills || !equippedSkills[skillId]) return;
    delete equippedSkills[skillId];
    await persistSkillState();
    selectedEquipSkill = skillId;
    renderSkillEquipment();
    if (skillLibraryPanel.api && skillLibraryPanel.api.isOpen()) renderSkillLibrary();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSkillUi);
} else {
    initSkillUi();
}
