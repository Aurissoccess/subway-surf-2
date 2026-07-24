/**
 * UIManager - Manages DOM UI screens, HUD score updates, modal states, and LocalStorage High Score.
 */
export class UIManager {
  constructor(game) {
    this.game = game;

    // DOM Elements
    this.elMenuScreen = document.getElementById('menu-screen');
    this.elPauseScreen = document.getElementById('pause-screen');
    this.elGameOverScreen = document.getElementById('game-over-screen');
    this.elHud = document.getElementById('hud');

    // Stats Elements
    this.elScoreText = document.getElementById('score-text');
    this.elCoinText = document.getElementById('coin-text');
    this.elMultiplierText = document.getElementById('multiplier-text');
    this.elSpeedBarFill = document.getElementById('speed-bar-fill');
    this.elMenuHighScore = document.getElementById('menu-highscore');

    // Game Over Stats
    this.elFinalScore = document.getElementById('final-score');
    this.elFinalCoins = document.getElementById('final-coins');
    this.elFinalDistance = document.getElementById('final-distance');
    this.elFinalHighScore = document.getElementById('final-highscore');
    this.elNewRecordBadge = document.getElementById('new-record-badge');

    // Buttons
    this.btnStart = document.getElementById('btn-start');
    this.btnPause = document.getElementById('btn-pause');
    this.btnSound = document.getElementById('btn-sound');
    this.soundIcon = document.getElementById('sound-icon');
    this.btnResume = document.getElementById('btn-resume');
    this.btnRestartPause = document.getElementById('btn-restart-pause');
    this.btnMenuPause = document.getElementById('btn-menu-pause');
    this.btnReplay = document.getElementById('btn-replay');
    this.btnMenuOver = document.getElementById('btn-menu-over');

    // High Score LocalStorage
    this.highScore = parseInt(localStorage.getItem('endless_runner_highscore') || '0', 10);
    this.updateHighScoreDisplay(this.highScore);

    this.bindEvents();
  }

  bindEvents() {
    this.btnStart.addEventListener('click', () => this.game.start());
    this.btnPause.addEventListener('click', () => this.game.pause());
    this.btnResume.addEventListener('click', () => this.game.resume());
    this.btnRestartPause.addEventListener('click', () => this.game.restart());
    this.btnMenuPause.addEventListener('click', () => this.game.showMenu());
    this.btnReplay.addEventListener('click', () => this.game.restart());
    this.btnMenuOver.addEventListener('click', () => this.game.showMenu());

    this.btnSound.addEventListener('click', () => {
      const isMuted = this.game.audio.toggleMute();
      this.soundIcon.textContent = isMuted ? '🔇' : '🔊';
    });

    // Touch Screen Helper Buttons
    const btnTouchUp = document.getElementById('touch-up');
    const btnTouchDown = document.getElementById('touch-down');
    const btnTouchLeft = document.getElementById('touch-left');
    const btnTouchRight = document.getElementById('touch-right');

    if (btnTouchUp) btnTouchUp.addEventListener('click', () => this.game.input.emit('jump'));
    if (btnTouchDown) btnTouchDown.addEventListener('click', () => this.game.input.emit('slide'));
    if (btnTouchLeft) btnTouchLeft.addEventListener('click', () => this.game.input.emit('left'));
    if (btnTouchRight) btnTouchRight.addEventListener('click', () => this.game.input.emit('right'));
  }

  updateHighScoreDisplay(val) {
    this.highScore = val;
    if (this.elMenuHighScore) {
      this.elMenuHighScore.textContent = this.padScore(val);
    }
  }

  padScore(num) {
    return Math.floor(num).toString().padStart(6, '0');
  }

  showMenu() {
    this.elMenuScreen.classList.remove('hidden');
    this.elPauseScreen.classList.add('hidden');
    this.elGameOverScreen.classList.add('hidden');
    this.elHud.classList.add('hidden');
    this.updateHighScoreDisplay(this.highScore);
  }

  showHud() {
    this.elMenuScreen.classList.add('hidden');
    this.elPauseScreen.classList.add('hidden');
    this.elGameOverScreen.classList.add('hidden');
    this.elHud.classList.remove('hidden');
  }

  showPause() {
    this.elPauseScreen.classList.remove('hidden');
  }

  hidePause() {
    this.elPauseScreen.classList.add('hidden');
  }

  showGameOver(score, coins, distance) {
    this.elHud.classList.add('hidden');
    this.elPauseScreen.classList.add('hidden');
    this.elGameOverScreen.classList.remove('hidden');

    const isNewRecord = score > this.highScore;
    if (isNewRecord) {
      this.highScore = Math.floor(score);
      localStorage.setItem('endless_runner_highscore', this.highScore.toString());
      this.elNewRecordBadge.classList.remove('hidden');
    } else {
      this.elNewRecordBadge.classList.add('hidden');
    }

    this.elFinalScore.textContent = this.padScore(score);
    this.elFinalCoins.textContent = coins.toString();
    this.elFinalDistance.textContent = Math.floor(distance) + ' m';
    this.elFinalHighScore.textContent = this.padScore(this.highScore);
  }

  updateHud(score, coins, multiplier, speedPercent) {
    this.elScoreText.textContent = this.padScore(score);
    this.elCoinText.textContent = coins.toString();
    this.elMultiplierText.textContent = multiplier + 'x';
    
    const pct = Math.min(100, Math.max(0, speedPercent * 100));
    this.elSpeedBarFill.style.width = pct + '%';
  }
}
