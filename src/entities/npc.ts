import * as THREE from 'three';

const WALK_SPEED    = 3.5;
const SCATTER_SPEED = 10;
const SCATTER_DIST  = 14;
const WANDER_RADIUS = 22;

function mat(color: number): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.75 });
}

export class NPC {
  mesh: THREE.Group;
  position: THREE.Vector3;

  private heading = 0;
  private wanderTarget: THREE.Vector3;
  private startPos: THREE.Vector3;
  private scatterTimer = 0;
  private walkT = 0;

  private body: THREE.Object3D;
  private legL: THREE.Object3D;
  private legR: THREE.Object3D;

  constructor(scene: THREE.Scene, bodyColor: number, x: number, y: number, z: number) {
    this.position = new THREE.Vector3(x, y, z);
    this.startPos = this.position.clone();
    this.wanderTarget = this.position.clone();

    this.mesh = this.build(bodyColor);
    this.mesh.position.copy(this.position);
    scene.add(this.mesh);

    this.body = this.mesh.getObjectByName('body')!;
    this.legL = this.mesh.getObjectByName('legL')!;
    this.legR = this.mesh.getObjectByName('legR')!;

    this.pickNewTarget();
  }

  private build(bodyColor: number): THREE.Group {
    const g = new THREE.Group();
    const addS = (m: THREE.Mesh) => { m.castShadow = true; return m; };

    const SKIN = 0xc8a882;
    const SHOE = 0x2a2420;

    // Body/torso
    const torso = addS(new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.65, 0.38), mat(bodyColor)));
    torso.name = 'body';
    torso.position.y = 0.88;
    g.add(torso);

    // Head
    const head = addS(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), mat(SKIN)));
    head.position.y = 1.44;
    g.add(head);

    // Eyes
    for (const ex of [-0.1, 0.1]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.05), mat(0x222222));
      eye.position.set(ex, 1.48, 0.22);
      g.add(eye);
    }

    // Arms
    const armGeo = new THREE.BoxGeometry(0.16, 0.52, 0.16);
    const aL = addS(new THREE.Mesh(armGeo, mat(bodyColor)));
    aL.position.set(-0.38, 0.82, 0);
    g.add(aL);
    const aR = addS(new THREE.Mesh(armGeo, mat(bodyColor)));
    aR.position.set(0.38, 0.82, 0);
    g.add(aR);

    // Legs
    const legGeo = new THREE.BoxGeometry(0.22, 0.55, 0.22);
    const lL = addS(new THREE.Mesh(legGeo, mat(0x2a3a5a)));
    lL.name = 'legL';
    lL.position.set(-0.17, 0.32, 0);
    g.add(lL);
    const lR = addS(new THREE.Mesh(legGeo, mat(0x2a3a5a)));
    lR.name = 'legR';
    lR.position.set(0.17, 0.32, 0);
    g.add(lR);

    // Shoes
    const shoeGeo = new THREE.BoxGeometry(0.26, 0.12, 0.32);
    const sL = addS(new THREE.Mesh(shoeGeo, mat(SHOE)));
    sL.position.set(-0.17, 0.07, 0.05);
    g.add(sL);
    const sR = addS(new THREE.Mesh(shoeGeo, mat(SHOE)));
    sR.position.set(0.17, 0.07, 0.05);
    g.add(sR);

    return g;
  }

  private pickNewTarget(): void {
    const angle = Math.random() * Math.PI * 2;
    const dist  = 8 + Math.random() * WANDER_RADIUS;
    this.wanderTarget.set(
      Math.max(-85, Math.min(85, this.startPos.x + Math.cos(angle) * dist)),
      0,
      Math.max(-85, Math.min(85, this.startPos.z + Math.sin(angle) * dist)),
    );
  }

  update(dt: number, carPos: THREE.Vector3, carActive: boolean): void {
    const dx = carPos.x - this.position.x;
    const dz = carPos.z - this.position.z;
    const distToCar = Math.sqrt(dx * dx + dz * dz);

    let moved = false;

    if (carActive && distToCar < SCATTER_DIST) {
      // Scatter away from car
      this.scatterTimer = 2.5;
      const len = Math.max(0.01, distToCar);
      const ax = -dx / len;
      const az = -dz / len;
      this.position.x += ax * SCATTER_SPEED * dt;
      this.position.z += az * SCATTER_SPEED * dt;
      this.heading = Math.atan2(ax, az);
      moved = true;
    } else if (this.scatterTimer > 0) {
      this.scatterTimer -= dt;
      moved = false;
    } else {
      // Wander toward target
      const tx = this.wanderTarget.x - this.position.x;
      const tz = this.wanderTarget.z - this.position.z;
      const dist = Math.sqrt(tx * tx + tz * tz);

      if (dist < 1.5) {
        this.pickNewTarget();
      } else {
        const nx = tx / dist;
        const nz = tz / dist;
        this.position.x += nx * WALK_SPEED * dt;
        this.position.z += nz * WALK_SPEED * dt;
        this.heading = Math.atan2(nx, nz);
        moved = true;
      }
    }

    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.heading;

    // Walk animation
    if (moved) {
      this.walkT += dt * (carActive && distToCar < SCATTER_DIST ? 14 : 7);
      const swing = Math.sin(this.walkT) * 0.4;
      this.legL.rotation.x =  swing;
      this.legR.rotation.x = -swing;
      this.body.position.y = 0.88 + Math.abs(Math.sin(this.walkT)) * 0.03;
    }
  }
}
