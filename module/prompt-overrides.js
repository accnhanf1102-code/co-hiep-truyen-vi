/**
 * prompt-overrides.js - Lớp ghi đè tùy chỉnh câu lệnh (Prompt)
 *
 * Lưu nội dung prompt do người dùng chỉnh sửa và lưu tại
 * "Thiết lập hệ thống - Thiết lập trò chơi - Quản lý Prompt",
 * lưu trữ toàn cục (không đi theo từng bản lưu, dùng chung cho mọi bản lưu),
 * việc lưu trữ bền vững ủy thác cho storageService.
 *
 * Phụ thuộc: storage-service.js
 */

var promptOverrides = (function() {

    /**
     * Lấy nội dung hiệu lực hiện tại của một mục prompt
     * @param {string} key - Khóa ghi đè, ví dụ 'CORE_010', 'NPC_ANMU', 'LOCATION_伊州'
     * @param {string} fallback - Nội dung mặc định khi chưa bị ghi đè (hằng số gốc)
     * @returns {string}
     */
    function get(key, fallback) {
        if (typeof storageService === 'undefined') return fallback;
        var all = storageService.loadPromptOverrides();
        return (all && Object.prototype.hasOwnProperty.call(all, key)) ? all[key] : fallback;
    }

    /**
     * Kiểm tra xem có bản ghi đè hay không (dùng để UI hiển thị nhãn "Đã tùy chỉnh")
     */
    function has(key) {
        if (typeof storageService === 'undefined') return false;
        var all = storageService.loadPromptOverrides();
        return !!(all && Object.prototype.hasOwnProperty.call(all, key));
    }

    /**
     * Lưu / cập nhật nội dung ghi đè
     */
    function set(key, text) {
        if (typeof storageService === 'undefined') return;
        storageService.savePromptOverride(key, text);
    }

    /**
     * Xóa bản ghi đè, khôi phục về mặc định
     */
    function reset(key) {
        if (typeof storageService === 'undefined') return;
        storageService.resetPromptOverride(key);
    }

    return {
        get: get,
        has: has,
        set: set,
        reset: reset
    };
})();
