import * as THREE from 'three';
import type { Input } from '../systems/movement';

const MAX_SPEED   = 22;
const ACCEL       = 16;
const BRAKE_DECEL = 22;
const FRICTION    = 7;
const TURN_SPEED  = 1.7;
const BOOST_MULT  = 1.6;

function mat(color: number, roughness = 0.55): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness });
}

const BODY    = 0xE8501F;
const GLASS   = 0x7aaabb;
const WHEEL   = 0x1a1614;
const RIM     = 0xd4c8b0;
const BUMPER  = 0x2e2b28;
const LIGHT_F = 0xffffcc;
const LIGHT_R = 0xcc1100;

export class Car {
  mesh: THREE.Group;
  position: THREE.Vector3;
  heading: number;
  speed: number;

  private wheels: THREE.Object3D[] = [];

  constructor(scene: THREE.Scene) {
    this.position = new THREE.Vector3();
    this.heading = Math.PI;
    this.speed = 0;
    this.mesh = this.build();
    scene.add(this.mesh);
  }

  private build(): THREE.Group {
    const g = new THREE.Group();
    const addS = (m: THREE.Mesh) => { m.castShadow = true; return m; };

    // Main body shell
    const bodyMain = addS(new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.72, 4.2), mat(BODY)));
    bodyMain.position.y = 0.6;
    g.add(bodyMain);

    // Cabin
    const cabin = addS(new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.68, 2.4), mat(BODY)));
    cabin.position.set(0, 1.32, 0.1);
    g.add(cabin);

    // Windshield
    const wshield = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.54, 0.07), mat(GLASS, 0.2));
    wshield.position.set(0, 1.34, 1.31);
    g.add(wshield);

    // Rear glass
    const rGlass = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.46, 0.07), mat(GLASS, 0.2));
    rGlass.position.set(0, 1.28, -1.13);
    g.add(rGlass);

    // Front bumper
    const fBump = addS(new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.36, 0.22), mat(BUMPER)));
    fBump.position.set(0, 0.3, 2.22);
    g.add(fBump);

    // Rear bumper
    const rBump = addS(new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.36, 0.22), mat(BUMPER)));
    rBump.position.set(0, 0.3, -2.22);
    g.add(rBump);

    // Headlights
    for (const sx of [-0.74, 0.74]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.07), mat(LIGHT_F, 0.1));
      hl.position.set(sx, 0.72, 2.16);
      g.add(hl);
    }

    // Taillights
    for (const sx of [-0.74, 0.74]) {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.07), mat(LIGHT_R, 0.2));
      tl.position.set(sx, 0.72, -2.16);
      g.add(tl);
    }

    // Grill strip
    const grill = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.14, 0.05), mat(BUMPER));
    grill.position.set(0, 0.52, 2.24);
    g.add(grill);

    // Side mirrors
    for (const sx of [-1.15, 1.15]) {
      const mirror = addS(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.22), mat(BODY)));
      mirror.position.set(sx, 1.32, 0.82);
      g.add(mirror);
    }

    // Wheels (4 cylinder pairs)
    const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.3, 12);
    const rimGeo   = new THREE.CylinderGeometry(0.24, 0.24, 0.31, 8);
    const hubGeo   = new THREE.CylinderGeometry(0.08, 0.08, 0.35, 6);

    const wPositions = [
      [-1.14, 0, 1.35],
      [ 1.14, 0, 1.35],
      [-1.14, 0, -1.35],
      [ 1.14, 0, -1.35],
    ] as [number, number, number][];

    for (const [wx, wy, wz] of wPositions) {
      const wGroup = new THREE.Group();

      const tire = addS(new THREE.Mesh(wheelGeo, mat(WHEEL)));
      tire.rotation.z = Math.PI / 2;
      wGroup.add(tire);

      const rim = new THREE.Mesh(rimGeo, mat(RIM, 0.4));
      rim.rotation.z = Math.PI / 2;
      wGroup.add(rim);

      const hub = new THREE.Mesh(hubGeo, mat(BUMPER, 0.3));
      hub.rotation.z = Math.PI / 2;
      wGroup.add(hub);

      wGroup.position.set(wx, wy + 0.42, wz);
      g.add(wGroup);
      this.wheels.push(wGroup);
    }

    return g;
  }

  setPosition(x: number, y: number, z: number): void {
    this.position.set(x, y, z);
    this.mesh.position.copy(this.position);
  }

  update(input: Input, dt: number): void {
    // Shift boosts acceleration and top speed
    const boosting = input.run;
    const accel    = ACCEL * (boosting ? BOOST_MULT : 1);
    const maxSpeed = MAX_SPEED * (boosting ? BOOST_MULT : 1);

    // Acceleration / braking
    if (input.forward) {
      this.speed = Math.min(this.speed + accel * dt, maxSpeed);
    } else if (input.backward) {
      this.speed = Math.max(this.speed - BRAKE_DECEL * dt, -MAX_SPEED * 0.45);
    } else {
      const drag = FRICTION * dt;
      if (Math.abs(this.speed) <= drag) this.speed = 0;
      else this.speed -= Math.sign(this.speed) * drag;
    }

    // Turn (only when moving meaningfully)
    if (Math.abs(this.speed) > 0.5) {
      const dir = Math.sign(this.speed);
      if (input.left)  this.heading += TURN_SPEED * dt * dir;
      if (input.right) this.heading -= TURN_SPEED * dt * dir;
    }

    // Move in facing direction
    this.position.x -= Math.sin(this.heading) * this.speed * dt;
    this.position.z -= Math.cos(this.heading) * this.speed * dt;

    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.heading;

    // Spin wheels
    const rollAmount = this.speed * dt * 1.5;
    for (const w of this.wheels) {
      w.rotation.x += rollAmount;
    }
  }

  get kmh(): number {
    return Math.round(Math.abs(this.speed) * 3.6);
  }
}
