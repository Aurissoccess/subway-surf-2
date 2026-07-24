import * as THREE from 'three';
import { Player } from '../entities/Player.js';
import { TrackManager } from '../world/TrackManager.js';
import { Environment } from '../world/Environment.js';
import { CameraManager } from './CameraManager.js';
import { InputHandler } from './InputHandler.js';
import { AudioManager } from '../audio/AudioManager.js';
import { UIManager } from '../ui/UIManager.js';
import { OBSTACLE_TYPES } from '../entities/Obstacle.js';

export const GAME_STATES = {
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  GAME_OVER: 'GAME_OVER'
};

/**
 * Game Core - Main Game Controller, Loop, State Machine & AABB Collision Detection
 */
export class Game {
  constructor(container) {
    this.container = container;
    this.state = GAME_STATES.MENU;

    // Stats
    this.score = 0;
    this.coins = 0;
    this.distance = 0;
    this.multiplier = 1;
    this.gameSpeedMultiplier = 1.0;

    // Three.js Scene Setup
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.1,
      400
    );

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    // Audio & UI Managers
    this.audio = new AudioManager();
    this.ui = new UIManager(this);

    // Camera Controller
    this.cameraManager = new CameraManager(this.camera);

    // Environment & World
    this.environment = new Environment(this.scene);
    this.trackManager = new TrackManager(this.scene);

    // Player Entity
    this.player = new Player(this.scene);

    // Input Handler
    this.input = new InputHandler();
    this.bindInputs();

    // Clock
    this.clock = new THREE.Clock();

    // Window Resize handling
    window.addEventListener('resize', () => this.onWindowResize());

    // Initialize camera position
    this.cameraManager.reset(this.player.position);

    // Start Animation Loop
    this.animate();
  }

  bindInputs() {
    this.input.on('left', () => {
      if (this.state === GAME_STATES.PLAYING) this.player.moveLeft();
    });

    this.input.on('right', () => {
      if (this.state === GAME_STATES.PLAYING) this.player.moveRight();
    });

    this.input.on('jump', () => {
      if (this.state === GAME_STATES.PLAYING) {
        if (this.player.jump()) {
          this.audio.playJumpSound();
        }
      }
    });

    this.input.on('slide', () => {
      if (this.state === GAME_STATES.PLAYING) {
        if (this.player.slide()) {
          this.audio.playSlideSound();
        }
      }
    });

    this.input.on('pause', () => {
      if (this.state === GAME_STATES.PLAYING) {
        this.pause();
      } else if (this.state === GAME_STATES.PAUSED) {
        this.resume();
      }
    });

    this.input.on('action', () => {
      if (this.state === GAME_STATES.MENU) {
        this.start();
      } else if (this.state === GAME_STATES.GAME_OVER) {
        this.restart();
      }
    });
  }

  start() {
    this.state = GAME_STATES.PLAYING;
    this.score = 0;
    this.coins = 0;
    this.distance = 0;
    this.multiplier = 1;
    this.gameSpeedMultiplier = 1.0;

    this.player.reset();
    this.trackManager.clearAll();
    this.cameraManager.reset(this.player.position);

    this.ui.showHud();
    this.audio.startBGM();
    this.clock.start();
  }

  pause() {
    if (this.state !== GAME_STATES.PLAYING) return;
    this.state = GAME_STATES.PAUSED;
    this.ui.showPause();
    this.audio.stopBGM();
  }

  resume() {
    if (this.state !== GAME_STATES.PAUSED) return;
    this.state = GAME_STATES.PLAYING;
    this.ui.hidePause();
    this.audio.startBGM();
    this.clock.getDelta(); // Reset clock delta gap
  }

  restart() {
    this.start();
  }

  showMenu() {
    this.state = GAME_STATES.MENU;
    this.ui.showMenu();
    this.audio.stopBGM();
  }

  gameOver() {
    this.state = GAME_STATES.GAME_OVER;
    this.audio.stopBGM();
    this.audio.playCrashSound();
    this.cameraManager.triggerShake(0.8);

    this.ui.showGameOver(this.score, this.coins, this.distance);
  }

  update(delta) {
    if (this.state !== GAME_STATES.PLAYING) return;

    // Cap maximum delta to prevent large physics jumps
    const safeDelta = Math.min(delta, 0.05);

    // 1. Calculate Progression Speed Scaling
    this.distance = this.player.position.z;
    this.gameSpeedMultiplier = 1.0 + Math.min(1.5, Math.floor(this.distance / 80) * 0.08);

    // 2. Update Player Mechanics & Position
    this.player.update(safeDelta, this.gameSpeedMultiplier);

    // 3. Update Procedural World Chunks, Obstacles, and Coins
    this.trackManager.update(this.distance, safeDelta, this.player.position);

    // 4. Update Dynamic Sunlight & Camera Follow
    this.environment.updateLightPosition(this.distance);
    this.cameraManager.update(this.player.position, safeDelta, this.gameSpeedMultiplier);

    // 5. Collision Detection
    this.checkCollisions();

    // 6. Score Calculation & UI Updates
    this.score = Math.floor((this.distance * 2.5) + (this.coins * 50));
    const speedPercent = (this.gameSpeedMultiplier - 1.0) / 1.5;
    this.ui.updateHud(this.score, this.coins, this.multiplier, speedPercent);
  }

  checkCollisions() {
    const playerBox = this.player.boundingBox;

    // --- AABB Check Obstacles ---
    for (let i = 0; i < this.trackManager.obstacles.length; i++) {
      const obstacle = this.trackManager.obstacles[i];
      if (!obstacle.active) continue;

      if (playerBox.intersectsBox(obstacle.boundingBox)) {
        if (obstacle.type === OBSTACLE_TYPES.RAMP) {
          // Landing on ramp allows climbing onto train top!
          this.player.groundY = 3.6; // Height of train top
          this.player.position.y = Math.max(this.player.position.y, 3.6);
          this.player.isGrounded = true;
          this.player.velocityY = 0;
        } else {
          // Frontal or Side Impact Collision -> Game Over
          this.gameOver();
          return;
        }
      }
    }

    // Reset ground Y if player runs off train back
    if (this.player.position.y > 0 && this.player.isGrounded) {
      let onTrain = false;
      for (let obstacle of this.trackManager.obstacles) {
        if ((obstacle.type === OBSTACLE_TYPES.TRAIN_STATIC || obstacle.type === OBSTACLE_TYPES.TRAIN_MOVING) &&
            playerBox.intersectsBox(obstacle.boundingBox)) {
          onTrain = true;
          break;
        }
      }
      if (!onTrain && this.player.groundY > 0) {
        this.player.groundY = 0;
        this.player.isGrounded = false;
      }
    }

    // --- Check Coins Pickup ---
    for (let i = 0; i < this.trackManager.coins.length; i++) {
      const coin = this.trackManager.coins[i];
      if (!coin.active || coin.collected) continue;

      // Distance check between player center and coin center
      const dist = this.player.position.distanceTo(coin.position);
      if (dist < 1.4) {
        coin.collect();
        this.coins++;
        this.audio.playCoinSound();
      }
    }
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    const delta = this.clock.getDelta();
    this.update(delta);

    // Render 3D Scene
    this.renderer.render(this.scene, this.camera);
  }

  onWindowResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }
}
