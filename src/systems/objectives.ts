import * as THREE from 'three';
import type { HUD } from '../ui/hud';
import type { AudioManager } from './audio';

const SPOTS: [number, number, number][] = [
  [42,  0, 0],
  [-42, 0, 0],
  [0,   0, -48],
  [0,   0,  48],
];

const PICKUP_DIST = 3.5;

function buildMarker(scene: THREE.Scene, x: number, z: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const mat = new THREE.MeshStandardMaterial({
    color: 0xE8501F,
    roughness: 0.4,
    emissive: 0xE8501F,
    emissiveIntensity: 0.25,
  });

  // Package box
  const box = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat);
  box.position.y = 1.8;
  box.castShadow = true;
  g.add(box);

  // Ribbon cross (2 flat strips)
  const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xf2ede2, roughness: 0.5 });
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.12, 0.12), ribbonMat);
  r1.position.y = 1.8;
  g.add(r1);
  const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.02), ribbonMat);
  r2.position.y = 1.8;
  g.add(r2);

  // Floating arrow (cone pointing down)
  const arrowMat = new THREE.MeshStandardMaterial({
    color: 0xE8501F,
    emissive: 0xE8501F,
    emissiveIntensity: 0.5,
  });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.8, 6), arrowMat);
  cone.rotation.z = Math.PI;
  cone.position.y = 3.2;
  g.add(cone);

  // Pole
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x3a3632, roughness: 0.9 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.8, 6), poleMat);
  pole.position.y = 0.9;
  g.add(pole);

  scene.add(g);
  return g;
}

export class Objectives {
  private markers: THREE.Group[] = [];
  private currentSpot = 0;
  private deliveries = 0;
  private flashTimer = 0;

  constructor(scene: THREE.Scene) {
    for (const [x, , z] of SPOTS) {
      this.markers.push(buildMarker(scene, x, z));
    }
    this.showOnly(0);
  }

  private showOnly(idx: number): void {
    for (let i = 0; i < this.markers.length; i++) {
      this.markers[i].visible = i === idx;
    }
  }

  update(activePos: THREE.Vector3, hud: HUD, dt: number, audio: AudioManager): void {
    const t = performance.now() / 1000;
    const marker = this.markers[this.currentSpot];

    // Animate marker
    marker.position.y = Math.sin(t * 2) * 0.18;
    marker.rotation.y += dt * 1.4;

    // Arrow bob
    if (marker.children[3]) {
      marker.children[3].position.y = 3.2 + Math.sin(t * 3) * 0.12;
    }

    // Distance check
    const [sx, , sz] = SPOTS[this.currentSpot];
    const dx = activePos.x - sx;
    const dz = activePos.z - sz;
    const dist = Math.sqrt(dx * dx + dz * dz);

    if (dist < PICKUP_DIST) {
      this.deliveries++;
      this.flashTimer = 2;
      audio.playDelivery();
      hud.flash(`DELIVERED! (${this.deliveries})`);
      hud.setDeliveries(this.deliveries);
      this.currentSpot = (this.currentSpot + 1) % SPOTS.length;
      this.showOnly(this.currentSpot);
    }

    // Target direction hint
    const [nx, , nz] = SPOTS[this.currentSpot];
    const tdx = nx - activePos.x;
    const tdz = nz - activePos.z;
    const tdist = Math.sqrt(tdx * tdx + tdz * tdz);
    hud.setTarget(`NEXT PACKAGE — ${Math.round(tdist)}M`);
  }
}
