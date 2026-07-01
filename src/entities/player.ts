import * as THREE from 'three';
import type { Input } from '../systems/movement';

const WALK_SPEED = 8;
const RUN_MULT = 1.8;
const TURN_SPEED = 2.8;
const JUMP_SPEED = 6.5;
const GRAVITY = 18;

function mat(color: number, roughness = 0.7): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness });
}

function box(w: number, h: number, d: number, color: number): THREE.Mesh {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
}

function sphere(r: number, color: number): THREE.Mesh {
  return new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), mat(color));
}

function cyl(r: number, h: number, color: number): THREE.Mesh {
  return new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 8), mat(color));
}

const GREEN  = 0x51E060;
const ORANGE = 0xE8501F;
const DARK   = 0x1e2820;
const INK    = 0xf2ede2;
const MECH   = 0x4a5560;

export class Player {
  mesh: THREE.Group;
  position: THREE.Vector3;
  heading: number;
  justJumped = false;

  private body: THREE.Object3D;
  private legFL: THREE.Object3D;
  private legFR: THREE.Object3D;
  private legBL: THREE.Object3D;
  private legBR: THREE.Object3D;
  private armL: THREE.Object3D;
  private armR: THREE.Object3D;
  private _moving = false;
  private _walkT = 0;
  private _velocityY = 0;
  private _grounded = true;

  constructor(scene: THREE.Scene) {
    this.position = new THREE.Vector3();
    this.heading = Math.PI; // face north initially
    this.mesh = this.build();
    scene.add(this.mesh);

    // keep refs for animation
    this.body = this.mesh.getObjectByName('body')!;
    this.legFL = this.mesh.getObjectByName('legFL')!;
    this.legFR = this.mesh.getObjectByName('legFR')!;
    this.legBL = this.mesh.getObjectByName('legBL')!;
    this.legBR = this.mesh.getObjectByName('legBR')!;
    this.armL  = this.mesh.getObjectByName('armL')!;
    this.armR  = this.mesh.getObjectByName('armR')!;
  }

  private build(): THREE.Group {
    const g = new THREE.Group();
    g.castShadow = true;

    const addShadow = (m: THREE.Mesh) => { m.castShadow = true; return m; };

    // Body
    const bodyMesh = addShadow(box(0.75, 0.5, 1.1, GREEN));
    bodyMesh.name = 'body';
    bodyMesh.position.y = 0.65;
    g.add(bodyMesh);

    // Belly armor
    const belly = addShadow(box(0.65, 0.12, 0.9, MECH));
    belly.position.set(0, 0.42, 0.05);
    g.add(belly);

    // Head
    const head = addShadow(box(0.65, 0.55, 0.7, GREEN));
    head.position.set(0, 1.18, 0.32);
    g.add(head);

    // Head crest
    const crest = addShadow(box(0.08, 0.28, 0.38, GREEN));
    crest.position.set(0, 1.57, 0.22);
    g.add(crest);

    // Eye stalks + eyes
    const stalkL = addShadow(cyl(0.05, 0.18, DARK));
    stalkL.position.set(-0.27, 1.5, 0.48);
    g.add(stalkL);
    const eyeL = addShadow(sphere(0.14, ORANGE));
    eyeL.position.set(-0.3, 1.6, 0.53);
    g.add(eyeL);
    const pupilL = sphere(0.06, 0x111111);
    pupilL.position.set(-0.32, 1.6, 0.64);
    g.add(pupilL);

    const stalkR = addShadow(cyl(0.05, 0.18, DARK));
    stalkR.position.set(0.27, 1.5, 0.48);
    g.add(stalkR);
    const eyeR = addShadow(sphere(0.14, ORANGE));
    eyeR.position.set(0.3, 1.6, 0.53);
    g.add(eyeR);
    const pupilR = sphere(0.06, 0x111111);
    pupilR.position.set(0.32, 1.6, 0.64);
    g.add(pupilR);

    // Tail segments
    const t1 = addShadow(box(0.28, 0.28, 0.55, GREEN));
    t1.position.set(0, 0.6, -0.72);
    g.add(t1);
    const t2 = addShadow(box(0.2, 0.22, 0.44, GREEN));
    t2.position.set(0, 0.45, -1.19);
    t2.rotation.x = 0.3;
    g.add(t2);
    const t3 = addShadow(box(0.12, 0.15, 0.32, GREEN));
    t3.position.set(0, 0.32, -1.58);
    t3.rotation.x = 0.6;
    g.add(t3);

    // Spine ridges
    for (let i = 0; i < 3; i++) {
      const ridge = addShadow(box(0.07, 0.12 - i * 0.02, 0.09, ORANGE));
      ridge.position.set(0, 0.94 - i * 0.01, 0.15 - i * 0.2);
      g.add(ridge);
    }

    // Legs (quadruped)
    const legGeo = new THREE.BoxGeometry(0.18, 0.45, 0.18);
    const footGeo = new THREE.BoxGeometry(0.22, 0.1, 0.26);

    const makeleg = (name: string, x: number, z: number) => {
      const leg = new THREE.Mesh(legGeo, mat(DARK));
      leg.name = name;
      leg.position.set(x, 0.32, z);
      leg.castShadow = true;
      g.add(leg);
      const foot = addShadow(new THREE.Mesh(footGeo, mat(DARK)));
      foot.position.set(x * 1.08, 0.06, z + 0.06);
      g.add(foot);
      return leg;
    };

    makeleg('legFL', -0.43, 0.28);
    makeleg('legFR',  0.43, 0.28);
    makeleg('legBL', -0.43, -0.28);
    makeleg('legBR',  0.43, -0.28);

    // Shoulder pads
    const shoulderGeo = new THREE.BoxGeometry(0.2, 0.2, 0.36);
    const shL = addShadow(new THREE.Mesh(shoulderGeo, mat(ORANGE)));
    shL.position.set(-0.48, 0.87, 0.08);
    g.add(shL);
    const shR = addShadow(new THREE.Mesh(shoulderGeo, mat(ORANGE)));
    shR.position.set(0.48, 0.87, 0.08);
    g.add(shR);

    // Mech arms
    const armGeo = new THREE.BoxGeometry(0.15, 0.35, 0.15);
    const aL = addShadow(new THREE.Mesh(armGeo, mat(MECH)));
    aL.name = 'armL';
    aL.position.set(-0.53, 0.58, 0.08);
    g.add(aL);
    const aR = addShadow(new THREE.Mesh(armGeo, mat(MECH)));
    aR.name = 'armR';
    aR.position.set(0.53, 0.58, 0.08);
    g.add(aR);

    // Claws
    const clawGeo = new THREE.BoxGeometry(0.1, 0.08, 0.22);
    const cL = addShadow(new THREE.Mesh(clawGeo, mat(ORANGE)));
    cL.position.set(-0.53, 0.4, 0.12);
    g.add(cL);
    const cR = addShadow(new THREE.Mesh(clawGeo, mat(ORANGE)));
    cR.position.set(0.53, 0.4, 0.12);
    g.add(cR);

    // Joint cylinders
    const jGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.14, 8);
    for (const jx of [-0.53, 0.53]) {
      const j = addShadow(new THREE.Mesh(jGeo, mat(INK)));
      j.position.set(jx, 0.78, 0.08);
      g.add(j);
    }

    return g;
  }

  setPosition(x: number, y: number, z: number): void {
    this.position.set(x, y, z);
    this.mesh.position.copy(this.position);
  }

  update(input: Input, dt: number): void {
    this.justJumped = false;

    if (input.left)  this.heading += TURN_SPEED * dt;
    if (input.right) this.heading -= TURN_SPEED * dt;

    const running = input.run;
    const speed = WALK_SPEED * (running ? RUN_MULT : 1);

    const dx = Math.sin(this.heading);
    const dz = Math.cos(this.heading);

    this._moving = input.forward || input.backward;
    if (input.forward) {
      this.position.x -= dx * speed * dt;
      this.position.z -= dz * speed * dt;
    }
    if (input.backward) {
      this.position.x += dx * speed * dt;
      this.position.z += dz * speed * dt;
    }

    if (input.jumpPressed && this._grounded) {
      this._velocityY = JUMP_SPEED;
      this._grounded = false;
      this.justJumped = true;
    }
    this._velocityY -= GRAVITY * dt;
    this.position.y += this._velocityY * dt;
    if (this.position.y <= 0) {
      this.position.y = 0;
      this._velocityY = 0;
      this._grounded = true;
    }

    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.heading;

    this._animate(dt, running);
  }

  private _animate(dt: number, running: boolean): void {
    if (this._moving) this._walkT += dt * (running ? 13 : 8);

    const bob = this._moving ? Math.sin(this._walkT) * 0.04 : 0;
    this.body.position.y = 0.65 + bob;

    const swing = this._moving ? Math.sin(this._walkT) * 0.35 : 0;
    this.legFL.rotation.x =  swing;
    this.legBR.rotation.x =  swing;
    this.legFR.rotation.x = -swing;
    this.legBL.rotation.x = -swing;
    this.armL.rotation.x  =  swing * 0.5;
    this.armR.rotation.x  = -swing * 0.5;
  }
}
