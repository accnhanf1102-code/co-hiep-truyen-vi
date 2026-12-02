/**
 * game-events.js - 事件处理函数
 * 
 * 文件概述：
 * 处理游戏中的各种事件，包括随机事件、战斗事件、LLM响应解析等。
 * 管理事件的显示、选择和结果处理，以及iframe游戏的消息通信。
 * 
 * 主要功能：
 * 1. 随机事件系统（选项事件的显示和处理）
 * 2. 战斗事件系统（战斗准备和结果处理）
 * 3. LLM响应解析（处理AI返回的游戏数据）
 * 4. iframe消息监听（处理21点/战斗/农场/炼丹/世界地图结果）
 * 5. 特殊事件触发（与special-event.js联动）
 * 
 * 对外暴露的主要函数：
 * - displayRandomEvent(event): 显示随机事件界面
 * - hideRandomEvent(): 隐藏随机事件界面
 * - displayBattleEvent(event): 显示战斗事件界面
 * - hideBattleEvent(): 隐藏战斗事件界面
 * - parseLLMResponse(response, mainTextContent): 解析LLM返回的JSON响应
 * - setupMessageListeners(): 设置iframe消息监听器（21点/战斗/农场/炼丹/世界地图）
 * - applyBattleReward(reward): 应用战斗胜利奖励
 * 
 * 内部函数：
 * - handleEventOption(optionIndex, option): 处理事件选项选择（支持特殊剧情触发）
 * - applyEventReward(reward): 应用事件奖励（天赋/数值属性）
 * 
 * 依赖关系：
 * - 依赖 game-state.js 中的状态变量和更新
 * - 依赖 game-config.js 中的NPC配置
 * - 依赖 game-utils.js 中的数值检查函数
 * - 依赖 game-ui.js 中的显示更新函数
 * - 依赖 game-helpers.js 中的消息处理和游戏显示函数
 * - 依赖 special-event.js 中的特殊事件检查和触发函数
 * 
 * 特殊说明：
 * - parseLLMResponse 是与AI系统对接的核心函数；在SLG模式下联动 updateStoryText 渲染页与图层
 * - 支持处理NPC好感度变化（含魅力判定和难度调整）
 * - 支持处理NPC位置变动
 * - 支持两种类型的随机事件：选项事件和战斗事件
 * - handleEventOption 支持"特殊剧情:"前缀选项，自动触发特殊事件
 */

function _formatRewardDisplayVI(reward) {
    if (!reward) return '';
    const m = String(reward).match(/(.+?)\s*([+-])\s*(\d+)/);
    if (!m) return reward;
    const rawAttr = m[1].trim();
    const statKey = (typeof resolveStatKey === 'function') ? resolveStatKey(rawAttr) : rawAttr;
    const label = (typeof getStatLabelVI === 'function') ? getStatLabelVI(statKey) : rawAttr;
    return `${label}${m[2]}${m[3]}`;
}

function _resolveNpcIdFlexible(rawName) {
    if (!rawName) return null;
    const trimmed = String(rawName).trim();
    if (typeof npcNameToId !== 'undefined' && npcNameToId) {
        if (npcNameToId[trimmed]) return npcNameToId[trimmed];
        const lower = trimmed.toLowerCase();
        for (const [k, id] of Object.entries(npcNameToId)) {
            if (k.toLowerCase() === lower) return id;
        }
    }
    if (typeof npcs !== 'undefined' && npcs && npcs[trimmed]) return trimmed;
    return null;
}

// Hiển thị sự kiện ngẫu nhiên
function displayRandomEvent(event) {
    const container = document.getElementById('random-event-container');
    const options = document.getElementById('event-options');
    
    // Không hiển thị mô tả ở khung sự kiện nữa, mô tả đã được nối làm trang cuối của chính văn
    options.innerHTML = '';
    
    const optionKeys = ['选项一', '选项二', '选项三'];
    optionKeys.forEach((key, index) => {
        if (event[key]) {
            const option = event[key];
            const btn = document.createElement('button');
            btn.className = 'event-option-btn';
            btn.innerHTML = `
                <div class="option-desc">${option.描述}</div>
                <div class="option-reward">Phần thưởng: ${_formatRewardDisplayVI(option.奖励)}</div>
                <div class="option-success-rate">Tỷ lệ thành công: ${option.成功率}</div>
            `;
            btn.onclick = () => handleEventOption(index + 1, option);
            options.appendChild(btn);
        }
    });
    
    // Không hiển thị ngay, do updateStoryDisplay thống nhất điều khiển (lật đến trang cuối mới hiện)
}

function hideRandomEvent() {
    const container = document.getElementById('random-event-container');
    container.classList.remove('show');
    currentRandomEvent = null;
    randomEvent = 0;
}

// Xử lý lựa chọn sự kiện
async function handleEventOption(optionIndex, option) {
    if (typeof pipeline !== 'undefined' && pipeline.isBusy && pipeline.isBusy()) return;
    if (!currentRandomEvent) return;
    
    const successRate = parseInt(option.成功率, 10) / 100;
    const isSuccess = Math.random() < successRate;
    
    if (isSuccess && option.奖励) {
        applyEventReward(option.奖励);
    }
    
    const _actorName1 = (typeof isInRenderEnvironment === 'function' && isInRenderEnvironment()) ? '{{user}}' : (gameData.playerName || 'Nhân vật chính');
    const _evYear = Math.floor((currentWeek - 1) / 48) + 1;
    const _evRemaining = (currentWeek - 1) % 48;
    const _evMonth = Math.floor(_evRemaining / 4) + 1;
    const _evWeek = _evRemaining % 4 + 1;
    const _evLocDisplay = (typeof getSectLocationDisplayName === 'function')
        ? getSectLocationDisplayName(mapLocation || '天山派')
        : (mapLocation || 'Thiên Sơn Phái');
    const resultMessage =
        `Thời gian: Năm thứ ${_evYear} Tháng ${_evMonth} Tuần ${_evWeek}<br>` +
        `Mùa: ${seasonNameMap[seasonStatus] || 'Mùa Đông'}<br>` +
        `Địa điểm: ${_evLocDisplay}<br>` +
        `Mô tả sự kiện: ${currentRandomEvent.事件描述}<br>` +
        `Lựa chọn hành động của ${_actorName1}: ${option.描述}<br>` +
        `Kết quả: ${isSuccess ? 'Thành công' : 'Thất bại'}`;
    
    hideRandomEvent();
    
    // Kiểm tra xem có phải lựa chọn "Cốt truyện đặc biệt:" / "特殊剧情:" không
    const isSpecialOption = option.描述 && (
        option.描述.startsWith('特殊剧情:') ||
        option.描述.startsWith('特殊剧情：') ||
        option.描述.startsWith('Cốt truyện đặc biệt:') ||
        option.描述.startsWith('Cốt truyện đặc biệt：')
    );
    if (isSpecialOption) {
        // Kiểm tra xem có sự kiện đặc biệt thỏa mãn điều kiện không
        const specialEvent = typeof checkSpecialEvents === 'function' ? checkSpecialEvents() : null;
        
        if (specialEvent) {
            console.log(`[handleEventOption] Kích hoạt sự kiện đặc biệt: ${specialEvent.name}`);
            
            // Tạo thông điệp người chơi
            const actionDesc = option.描述.replace(/^(特殊剧情|Cốt truyện đặc biệt)[：:]\s*/, '');
            const injectMessage = `Lựa chọn hành động của {{user}}: ${actionDesc}`;
            
            // Môi trường SR: inject dữ liệu người chơi trước
            if (typeof isInRenderEnvironment === 'function' && isInRenderEnvironment()) {
                const renderFunc = typeof getRenderFunction === 'function' ? getRenderFunction() : null;
                if (renderFunc) {
                    await renderFunc(`/inject id=10 position=chat depth=0 scan=true role=user ${injectMessage}`);
                }
            }
            
            // Kích hoạt sự kiện đặc biệt
            const result = await triggerSpecialEvent(specialEvent);
            
            // Frontend độc lập: giao cho pipeline xử lý kết xuất văn bản
            if (result && result.standalone && typeof pipeline !== 'undefined' && pipeline.handleSpecialEvent) {
                await pipeline.handleSpecialEvent(result.event, injectMessage);
                return;
            }
            
            // Nhánh SR đã xử lý xong bên trong triggerSpecialEvent
            return;
        }
    }
    
    await handleMessageOutput(resultMessage);
}

// Áp dụng phần thưởng sự kiện
function applyEventReward(reward) {
    const rewardMatch = String(reward || '').match(/(.+?)\s*([+-])\s*(\d+)/);
    if (rewardMatch) {
        const rawAttribute = rewardMatch[1].trim();
        const attribute = (typeof resolveStatKey === 'function') ? resolveStatKey(rawAttribute) : rawAttribute;
        const operation = rewardMatch[2];
        const value = parseInt(rewardMatch[3], 10);
        
        if (playerTalents.hasOwnProperty(attribute)) {
            if (operation === '+') {
                playerTalents[attribute] = Math.min(100, playerTalents[attribute] + value);
            } else {
                playerTalents[attribute] = Math.max(0, playerTalents[attribute] - value);
            }
            checkAllValueRanges();
            updateStatsDisplay();
        }
        else if (playerStats.hasOwnProperty(attribute)) {
            if (operation === '+') {
                playerStats[attribute] = playerStats[attribute] + value;
            } else {
                playerStats[attribute] = Math.max(0, playerStats[attribute] - value);
            }
            checkAllValueRanges();
            updateStatsDisplay();
        }
    }
}

// Hiển thị sự kiện chiến đấu
function displayBattleEvent(event) {
    const container = document.getElementById('battle-event-container');
    const description = document.getElementById('battle-event-description');
    const enemyName = document.getElementById('enemy-name-display');
    const enemyAttack = document.getElementById('enemy-attack-display');
    const enemyHealth = document.getElementById('enemy-health-display');
    const rewardText = document.getElementById('battle-reward-text');
    
    currentBattleEvent = event;
    
    // Không hiển thị mô tả ở khung sự kiện, trang cuối chính văn đã hiển thị
    if (description) description.textContent = '';
    
    const _tierLabelVI = (val) => {
        const map = { '极低': 'Cực Thấp', '低': 'Thấp', '中': 'Trung Bình', '高': 'Cao', '极高': 'Cực Cao' };
        return map[val] || val || 'Trung Bình';
    };
    if (event.敌方信息) {
        enemyName.textContent = event.敌方信息.名称 || 'Kẻ Địch Chưa Rõ';
        enemyAttack.textContent = _tierLabelVI(event.敌方信息.属性?.攻击力);
        enemyHealth.textContent = _tierLabelVI(event.敌方信息.属性?.生命力);
        
        if (event.敌方信息.战斗报酬) {
            const reward = event.敌方信息.战斗报酬;
            const statKey = (typeof resolveStatKey === 'function') ? resolveStatKey(reward.类型) : reward.类型;
            const rewardStatLabel = (typeof getStatLabelVI === 'function') ? getStatLabelVI(statKey) : reward.类型;
            rewardText.textContent = `Phần thưởng chiến thắng: ${rewardStatLabel}+${reward.数值}`;
            currentBattleReward = reward;
        }
    }
    
    // Không hiển thị ngay, do updateStoryDisplay thống nhất điều khiển (lật đến trang cuối mới hiện)
}

function hideBattleEvent() {
    const container = document.getElementById('battle-event-container');
    container.classList.remove('show');
    currentBattleEvent = null;
    battleEvent = 0;
}

// Áp dụng phần thưởng chiến đấu
function applyBattleReward(reward) {
    if (!reward) return;
    const rewardType = (typeof resolveStatKey === 'function') ? resolveStatKey(reward.类型) : reward.类型;
    
    switch (rewardType) {
        case '金钱':
            playerStats.金钱 += reward.数值;
            break;
        case '声望':
            playerStats.声望 += reward.数值;
            break;
        case '武学':
            playerStats.武学 += reward.数值;
            break;
        case '学识':
            playerStats.学识 += reward.数值;
            break;
    }
    checkAllValueRanges();
    updateStatsDisplay();
}

function getTierValue(tierLabel) {
    const tierMap = {
        '极低': 0, 'Cực Thấp': 0, 'cực thấp': 0,
        '低': 1, 'Thấp': 1, 'thấp': 1,
        '中': 2, 'Trung Bình': 2, 'trung bình': 2,
        '高': 3, 'Cao': 3, 'cao': 3,
        '极高': 4, 'Cực Cao': 4, 'cực cao': 4
    };

    if (typeof tierLabel === 'number' && Number.isFinite(tierLabel)) {
        return tierLabel;
    }

    if (typeof tierLabel === 'string' && tierMap.hasOwnProperty(tierLabel)) {
        return tierMap[tierLabel];
    }

    return null;
}

function resolveEnemyBattlePower(enemyInfo) {
    const wuxueRaw = enemyInfo?.属性?.武学;
    const wuxueValue = Number(wuxueRaw);

    if (Number.isFinite(wuxueValue) && wuxueValue >= 0 && wuxueValue <= 9) {
        if (wuxueValue === 0) {
            console.log('[战斗-掉落] 武学为0，按1处理');
            return 1;
        }
        return wuxueValue;
    }

    if (wuxueRaw !== undefined && wuxueRaw !== null) {
        console.log('[战斗-掉落] 武学无效，改用生命/攻击档位:', wuxueRaw);
    }

    const healthTier = getTierValue(enemyInfo?.属性?.生命力);
    const attackTier = getTierValue(enemyInfo?.属性?.攻击力);

    const healthValue = Number.isFinite(healthTier) ? healthTier : 0;
    const attackValue = Number.isFinite(attackTier) ? attackTier : 0;
    const total = healthValue + attackValue;

    if (!Number.isFinite(healthTier) && !Number.isFinite(attackTier)) {
        console.log('[战斗-掉落] 生命/攻击档位无效，按0处理');
    }

    return total;
}

function rollRarityByPower(powerValue) {
    if (!Number.isFinite(powerValue) || powerValue <= 0) {
        return 1;
    }

    const maxRarity = Math.max(1, Math.floor(powerValue));
    const minRarity = Math.max(1, maxRarity - 3);
    let totalWeight = 0;
    const weights = [];

    for (let rarity = minRarity; rarity <= maxRarity; rarity++) {
        const weight = Math.max(1, 10 - rarity);
        weights.push({ rarity, weight });
        totalWeight += weight;
    }

    const roll = Math.random() * totalWeight;
    let cumulative = 0;
    for (const entry of weights) {
        cumulative += entry.weight;
        if (roll <= cumulative) {
            console.log('[战斗-掉落] 稀有度roll:', {
                powerValue,
                minRarity,
                maxRarity,
                totalWeight,
                roll,
                picked: entry.rarity
            });
            return entry.rarity;
        }
    }

    return maxRarity;
}

function generateBattleEventDrop(enemyInfo) {
    if (!enemyInfo || typeof item_list !== 'object') {
        console.log('[战斗-掉落] 掉落条件不足，跳过');
        return null;
    }

    const powerValue = resolveEnemyBattlePower(enemyInfo);
    const targetRarity = rollRarityByPower(powerValue);

    const candidates = Object.entries(item_list).filter(([name, item]) => {
        return item && Number(item.稀有度) === targetRarity;
    });

    if (candidates.length === 0) {
        console.log('[战斗-掉落] 未找到对应稀有度道具:', targetRarity);
        return null;
    }

    const pickIndex = Math.floor(Math.random() * candidates.length);
    const [itemName] = candidates[pickIndex];

    inventory[itemName] = (inventory[itemName] || 0) + 1;
    console.log('[战斗-掉落] 掉落道具:', {
        itemName,
        targetRarity,
        powerValue,
        candidates: candidates.length
    });

    return { itemName, targetRarity };
}

// ==== GAL_TIME_BEGIN ====
// GAL 时间源：末帧有效时间 → 逆序前序帧 → SIDE_NOTE.时间（兑底）→ null（保持原值）
// 只在 commit 阶段由 parseLLMResponse 调用；流式 renderMainText 不碰时间。
function resolveTurnTime(frames, sideNote) {
    const fromFrames = (typeof GalParser !== 'undefined' && GalParser && Array.isArray(frames)) ? GalParser.lastTime(frames) : null;
    if (fromFrames) return { time: fromFrames, source: 'frame' };
    const raw = sideNote && sideNote.时间;
    if (raw) {
        const m = String(raw).match(/(\d{1,2}):(\d{2})/);
        if (m) return { time: m[0], source: 'sideNote' };
        return { time: null, source: 'invalid', raw: String(raw) };
    }
    return { time: null, source: 'none' };
}
// 将解析出的时间写入 currentGameTime / dayNightStatus / 3D 精确光照，并刷新场景背景。
// 跨回合回退合法（LLM 可能重述），仅 warn 不拦截。
function applyTurnTime(resolved) {
    if (!resolved || !resolved.time) {
        if (resolved && resolved.source === 'invalid') console.warn(`无法解析时间格式：${resolved.raw}`);
        return false;
    }
    const timeMatch = String(resolved.time).match(/(\d{1,2}):(\d{2})/);
    if (!timeMatch) return false;
    const hour = parseInt(timeMatch[1]);
    const minute = parseInt(timeMatch[2]);
    const toMinutes = (s) => { const m = /(\d{1,2}):(\d{2})/.exec(String(s || '')); return m ? (+m[1]) * 60 + (+m[2]) : null; };
    const prev = (typeof currentGameTime !== 'undefined') ? toMinutes(currentGameTime) : null;
    if (prev !== null && hour * 60 + minute < prev) console.warn(`[GalTime] 时间回退：${currentGameTime} → ${resolved.time}（来源 ${resolved.source}）`);
    console.log(`当前时间：${resolved.time}（来源 ${resolved.source}）`);
    currentGameTime = resolved.time;
    if (typeof window !== 'undefined' && window.GameSceneBridge) GameSceneBridge.captureTime(timeMatch[0]);
    dayNightStatus = (hour >= 6 && hour < 18) ? 'daytime' : 'night';
    console.log(`昼夜状态更新为：${dayNightStatus}`);
    if (typeof updateSceneBackgrounds === 'function') updateSceneBackgrounds();
    return true;
}
// ==== GAL_TIME_END ====

// 解析LLM响应（response 为 SIDE_NOTE 对象，可为 null；时间优先取 MAIN_TEXT 末帧）
function parseLLMResponse(response, mainTextContent) {
    randomEvent = 0;
    battleEvent = 0;
    const galFrames = (mainTextContent && typeof parseSlgMainText === 'function') ? parseSlgMainText(mainTextContent) : [];
    applyTurnTime(resolveTurnTime(galFrames, response));

    // 解析用户位置变动
    if (GameMode === 0 && response && response.用户 && response.用户.位置变动 &&
        response.用户.位置变动 !== 'none' && response.用户.位置变动 !== '无' && response.用户.位置变动 !== 'Không') {
        const userNewLocation = response.用户.位置变动;
        console.log(`用户位置变动：${userNewLocation}`);
        
        // 查找对应的地点ID（同时支持越南语和中文原名）
        const userLocationId = (typeof resolveSectLocationId === 'function')
            ? resolveSectLocationId(userNewLocation)
            : (() => {
                for (const [locId, locName] of Object.entries(locationNames)) {
                    if (locName === userNewLocation.trim()) return locId;
                }
                return null;
            })();
        
        if (userLocationId && userLocationId !== 'none') {
            // 更新用户位置
            userLocation = userLocationId;
            userLocation_old = userLocation;
            // gameData.userLocation = userLocationId;
            
            console.log(`用户移动到：${userNewLocation} (${userLocationId})`);
            
            // 切换到新场景（如果不在特殊界面）
            const activeScene = document.querySelector('.scene.active');
            if (activeScene && 
                activeScene.id !== 'player-stats-scene' && 
                activeScene.id !== 'relationships-scene' ) {
                
                // 如果用户位置改变，切换场景
                const currentSceneId = activeScene.id.replace('-scene', '');
                if (currentSceneId !== userLocationId) {
                    switchScene(userLocationId);
                    // 在新场景显示NPC
                    displayNpcs(userLocationId);
                }
            }
        } else {
            console.warn(`未找到位置 "${userNewLocation}" 的ID映射`);
        }
    }

    // ====== SLG模式：把 MAIN_TEXT 交给 UI 侧的解析（支持流式增量）======
    if (GameMode === 1 && mainTextContent) {
        currentStoryText = mainTextContent;
        updateStoryText(mainTextContent);   // 内部会调用 parseSlgMainText 并即时渲染3层图
        // 下面保留：处理 response 中的NPC好感等数值变动（如有）
        if (response && response.当前NPC && typeof response.当前NPC === 'object') {
            for (const npcName in response.当前NPC) {
                const npcData = response.当前NPC[npcName];
                let npcId = _resolveNpcIdFlexible(npcName);
                if (!npcId) {
                    console.warn(`未找到NPC "${npcName}" 的ID映射`);
                    continue;
                }
                // 好感变化（保持你原有的难度调整和魅力判定逻辑）
                if (npcData.好感变化 && npcFavorability.hasOwnProperty(npcId)) {
                    let changeValue = 0;
                    const currentDifficulty = difficulty || 'normal';
                    const rawFavor = String(npcData.好感变化).trim();
                    const favorChange = (typeof FAVOR_CHANGE_MAP !== 'undefined' && FAVOR_CHANGE_MAP[rawFavor])
                        ? FAVOR_CHANGE_MAP[rawFavor]
                        : rawFavor;
                    switch (favorChange) {
                        case '大幅下降': changeValue = (currentDifficulty === 'hard') ? -4 : -2; break;
                        case '下降': changeValue = (currentDifficulty === 'hard') ? -2 : -1; break;
                        case '不变': changeValue = 0; break;
                        case '上升': changeValue = (currentDifficulty === 'easy') ? 2 : 1; break;
                        case '大幅上升': changeValue = (currentDifficulty === 'easy') ? 4 : 2; break;
                    }
                    let finalChangeValue = changeValue;
                    let charmMessageShown = false;
                    if (changeValue > 0) {
                        const totalTalents = getTotalTalents();
                        const charmChance = totalTalents.魅力 / 2;
                        if (Math.random() * 100 < charmChance) {
                            finalChangeValue = changeValue * 2;
                            charmMessageShown = true;
                        }
                        // 应用周好感度上限限制
                        finalChangeValue = clampFavorabilityGain(npcId, finalChangeValue);
                    }
                    npcFavorability[npcId] = npcFavorability[npcId] + finalChangeValue;
                    checkAllValueRanges();
                    if (charmMessageShown && finalChangeValue > 0) {
                        const displayNpcName = (typeof getNpcDisplayName === 'function') ? getNpcDisplayName(npcId) : npcName;
                        setTimeout(() => {
                            showModal(`Phán định thuộc tính Mị Lực đối với ${displayNpcName} thành công, độ hảo cảm thay đổi nhân đôi!`);
                        }, 100);
                    }
                }
            }
        }
    } else {
        // 原有的解析逻辑（普通模式）
        slgModeData = [];  // 清空SLG模式数据
        
        if (mainTextContent) {
            currentStoryText = mainTextContent;
            updateStoryText(currentStoryText);
        }
        
        // 处理当前NPC
        if (response && response.当前NPC && typeof response.当前NPC === 'object') {
            for (const npcName in response.当前NPC) {
                const npcData = response.当前NPC[npcName];
                
                let npcId = _resolveNpcIdFlexible(npcName);
                
                if (!npcId) {
                    console.warn(`未找到NPC "${npcName}" 的ID映射`);
                    continue;
                }
                
                if (npcData.好感变化 && npcFavorability.hasOwnProperty(npcId)) {
                    let changeValue = 0;
    
                    // 根据难度调整好感度变化值
                    const currentDifficulty = difficulty || 'normal';
                    const rawFavor = String(npcData.好感变化).trim();
                    const favorChange = (typeof FAVOR_CHANGE_MAP !== 'undefined' && FAVOR_CHANGE_MAP[rawFavor])
                        ? FAVOR_CHANGE_MAP[rawFavor]
                        : rawFavor;
                    
                    switch (favorChange) {
                        case '大幅下降':
                            if (currentDifficulty === 'easy') {
                                changeValue = -2;
                            } else if (currentDifficulty === 'normal') {
                                changeValue = -2;
                            } else if (currentDifficulty === 'hard') {
                                changeValue = -4;
                            }
                            break;
                            
                        case '下降':
                            if (currentDifficulty === 'easy') {
                                changeValue = -1;
                            } else if (currentDifficulty === 'normal') {
                                changeValue = -1;
                            } else if (currentDifficulty === 'hard') {
                                changeValue = -2;
                            }
                            break;
                            
                        case '不变':
                            changeValue = 0;
                            break;
                            
                        case '上升':
                            if (currentDifficulty === 'easy') {
                                changeValue = 2;
                            } else if (currentDifficulty === 'normal') {
                                changeValue = 1;
                            } else if (currentDifficulty === 'hard') {
                                changeValue = 1;
                            }
                            break;
                            
                        case '大幅上升':
                            if (currentDifficulty === 'easy') {
                                changeValue = 4;
                            } else if (currentDifficulty === 'normal') {
                                changeValue = 2;
                            } else if (currentDifficulty === 'hard') {
                                changeValue = 2;
                            }
                            break;
                    }
                    
                    let finalChangeValue = changeValue;
                    let charmMessageShown = false;
                    if (changeValue > 0) {
                        const totalTalents = getTotalTalents();
                        const charmChance = totalTalents.魅力 / 2;
                        if (Math.random() * 100 < charmChance) {
                            finalChangeValue = changeValue * 2;
                            charmMessageShown = true;
                        }
                        // 应用周好感度上限限制
                        finalChangeValue = clampFavorabilityGain(npcId, finalChangeValue);
                    }
                    
                    npcFavorability[npcId] = npcFavorability[npcId] + finalChangeValue;
                    checkAllValueRanges();
                    
                    if (charmMessageShown && finalChangeValue > 0) {
                        const displayNpcName = (typeof getNpcDisplayName === 'function') ? getNpcDisplayName(npcId) : npcName;
                        setTimeout(() => {
                            showModal(`Phán định thuộc tính Mị Lực đối với ${displayNpcName} thành công, độ hảo cảm thay đổi nhân đôi!`);
                        }, 100);
                    }
                }
                
                if (npcData.位置变动) {
                    // 支持多种格式："演武场|议事厅|后山" 或 "伙房" 或 越南语地点名
                    const locations = npcData.位置变动.split('|').map(loc => loc.trim());
                    const toLocation = locations[locations.length - 1]; // 取最后一个位置
                    
                    const toLocationId = (typeof resolveSectLocationId === 'function')
                        ? resolveSectLocationId(toLocation)
                        : (() => {
                            for (const [locId, locName] of Object.entries(locationNames)) {
                                if (locName === toLocation.trim()) return locId;
                            }
                            return null;
                        })();
                    
                    if (toLocationId && toLocationId !== 'none') {
                        currentNpcLocations[npcId] = toLocationId;
                        
                        switch(npcId) {
                            case 'A': npcLocationA = toLocationId; break;
                            case 'B': npcLocationB = toLocationId; break;
                            case 'C': npcLocationC = toLocationId; break;
                            case 'D': npcLocationD = toLocationId; break;
                            case 'E': npcLocationE = toLocationId; break;
                            case 'F': npcLocationF = toLocationId; break;
                            case 'G': npcLocationG = toLocationId; break;
                            case 'H': npcLocationH = toLocationId; break;
                            case 'I': npcLocationI = toLocationId; break;
                            case 'J': npcLocationJ = toLocationId; break;
                            case 'K': npcLocationK = toLocationId; break;
                            case 'L': npcLocationL = toLocationId; break;
                            // case 'Z': npcLocationZ = toLocationId; break;  // 占位角色Z - 已注释
                            case 'M': npcLocationM = toLocationId; break;
                            case 'N': npcLocationN = toLocationId; break;
                            case 'O': npcLocationO = toLocationId; break;
                        }
                        
                        console.log(`${npcName} 移动到 ${toLocation}`);
                    } else {
                        console.warn(`未找到位置 "${toLocation}" 的ID映射`);
                    }
                }
            }
        }
    }

    // 处理随机事件
    if (response.随机事件) {
        currentRandomEvent = response.随机事件;

        // 悬赏战斗：保留 SIDENOTE 中 LLM 生成的长版剧情描述，
        // 只以 activeBounty 为准覆盖敌方数据和报酬（保证数值与议事厅一致）
        const _isBattleEvt = currentRandomEvent.事件类型 === '战斗事件' || currentRandomEvent.事件类型 === 'Sự kiện chiến đấu';
        if (currentBattleType === 'bounty' && _isBattleEvt && typeof activeBounty !== 'undefined' && activeBounty) {
            currentRandomEvent.敌方信息 = {
                名称: activeBounty.enemyName,
                类别: '悬赏目标',
                属性: { 攻击力: '中', 生命力: '中', 武学: activeBounty.level },
                战斗报酬: { 类型: '金钱', 数值: activeBounty.goldReward }
            };
            // 如果 LLM 没有给事件描述或描述为空，兜底为精简版
            if (!currentRandomEvent.事件描述 || currentRandomEvent.事件描述.trim() === '') {
                currentRandomEvent.事件描述 = `Treo thưởng truy nã: ${activeBounty.enemyName}`;
            }
        }
        
        // 有随机事件时禁用输入
        inputEnable = 0;
        if (typeof updateFreeActionInputState === 'function') {
            updateFreeActionInputState();
        }
        
        if (_isBattleEvt) {
            displayBattleEvent(currentRandomEvent);
            hideRandomEvent();
        } else {
            displayRandomEvent(currentRandomEvent);
            hideBattleEvent();
        }

        // 确保事件描述作为最后一页追加到正文后
        try {
            if (typeof updateStoryText === 'function' && typeof currentStoryText === 'string') {
                updateStoryText(currentStoryText);
            }
        } catch (e) {}
    } else {
        // 无随机事件时启用输入
        inputEnable = 1;
        if (typeof updateFreeActionInputState === 'function') {
            updateFreeActionInputState();
        }
        
        hideRandomEvent();
        hideBattleEvent();

        // 兜底：悬赏战斗模式下 LLM 未按格式规范输出战斗事件 JSON，主动从 activeBounty 构造，避免流程卡死
        if (currentBattleType === 'bounty' && typeof activeBounty !== 'undefined' && activeBounty) {
            console.warn('[bounty] LLM 未输出战斗事件，已从 activeBounty 兜底构造');
            currentRandomEvent = {
                事件描述: `Treo thưởng truy nã: ${activeBounty.enemyName}`,
                事件类型: '战斗事件',
                敌方信息: {
                    名称: activeBounty.enemyName,
                    类别: '悬赏目标',
                    属性: { 攻击力: '中', 生命力: '中', 武学: activeBounty.level },
                    战斗报酬: { 类型: '金钱', 数值: activeBounty.goldReward }
                }
            };
            inputEnable = 0;
            if (typeof updateFreeActionInputState === 'function') {
                updateFreeActionInputState();
            }
            displayBattleEvent(currentRandomEvent);
        }
    }
    console.log(`NPC好感度 ${npcFavorability}`);
    // 更新关系显示（如果在关系界面）
    const activeScene = document.querySelector('.scene.active');
    if (activeScene && activeScene.id === 'relationships-scene') {
        updateRelationshipsDisplay();
    }
    console.log(`currentNpcLocations ${currentNpcLocations}`);
    console.log(`npcLocationA ${npcLocationA}`);
    console.log(`npcLocationB ${npcLocationB}`);
    console.log(`npcLocationC ${npcLocationC}`);
    console.log(`npcLocationD ${npcLocationD}`);
    console.log(`npcLocationE ${npcLocationE}`);
    console.log(`npcLocationF ${npcLocationF}`);
    console.log(`npcLocationG ${npcLocationG}`);
    console.log(`npcLocationH ${npcLocationH}`);
    console.log(`npcLocationI ${npcLocationI}`);
    console.log(`npcLocationJ ${npcLocationJ}`);
    console.log(`npcLocationK ${npcLocationK}`);
    console.log(`npcLocationL ${npcLocationL}`);
    // console.log(`npcLocationZ ${npcLocationZ}`);  // 占位角色Z - 已注释
    console.log(`npcLocationM ${npcLocationM}`);
    console.log(`npcLocationN ${npcLocationN}`);
    console.log(`npcLocationO ${npcLocationO}`);
    // 更新当前场景的NPC显示
    if (activeScene && activeScene.id !== 'map-scene' && 
        activeScene.id !== 'player-stats-scene' && 
        activeScene.id !== 'relationships-scene') {
        const locationName = activeScene.id.replace('-scene', '');
        displayNpcs(locationName);
    }
    
    // 同步更新地图地点标签人数显示
    try {
        if (typeof updateLocationHeadcountLabels === 'function') {
            updateLocationHeadcountLabels();
        }
    } catch (e) {}
    
    checkAllValueRanges();
    updateAllDisplays();

    // === BGM 更新（仅独立前端有效，SR 链路因 bgmManager 未定义而自动跳过）===
    if (typeof bgmManager !== 'undefined' && typeof bgmManager.updateByTone === 'function') {
        var _toneData = (response && response['剧情基调']) ? response['剧情基调'] : null;
        var _mapLoc = (typeof mapLocation !== 'undefined') ? mapLocation : (gameData ? gameData.mapLocation : '天山派');
        bgmManager.updateByTone(_toneData, _mapLoc);
    }
}

// 监听iframe消息
function setupMessageListeners() {
    window.addEventListener('message', async function(event) {
        if (event.data.type === 'blackjack-exit') {
            playerStats.金钱 = event.data.money;
            checkAllValueRanges();
            updateStatsDisplay();
            
            document.getElementById('blackjack-modal').style.display = 'none';
            document.getElementById('blackjack-iframe').src = '';
            
            let message = `Canh bạc kết thúc<br>Ngân Lượng hiện tại: ${playerStats.金钱}`;
            
            if (window.pendingMindMessage) {
                message = '【Phán định thuộc tính Tâm Tính thành công, hành động lần này không tiêu hao Điểm Hành Động】<br><br>' + message;
                window.pendingMindMessage = false;
            }
            
            showModal(message);
        }
        else if (event.data.type === 'battle-exit') {
            // Kết thúc chiến đấu: khôi phục BGM trước trận
            if (typeof bgmManager !== 'undefined' && typeof bgmManager.onBattleEnd === 'function') {
                bgmManager.onBattleEnd();
            }
            document.getElementById('battle-modal').style.display = 'none';
            document.getElementById('battle-iframe').src = '';
            
            const result = event.data.result;
            
            if (currentBattleType === 'npc') {
                // Dù thắng hay bại đều đánh dấu tuần này đã tỷ thí
                npcSparred[currentBattleNpcId] = true;
                
                // Đồng bộ số lượng vật phẩm trước khi gửi tin nhắn
                if (event.data.remainingItems) {
                    const remaining = event.data.remainingItems;
                    inventory['大力丸'] = remaining.daliwan || 0;
                    inventory['筋骨贴'] = remaining.jingutie || 0;
                    inventory['金疮药'] = remaining.jinchuangyao || 0;
                    inventory['霹雳丸'] = remaining.piliwan || 0;
                    
                    Object.keys(inventory).forEach(key => {
                        if (inventory[key] === 0) {
                            delete inventory[key];
                        }
                    });
                    
                    console.log('[Chiến Đấu - Tỷ Thí NPC] Đã đồng bộ số lượng vật phẩm:', remaining);
                }
                
                // Lấy thông tin thời gian
                const year = Math.floor((currentWeek - 1) / 48) + 1;
                const remainingWeeks = (currentWeek - 1) % 48;
                const month = Math.floor(remainingWeeks / 4) + 1;
                const week = remainingWeeks % 4 + 1;
                
                // Lấy địa điểm hiện tại
                const activeScene = document.querySelector('.scene.active');
                const locationId = activeScene.id.replace('-scene', '');
                const locationName = (typeof getSectLocationDisplayName === 'function')
                    ? getSectLocationDisplayName(locationId)
                    : (locationNames[locationId] || 'Địa điểm chưa rõ');
                
                // Tạo thông tin địa điểm
                let locationInfo = '';
                if (userLocation === userLocation_old) {
                    locationInfo = `Địa điểm: ${locationName}<br>`;
                } else {
                    const oldLocationName = (typeof getSectLocationDisplayName === 'function')
                        ? getSectLocationDisplayName(userLocation_old)
                        : (locationNames[userLocation_old] || userLocation_old);
                    locationInfo = `Địa điểm: Từ ${oldLocationName} đến ${locationName}<br>`;
                }
                
                // Thông tin cơ bản
                const _actorName2 = (typeof isInRenderEnvironment === 'function' && isInRenderEnvironment()) ? '{{user}}' : (gameData.playerName || 'Nhân vật chính');
                let resultMessage = `Thời gian: Năm thứ ${year} Tháng ${month} Tuần ${week}<br>` +
                                `Mùa: ${seasonNameMap[seasonStatus] || 'Mùa Đông'}<br>` +
                                locationInfo +
                                `Đối thủ tỷ thí: ${currentBattleNpcName}<br>` +
                                `${_actorName2} - Lựa chọn hành động: Tỷ thí<br>`;
                
                if (result === 'victory') {
                    resultMessage += `Kết quả tỷ thí: Thắng lợi<br><br>Biến động thuộc tính:`;
                    
                    const reward = npcSparRewards[currentBattleNpcId];
                    
                    if (reward) {
                        if (playerTalents.hasOwnProperty(reward.type)) {
                            playerTalents[reward.type] = Math.min(100, playerTalents[reward.type] + reward.value);
                        } else if (playerStats.hasOwnProperty(reward.type)) {
                            playerStats[reward.type] += reward.value;
                        }
                        const rewardLabel = (typeof getStatLabelVI === 'function') ? getStatLabelVI(reward.type) : reward.type;
                        resultMessage += `<br>${rewardLabel}: +${reward.value}`;
                        checkAllValueRanges();
                        updateStatsDisplay();
                    }
                    
                } else if (result === 'defeat' || result === 'quit') {
                    resultMessage += `Kết quả tỷ thí: Thất bại<br><br>Biến động thuộc tính:<br>Không`;
                }
                
                await handleMessageOutput(resultMessage);
                
                currentBattleNpcName = null;
                currentBattleNpcId = null;
                
            } else if (currentBattleType === 'event') {
                if (event.data.remainingItems) {
                    const remaining = event.data.remainingItems;
                    inventory['大力丸'] = remaining.daliwan || 0;
                    inventory['筋骨贴'] = remaining.jingutie || 0;
                    inventory['金疮药'] = remaining.jinchuangyao || 0;
                    inventory['霹雳丸'] = remaining.piliwan || 0;
                    
                    Object.keys(inventory).forEach(key => {
                        if (inventory[key] === 0) {
                            delete inventory[key];
                        }
                    });
                    
                    console.log('[Chiến Đấu - Sự Kiện] Đã đồng bộ số lượng vật phẩm:', remaining);
                }
                
                if (result === 'victory') {
                    let rewardText = '';
                    let dropText = '';
                    const rewardSource = currentBattleEvent?.敌方信息?.战斗报酬 || currentBattleReward;
                    if (rewardSource) {
                        applyBattleReward(rewardSource);
                        const statKey = (typeof resolveStatKey === 'function') ? resolveStatKey(rewardSource.类型) : rewardSource.类型;
                        const rewardLabel = (typeof getStatLabelVI === 'function') ? getStatLabelVI(statKey) : rewardSource.类型;
                        rewardText = `Nhận phần thưởng: ${rewardLabel}+${rewardSource.数值}`;
                    } else {
                        console.log('[Chiến Đấu - Sự Kiện] Không tìm thấy nguồn phần thưởng chiến đấu');
                    }

                    const dropResult = generateBattleEventDrop(currentBattleEvent?.敌方信息);
                    if (dropResult && dropResult.itemName) {
                        const dropDisplay = (typeof getItemDisplayName === 'function') ? getItemDisplayName(dropResult.itemName) : dropResult.itemName;
                        dropText = `Nhận chiến lợi phẩm: ${dropDisplay}`;
                    }
                    const _bvYear = Math.floor((currentWeek - 1) / 48) + 1;
                    const _bvRemaining = (currentWeek - 1) % 48;
                    const _bvMonth = Math.floor(_bvRemaining / 4) + 1;
                    const _bvWeek = _bvRemaining % 4 + 1;
                    const _bvSeason = seasonNameMap[seasonStatus] || 'Mùa Đông';
                    const _bvLoc = (typeof getSectLocationDisplayName === 'function')
                        ? getSectLocationDisplayName(mapLocation || '天山派')
                        : (mapLocation || 'Thiên Sơn Phái');
                    const reportSettled = await handleMessageOutput(
                        `Thời gian: Năm thứ ${_bvYear} Tháng ${_bvMonth} Tuần ${_bvWeek}<br>` +
                        `Mùa: ${_bvSeason}<br>` +
                        `Địa điểm: ${_bvLoc}<br>` +
                        `Mô tả sự kiện: ${currentBattleEvent.事件描述}<br>` +
                        `Kết quả chiến đấu: Thắng lợi, đã đánh bại ${currentBattleEvent.敌方信息.名称}`);
                    if (reportSettled !== false && (rewardText || dropText)) {
                        const modalLines = [rewardText, dropText].filter(Boolean).join('<br>');
                        showModal(modalLines);
                    }
                } else if (result === 'defeat' || result === 'quit') {
                    const _bdYear = Math.floor((currentWeek - 1) / 48) + 1;
                    const _bdRemaining = (currentWeek - 1) % 48;
                    const _bdMonth = Math.floor(_bdRemaining / 4) + 1;
                    const _bdWeek = _bdRemaining % 4 + 1;
                    const _bdLoc = (typeof getSectLocationDisplayName === 'function')
                        ? getSectLocationDisplayName(mapLocation || '天山派')
                        : (mapLocation || 'Thiên Sơn Phái');
                    await handleMessageOutput(
                        `Thời gian: Năm thứ ${_bdYear} Tháng ${_bdMonth} Tuần ${_bdWeek}<br>` +
                        `Mùa: ${seasonNameMap[seasonStatus] || 'Mùa Đông'}<br>` +
                        `Địa điểm: ${_bdLoc}<br>` +
                        `Mô tả sự kiện: ${currentBattleEvent.事件描述}<br>` +
                        `Kết quả chiến đấu: ${result === 'quit' ? 'Từ bỏ chiến đấu' : `Thất bại, thua dưới tay ${currentBattleEvent.敌方信息.名称}`}`);
                }
                
                hideBattleEvent();
            } else if (currentBattleType === 'bounty') {
                // Tổng kết chiến đấu truy nã: nguồn thưởng cố định từ activeBounty
                if (event.data.remainingItems) {
                    const remaining = event.data.remainingItems;
                    inventory['大力丸'] = remaining.daliwan || 0;
                    inventory['筋骨贴'] = remaining.jingutie || 0;
                    inventory['金疮药'] = remaining.jinchuangyao || 0;
                    inventory['霹雳丸'] = remaining.piliwan || 0;

                    Object.keys(inventory).forEach(key => {
                        if (inventory[key] === 0) {
                            delete inventory[key];
                        }
                    });

                    console.log('[Chiến Đấu - Truy Nã] Đã đồng bộ số lượng vật phẩm:', remaining);
                }

                const _boYear = Math.floor((currentWeek - 1) / 48) + 1;
                const _boRemaining = (currentWeek - 1) % 48;
                const _boMonth = Math.floor(_boRemaining / 4) + 1;
                const _boWeek = _boRemaining % 4 + 1;
                const _boSeason = seasonNameMap[seasonStatus] || 'Mùa Đông';
                const _boLoc = (typeof getSectLocationDisplayName === 'function')
                    ? getSectLocationDisplayName(mapLocation || '天山派')
                    : (mapLocation || 'Thiên Sơn Phái');
                const _bountyEnemyName = (activeBounty && activeBounty.enemyName) || (currentBattleEvent?.敌方信息?.名称) || 'Mục tiêu truy nã';

                if (result === 'victory') {
                    let rewardText = '';
                    let dropText = '';

                    if (activeBounty && typeof activeBounty.goldReward === 'number') {
                        applyBattleReward({ 类型: '金钱', 数值: activeBounty.goldReward });
                        rewardText = `Nhận tiền thưởng: ${activeBounty.goldReward} Ngân Lượng`;
                    }
                    if (activeBounty && typeof activeBounty.reputationReward === 'number') {
                        playerStats.声望 += activeBounty.reputationReward;
                        rewardText += (rewardText ? '<br>' : '') + `Nhận Thanh Danh: +${activeBounty.reputationReward}`;
                    }
                    const dropResult = generateBattleEventDrop(currentBattleEvent?.敌方信息);
                    if (dropResult && dropResult.itemName) {
                        const dropDisplay = (typeof getItemDisplayName === 'function') ? getItemDisplayName(dropResult.itemName) : dropResult.itemName;
                        dropText = `Nhận chiến lợi phẩm: ${dropDisplay}`;
                    }

                    activeBounty = null;
                    lastBountyAcceptWeek = currentWeek;
                    currentBattleType = null;
                    checkAllValueRanges();
                    updateAllDisplays();
                    syncGameDataFromVariables();
                    hideBattleEvent();

                    const reportSettled = await handleMessageOutput(
                        `Thời gian: Năm thứ ${_boYear} Tháng ${_boMonth} Tuần ${_boWeek}<br>` +
                        `Mùa: ${_boSeason}<br>` +
                        `Địa điểm: ${_boLoc}<br>` +
                        `Mục tiêu truy nã: ${_bountyEnemyName}<br>` +
                        `Kết quả chiến đấu: Thắng lợi, truy bắt thành công mục tiêu truy nã`);

                    if (reportSettled !== false && (rewardText || dropText)) {
                        const modalLines = [rewardText, dropText].filter(Boolean).join('<br>');
                        showModal(modalLines);
                    }
                } else if (result === 'defeat' || result === 'quit') {
                    activeBounty = null;
                    lastBountyAcceptWeek = currentWeek;
                    currentBattleType = null;
                    syncGameDataFromVariables();
                    hideBattleEvent();
                    await handleMessageOutput(
                        `Thời gian: Năm thứ ${_boYear} Tháng ${_boMonth} Tuần ${_boWeek}<br>` +
                        `Mùa: ${_boSeason}<br>` +
                        `Địa điểm: ${_boLoc}<br>` +
                        `Mục tiêu truy nã: ${_bountyEnemyName}<br>` +
                        `Kết quả chiến đấu: ${result === 'quit' ? 'Từ bỏ chiến đấu' : 'Thất bại, mục tiêu truy nã đã đào thoát'}`);
                }
            } else if (currentBattleType === 'sidequest') {
                if (event.data.remainingItems) {
                    const remaining = event.data.remainingItems;
                    inventory['大力丸'] = remaining.daliwan || 0;
                    inventory['筋骨贴'] = remaining.jingutie || 0;
                    inventory['金疮药'] = remaining.jinchuangyao || 0;
                    inventory['霹雳丸'] = remaining.piliwan || 0;

                    Object.keys(inventory).forEach(key => {
                        if (inventory[key] === 0) {
                            delete inventory[key];
                        }
                    });

                    console.log('[Chiến Đấu - Nhiệm Vụ Phụ] Đã đồng bộ số lượng vật phẩm:', remaining);
                }

                const _sqYear = Math.floor((currentWeek - 1) / 48) + 1;
                const _sqRemaining = (currentWeek - 1) % 48;
                const _sqMonth = Math.floor(_sqRemaining / 4) + 1;
                const _sqWeek = _sqRemaining % 4 + 1;
                const _sqSeason = seasonNameMap[seasonStatus] || 'Mùa Đông';
                const _sqLoc = (typeof getSectLocationDisplayName === 'function')
                    ? getSectLocationDisplayName(mapLocation || '天山派')
                    : (mapLocation || 'Thiên Sơn Phái');
                const _sqEventDesc = (currentBattleEvent && currentBattleEvent.事件描述) || '';
                const _sqEnemyName = (currentBattleEvent && currentBattleEvent.敌方信息 && currentBattleEvent.敌方信息.名称) || 'Cường Địch';
                let _sqOutcome = null;

                if (result === 'victory') {
                    let rewardText = '';
                    let dropText = '';

                    const rewardSource = currentBattleEvent && currentBattleEvent.敌方信息 && currentBattleEvent.敌方信息.战斗报酬;
                    if (rewardSource && rewardSource.数值 > 0) {
                        applyBattleReward(rewardSource);
                        rewardText = `Nhận tiền thưởng: ${rewardSource.数值} Ngân Lượng`;
                    }
                    const dropResult = generateBattleEventDrop(currentBattleEvent && currentBattleEvent.敌方信息);
                    if (dropResult && dropResult.itemName) {
                        const dropDisplay = (typeof getItemDisplayName === 'function') ? getItemDisplayName(dropResult.itemName) : dropResult.itemName;
                        dropText = `Nhận chiến lợi phẩm: ${dropDisplay}`;
                    }

                    if (typeof sideQuestService !== 'undefined') {
                        _sqOutcome = sideQuestService.settleBattle('victory');
                    }
                    currentBattleType = null;
                    checkAllValueRanges();
                    updateAllDisplays();
                    syncGameDataFromVariables();
                    hideBattleEvent();

                    const reportSettled = await handleMessageOutput(
                        `Thời gian: Năm thứ ${_sqYear} Tháng ${_sqMonth} Tuần ${_sqWeek}<br>` +
                        `Mùa: ${_sqSeason}<br>` +
                        `Địa điểm: ${_sqLoc}<br>` +
                        `Mô tả sự kiện: ${_sqEventDesc}<br>` +
                        `Kết quả chiến đấu: Thắng lợi, đã đánh bại ${_sqEnemyName}`);

                    if (reportSettled !== false && (rewardText || dropText)) {
                        const modalLines = [rewardText, dropText].filter(Boolean).join('<br>');
                        showModal(modalLines);
                    }
                } else if (result === 'defeat' || result === 'quit') {
                    if (typeof sideQuestService !== 'undefined') {
                        _sqOutcome = sideQuestService.settleBattle(result);
                    }
                    currentBattleType = null;
                    syncGameDataFromVariables();
                    hideBattleEvent();

                    await handleMessageOutput(
                        `Thời gian: Năm thứ ${_sqYear} Tháng ${_sqMonth} Tuần ${_sqWeek}<br>` +
                        `Mùa: ${_sqSeason}<br>` +
                        `Địa điểm: ${_sqLoc}<br>` +
                        `Mô tả sự kiện: ${_sqEventDesc}<br>` +
                        `Kết quả chiến đấu: ${result === 'quit' ? 'Từ bỏ chiến đấu' : `Thất bại, thua dưới tay ${_sqEnemyName}`}`);
                }

                if (_sqOutcome && (_sqOutcome.action === 'ending' || _sqOutcome.action === 'fail')
                    && typeof sideQuestRunner !== 'undefined' && typeof sideQuestRunner.notifyOutcome === 'function') {
                    sideQuestRunner.notifyOutcome(_sqOutcome);
                }
            } else {
                if (event.data.remainingItems) {
                    const remaining = event.data.remainingItems;
                    inventory['大力丸'] = remaining.daliwan || 0;
                    inventory['筋骨贴'] = remaining.jingutie || 0;
                    inventory['金疮药'] = remaining.jinchuangyao || 0;
                    inventory['霹雳丸'] = remaining.piliwan || 0;
                    
                    Object.keys(inventory).forEach(key => {
                        if (inventory[key] === 0) {
                            delete inventory[key];
                        }
                    });
                    
                    console.log('[Chiến Đấu - Khác] Đã đồng bộ số lượng vật phẩm:', remaining);
                }
            }
            
            currentBattleType = null;
            currentBattleReward = null;
        }
        else if (event.data.type === 'farm-exit') {
            // 更新金钱
            playerStats.金钱 = event.data.money;
            
            // 更新种子数量
            if (event.data.seeds) {
                inventory['小麦种子'] = event.data.seeds.wheat || 0;
                inventory['茄子种子'] = event.data.seeds.eggplant || 0;
                inventory['甜瓜种子'] = event.data.seeds.melon || 0;
                inventory['甘蔗种子'] = event.data.seeds.sugarcane || 0;
                
                // 清理数量为0的种子
                Object.keys(inventory).forEach(key => {
                    if (inventory[key] === 0) {
                        delete inventory[key];
                    }
                });
            }
            
            // 保存农场状态
            lastFarmWeek = currentWeek;
            farmGrid = event.data.farmGrid || [];
            
            checkAllValueRanges();
            updateAllDisplays();
            // await saveGameData();  // 保存游戏数据
            
            document.getElementById('farm-modal').style.display = 'none';
            document.getElementById('farm-iframe').src = '';
        }
        else if (event.data.type === 'alchemy-exit') {
            // 更新金钱
            playerStats.金钱 = event.data.money;
            
            // 更新药材数量
            if (event.data.herbs) {
                inventory['丹参'] = event.data.herbs.danshen || 0;
                inventory['当归'] = event.data.herbs.danggui || 0;
                inventory['没药'] = event.data.herbs.moyao || 0;
                inventory['沉香'] = event.data.herbs.chenxiang || 0;
            }
            
            // 更新丹药数量
            if (event.data.pills) {
                inventory['大力丸'] = event.data.pills.daliwan || 0;
                inventory['筋骨贴'] = event.data.pills.jingutie || 0;
                inventory['金疮药'] = event.data.pills.jinchuangyao || 0;
                inventory['霹雳丸'] = event.data.pills.piliwan || 0;
                inventory['培元丹-根骨'] = event.data.pills.peiyuan_rootBone || 0;
                inventory['培元丹-悟性'] = event.data.pills.peiyuan_comprehension || 0;
                inventory['培元丹-心性'] = event.data.pills.peiyuan_nature || 0;
                inventory['培元丹-魅力'] = event.data.pills.peiyuan_charm || 0;
                inventory['易筋丹-根骨'] = event.data.pills.yijin_rootBone || 0;
                inventory['易筋丹-悟性'] = event.data.pills.yijin_comprehension || 0;
                inventory['易筋丹-心性'] = event.data.pills.yijin_nature || 0;
                inventory['易筋丹-魅力'] = event.data.pills.yijin_charm || 0;
                inventory['九转金丹-根骨'] = event.data.pills.jiuzhuan_rootBone || 0;
                inventory['九转金丹-悟性'] = event.data.pills.jiuzhuan_comprehension || 0;
                inventory['九转金丹-心性'] = event.data.pills.jiuzhuan_nature || 0;
                inventory['九转金丹-魅力'] = event.data.pills.jiuzhuan_charm || 0;
            }
            
            // 清理数量为0的物品
            Object.keys(inventory).forEach(key => {
                if (inventory[key] === 0) {
                    delete inventory[key];
                }
            });
            
            // 标记本周已炼丹
            alchemyDone = true;
            
            checkAllValueRanges();
            updateAllDisplays();
            // await saveGameData();  // 保存游戏数据
            
            document.getElementById('alchemy-modal').style.display = 'none';
            document.getElementById('alchemy-iframe').src = '';
        }
        else if (event.data.type === 'worldmap-close') {
            // 只关闭弹窗，不做任何其他操作
            document.getElementById('worldmap-modal').style.display = 'none';
            document.getElementById('worldmap-iframe').src = '';
            return;  // 直接返回，不执行任何其他操作
        }
        else if (event.data.type === 'worldmap-exit') {
            // Đóng hộp thoại bản đồ thế giới
            document.getElementById('worldmap-modal').style.display = 'none';
            document.getElementById('worldmap-iframe').src = '';
            
            // Cập nhật trạng thái trò chơi (chuẩn hóa khóa nội bộ để tra cứu BGM/tài nguyên)
            if (event.data.mapLocation) {
                mapLocation = (typeof resolveWorldLocationKey === 'function')
                    ? resolveWorldLocationKey(event.data.mapLocation)
                    : event.data.mapLocation;
            }
            if (event.data.companionNPC) {
                companionNPC = event.data.companionNPC;
            }
            if (event.data.randomEvent !== undefined) {
                randomEvent = event.data.randomEvent;
            }
            if (event.data.battleEvent !== undefined) {
                battleEvent = event.data.battleEvent;
            }
            // Khi có nhiệm vụ phụ đang diễn ra: không phát sinh sự kiện ngẫu nhiên/chiến đấu theo xác suất
            if (typeof sideQuestService !== 'undefined' && typeof sideQuestService.suppressesRandomEvents === 'function'
                && sideQuestService.suppressesRandomEvents()) {
                randomEvent = 0;
                battleEvent = 0;
            }
            
            // Tạo thông điệp trở về
            const year = Math.floor((currentWeek - 1) / 48) + 1;
            const remainingWeeks = (currentWeek - 1) % 48;
            const month = Math.floor(remainingWeeks / 4) + 1;
            const week = remainingWeeks % 4 + 1;
            
            // Danh sách tên NPC đồng hành
            let companionNames = 'Không';
            if (companionNPC && companionNPC.length > 0) {
                const npcIds = companionNPC.map(name => {
                    return _resolveNpcIdFlexible(name) || name;
                });
                companionNames = npcIds.map(id => npcs[id]?.name || id).join(', ');
            }

            const _destDisplay = (typeof getWorldLocationLabelVI === 'function')
                ? getWorldLocationLabelVI(mapLocation)
                : mapLocation;

            // Chiến đấu truy nã: ưu tiên xử lý trước quy trình Hạ Sơn Du Lịch thông thường
            const _bountySuspended = typeof bountyService !== 'undefined'
                && typeof bountyService.isSuspendedBySideQuest === 'function'
                && bountyService.isSuspendedBySideQuest();
            if (event.data.bountyBattle === 1 && typeof activeBounty !== 'undefined' && activeBounty && !_bountySuspended) {
                currentBattleType = 'bounty';

                const _actorNameBounty = (typeof isInRenderEnvironment === 'function' && isInRenderEnvironment()) ? '{{user}}' : (gameData.playerName || 'Nhân vật chính');
                const bountyUserMessage =
                    `Thời gian: Năm thứ ${year} Tháng ${month} Tuần ${week}<br>` +
                    `Mùa: ${seasonNameMap[seasonStatus] || 'Mùa Đông'}<br>` +
                    `Địa điểm: ${_destDisplay}<br>` +
                    `NPC đồng hành: ${companionNames}<br>` +
                    `${_actorNameBounty} - Lựa chọn hành động: Treo thưởng truy nã`;

                checkAllValueRanges();
                updateAllDisplays();

                if (!isInRenderEnvironment() && typeof storageService !== 'undefined' && typeof gameData !== 'undefined') {
                    gameData.locationVisit = {
                        active: true,
                        location: mapLocation,
                        startUiIndex: storageService.loadUIConversation().length,
                        startWeek: currentWeek
                    };
                }

                battleEvent = 1;
                randomEvent = 0;
                GameMode = 1;
            if (window.GameSceneBridge) GameSceneBridge.invalidate('enter-gal');
                await handleMessageOutput(bountyUserMessage);
                return;
            }

            // Thông tin sự kiện đặc biệt
            let eventInfo = '';
            if (randomEvent === 1) {
                eventInfo += '<br>Sự kiện đặc biệt: Phát hiện sự kiện ngẫu nhiên';
            }
            if (battleEvent === 1) {
                eventInfo += '<br>Sự kiện đặc biệt: Gặp gỡ chiến đấu';
            }
            
            const _actorName3 = (typeof isInRenderEnvironment === 'function' && isInRenderEnvironment()) ? '{{user}}' : (gameData.playerName || 'Nhân vật chính');
            const resultMessage = 
                `Thời gian: Năm thứ ${year} Tháng ${month} Tuần ${week}<br>` +
                `Mùa: ${seasonNameMap[seasonStatus] || 'Mùa Đông'}<br>` +
                `Đã đến nơi: ${_destDisplay}<br>` +
                `NPC đồng hành: ${companionNames}<br>` +
                `${_actorName3} - Lựa chọn hành động: Hạ sơn du lịch` +
                eventInfo;
            
            // 保存游戏数据
            checkAllValueRanges();
            updateAllDisplays();
            // await saveGameData();

            // 地点信息迭代：记录本次访问起点（目的地 + 当时的 uiConversation 下标）
            // module/game-events.js 是 ST/独立前端共享文件，index - SR.html 没有 storageService，必须加环境守卫
            if (!isInRenderEnvironment() && typeof storageService !== 'undefined' && typeof gameData !== 'undefined') {
                gameData.locationVisit = {
                    active: true,
                    location: mapLocation,
                    startUiIndex: storageService.loadUIConversation().length,
                    startWeek: currentWeek
                };
            }
            
            // 发送消息
            GameMode = 1;
            if (typeof sideQuestService !== 'undefined' && sideQuestService.markStarted) sideQuestService.markStarted();
            if (window.GameSceneBridge) GameSceneBridge.invalidate('enter-gal');
            await handleMessageOutput(resultMessage);
        }
    });
}
