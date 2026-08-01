// ==============================================================
// لعبة الأرقام - JavaScript كامل
// ==============================================================

// ==============================================================
// متغيرات عامة
// ==============================================================

let currentMode = null; // 'local' | 'server'
let socket = null;
let serverConnected = false;
let serverRoomId = null;
let serverMyName = '';

// متغيرات اللعبة المحلية
let localGame = {
    mySecret: '',
    targetSecret: '',
    myName: '',
    guesses: [],
    isMyTurn: true,
    gameStarted: false,
    gameOver: false,
    isComputerThinking: false
};

// ==============================================================
// اختيار الوضع
// ==============================================================

function startGame(mode) {
    currentMode = mode;
    document.getElementById('modeSelector').classList.add('hidden');

    if (mode === 'local') {
        document.getElementById('localArea').classList.remove('hidden');
        document.getElementById('serverArea').classList.add('hidden');
        document.querySelector('.subtitle').textContent = '✦ العب ضد الكمبيوتر ✦';
        addLog('💻 وضع اللعب المحلي - ضد الكمبيوتر', 'log-info', 'mainLog');
    } else {
        document.getElementById('serverArea').classList.remove('hidden');
        document.getElementById('localArea').classList.add('hidden');
        document.querySelector('.subtitle').textContent = '✦ العب مع الأصدقاء عبر الخادم ✦';
        addLog('🌐 وضع الخادم - اتصل بالخادم أولاً', 'log-info', 'mainLog');
        initServer();
    }
}

// ==============================================================
// العودة للقائمة
// ==============================================================

function backToMenu() {
    if (currentMode === 'local') {
        resetLocalGame();
    }
    document.getElementById('localArea').classList.add('hidden');
    document.getElementById('serverArea').classList.add('hidden');
    document.getElementById('modeSelector').classList.remove('hidden');
    document.querySelector('.subtitle').textContent = '✦ خمن الرقم السري ✦';
    addLog('🏠 العودة للقائمة الرئيسية', 'log-info', 'mainLog');
}

// ==============================================================
// دوال مساعدة للسجل
// ==============================================================

function addLog(msg, cls = '', targetId = 'mainLog') {
    const log = document.getElementById(targetId);
    if (!log) return;
    const div = document.createElement('div');
    div.className = cls;
    div.textContent = msg;
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
}

function clearLog(targetId) {
    const log = document.getElementById(targetId);
    if (!log) return;
    log.innerHTML = '';
}

// ==============================================================
// 🌐 وضع الخادم
// ==============================================================

function initServer() {
    // تحميل Socket.IO من CDN
    const script = document.createElement('script');
    script.src = 'https://cdn.socket.io/4.7.2/socket.io.min.js';
    document.head.appendChild(script);

    script.onload = function() {
        document.getElementById('connectBtn').disabled = false;
        document.getElementById('serverStatus').textContent = '✅ جاهز للاتصال';
        document.getElementById('serverStatus').style.color = '#38ef7d';
        addLog('✅ Socket.IO جاهز! اضغط "الاتصال بالخادم"', 'log-ok', 'mainLog');
    };

    script.onerror = function() {
        document.getElementById('serverStatus').textContent = '❌ فشل تحميل Socket.IO - تحقق من الاتصال بالإنترنت';
        document.getElementById('serverStatus').style.color = '#ff6b6b';
        addLog('❌ فشل تحميل Socket.IO', 'log-no', 'mainLog');
    };
}

function connectToServer() {
    const name = document.getElementById('serverName').value.trim() || 'لاعب';
    const secret = document.getElementById('serverSecret').value.trim();

    if (secret.length !== 3 || !/^\d{3}$/.test(secret)) {
        alert('⚠️ الرقم السري 3 أرقام');
        return;
    }

    serverMyName = name;

    try {
        socket = io();

        socket.on('connect', () => {
            serverConnected = true;
            document.getElementById('serverStatus').textContent = '🟢 متصل بالخادم';
            document.getElementById('serverStatus').style.color = '#38ef7d';
            document.getElementById('connectBtn').disabled = true;
            document.getElementById('connectBtn').textContent = '✅ متصل';
            document.getElementById('createRoomBtn').disabled = false;
            document.getElementById('joinRoomBtn').disabled = false;
            addLog('✅ تم الاتصال بالخادم', 'log-ok', 'mainLog');
        });

        socket.on('disconnect', () => {
            serverConnected = false;
            document.getElementById('serverStatus').textContent = '🔴 غير متصل';
            document.getElementById('serverStatus').style.color = '#ff6b6b';
            document.getElementById('connectBtn').disabled = false;
            document.getElementById('connectBtn').textContent = '🔗 الاتصال بالخادم';
            document.getElementById('createRoomBtn').disabled = true;
            document.getElementById('joinRoomBtn').disabled = true;
            addLog('❌ انقطع الاتصال بالخادم', 'log-no', 'mainLog');
        });

        socket.on('system_message', (msg) => {
            addLog('📢 ' + msg, 'log-info', 'serverLog');
        });

        socket.on('error', (msg) => {
            alert('❌ ' + msg);
            addLog('❌ ' + msg, 'log-no', 'serverLog');
        });

        // أحداث الغرفة
        socket.on('room_created', (roomId) => {
            serverRoomId = roomId;
            document.getElementById('serverRoomDisplay').textContent = roomId;
            document.getElementById('serverGameArea').classList.remove('hidden');
            document.getElementById('serverArea').classList.add('hidden');
            addLog('✅ الغرفة ' + roomId + ' تم إنشاؤها!', 'log-ok', 'serverLog');
            addLog('📢 شارك هذا الرمز مع أصدقائك', 'log-info', 'serverLog');
        });

        socket.on('room_joined', (roomId) => {
            serverRoomId = roomId;
            document.getElementById('serverRoomDisplay').textContent = roomId;
            document.getElementById('serverGameArea').classList.remove('hidden');
            document.getElementById('serverArea').classList.add('hidden');
            addLog('✅ دخلت الغرفة ' + roomId, 'log-ok', 'serverLog');
        });

        socket.on('update_players', (players) => {
            const select = document.getElementById('serverTargets');
            const current = select.value;
            select.innerHTML = '<option value="">-- اختر لاعب --</option>';
            document.getElementById('serverPlayerCount').textContent = players.length;

            players.forEach(p => {
                if (p.id !== socket.id) {
                    const opt = document.createElement('option');
                    opt.value = p.id;
                    opt.textContent = '👤 ' + p.name;
                    select.appendChild(opt);
                }
            });

            if ([...select.options].some(o => o.value === current)) {
                select.value = current;
            }

            const names = players.map(p => p.name).join('، ');
            document.getElementById('serverPlayersList').textContent = '👥 اللاعبون: ' + (names || 'لا يوجد لاعبين');

            if (players.length === 1) {
                addLog('⏳ ينتظر لاعبين آخرين...', 'log-info', 'serverLog');
            }
        });

        socket.on('game_update', (data) => {
            const cls = data.result.includes('صح') ? 'log-ok' : 'log-no';
            addLog('🧐 ' + data.from + ' خمن "' + data.guess + '" ضد ' + data.target + ' 👉 ' + data.result, cls,
            'serverLog');
            if (data.isWin) {
                addLog('🎉 ' + data.from + ' فاز!', 'log-gold', 'serverLog');
                addLog('😔 ' + data.target + ' خسر!', 'log-no', 'serverLog');
            }
        });

        // إرسال بيانات الاتصال
        socket.emit('connect_server', { name: name, secret: secret });

    } catch (e) {
        alert('❌ فشل الاتصال بالخادم: ' + e.message);
        addLog('❌ ' + e.message, 'log-no', 'mainLog');
    }
}

function createServerRoom() {
    if (!serverConnected) {
        alert('⚠️ اتصل بالخادم أولاً');
        return;
    }
    socket.emit('create_room', { name: serverMyName });
    addLog('📤 جاري إنشاء الغرفة...', 'log-info', 'serverLog');
}

function joinServerRoom() {
    if (!serverConnected) {
        alert('⚠️ اتصل بالخادم أولاً');
        return;
    }
    const roomId = document.getElementById('joinRoomCode').value.trim().toUpperCase();
    if (roomId.length !== 5) {
        alert('⚠️ رمز الغرفة 5 أحرف');
        return;
    }
    socket.emit('join_room', { roomId: roomId, name: serverMyName });
    addLog('📤 جاري الانضمام إلى ' + roomId + '...', 'log-info', 'serverLog');
}

function sendServerGuess() {
    if (!serverConnected) {
        alert('⚠️ غير متصل بالخادم');
        return;
    }
    const targetId = document.getElementById('serverTargets').value;
    const guess = document.getElementById('serverGuess').value.trim();

    if (!targetId) {
        alert('⚠️ اختر لاعباً');
        return;
    }
    if (guess.length !== 3 || !/^\d{3}$/.test(guess)) {
        alert('⚠️ أدخل 3 أرقام');
        return;
    }

    socket.emit('make_guess', { targetId, guess });
    document.getElementById('serverGuess').value = '';
}

function leaveServerRoom() {
    if (confirm('مغادرة الغرفة؟')) {
        if (socket) socket.disconnect();
        location.reload();
    }
}

// ==============================================================
// 💻 وضع اللعب المحلي
// ==============================================================

function startLocalGame() {
    const name = document.getElementById('localName').value.trim() || 'لاعب';
    const secret = document.getElementById('localSecret').value.trim();

    if (secret.length !== 3 || !/^\d{3}$/.test(secret)) {
        alert('⚠️ الرقم السري 3 أرقام');
        return;
    }

    localGame.myName = name;
    localGame.mySecret = secret;
    localGame.guesses = [];
    localGame.gameStarted = true;
    localGame.gameOver = false;
    localGame.isMyTurn = true;
    localGame.isComputerThinking = false;

    // توليد رقم الكمبيوتر
    localGame.targetSecret = String(Math.floor(100 + Math.random() * 900));
    while (localGame.targetSecret === localGame.mySecret) {
        localGame.targetSecret = String(Math.floor(100 + Math.random() * 900));
    }

    document.getElementById('localArea').classList.add('hidden');
    document.getElementById('localGameArea').classList.remove('hidden');
    document.getElementById('localMySecret').textContent = '***';
    document.getElementById('localMySecret').className = 'secret-display';
    document.getElementById('localPlayerName').textContent = localGame.myName + ' (أنت)';

    clearLog('localLog');
    addLog('🤖 الكمبيوتر اختار رقمه السري! ابدأ التخمين', 'log-info', 'localLog');
    addLog('🎯 خمن رقم الكمبيوتر', 'log-gold', 'localLog');

    document.getElementById('localTurnIndicator').textContent = '⏳ دورك!';
    document.getElementById('localTurnIndicator').className = 'turn-indicator active';

    updateLocalGuessGrid();
    document.getElementById('localGuess').focus();
}

function makeLocalGuess() {
    if (!localGame.gameStarted || localGame.gameOver) {
        alert('⚠️ انتهت اللعبة! ابدأ لعبة جديدة');
        return;
    }

    if (localGame.isComputerThinking) {
        alert('⏳ الكمبيوتر يفكر...');
        return;
    }

    const guess = document.getElementById('localGuess').value.trim();
    if (guess.length !== 3 || !/^\d{3}$/.test(guess)) {
        alert('⚠️ أدخل 3 أرقام');
        return;
    }

    document.getElementById('localGuess').value = '';

    // حساب النتيجة
    let correct = 0;
    for (let i = 0; i < 3; i++) {
        if (guess[i] === localGame.targetSecret[i]) correct++;
    }

    const isWin = correct === 3;
    const resultText = isWin ? '🎉 فوز! كل الأرقام صحيحة' :
                       correct > 0 ? correct + ' ✅ صح' : '❌ مفيش';

    localGame.guesses.push({
        guess: guess,
        result: resultText,
        correct: correct,
        isWin: isWin,
        from: 'أنت'
    });

    addLog('🧐 أنت خمنت "' + guess + '" 👉 ' + resultText,
        isWin ? 'log-gold' : (correct > 0 ? 'log-ok' : 'log-no'), 'localLog');

    if (isWin) {
        localGame.gameOver = true;
        addLog('🎉 أنت فزت! 🎉', 'log-gold', 'localLog');
        document.getElementById('localMySecret').textContent = localGame.targetSecret;
        document.getElementById('localMySecret').className = 'secret-display revealed';
        document.getElementById('localTurnIndicator').textContent = '🏆 أنت الفائز!';
        document.getElementById('localTurnIndicator').className = 'turn-indicator';
        updateLocalGuessGrid();
        return;
    }

    updateLocalGuessGrid();

    // دور الكمبيوتر
    localGame.isMyTurn = false;
    localGame.isComputerThinking = true;
    document.getElementById('localTurnIndicator').textContent = '⏳ الكمبيوتر يفكر...';
    document.getElementById('localTurnIndicator').className = 'turn-indicator';

    setTimeout(() => {
        computerLocalGuess();
    }, 800 + Math.random() * 1200);
}

function computerLocalGuess() {
    if (!localGame.gameStarted || localGame.gameOver) {
        localGame.isComputerThinking = false;
        return;
    }

    let guess = '';
    let attempts = 0;
    do {
        guess = String(Math.floor(100 + Math.random() * 900));
        attempts++;
    } while (localGame.guesses.some(g => g.guess === guess) && attempts < 20);

    let correct = 0;
    for (let i = 0; i < 3; i++) {
        if (guess[i] === localGame.mySecret[i]) correct++;
    }

    const isWin = correct === 3;
    const resultText = isWin ? '🎉 فوز! كل الأرقام صحيحة' :
                       correct > 0 ? correct + ' ✅ صح' : '❌ مفيش';

    localGame.guesses.push({
        guess: guess,
        result: resultText,
        correct: correct,
        isWin: isWin,
        from: 'الكمبيوتر'
    });

    addLog('🤖 الكمبيوتر خمن "' + guess + '" 👉 ' + resultText,
        isWin ? 'log-gold' : (correct > 0 ? 'log-ok' : 'log-no'), 'localLog');

    if (isWin) {
        localGame.gameOver = true;
        addLog('😔 الكمبيوتر فاز!', 'log-no', 'localLog');
        document.getElementById('localMySecret').textContent = localGame.mySecret;
        document.getElementById('localMySecret').className = 'secret-display revealed';
        document.getElementById('localTurnIndicator').textContent = '😔 خسرت! الكمبيوتر فاز';
        document.getElementById('localTurnIndicator').className = 'turn-indicator';
        updateLocalGuessGrid();
        localGame.isComputerThinking = false;
        return;
    }

    localGame.isMyTurn = true;
    localGame.isComputerThinking = false;
    document.getElementById('localTurnIndicator').textContent = '⏳ دورك!';
    document.getElementById('localTurnIndicator').className = 'turn-indicator active';
    addLog('🎯 دورك الآن!', 'log-info', 'localLog');
    updateLocalGuessGrid();
    document.getElementById('localGuess').focus();
}

function updateLocalGuessGrid() {
    const container = document.getElementById('localGuessGrid');
    container.innerHTML = '';

    if (localGame.guesses.length === 0) {
        container.innerHTML =
            '<div style="color:rgba(255,255,255,0.15);font-size:13px;width:100%;text-align:center;">لا توجد تخمينات بعد</div>';
        return;
    }

    localGame.guesses.forEach((g) => {
        const div = document.createElement('div');
        div.className = 'guess-item';

        if (g.isWin) {
            div.classList.add('perfect');
        } else if (g.correct > 0) {
            div.classList.add('correct');
        } else {
            div.classList.add('wrong');
        }

        const emoji = g.from === 'الكمبيوتر' ? '🤖' : '👤';
        const shortResult = g.isWin ? '🎯 فوز' : (g.correct > 0 ? g.correct + ' صح' : '✖');

        div.innerHTML = `
            <span>${emoji}</span>
            <span style="font-weight:bold;letter-spacing:2px;">${g.guess}</span>
            <span class="badge">${shortResult}</span>
        `;

        container.appendChild(div);
    });

    container.scrollTop = container.scrollHeight;
}

function resetLocalGame() {
    if (!localGame.gameStarted) return;
    localGame.gameStarted = false;
    localGame.gameOver = false;
    localGame.guesses = [];
    document.getElementById('localGameArea').classList.add('hidden');
    document.getElementById('localArea').classList.remove('hidden');
    clearLog('localLog');
    document.getElementById('localGuessGrid').innerHTML =
        '<div style="color:rgba(255,255,255,0.15);font-size:13px;width:100%;text-align:center;">لا توجد تخمينات بعد</div>';
    document.getElementById('localGuess').value = '';
    addLog('🔄 تم reset اللعبة', 'log-info', 'mainLog');
}

// ==============================================================
// اختصارات لوحة المفاتيح
// ==============================================================

document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        if (currentMode === 'local') {
            const guessInput = document.getElementById('localGuess');
            if (guessInput && document.getElementById('localGameArea').classList.contains('hidden') === false) {
                makeLocalGuess();
            }
        }
        if (currentMode === 'server') {
            const guessInput = document.getElementById('serverGuess');
            if (guessInput && document.getElementById('serverGameArea').classList.contains('hidden') === false) {
                sendServerGuess();
            }
        }
    }
});

console.log('🎯 لعبة الأرقام جاهزة!');
console.log('💻 وضع محلي ضد الكمبيوتر');
console.log('🌐 وضع خادم مع الأصدقاء');