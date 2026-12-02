/**
 * bgm-manager.js - Mô-đun quản lý nhạc nền (BGM)
 *
 * Chỉ được nạp qua <script src> trong index.html (giao diện độc lập),
 * luồng index - SR.html (SillyTavern) không nạp tệp này, window.bgmManager luôn undefined ở môi trường SR.
 *
 * Gắn vào toàn cục: window.bgmManager
 */
(function () {
    'use strict';

    // ── Trạng thái nội bộ ──────────────────────────────────────────────
    var _audio          = null;   // Tham chiếu phần tử <audio>
    var _currentPath    = '';     // Đường dẫn tệp đang nạp/phát
    var _preBattlePath  = '';     // Đường dẫn tạm lưu trước khi vào trận, khôi phục sau khi thoát trận
    var _enabled        = true;   // Có bật hay không (khởi tạo & đồng bộ từ gameData.bgmEnabled)
    var _volume         = 0.5;    // Âm lượng (khởi tạo & đồng bộ từ gameData.bgmVolume)
    var _activeMood     = null;   // Tông điệu BGM cảm xúc trước đó, tránh kích hoạt trùng lặp
    var _activeLocation = null;   // Địa điểm BGM bình đạm trước đó, tránh kích hoạt trùng lặp
    var _ready          = false;  // Chuyển true sau lần tương tác đầu tiên của người chơi để vượt chính sách autoplay

    // ── Hàm phụ nội bộ ──────────────────────────────────────────────

    /** Mã hóa đường dẫn tương đối thành src hợp lệ (encodeURI giữ nguyên dấu gạch chéo) */
    function _toSrc(path) {
        return encodeURI(path);
    }

    /** Lấy ngẫu nhiên một phần tử trong mảng */
    function _pickRandom(arr) {
        if (!arr || arr.length === 0) return null;
        return arr[Math.floor(Math.random() * arr.length)];
    }

    /** Đọc gameData (xử lý trường hợp biên khi gameData chưa khởi tạo) */
    function _gameData() {
        return (typeof gameData !== 'undefined') ? gameData : null;
    }

    // ── Giao diện công khai ──────────────────────────────────────────────

    /**
     * init(audioEl)
     * Liên kết phần tử <audio>, đọc giá trị khởi đầu từ gameData.bgmEnabled / bgmVolume.
     * Có thể gọi nhiều lần (đồng bộ lại trạng thái sau khi nạp/nhập bản lưu).
     */
    function init(audioEl) {
        _audio = audioEl || _audio;
        if (_audio) {
            _audio.loop = true;
        }

        var gd = _gameData();
        if (gd) {
            _enabled = (typeof gd.bgmEnabled === 'boolean') ? gd.bgmEnabled : true;
            _volume  = (typeof gd.bgmVolume  === 'number')  ? gd.bgmVolume  : 0.5;
        }
        if (_audio) {
            _audio.volume = _volume;
        }

        // Lắng nghe tương tác đầu tiên của người chơi để mở khóa autoplay
        if (!_ready) {
            var _unlock = function () {
                _ready = true;
                document.removeEventListener('click',   _unlock, true);
                document.removeEventListener('keydown', _unlock, true);
            };
            document.addEventListener('click',   _unlock, true);
            document.addEventListener('keydown', _unlock, true);
        }
    }

    /**
     * play(path)
     * Bỏ qua nếu chưa bật; không thao tác nếu trùng đường dẫn hiện tại (chống lặp); ngược lại chuyển bài và phát.
     */
    function play(path) {
        if (!_enabled) return;
        if (!path) return;
        if (!_audio) return;
        if (path === _currentPath) return;

        _currentPath = path;
        _audio.src = _toSrc(path);
        _audio.volume = _volume;
        _audio.currentTime = 0;

        var playPromise = _audio.play();
        if (playPromise !== undefined) {
            playPromise.catch(function () {
                // Tự động phát bị chặn: đợi người chơi tương tác rồi thử lại
                var _retry = function () {
                    _audio.play().catch(function () {});
                    document.removeEventListener('click',   _retry, true);
                    document.removeEventListener('keydown', _retry, true);
                };
                document.addEventListener('click',   _retry, true);
                document.addEventListener('keydown', _retry, true);
            });
        }
    }

    /**
     * stop()
     * Tạm dừng và xóa src, đặt lại _currentPath.
     */
    function stop() {
        if (_audio) {
            _audio.pause();
            _audio.src = '';
        }
        _currentPath = '';
    }

    /**
     * resume(path)
     * Cưỡng chế phát lại từ đầu đường dẫn chỉ định (bỏ qua kiểm tra chống lặp), dùng khi khôi phục sau nạp/nhập bản lưu.
     * Nếu bgmEnabled=false thì chỉ cập nhật _currentPath, không phát thực tế.
     */
    function resume(path) {
        if (!path) return;
        if (!_audio) return;
        _currentPath = path;
        if (!_enabled) return;

        _audio.src = _toSrc(path);
        _audio.volume = _volume;
        _audio.currentTime = 0;

        var playPromise = _audio.play();
        if (playPromise !== undefined) {
            playPromise.catch(function () {
                var _retry = function () {
                    _audio.play().catch(function () {});
                    document.removeEventListener('click',   _retry, true);
                    document.removeEventListener('keydown', _retry, true);
                };
                document.addEventListener('click',   _retry, true);
                document.addEventListener('keydown', _retry, true);
            });
        }
    }

    /**
     * updateByTone(toneResult, mapLoc)
     * Quyết định và phát BGM dựa theo tông điệu cốt truyện do LLM trả về.
     * toneResult = { 基调归类, 置信度 } hoặc null
     */
    function updateByTone(toneResult, mapLoc) {
        // Hằng số cấu hình phụ thuộc
        var manifest  = (typeof bgmFileManifest    !== 'undefined') ? bgmFileManifest    : null;
        var pingdan   = (typeof bgmPingdanManifest !== 'undefined') ? bgmPingdanManifest : null;
        var moodOpts  = (typeof bgmMoodOptions     !== 'undefined') ? bgmMoodOptions     : [];
        if (!manifest || !pingdan) return;

        var mood = toneResult && toneResult['基调归类'] ? toneResult['基调归类'] : null;
        if (mood && moodOpts.indexOf(mood) === -1 && typeof MOOD_TONE_LABELS_VI !== 'undefined') {
            for (var mk in MOOD_TONE_LABELS_VI) {
                if (Object.prototype.hasOwnProperty.call(MOOD_TONE_LABELS_VI, mk) &&
                    MOOD_TONE_LABELS_VI[mk].toLowerCase() === String(mood).trim().toLowerCase()) {
                    mood = mk;
                    break;
                }
            }
        }
        var conf = toneResult && toneResult['置信度']   ? parseFloat(toneResult['置信度']) : 0;
        var isValidMood = !!mood && moodOpts.indexOf(mood) !== -1;
        var isSameActiveMood = isValidMood && mood === _activeMood;
        var shouldUseMoodBgm = isValidMood && (conf > 0.75 || isSameActiveMood);

        if (shouldUseMoodBgm) {
            // ── Chế độ BGM cảm xúc ──
            if (isSameActiveMood) return; // Cùng cảm xúc tiếp diễn thì không phát lại và không lùi về BGM bình đạm
            var files = manifest[mood];
            var picked = _pickRandom(files);
            if (!picked) return;
            _activeMood = mood;
            _activeLocation = null;
            play(picked);
            var gd = _gameData();
            if (gd) gd.bgmName = picked;
        } else {
            // ── Chế độ BGM bình đạm ──
            var gd = _gameData();
            var loc = mapLoc || (gd && gd.mapLocation) || '天山派';
            var resolvedLoc = (typeof resolveWorldLocationKey === 'function') ? resolveWorldLocationKey(loc) : loc;
            var normalizedLoc = pingdan[resolvedLoc] ? resolvedLoc : (pingdan[loc] ? loc : '天山派');
            if (normalizedLoc === _activeLocation && _activeMood === null) return; // Vị trí không đổi, không phát lại
            var files = pingdan[normalizedLoc];
            var picked = _pickRandom(files);
            if (!picked) return;
            _activeMood = null;
            _activeLocation = normalizedLoc;
            play(picked);
            if (gd) gd.bgmName = picked;
        }
    }

    /**
     * onBattleStart()
     * Tạm lưu đường dẫn hiện tại; khi bật nhạc sẽ phát ngẫu nhiên BGM chiến đấu, khi tắt sẽ giữ im lặng.
     * Không cập nhật gameData.bgmName.
     */
    function onBattleStart() {
        var manifest = (typeof bgmFileManifest !== 'undefined') ? bgmFileManifest : null;
        _preBattlePath = _currentPath;
        if (!_enabled) {
            stop();
            return;
        }
        if (!manifest || !manifest['战斗'] || !_audio) return;
        var picked = _pickRandom(manifest['战斗']);
        if (!picked) return;
        play(picked);
    }

    /**
     * onBattleEnd()
     * Khôi phục BGM trước trận chiến; nếu đã tắt thì stop(). Xóa rỗng _preBattlePath.
     */
    function onBattleEnd() {
        var path = _preBattlePath;
        _preBattlePath = '';
        // Đặt lại trạng thái đang hoạt động để lần updateByTone kế tiếp chọn lại nhạc
        _activeMood = null;
        _activeLocation = null;
        if (!_enabled) {
            stop();
            return;
        }
        if (path) {
            resume(path);
        } else {
            stop();
        }
    }

    /**
     * setEnabled(bool)
     * Thiết lập trạng thái bật/tắt, đồng bộ sang gameData.bgmEnabled.
     */
    function setEnabled(bool) {
        _enabled = !!bool;
        var gd = _gameData();
        if (gd) gd.bgmEnabled = _enabled;
        if (!_enabled) {
            stop();
        } else {
            // Khôi phục phát: ưu tiên dùng gameData.bgmName
            var name = gd && gd.bgmName ? gd.bgmName : '';
            if (name) {
                resume(name);
            }
        }
    }

    /**
     * setVolume(val)
     * Thiết lập âm lượng (0.0~1.0), đồng bộ sang _audio.volume và gameData.bgmVolume.
     */
    function setVolume(val) {
        val = Math.max(0, Math.min(1, parseFloat(val) || 0));
        _volume = val;
        if (_audio) _audio.volume = val;
        var gd = _gameData();
        if (gd) gd.bgmVolume = val;
    }

    /** getEnabled() - Trả về trạng thái bật hiện tại */
    function getEnabled() { return _enabled; }

    /** getVolume() - Trả về âm lượng hiện tại */
    function getVolume()  { return _volume;  }

    /** getPlayingPath() - Trả về đường dẫn đang phát hiện tại */
    function getPlayingPath() { return _currentPath; }

    // ── Gắn vào toàn cục ────────────────────────────────────────────
    window.bgmManager = {
        init:           init,
        play:           play,
        stop:           stop,
        resume:         resume,
        updateByTone:   updateByTone,
        onBattleStart:  onBattleStart,
        onBattleEnd:    onBattleEnd,
        setEnabled:     setEnabled,
        setVolume:      setVolume,
        getEnabled:     getEnabled,
        getVolume:      getVolume,
        getPlayingPath: getPlayingPath
    };

    console.log('[bgm-manager] Đã tải');
})();
