import * as THREE from 'three';

/**
 * Environment - Manages scene lights, fog, ground tracks, side walls, and background city visuals.
 */
export class Environment {
  constructor(scene) {
    this.scene = scene;

    this.initLights();
    this.initFog();
    this.createStaticEnvironment();
  }

  initLights() {
    // Ambient Light (Warm Sunset Bounce Light)
    const ambientLight = new THREE.AmbientLight(0xc084fc, 0.75);
    this.scene.add(ambientLight);

    // Directional Sun Light with Shadows (Golden Hour Sun)
    const sunLight = new THREE.DirectionalLight(0xffedd5, 1.8);
    sunLight.position.set(25, 45, 20);
    sunLight.castShadow = true;

    // Shadow Map Tuning
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 0.5;
    sunLight.shadow.camera.far = 160;

    const d = 35;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;

    this.scene.add(sunLight);
    this.sunLight = sunLight;

    // Hemisphere Light for sky/ground contrast
    const hemiLight = new THREE.HemisphereLight(0x38bdf8, 0x0284c7, 0.5);
    this.scene.add(hemiLight);
  }

  initFog() {
    // Exponential fog with rich cyber sunset tone
    this.scene.fog = new THREE.FogExp2(0x0f172a, 0.008);
    this.scene.background = new THREE.Color(0x0f172a);
  }

  createStaticEnvironment() {
    // Static background environment initialized in TrackManager chunks
  }

  updateLightPosition(playerZ) {
    // Keep directional sunlight moving alongside player for persistent shadows
    this.sunLight.position.z = playerZ + 25;
    this.sunLight.target.position.z = playerZ;
    this.sunLight.target.updateMatrixWorld();
  }
}

