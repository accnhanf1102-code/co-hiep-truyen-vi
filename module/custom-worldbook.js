/**
 * custom-worldbook.js - Sổ Thế Giới (Worldbook) tùy chỉnh của người dùng
 *
 * Các mục Sổ Thế Giới tùy chỉnh tạo trong "Thiết lập hệ thống - Thiết lập trò chơi - Quản lý Prompt":
 * Tên + Từ khóa (có thể để trống) + Nội dung + Công tắc bật/tắt.
 * Lưu trữ toàn cục (không đi theo bản lưu, dùng chung cho mọi bản lưu), ủy thác cho storageService.
 * Logic khớp tương tự worldbookEngine.matchNPCs: tìm từ khóa trong đầu vào lần này + phản hồi AI trước đó,
 * nếu để trống từ khóa thì chỉ xét công tắc bật/tắt.
 *
 * Hỗ trợ hai phân loại độc lập (slot):
 *   slot '1': vị trí chèn nằm trong đoạn [Details...], sau thông tin địa điểm
 *   slot '2': vị trí chèn nằm giữa <fresh> và <user_input> (sau yêu cầu chống lặp)
 * Hai phân loại lưu trữ và sắp xếp độc lập, không ảnh hưởng lẫn nhau.
 *
 * Phụ thuộc: storage-service.js
 */

var customWorldbook = (function() {

    function getAll(slot) {
        if (typeof storageService === 'undefined') return [];
        return storageService.loadCustomWorldbook(slot);
    }

    function _persist(slot, list) {
        if (typeof storageService === 'undefined') return;
        storageService.saveCustomWorldbook(slot, list);
    }

    /**
     * Tạo mới hoặc cập nhật một mục Sổ Thế Giới
     * @param {string} slot - '1' hoặc '2'
     * @param {object} entry - { id?: string, name, keywords, content, enabled }
     * @returns {object} Mục sau khi đã lưu
     */
    function upsert(slot, entry) {
        entry = entry || {};
        var list = getAll(slot).slice();

        if (entry.id) {
            for (var i = 0; i < list.length; i++) {
                if (list[i].id === entry.id) {
                    list[i] = {
                        id: entry.id,
                        name: entry.name || '',
                        keywords: entry.keywords || '',
                        content: entry.content || '',
                        enabled: entry.enabled !== false
                    };
                    _persist(slot, list);
                    return list[i];
                }
            }
        }

        // Tạo mới: mục mới xếp lên đầu
        var newEntry = {
            id: 'wb_' + Date.now() + '_' + Math.floor(Math.random() * 100000),
            name: entry.name || '',
            keywords: entry.keywords || '',
            content: entry.content || '',
            enabled: entry.enabled !== false
        };
        list.unshift(newEntry);
        _persist(slot, list);
        return newEntry;
    }

    function remove(slot, id) {
        var list = getAll(slot).filter(function(e) { return e.id !== id; });
        _persist(slot, list);
    }

    /**
     * Sắp xếp lại theo thứ tự id cho trước
     */
    function reorder(slot, orderedIds) {
        var list = getAll(slot);
        var map = {};
        for (var i = 0; i < list.length; i++) map[list[i].id] = list[i];
        var next = [];
        for (var j = 0; j < orderedIds.length; j++) {
            if (map[orderedIds[j]]) { next.push(map[orderedIds[j]]); delete map[orderedIds[j]]; }
        }
        // Dự phòng: các mục còn sót nối vào cuối
        for (var k = 0; k < list.length; k++) {
            if (map[list[k].id]) next.push(list[k]);
        }
        _persist(slot, next);
    }

    function _splitKeywords(raw) {
        if (!raw) return [];
        return raw.split(/[,，\n]/).map(function(s) { return s.trim(); }).filter(function(s) { return s.length > 0; });
    }

    /**
     * Khớp các nội dung Sổ Thế Giới cần chèn (thứ tự = thứ tự lưu, tức "mới nhất ở trên")
     * @param {string} slot - '1' hoặc '2'
     * @param {string} userInput - Đầu vào của người chơi lượt này
     * @param {string} lastAIReply - Toàn văn phản hồi AI lượt trước
     * @returns {Array<string>} Mảng nội dung các mục đã khớp
     */
    function match(slot, userInput, lastAIReply) {
        var list = getAll(slot);
        var searchText = (userInput || '') + (lastAIReply || '');
        var result = [];
        for (var i = 0; i < list.length; i++) {
            var e = list[i];
            if (!e || e.enabled === false) continue;
            var kws = _splitKeywords(e.keywords);
            if (kws.length === 0) {
                result.push(e.content);
                continue;
            }
            for (var k = 0; k < kws.length; k++) {
                if (searchText.indexOf(kws[k]) !== -1) { result.push(e.content); break; }
            }
        }
        return result;
    }

    return {
        getAll: getAll,
        upsert: upsert,
        remove: remove,
        reorder: reorder,
        match: match
    };
})();
