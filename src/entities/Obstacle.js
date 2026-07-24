import * as THREE from 'three';

export const OBSTACLE_TYPES = {
  LOW_BARRIER: 'LOW_BARRIER',
  HIGH_BARRIER: 'HIGH_BARRIER',
  TRAIN_STATIC: 'TRAIN_STATIC',
  TRAIN_MOVING: 'TRAIN_MOVING',
  RAMP: 'RAMP'
};

/**
 * Obstacle Entity - Represents low barriers, high barriers, static & moving trains, ramps.
 */
export class Obstacle {
  constructor(type, laneIndex, zPos) {
    this.type = type;
    this.laneIndex = laneIndex; // 0, 1, or 2
    this.lanes = [3.0, 0.0, -3.0]; // Screen Left = +3.0, Screen Right = -3.0
    this.xPos = this.lanes[laneIndex];
    this.zPos = zPos;

    this.active = true;
    this.movingSpeed = type === OBSTACLE_TYPES.TRAIN_MOVING ? -14.0 : 0.0;

    this.boundingBox = new THREE.Box3();
    this.mesh = this.createMesh();

    this.updatePosition();
  }

  createMesh() {
    const group = new THREE.Group();

    switch (this.type) {
      case OBSTACLE_TYPES.LOW_BARRIER: {
        // Jumpable construction barrier with hazard stripes & flashing lamp
        const barGeo = new THREE.BoxGeometry(2.5, 0.8, 0.4);
        const barMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 });
        const bar = new THREE.Mesh(barGeo, barMat);
        bar.position.y = 0.4;
        bar.castShadow = true;
        group.add(bar);

        // Yellow/White diagonal stripes
        const stripeGeo = new THREE.BoxGeometry(2.52, 0.28, 0.42);
        const stripeMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.2 });
        const stripe = new THREE.Mesh(stripeGeo, stripeMat);
        stripe.position.y = 0.4;
        group.add(stripe);

        // Steel Stand legs
        const legGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.8, 8);
        const legMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8 });
        const legL = new THREE.Mesh(legGeo, legMat);
        legL.position.set(-1.0, 0.4, 0);
        const legR = new THREE.Mesh(legGeo, legMat);
        legR.position.set(1.0, 0.4, 0);
        group.add(legL, legR);

        // Flashing Warning Lamp on top
        const lampGeo = new THREE.SphereGeometry(0.18, 12, 12);
        const lampMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
        const lamp = new THREE.Mesh(lampGeo, lampMat);
        lamp.position.set(0, 0.95, 0);
        group.add(lamp);

        this.boxSize = new THREE.Vector3(2.4, 1.0, 0.5);
        break;
      }

      case OBSTACLE_TYPES.HIGH_BARRIER: {
        // High barrier (must slide under)
        const frameGeo = new THREE.BoxGeometry(0.15, 3.4, 0.15);
        const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8 });
        const frameL = new THREE.Mesh(frameGeo, frameMat);
        frameL.position.set(-1.2, 1.7, 0);
        const frameR = new THREE.Mesh(frameGeo, frameMat);
        frameR.position.set(1.2, 1.7, 0);

        const topGeo = new THREE.BoxGeometry(2.6, 1.6, 0.4);
        const topMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.3 });
        const topBoard = new THREE.Mesh(topGeo, topMat);
        topBoard.position.set(0, 2.5, 0);

        // Danger sign
        const signGeo = new THREE.BoxGeometry(2.2, 0.8, 0.42);
        const signMat = new THREE.MeshStandardMaterial({ color: 0xef4444 });
        const sign = new THREE.Mesh(signGeo, signMat);
        sign.position.set(0, 2.5, 0);

        group.add(frameL, frameR, topBoard, sign);

        // AABB Box only covers top half so player can duck under Y < 1.2
        this.boxSize = new THREE.Vector3(2.5, 1.8, 0.5);
        this.boxOffset = new THREE.Vector3(0, 2.4, 0);
        break;
      }

      case OBSTACLE_TYPES.TRAIN_STATIC:
      case OBSTACLE_TYPES.TRAIN_MOVING: {
        // High Detail Subway Train Car
        const length = 12.0;
        const height = 3.6;
        const width = 2.6;

        const bodyGeo = new THREE.BoxGeometry(width, height, length);
        const bodyMat = new THREE.MeshStandardMaterial({
          color: this.type === OBSTACLE_TYPES.TRAIN_MOVING ? 0x0284c7 : 0x334155,
          roughness: 0.25,
          metalness: 0.7
        });
        const body = new THREE.Mesh(bodyGeo, bodyMat);
        body.position.y = height / 2;
        body.castShadow = true;
        body.receiveShadow = true;
        group.add(body);

        // Front Windshield Glass
        const glassGeo = new THREE.BoxGeometry(width * 0.8, 1.0, 0.1);
        const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.9 });
        const glass = new THREE.Mesh(glassGeo, glassMat);
        glass.position.set(0, 2.6, -length / 2 - 0.02);
        group.add(glass);

        // Train Front Headlights (Glowing Dual Lenses)
        const lightGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.1, 16);
        const lightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const lightL = new THREE.Mesh(lightGeo, lightMat);
        lightL.rotation.x = Math.PI / 2;
        lightL.position.set(-0.85, 1.2, -length / 2 - 0.05);

        const lightR = new THREE.Mesh(lightGeo, lightMat);
        lightR.rotation.x = Math.PI / 2;
        lightR.position.set(0.85, 1.2, -length / 2 - 0.05);
        group.add(lightL, lightR);

        // Train Side Graffiti Decal Panels
        const sideGrafGeo = new THREE.BoxGeometry(width + 0.05, 1.4, length * 0.6);
        const sideGrafMat = new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.3 });
        const sideGraf = new THREE.Mesh(sideGrafGeo, sideGrafMat);
        sideGraf.position.set(0, 1.5, 0);
        group.add(sideGraf);

        // Train Roof Stripe & AC Units
        const roofGeo = new THREE.BoxGeometry(width * 0.85, 0.1, length);
        const roofMat = new THREE.MeshStandardMaterial({ color: 0xe11d48 });
        const roof = new THREE.Mesh(roofGeo, roofMat);
        roof.position.y = height + 0.05;
        group.add(roof);

        // Train Wheels (Undercarriage)
        const wheelGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.2, 16);
        const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.9 });
        for (let zOffset of [-length * 0.35, length * 0.35]) {
          const wL = new THREE.Mesh(wheelGeo, wheelMat);
          wL.rotation.z = Math.PI / 2;
          wL.position.set(-width / 2, 0.4, zOffset);
          const wR = new THREE.Mesh(wheelGeo, wheelMat);
          wR.rotation.z = Math.PI / 2;
          wR.position.set(width / 2, 0.4, zOffset);
          group.add(wL, wR);
        }

        this.boxSize = new THREE.Vector3(width, height, length);
        break;
      }

      case OBSTACLE_TYPES.RAMP: {
        // High-tech Jump Ramp onto Train Roof
        const width = 2.4;
        const height = 2.0;
        const length = 5.2;

        const shape = new THREE.Shape();
        shape.moveTo(0, 0);
        shape.lineTo(length, 0);
        shape.lineTo(0, height);
        shape.closePath();

        const extrudeSettings = { depth: width, bevelEnabled: false };
        const rampGeo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
        const rampMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3, metalness: 0.3 });
        const ramp = new THREE.Mesh(rampGeo, rampMat);
        ramp.rotation.y = Math.PI / 2;
        ramp.position.set(width / 2, 0, length / 2);
        ramp.castShadow = true;
        group.add(ramp);

        // Neon Yellow Jump Arrow Strip
        const arrowGeo = new THREE.BoxGeometry(width * 0.8, 0.05, length * 0.8);
        const arrowMat = new THREE.MeshBasicMaterial({ color: 0xffcc00 });
        const arrow = new THREE.Mesh(arrowGeo, arrowMat);
        arrow.position.set(0, height * 0.45, 0);
        arrow.rotation.x = -Math.atan2(height, length);
        group.add(arrow);

        this.boxSize = new THREE.Vector3(width, height, length);
        break;
      }
    }

    return group;
  }

  update(delta) {
    if (!this.active) return;

    if (this.type === OBSTACLE_TYPES.TRAIN_MOVING) {
      this.zPos += this.movingSpeed * delta;
      this.updatePosition();
    }
  }

  updatePosition() {
    this.mesh.position.set(this.xPos, 0, this.zPos);

    const center = new THREE.Vector3(
      this.xPos,
      this.boxOffset ? this.boxOffset.y : (this.boxSize.y / 2),
      this.zPos
    );

    this.boundingBox.setFromCenterAndSize(center, this.boxSize);
  }
}

