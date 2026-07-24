import * as THREE from 'three';
import { Obstacle, OBSTACLE_TYPES } from '../entities/Obstacle.js';
import { Coin } from '../entities/Coin.js';

/**
 * TrackManager - Procedural Chunk generation, object pooling & ultra-detailed subway visuals
 */
export class TrackManager {
  constructor(scene) {
    this.scene = scene;

    this.chunkLength = 60.0; // Length of each chunk in meters
    this.visibleChunks = 6;  // Number of active chunks ahead
    this.chunks = [];        // Active chunk objects

    this.obstacles = [];     // Active obstacles
    this.coins = [];         // Active coins

    // Screen Left = +3.0, Middle = 0.0, Screen Right = -3.0
    this.lanes = [3.0, 0.0, -3.0];
    this.nextChunkZ = 0.0;

    // Prefab materials & geometries for track chunks
    this.initTrackGeometries();
    
    // Generate initial chunks
    this.initChunks();
  }

  initTrackGeometries() {
    // Ground concrete material
    this.groundMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.7,
      metalness: 0.2
    });

    // Yellow hazard edge tactile tiles
    this.tactileMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.4
    });

    // Shiny Steel Rails material
    this.railMat = new THREE.MeshStandardMaterial({
      color: 0xc084fc,
      metalness: 0.95,
      roughness: 0.15
    });

    // Sleeper ties material
    this.tieMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.8
    });

    // Side building & tunnel walls material
    this.buildingMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.6
    });

    // Neon glowing signs material
    this.neonCyanMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
    this.neonPinkMat = new THREE.MeshBasicMaterial({ color: 0xff0055 });
    this.neonYellowMat = new THREE.MeshBasicMaterial({ color: 0xffcc00 });

    // Streetlamp bulb material
    this.lampLightMat = new THREE.MeshBasicMaterial({ color: 0xfff0c2 });
  }

  initChunks() {
    for (let i = 0; i < this.visibleChunks; i++) {
      this.generateChunk(i === 0 || i === 1); // First two chunks are safe (no obstacles)
    }
  }

  generateChunk(isSafeChunk = false) {
    const chunkGroup = new THREE.Group();
    const startZ = this.nextChunkZ;
    const endZ = startZ + this.chunkLength;

    // 1. Ground Track Bed & Concrete Platform
    const groundGeo = new THREE.PlaneGeometry(16, this.chunkLength);
    const ground = new THREE.Mesh(groundGeo, this.groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, startZ + this.chunkLength / 2);
    ground.receiveShadow = true;
    chunkGroup.add(ground);

    // Yellow Tactile Safety Warning Strip on Left & Right Platform Edges
    const stripGeo = new THREE.BoxGeometry(0.5, 0.04, this.chunkLength);
    const stripL = new THREE.Mesh(stripGeo, this.tactileMat);
    stripL.position.set(6.2, 0.02, startZ + this.chunkLength / 2);
    const stripR = new THREE.Mesh(stripGeo, this.tactileMat);
    stripR.position.set(-6.2, 0.02, startZ + this.chunkLength / 2);
    chunkGroup.add(stripL, stripR);

    // 2. Track Rails & Wooden/Concrete Ties for 3 Lanes
    this.lanes.forEach(laneX => {
      // Left and Right steel rails
      const railGeo = new THREE.BoxGeometry(0.14, 0.18, this.chunkLength);
      const railL = new THREE.Mesh(railGeo, this.railMat);
      railL.position.set(laneX - 0.75, 0.09, startZ + this.chunkLength / 2);
      railL.castShadow = true;
      const railR = new THREE.Mesh(railGeo, this.railMat);
      railR.position.set(laneX + 0.75, 0.09, startZ + this.chunkLength / 2);
      railR.castShadow = true;
      chunkGroup.add(railL, railR);

      // Sleepers / Ties spaced every 2.0 meters
      for (let z = startZ + 1; z < endZ; z += 2.0) {
        const tieGeo = new THREE.BoxGeometry(1.9, 0.08, 0.45);
        const tie = new THREE.Mesh(tieGeo, this.tieMat);
        tie.position.set(laneX, 0.04, z);
        tie.receiveShadow = true;
        chunkGroup.add(tie);
      }
    });

    // 3. Side Urban Graffiti Panels, City Skyscrapers & Subway Gantries
    for (let z = startZ + 12; z < endZ; z += 30) {
      // Left Side Skyscraper with Neon Banner
      const bHeightL = 22 + Math.random() * 20;
      const bGeoL = new THREE.BoxGeometry(8, bHeightL, 24);
      const bL = new THREE.Mesh(bGeoL, this.buildingMat);
      bL.position.set(11.5, bHeightL / 2, z);
      bL.castShadow = true;
      chunkGroup.add(bL);

      // Right Side Skyscraper
      const bHeightR = 22 + Math.random() * 20;
      const bGeoR = new THREE.BoxGeometry(8, bHeightR, 24);
      const bR = new THREE.Mesh(bGeoR, this.buildingMat);
      bR.position.set(-11.5, bHeightR / 2, z);
      bR.castShadow = true;
      chunkGroup.add(bR);

      // Graffiti / Billboard Art Panels
      const grafGeo = new THREE.BoxGeometry(0.1, 4.0, 10.0);
      const grafMatL = new THREE.MeshStandardMaterial({ color: 0xff0055, roughness: 0.3 });
      const grafL = new THREE.Mesh(grafGeo, grafMatL);
      grafL.position.set(7.4, 2.8, z);
      chunkGroup.add(grafL);

      const grafMatR = new THREE.MeshStandardMaterial({ color: 0x00f0ff, roughness: 0.3 });
      const grafR = new THREE.Mesh(grafGeo, grafMatR);
      grafR.position.set(-7.4, 2.8, z);
      chunkGroup.add(grafR);

      // Overhead Subway Steel Gantry Arch with Neon Signs
      const postGeo = new THREE.CylinderGeometry(0.2, 0.25, 7.5, 12);
      const postMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7 });
      const postL = new THREE.Mesh(postGeo, postMat);
      postL.position.set(7.0, 3.75, z);
      const postR = new THREE.Mesh(postGeo, postMat);
      postR.position.set(-7.0, 3.75, z);
      chunkGroup.add(postL, postR);

      const beamGeo = new THREE.BoxGeometry(14.5, 0.4, 0.4);
      const beam = new THREE.Mesh(beamGeo, postMat);
      beam.position.set(0, 7.2, z);
      chunkGroup.add(beam);

      // Neon "SUBWAY RUNNER" Gantry Sign
      const signGeo = new THREE.BoxGeometry(6.0, 1.0, 0.15);
      const sign = new THREE.Mesh(signGeo, Math.random() > 0.5 ? this.neonCyanMat : this.neonPinkMat);
      sign.position.set(0, 7.2, z);
      chunkGroup.add(sign);

      // Subway Signal Lights (Red / Green)
      const signalGeo = new THREE.SphereGeometry(0.25, 12, 12);
      const sigRed = new THREE.Mesh(signalGeo, new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      sigRed.position.set(-2.5, 6.4, z);
      const sigGreen = new THREE.Mesh(signalGeo, new THREE.MeshBasicMaterial({ color: 0x22c55e }));
      sigGreen.position.set(2.5, 6.4, z);
      chunkGroup.add(sigRed, sigGreen);
    }

    this.scene.add(chunkGroup);
    this.chunks.push({
      group: chunkGroup,
      startZ: startZ,
      endZ: endZ
    });

    // 4. Spawn Obstacles and Coins in Chunk if not safe
    if (!isSafeChunk) {
      this.spawnChunkEntities(startZ, endZ);
    }

    this.nextChunkZ = endZ;
  }

  spawnChunkEntities(startZ, endZ) {
    const patternType = Math.floor(Math.random() * 5);

    switch (patternType) {
      case 0: {
        // Pattern 0: Low Barrier on Screen Left, Coin Line in Middle, Static Train on Screen Right
        this.addObstacle(OBSTACLE_TYPES.LOW_BARRIER, 0, startZ + 15);
        this.spawnCoinLine(1, startZ + 10, 8, 1.2);
        this.addObstacle(OBSTACLE_TYPES.TRAIN_STATIC, 2, startZ + 30);
        break;
      }
      case 1: {
        // Pattern 1: High Barrier in Middle, Static Train on Screen Left with Ramp + Coins on Train Top!
        this.addObstacle(OBSTACLE_TYPES.HIGH_BARRIER, 1, startZ + 15);
        this.addObstacle(OBSTACLE_TYPES.RAMP, 0, startZ + 12);
        this.addObstacle(OBSTACLE_TYPES.TRAIN_STATIC, 0, startZ + 24);
        this.spawnCoinLine(0, startZ + 20, 6, 4.0); // Elevated coins on train
        break;
      }
      case 2: {
        // Pattern 2: Moving Train on Screen Right, Low Barrier in Middle, Coins on Screen Left
        this.addObstacle(OBSTACLE_TYPES.TRAIN_MOVING, 2, startZ + 45);
        this.addObstacle(OBSTACLE_TYPES.LOW_BARRIER, 1, startZ + 25);
        this.spawnCoinLine(0, startZ + 15, 7, 1.2);
        break;
      }
      case 3: {
        // Pattern 3: Diagonal Coin Trail across lanes with alternating low barriers
        this.addObstacle(OBSTACLE_TYPES.LOW_BARRIER, 0, startZ + 10);
        this.addObstacle(OBSTACLE_TYPES.HIGH_BARRIER, 2, startZ + 30);
        this.spawnCoinLine(0, startZ + 15, 3, 1.2);
        this.spawnCoinLine(1, startZ + 25, 3, 1.2);
        this.spawnCoinLine(2, startZ + 35, 3, 1.2);
        break;
      }
      case 4: {
        // Pattern 4: Double Static Trains on Screen Left & Screen Right, Middle lane open with rich coin line
        this.addObstacle(OBSTACLE_TYPES.TRAIN_STATIC, 0, startZ + 25);
        this.addObstacle(OBSTACLE_TYPES.TRAIN_STATIC, 2, startZ + 25);
        this.addObstacle(OBSTACLE_TYPES.LOW_BARRIER, 1, startZ + 45);
        this.spawnCoinLine(1, startZ + 10, 10, 1.2);
        break;
      }
    }
  }

  addObstacle(type, laneIndex, zPos) {
    const obstacle = new Obstacle(type, laneIndex, zPos);
    this.scene.add(obstacle.mesh);
    this.obstacles.push(obstacle);
  }

  spawnCoinLine(laneIndex, startZ, count, yPos = 1.2) {
    for (let i = 0; i < count; i++) {
      const coin = new Coin(laneIndex, startZ + i * 2.2, yPos);
      this.scene.add(coin.mesh);
      this.coins.push(coin);
    }
  }

  update(playerZ, delta, playerPos) {
    // 1. Recycle Chunks that fall behind camera distance
    if (this.chunks.length > 0) {
      const firstChunk = this.chunks[0];
      if (firstChunk.endZ < playerZ - 40) {
        // Remove chunk mesh from scene
        this.scene.remove(firstChunk.group);
        this.chunks.shift();

        // Generate new chunk ahead
        this.generateChunk(false);
      }
    }

    // 2. Update Moving Obstacles & Recycle Despawned Obstacles
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      obs.update(delta);

      if (obs.zPos < playerZ - 40) {
        this.scene.remove(obs.mesh);
        this.obstacles.splice(i, 1);
      }
    }

    // 3. Update Coins & Recycle Collected / Passed Coins
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const coin = this.coins[i];
      coin.update(delta, playerPos);

      if (!coin.active || coin.position.z < playerZ - 40) {
        this.scene.remove(coin.mesh);
        this.coins.splice(i, 1);
      }
    }
  }

  clearAll() {
    // Clean up all chunks, obstacles, and coins on game restart
    this.chunks.forEach(c => this.scene.remove(c.group));
    this.obstacles.forEach(o => this.scene.remove(o.mesh));
    this.coins.forEach(c => this.scene.remove(c.mesh));

    this.chunks = [];
    this.obstacles = [];
    this.coins = [];
    this.nextChunkZ = 0.0;

    this.initChunks();
  }
}

