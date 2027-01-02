const TOTAL_NUMBERS = TombalaRules.total;
let round = TombalaRules.start();
let isAnimating = false;
let shuffleInterval = null;
let gameOverTimeout = null;
let autoDrawActive = false;
let autoDrawTimeout = null;
let voiceEnabled = Boolean(window.speechSynthesis && window.SpeechSynthesisUtterance);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// Sound Manager using Web Audio API
class SoundManager {
    constructor() {
        this.ctx = null;
        this.enabled = Boolean(window.AudioContext || window.webkitAudioContext);
    }

    resume() {
        if (!this.enabled) return;
        if (!this.ctx) {
            try {
                this.ctx = new (window.AudioContext || window.webkitAudioContext)();
            } catch {
                this.enabled = false;
                disableSound('sfx-btn');
                return;
            }
        }
        if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    }

    playTone(freq, type, duration, startTime = 0) {
        if (!this.enabled) return;
        this.resume();
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime + startTime);

        gain.gain.setValueAtTime(0.1, this.ctx.currentTime + startTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + startTime + duration);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(this.ctx.currentTime + startTime);
        osc.stop(this.ctx.currentTime + startTime + duration);
    }

    playClick() {
        // High frequency "click"
        this.playTone(800, 'sine', 0.1);
    }

    playRoll() {
        // Low frequency "tick"
        this.playTone(200, 'triangle', 0.05);
    }

    playWin() {
        // "Ta-da" chord
        this.playTone(523.25, 'sine', 0.6, 0);   // C5
        this.playTone(659.25, 'sine', 0.6, 0.1); // E5
        this.playTone(783.99, 'sine', 0.8, 0.2); // G5 (Longer)
    }
}

const audio = new SoundManager();

function disableSound(id) {
    const button = document.getElementById(id);
    button.disabled = true;
    button.setAttribute('aria-pressed', 'false');
    button.title = 'Bu tarayıcı desteklemiyor.';
    button.querySelector('.icon').textContent = '🔇';
}

document.addEventListener('DOMContentLoaded', () => {
    initBoard();
    document.getElementById('create-cards-btn').addEventListener('click', generateAndShowCards);
    document.getElementById('skip-cards-btn').addEventListener('click', skipToGame);
    document.getElementById('setup-btn').addEventListener('click', () => requestReset(true));
    document.getElementById('start-btn').addEventListener('click', startGame);
    document.getElementById('draw-btn').addEventListener('click', drawNumber);
    document.getElementById('auto-draw-btn').addEventListener('click', toggleAutoDraw);
    document.getElementById('voice-btn').addEventListener('click', toggleVoice);
    document.getElementById('sfx-btn').addEventListener('click', toggleSFX);
    document.getElementById('reset-btn').addEventListener('click', () => requestReset(false));
    document.getElementById('back-btn').addEventListener('click', () => requestReset(true));
    document.getElementById('review-btn').addEventListener('click', closeModal);
    document.getElementById('new-game-btn').addEventListener('click', () => { closeModal(); resetGameUI(); });
    if (!audio.enabled) disableSound('sfx-btn');
    if (!voiceEnabled) {
        disableSound('voice-btn');
        document.getElementById('speaker-select').disabled = true;
    }
    document.getElementById('player-count').addEventListener('keydown', event => {
        if (event.key === 'Enter' && !event.repeat) generateAndShowCards();
    });
    document.getElementById('modal').addEventListener('close', () => {
        document.getElementById('modal').classList.add('hidden');
        if (!round.remaining.length) document.getElementById('reset-btn').focus();
    });
    document.addEventListener('visibilitychange', () => {
        if (document.hidden && autoDrawActive) {
            stopAutoDraw();
            announce('Sekme değiştiği için otomatik çekiliş durdu.');
        }
    });

    // Add click sounds to all buttons
    document.body.addEventListener('click', (e) => {
        if (e.target.closest('button')) {
            audio.playClick();
        }
    });
});

function initBoard() {
    const board = document.getElementById('board');
    board.innerHTML = '';

    for (let i = 1; i <= TOTAL_NUMBERS; i++) {
        const numDiv = document.createElement('div');
        numDiv.classList.add('number');
        numDiv.id = `num-${i}`;
        numDiv.textContent = i;
        board.appendChild(numDiv);
    }
}

// Setup & Card Generation
function generateAndShowCards() {
    const countInput = document.getElementById('player-count');
    const count = countInput.valueAsNumber;
    if (!countInput.reportValidity()) return;

    const cardsGrid = document.getElementById('generated-cards-grid');
    const links = document.getElementById('card-link-list');
    cardsGrid.replaceChildren();
    links.replaceChildren();
    document.getElementById('card-links').hidden = false;

    for (let i = 1; i <= count; i++) {
        const cardNumbers = TombalaRules.createCard();
        const cardElement = createCardElement(i, cardNumbers);
        const link = document.createElement('a');
        link.href = './kart.html#' + TombalaRules.cardCode(i, cardNumbers);
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = 'Oyuncu ' + i + ' kartını aç ↗';
        link.setAttribute('aria-label', 'Oyuncu ' + i + ' kartını yeni sekmede aç');
        links.appendChild(link.cloneNode(true));
        cardElement.appendChild(link);
        cardsGrid.appendChild(cardElement);
    }

    document.getElementById('setup-section').classList.add('hidden');
    document.getElementById('cards-section').classList.remove('hidden');
    document.getElementById('cards-title').focus();
}

function createCardElement(playerIndex, numbers) {
    const card = document.createElement('div');
    card.classList.add('player-card');

    const title = document.createElement('h3');
    title.textContent = `Oyuncu ${playerIndex}`;
    card.appendChild(title);

    const grid = document.createElement('div');
    grid.classList.add('card-numbers');

    numbers.forEach(num => {
        const numEl = document.createElement('div');
        numEl.classList.add('card-num');
        numEl.textContent = num;
        grid.appendChild(numEl);
    });

    card.appendChild(grid);
    return card;
}

function skipToGame() {
    document.getElementById('setup-section').classList.add('hidden');
    startGame();
}

function startGame() {
    document.getElementById('cards-section').classList.add('hidden');
    document.getElementById('game-section').classList.remove('hidden');
    document.getElementById('draw-btn').focus();
}

function announce(text) {
    document.getElementById('draw-status').textContent = text;
}

function requestReset(toSetup) {
    const hasCards = !document.getElementById('card-links').hidden;
    const hasProgress = isAnimating || round.drawn.length > 0;
    const message = toSetup
        ? 'Çekiliş geçmişi ve oluşturulan kart bağlantıları temizlensin mi?'
        : 'Çekiliş sıfırlansın mı? Oyuncular kartlarındaki işaretleri ayrıca temizlemeli.';
    if ((hasProgress || (toSetup && hasCards)) && !confirm(message)) return;
    resetGameUI();
    if (toSetup) {
        document.getElementById('game-section').classList.add('hidden');
        document.getElementById('cards-section').classList.add('hidden');
        document.getElementById('setup-section').classList.remove('hidden');
        document.getElementById('generated-cards-grid').replaceChildren();
        document.getElementById('card-link-list').replaceChildren();
        document.getElementById('card-links').hidden = true;
        document.getElementById('player-count').focus();
    }
}

function resetGameUI() {
    clearInterval(shuffleInterval);
    clearTimeout(gameOverTimeout);
    stopAutoDraw();
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    round = TombalaRules.start();
    isAnimating = false;
    document.getElementById('current-number').textContent = '--';
    document.getElementById('draw-current').textContent = '-';
    document.getElementById('draw-previous').textContent = '-';
    document.getElementById('draw-log').textContent = 'Henüz sayı çekilmedi.';
    document.getElementById('remaining-count').textContent = TOTAL_NUMBERS;
    document.querySelectorAll('.number').forEach(cell => cell.classList.remove('active', 'recent'));
    document.getElementById('draw-btn').removeAttribute('aria-busy');
    document.getElementById('draw-btn').disabled = false;
    document.getElementById('auto-draw-btn').disabled = false;
    document.getElementById('draw-btn').focus();
    announce('Çekiliş sıfırlandı.');
}

function stopAutoDraw() {
    autoDrawActive = false;
    clearTimeout(autoDrawTimeout);
    const btn = document.getElementById('auto-draw-btn');
    btn.innerHTML = '<span class="icon">⚡</span> Otomatik Çekiliş';
    btn.setAttribute('aria-pressed', 'false');
}

function toggleAutoDraw() {
    if (autoDrawActive) {
        stopAutoDraw();
        return;
    }
    if (!round.remaining.length) return;
    autoDrawActive = true;
    const btn = document.getElementById('auto-draw-btn');
    btn.innerHTML = '<span class="icon">⏸️</span> Otomatiği Durdur';
    btn.setAttribute('aria-pressed', 'true');
    if (!isAnimating) drawNumber();
}

// Optional speech can fail when a device has no usable voice service.
function withVoice(action) {
    if (!voiceEnabled) return;
    try { action(); }
    catch {
        voiceEnabled = false;
        disableSound('voice-btn');
        document.getElementById('speaker-select').disabled = true;
    }
}

// Unlock TTS for mobile browsers (iOS/Android)
function unlockTTS() {
    if (!voiceEnabled) return;
    // Create a silent utterance to 'warm up' the engine
    const utterance = new SpeechSynthesisUtterance('');
    window.speechSynthesis.speak(utterance);

    // Prepare voices
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
        window.speechSynthesis.onvoiceschanged = () => {
            window.speechSynthesis.getVoices();
        };
    }
}

function drawNumber() {
    if (isAnimating || !round.remaining.length) return;
    clearTimeout(autoDrawTimeout);
    withVoice(unlockTTS);
    isAnimating = true;
    // Keep keyboard focus on the manual button while its draw is in flight.
    document.getElementById('draw-btn').setAttribute('aria-busy', 'true');
    if (reducedMotion.matches) {
        finalizeDraw();
        return;
    }

    // Animation effect
    const display = document.getElementById('current-number');
    let counter = 0;
    const maxShuffles = 10;

    shuffleInterval = setInterval(() => {
        const randomPreview = round.remaining[Math.floor(Math.random() * round.remaining.length)];
        display.textContent = randomPreview;

        // Play roll sound
        if (counter % 2 === 0) audio.playRoll();

        counter++;

        if (counter >= maxShuffles) {
            clearInterval(shuffleInterval);
            finalizeDraw();
        }
    }, 50);
}

function toggleVoice() {
    voiceEnabled = !voiceEnabled;
    const btn = document.getElementById('voice-btn');
    btn.setAttribute('aria-pressed', String(voiceEnabled));
    if (voiceEnabled) {
        btn.innerHTML = '<span class="icon">🔊</span> <span>Spiker</span>';
        btn.classList.remove('btn-secondary');
        btn.classList.add('btn-primary');
    } else {
        voiceEnabled = false;
        if (window.speechSynthesis) window.speechSynthesis.cancel();
        btn.innerHTML = '<span class="icon">🔇</span> <span>Spiker</span>';
        btn.classList.remove('btn-primary');
        btn.classList.add('btn-secondary');
    }
}

function toggleSFX() {
    audio.enabled = !audio.enabled;
    const btn = document.getElementById('sfx-btn');
    btn.setAttribute('aria-pressed', String(audio.enabled));
    if (audio.enabled) {
        btn.innerHTML = '<span class="icon">🎵</span> <span>Efektler</span>';
        btn.classList.remove('btn-secondary');
        btn.classList.add('btn-primary');
    } else {
        btn.innerHTML = '<span class="icon">🔇</span> <span>Efektler</span>';
        btn.classList.remove('btn-primary');
        btn.classList.add('btn-secondary');
    }
}

function speakNumber(number) {
    if (!voiceEnabled || !window.speechSynthesis) return;

    // Check Speaker Mode
    const speakerMode = document.getElementById('speaker-select')?.value || 'simple';
    let textToSpeak = number.toString();

    if (speakerMode === 'fun' && typeof getPhraseForNumber === 'function') {
        textToSpeak = getPhraseForNumber(number);
    }

    // Cancel any current speech to prevent queue backup
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(textToSpeak);

    // Voice Optimization
    // Try to find a better voice than default
    const voices = window.speechSynthesis.getVoices();
    const preferredVoice = voices.find(v => v.name.includes("Google") && v.lang.includes("tr")) ||
        voices.find(v => v.name.includes("Yelda") && v.lang.includes("tr")) ||
        voices.find(v => v.lang === "tr-TR");

    if (preferredVoice) {
        utterance.voice = preferredVoice;
    }

    utterance.lang = 'tr-TR';

    // Human-like tuning
    utterance.rate = 0.9;  // Slightly slower is clearer
    utterance.pitch = 1.0; // Natural pitch
    utterance.volume = 1.0;

    // Error handling
    utterance.onerror = (e) => {
        console.warn("TTS Error:", e);
    };

    // Keep reference to prevent garbage collection (iOS Safari Bug)
    window._lastUtterance = utterance;
    window.speechSynthesis.speak(utterance);
}

function finalizeDraw() {
    if (!isAnimating || !round.remaining.length) return;
    round = TombalaRules.draw(round);
    const selectedNumber = round.drawn[round.drawn.length - 1];
    isAnimating = false;
    document.getElementById('draw-btn').removeAttribute('aria-busy');
    updateUI(selectedNumber);
    audio.playWin();
    withVoice(() => speakNumber(selectedNumber));

    // Auto Draw Logic
    if (autoDrawActive && round.remaining.length > 0) {
        if (autoDrawTimeout) clearTimeout(autoDrawTimeout);

        const intervalSelect = document.getElementById('auto-draw-interval');
        // Default to 5 seconds if issue, and ensure min 1 sec (1000ms) safety
        let seconds = intervalSelect ? parseInt(intervalSelect.value) : 5;
        if (isNaN(seconds)) seconds = 5;

        const delay = Math.max(seconds * 1000, 1000);

        autoDrawTimeout = setTimeout(() => {
            if (autoDrawActive) drawNumber();
        }, delay);
    }

    if (round.remaining.length === 0) {
        document.getElementById('draw-btn').disabled = true;
        document.getElementById('auto-draw-btn').disabled = true;
        gameOverTimeout = setTimeout(showGameOver, 1000);
        stopAutoDraw();
    }
}

function updateUI(number) {
    // Main Display
    document.getElementById('current-number').textContent = number;
    document.getElementById('remaining-count').textContent = round.remaining.length;

    document.getElementById('draw-log').textContent = round.drawn.join(', ');
    announce('Çekilen sayı ' + number + '. Kalan ' + round.remaining.length + '.');

    // History Update
    const currentNum = round.drawn[round.drawn.length - 1];
    document.getElementById('draw-current').textContent = currentNum;

    // Previous Drawn (if exists)
    if (round.drawn.length > 1) {
        const prevNum = round.drawn[round.drawn.length - 2];
        document.getElementById('draw-previous').textContent = prevNum;

        // Remove 'recent' class from previous on board
        const prevEl = document.getElementById(`num-${prevNum}`);
        if (prevEl) prevEl.classList.remove('recent');
    } else {
        document.getElementById('draw-previous').textContent = '-';
    }

    // Board Update
    const boardEl = document.getElementById(`num-${number}`);
    if (boardEl) {
        boardEl.classList.add('active', 'recent');
    }
}

function showGameOver() {
    const modal = document.getElementById('modal');
    if (round.remaining.length || !modal.showModal) return;
    modal.classList.remove('hidden');
    modal.classList.add('show');
    modal.showModal();
}

function closeModal() {
    document.getElementById('modal').close();
    document.getElementById('reset-btn').focus();
}
