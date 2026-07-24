import * as THREE from 'three';

/**
 * Player Entity - High Quality 3D Subway Surfer Character with Hoverboard & Particles
 */
export class Player {
  constructor(scene) {
    this.scene = scene;
    
    // Lane configuration (Screen Left = +3.0, Middle = 0.0, Screen Right = -3.0)
    this.lanes = [3.0, 0.0, -3.0];
    this.currentLaneIndex = 1; // Start in Middle lane (0.0)
    this.targetX = this.lanes[this.currentLaneIndex];

    // Position & Physics
    this.position = new THREE.Vector3(0, 0, 0);
    this.velocityZ = 22.0; // Base forward velocity (m/s)
    this.maxVelocityZ = 55.0; // Terminal forward velocity

    // Vertical Jump Physics
    this.velocityY = 0;
    this.gravity = -38.0;
    this.jumpImpulse = 14.5;
    this.isGrounded = true;
    this.groundY = 0;

    // Slide/Roll Mechanics
    this.isSliding = false;
    this.slideTimer = 0;
    this.slideDuration = 1.1; // seconds

    // Animation & Hoverboard dynamics
    this.animTime = 0;
    this.boardTilt = 0;

    // AABB Bounding Box
    this.boundingBox = new THREE.Box3();
    this.boxSize = new THREE.Vector3(1.0, 1.8, 1.0); // Stand size
    this.slideBoxSize = new THREE.Vector3(1.0, 0.9, 1.0); // Slide size

    // Build 3D Character Mesh & Hoverboard
    this.mesh = this.createCharacterMesh();
    this.scene.add(this.mesh);

    // Particle Trail System
    this.dustParticles = this.createTrailParticleSystem();
    this.scene.add(this.dustParticles);
  }

  createCharacterMesh() {
    const playerGroup = new THREE.Group();

    // High quality materials with rich colors & roughness
    const jacketMat = new THREE.MeshStandardMaterial({ color: 0xff0055, roughness: 0.25, metalness: 0.2 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x00f0ff, roughness: 0.3 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xffdbac, roughness: 0.6 });
    const capMat = new THREE.MeshStandardMaterial({ color: 0xffcc00, roughness: 0.2, metalness: 0.4 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
    const shoeSoleMat = new THREE.MeshStandardMaterial({ color: 0xff0055, roughness: 0.1 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd700, metalness: 0.9, roughness: 0.1 });
    const boardMat = new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.8, roughness: 0.2 });
    const boardGlowMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });

    // 1. HOVERBOARD (Attached under feet)
    const boardGroup = new THREE.Group();
    boardGroup.position.set(0, 0.12, 0);

    const boardDeckGeo = new THREE.BoxGeometry(0.7, 0.08, 1.8);
    const boardDeck = new THREE.Mesh(boardDeckGeo, boardMat);
    boardDeck.castShadow = true;
    boardGroup.add(boardDeck);

    // Neon edge stripes on hoverboard
    const edgeGeo = new THREE.BoxGeometry(0.72, 0.04, 1.82);
    const edge = new THREE.Mesh(edgeGeo, boardGlowMat);
    boardGroup.add(edge);

    // Hoverboard twin thruster engines on back
    const thrusterGeo = new THREE.CylinderGeometry(0.1, 0.08, 0.3, 16);
    const thrusterL = new THREE.Mesh(thrusterGeo, goldMat);
    thrusterL.rotation.x = Math.PI / 2;
    thrusterL.position.set(-0.22, -0.04, -0.9);
    const thrusterR = new THREE.Mesh(thrusterGeo, goldMat);
    thrusterR.rotation.x = Math.PI / 2;
    thrusterR.position.set(0.22, -0.04, -0.9);
    boardGroup.add(thrusterL, thrusterR);

    playerGroup.add(boardGroup);
    this.boardGroup = boardGroup;

    // 2. CHARACTER BODY
    const characterGroup = new THREE.Group();
    characterGroup.position.y = 0.2; // Hover slightly on board

    // Torso (Jacket)
    const torsoGeo = new THREE.BoxGeometry(0.75, 0.85, 0.48);
    const torso = new THREE.Mesh(torsoGeo, jacketMat);
    torso.position.y = 1.15;
    torso.castShadow = true;
    characterGroup.add(torso);

    // Inner Shirt
    const shirtGeo = new THREE.BoxGeometry(0.4, 0.8, 0.49);
    const shirt = new THREE.Mesh(shirtGeo, shirtMat);
    shirt.position.set(0, 1.15, 0.01);
    characterGroup.add(shirt);

    // Gold Jacket Zipper & Badges
    const zipGeo = new THREE.BoxGeometry(0.06, 0.75, 0.51);
    const zip = new THREE.Mesh(zipGeo, goldMat);
    zip.position.set(0, 1.15, 0);
    characterGroup.add(zip);

    // Head & Hair
    const headGeo = new THREE.SphereGeometry(0.28, 16, 16);
    const head = new THREE.Mesh(headGeo, skinMat);
    head.position.y = 1.82;
    head.castShadow = true;
    characterGroup.add(head);

    // Cap (Backwards cool style)
    const capGeo = new THREE.SphereGeometry(0.31, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2);
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.position.set(0, 1.86, 0);
    characterGroup.add(cap);

    // Cap Visor Brim (Turned backwards)
    const brimGeo = new THREE.BoxGeometry(0.34, 0.04, 0.28);
    const brim = new THREE.Mesh(brimGeo, capMat);
    brim.position.set(0, 1.94, -0.22);
    characterGroup.add(brim);

    // Headphones around neck
    const hpGeo = new THREE.TorusGeometry(0.26, 0.05, 8, 24);
    const hpMat = new THREE.MeshStandardMaterial({ color: 0xff0055, roughness: 0.2 });
    const hp = new THREE.Mesh(hpGeo, hpMat);
    hp.rotation.x = Math.PI / 2;
    hp.position.set(0, 1.58, 0);
    characterGroup.add(hp);

    // Left & Right Arms
    const armGeo = new THREE.BoxGeometry(0.2, 0.7, 0.2);
    this.leftArm = new THREE.Mesh(armGeo, jacketMat);
    this.leftArm.position.set(-0.5, 1.15, 0);
    this.leftArm.castShadow = true;
    characterGroup.add(this.leftArm);

    this.rightArm = new THREE.Mesh(armGeo, jacketMat);
    this.rightArm.position.set(0.5, 1.15, 0);
    this.rightArm.castShadow = true;
    characterGroup.add(this.rightArm);

    // Left & Right Legs
    const legGeo = new THREE.BoxGeometry(0.26, 0.72, 0.26);
    this.leftLeg = new THREE.Mesh(legGeo, pantsMat);
    this.leftLeg.position.set(-0.22, 0.42, 0);
    this.leftLeg.castShadow = true;
    characterGroup.add(this.leftLeg);

    this.rightLeg = new THREE.Mesh(legGeo, pantsMat);
    this.rightLeg.position.set(0.22, 0.42, 0);
    this.rightLeg.castShadow = true;
    characterGroup.add(this.rightLeg);

    // Stylish High-Top Sneakers
    const shoeGeo = new THREE.BoxGeometry(0.28, 0.22, 0.48);
    const shoeSoleGeo = new THREE.BoxGeometry(0.3, 0.06, 0.5);

    const leftShoe = new THREE.Mesh(shoeGeo, shoeMat);
    leftShoe.position.set(0, -0.34, 0.08);
    const leftSole = new THREE.Mesh(shoeSoleGeo, shoeSoleMat);
    leftSole.position.set(0, -0.12, 0);
    leftShoe.add(leftSole);
    this.leftLeg.add(leftShoe);

    const rightShoe = new THREE.Mesh(shoeGeo, shoeMat);
    rightShoe.position.set(0, -0.34, 0.08);
    const rightSole = new THREE.Mesh(shoeSoleGeo, shoeSoleMat);
    rightSole.position.set(0, -0.12, 0);
    rightShoe.add(rightSole);
    this.rightLeg.add(rightShoe);

    playerGroup.add(characterGroup);
    this.characterGroup = characterGroup;

    return playerGroup;
  }

  createTrailParticleSystem() {
    const particleCount = 40;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount * 3; i++) {
      positions[i] = 0;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const material = new THREE.PointsMaterial({
      color: 0x00f0ff,
      size: 0.25,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending
    });

    return new THREE.Points(geometry, material);
  }

  moveLeft() {
    if (this.currentLaneIndex > 0) {
      this.currentLaneIndex--;
      this.targetX = this.lanes[this.currentLaneIndex];
    }
  }

  moveRight() {
    if (this.currentLaneIndex < this.lanes.length - 1) {
      this.currentLaneIndex++;
      this.targetX = this.lanes[this.currentLaneIndex];
    }
  }

  jump() {
    if (this.isGrounded) {
      this.velocityY = this.jumpImpulse;
      this.isGrounded = false;
      if (this.isSliding) {
        this.cancelSlide();
      }
      return true;
    }
    return false;
  }

  slide() {
    if (!this.isSliding) {
      this.isSliding = true;
      this.slideTimer = this.slideDuration;

      // Fast-fall if sliding mid-air
      if (!this.isGrounded) {
        this.velocityY = -22.0;
      }
      return true;
    }
    return false;
  }

  cancelSlide() {
    this.isSliding = false;
    this.slideTimer = 0;
    this.mesh.scale.set(1, 1, 1);
  }

  reset() {
    this.currentLaneIndex = 1;
    this.targetX = this.lanes[this.currentLaneIndex];
    this.position.set(0, 0, 0);
    this.velocityZ = 22.0;
    this.velocityY = 0;
    this.isGrounded = true;
    this.groundY = 0;
    this.cancelSlide();
    this.mesh.position.copy(this.position);
    this.updateBoundingBox();
  }

  update(delta, gameSpeedMultiplier = 1.0) {
    // 1. Z-axis Forward Movement
    const currentVelocityZ = Math.min(this.maxVelocityZ, this.velocityZ * gameSpeedMultiplier);
    this.position.z += currentVelocityZ * delta;

    // 2. X-axis Lane LERP Transition & Hoverboard Lean Tilt
    const dx = this.targetX - this.position.x;
    const lerpSpeed = 18.0 * delta;
    this.position.x = THREE.MathUtils.lerp(this.position.x, this.targetX, Math.min(1, lerpSpeed));

    // Calculate hoverboard Z-rotation lean during turn
    this.boardTilt = THREE.MathUtils.lerp(this.boardTilt, -dx * 0.15, 0.2);
    this.mesh.rotation.z = this.boardTilt;

    // 3. Y-axis Vertical Physics (Gravity & Jump)
    if (!this.isGrounded) {
      this.velocityY += this.gravity * delta;
      this.position.y += this.velocityY * delta;

      if (this.position.y <= this.groundY) {
        this.position.y = this.groundY;
        this.velocityY = 0;
        this.isGrounded = true;
      }
    } else {
      this.position.y = this.groundY;
    }

    // 4. Slide Timer & Mesh Scaling
    if (this.isSliding) {
      this.slideTimer -= delta;
      this.mesh.scale.set(1, 0.45, 1); // Shrink vertically
      this.mesh.rotation.x = THREE.MathUtils.lerp(this.mesh.rotation.x, 0.4, 0.2);

      if (this.slideTimer <= 0) {
        this.cancelSlide();
      }
    } else {
      this.mesh.scale.lerp(new THREE.Vector3(1, 1, 1), 0.2);
      this.mesh.rotation.x = THREE.MathUtils.lerp(this.mesh.rotation.x, 0, 0.2);
    }

    // 5. Update Mesh Position
    this.mesh.position.copy(this.position);

    // 6. Hoverboard Floating Animation & Running Limb Motions
    if (this.boardGroup) {
      const hover = Math.sin(this.position.z * 0.4) * 0.05;
      this.boardGroup.position.y = 0.12 + hover;
    }

    if (this.isGrounded && !this.isSliding) {
      this.animTime += delta * (currentVelocityZ * 0.7);
      const swing = Math.sin(this.animTime) * 0.65;

      this.leftLeg.rotation.x = swing;
      this.rightLeg.rotation.x = -swing;
      this.leftArm.rotation.x = -swing * 0.8;
      this.rightArm.rotation.x = swing * 0.8;
    } else if (!this.isGrounded) {
      // Jump pose
      this.leftLeg.rotation.x = -0.4;
      this.rightLeg.rotation.x = 0.5;
      this.leftArm.rotation.x = 1.2;
      this.rightArm.rotation.x = 1.2;
    }

    // 7. Update AABB Bounding Box
    this.updateBoundingBox();

    // 8. Update Neon Trail Particles
    this.updateParticles();
  }

  updateBoundingBox() {
    const currentSize = this.isSliding ? this.slideBoxSize : this.boxSize;
    const center = new THREE.Vector3(
      this.position.x,
      this.position.y + (currentSize.y / 2),
      this.position.z
    );

    this.boundingBox.setFromCenterAndSize(center, currentSize);
  }

  updateParticles() {
    if (!this.dustParticles) return;
    const positions = this.dustParticles.geometry.attributes.position.array;

    for (let i = 0; i < positions.length; i += 3) {
      if (Math.random() < 0.25) {
        positions[i] = this.position.x + (Math.random() - 0.5) * 0.5;
        positions[i + 1] = this.position.y + 0.15 + (Math.random() - 0.5) * 0.2;
        positions[i + 2] = this.position.z - 0.9 - Math.random() * 1.5;
      }
    }
    this.dustParticles.geometry.attributes.position.needsUpdate = true;
  }
}

