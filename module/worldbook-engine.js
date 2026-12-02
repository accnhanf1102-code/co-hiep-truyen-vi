/**
 * worldbook-engine.js - 世界书触发引擎
 * Phase 2.3：关键词匹配 → 动态注入 NPC 人设 / 行动指导
 * 依赖：prompt-data-npc.js (NPC_REGISTRY, PROMPT_NPC_*),
 *        prompt-data-actions.js (ACTION_REGISTRY, PROMPT_ACTION_*)
 */

var worldbookEngine = (function() {

    /**
     * 扫描文本中是否包含 NPC 名字，返回匹配到的 NPC 内容数组
     * @param {string} userInput - 本次用户输入
     * @param {string} lastAIReply - 上一次 AI 完整回复
     * @returns {Array<{name: string, content: string}>} 匹配到的 NPC 列表
     */
    function matchNPCs(userInput, lastAIReply) {
        if (!window.NPC_REGISTRY) return [];

        var searchText = (userInput || '') + '\n' + (lastAIReply || '');
        var lowerSearch = searchText.toLowerCase();
        var matched = [];

        for (var i = 0; i < NPC_REGISTRY.length; i++) {
            var entry = NPC_REGISTRY[i];
            var hit = searchText.indexOf(entry.name) !== -1 || lowerSearch.indexOf(String(entry.name || '').toLowerCase()) !== -1;
            if (!hit && Array.isArray(entry.aliases)) {
                for (var a = 0; a < entry.aliases.length; a++) {
                    var alias = entry.aliases[a];
                    if (alias && (searchText.indexOf(alias) !== -1 || lowerSearch.indexOf(alias.toLowerCase()) !== -1)) {
                        hit = true;
                        break;
                    }
                }
            }
            if (hit) {
                var overrideKey = entry.varName.replace(/^PROMPT_/, '');
                var content = (typeof promptOverrides !== 'undefined')
                    ? promptOverrides.get(overrideKey, window[entry.varName])
                    : window[entry.varName];
                if (content) {
                    matched.push({ name: entry.name, content: content });
                }
            }
        }

        return matched;
    }

    /**
     * 扫描用户输入中的行动关键词，返回首个匹配的行动指导内容
     * @param {string} userInput - 本次用户输入
     * @returns {string|null} 匹配到的行动指导内容，或 null
     */
    function matchActionGuide(userInput) {
        if (!window.ACTION_REGISTRY || !userInput) return null;
        var lowerInput = userInput.toLowerCase();

        for (var i = 0; i < ACTION_REGISTRY.length; i++) {
            var entry = ACTION_REGISTRY[i];
            for (var k = 0; k < entry.keys.length; k++) {
                var key = entry.keys[k];
                if (userInput.indexOf(key) !== -1 || lowerInput.indexOf(key.toLowerCase()) !== -1) {
                    var overrideKey = entry.varName.replace(/^PROMPT_/, '');
                    return (typeof promptOverrides !== 'undefined')
                        ? promptOverrides.get(overrideKey, window[entry.varName] || null)
                        : (window[entry.varName] || null);
                }
            }
        }

        return null;
    }

    return {
        matchNPCs: matchNPCs,
        matchActionGuide: matchActionGuide
    };
})();
