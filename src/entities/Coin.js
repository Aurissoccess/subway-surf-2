import * as THREE from 'three';

/**
 * Coin Entity - 3D Gold collectible coin with star emblem, rotation & magnetic pickup.
 */
export class Coin {
  constructor(laneIndex, zPos, yPos = 1.0) {
    this.lanes = [3.0, 0.0, -3.0]; // Screen Left = +3.0, Screen Right = -3.0
    this.laneIndex = laneIndex;
    this.position = new THREE.Vector3(this.lanes[laneIndex], yPos, zPos);

    this.active = true;
    this.collected = false;
    this.collectAnimTimer = 0;

    this.mesh = this.createCoinMesh();
    this.mesh.position.copy(this.position);

    // Collision Bounding Sphere
    this.boundingSphere = new THREE.Sphere(this.position, 0.7);
  }

  createCoinMesh() {
    const group = new THREE.Group();

    // Metallic Gold Material
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.95,
      roughness: 0.15,
      emissive: 0x78350f,
      emissiveIntensity: 0.4
    });

    // Disc geometry
    const coinGeo = new THREE.CylinderGeometry(0.44, 0.44, 0.12, 16);
    const coinMesh = new THREE.Mesh(coinGeo, goldMat);
    coinMesh.rotation.x = Math.PI / 2; // Stand upright
    coinMesh.castShadow = true;
    group.add(coinMesh);

    // Inner rim details
    const innerGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.14, 16);
    const innerMat = new THREE.MeshStandardMaterial({ color: 0xfde047, metalness: 0.9 });
    const innerMesh = new THREE.Mesh(innerGeo, innerMat);
    innerMesh.rotation.x = Math.PI / 2;
    group.add(innerMesh);

    // Center Star Emblem
    const starGeo = new THREE.BoxGeometry(0.18, 0.18, 0.16);
    const starMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1.0 });
    const starMesh = new THREE.Mesh(starGeo, starMat);
    starMesh.rotation.z = Math.PI / 4;
    group.add(starMesh);

    return group;
  }

  update(delta, playerPos) {
    if (!this.active) return;

    if (this.collected) {
      // Collection pop animation (Fly up & scale down)
      this.collectAnimTimer += delta * 6;
      this.mesh.position.y += delta * 8;
      const scale = Math.max(0, 1 - this.collectAnimTimer);
      this.mesh.scale.set(scale, scale, scale);

      if (scale <= 0) {
        this.active = false;
      }
      return;
    }

    // 1. Continuous Rotation & Bobbing
    this.mesh.rotation.y += delta * 4.5;

    // 2. Magnetic Attraction to Player
    if (playerPos) {
      const distToPlayer = this.position.distanceTo(playerPos);
      if (distToPlayer < 7.0 && distToPlayer > 0.5) {
        // Magnet suction LERP
        this.position.lerp(playerPos, delta * 12.0);
        this.mesh.position.copy(this.position);
        this.boundingSphere.center.copy(this.position);
      }
    }
  }

  collect() {
    if (!this.collected) {
      this.collected = true;
      this.collectAnimTimer = 0;
    }
  }
}

