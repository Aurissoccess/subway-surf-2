import * as THREE from 'three';

/**
 * CameraManager - Controls third-person follow camera, smooth LERP, speed FOV warp, and camera shake.
 */
export class CameraManager {
  constructor(camera) {
    this.camera = camera;
    this.baseFov = 60;
    
    // Ideal offset relative to player
    this.offset = new THREE.Vector3(0, 4.2, -7.5);
    this.lookAtOffset = new THREE.Vector3(0, 1.8, 10);
    
    // Current target vectors
    this.targetPos = new THREE.Vector3();
    this.targetLookAt = new THREE.Vector3();
    this.currentLookAt = new THREE.Vector3();

    // Camera shake parameters
    this.shakeIntensity = 0;
    this.shakeDecay = 0.9;
  }

  reset(playerPosition) {
    this.targetPos.copy(playerPosition).add(this.offset);
    this.camera.position.copy(this.targetPos);

    this.targetLookAt.copy(playerPosition).add(this.lookAtOffset);
    this.currentLookAt.copy(this.targetLookAt);
    this.camera.lookAt(this.currentLookAt);
    this.camera.fov = this.baseFov;
    this.camera.updateProjectionMatrix();
  }

  triggerShake(intensity = 0.5) {
    this.shakeIntensity = intensity;
  }

  update(playerPosition, delta, gameSpeedMultiplier = 1.0) {
    // Desired camera position
    this.targetPos.set(
      playerPosition.x * 0.7, // Lateral camera follow
      Math.max(4.2, playerPosition.y + 3.2), // Vertical jump follow with offset
      playerPosition.z + this.offset.z
    );

    // Smooth LERP camera position
    const lerpSpeed = 12 * delta;
    this.camera.position.lerp(this.targetPos, Math.min(1, lerpSpeed));

    // Speed FOV Warp Effect
    const targetFov = this.baseFov + (gameSpeedMultiplier - 1.0) * 12;
    this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, delta * 3);
    this.camera.updateProjectionMatrix();

    // Handle Camera Shake
    if (this.shakeIntensity > 0.01) {
      const shakeX = (Math.random() - 0.5) * this.shakeIntensity;
      const shakeY = (Math.random() - 0.5) * this.shakeIntensity;
      this.camera.position.x += shakeX;
      this.camera.position.y += shakeY;

      this.shakeIntensity *= Math.pow(this.shakeDecay, delta * 60);
    } else {
      this.shakeIntensity = 0;
    }

    // LookAt target calculation
    this.targetLookAt.set(
      playerPosition.x * 0.3,
      playerPosition.y * 0.5 + 1.8,
      playerPosition.z + this.lookAtOffset.z
    );

    this.currentLookAt.lerp(this.targetLookAt, Math.min(1, lerpSpeed));
    this.camera.lookAt(this.currentLookAt);
  }
}

