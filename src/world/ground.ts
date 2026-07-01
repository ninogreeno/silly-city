import * as THREE from 'three';

export function buildGround(scene: THREE.Scene): void {
  const groundMat = new THREE.MeshStandardMaterial({ color: 0x1e1c18, roughness: 1 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Road surfaces (slightly lighter)
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x262320, roughness: 0.95 });

  const ewRoad = new THREE.Mesh(new THREE.PlaneGeometry(300, 14), roadMat);
  ewRoad.rotation.x = -Math.PI / 2;
  ewRoad.position.y = 0.01;
  scene.add(ewRoad);

  const nsRoad = new THREE.Mesh(new THREE.PlaneGeometry(14, 300), roadMat);
  nsRoad.rotation.x = -Math.PI / 2;
  nsRoad.position.y = 0.01;
  scene.add(nsRoad);

  // Dashed center lines
  const lineMat = new THREE.MeshStandardMaterial({ color: 0xf2ede2, roughness: 1 });
  const DASH = 4;
  const GAP = 3;
  const HALF = 140;

  for (let i = 0; i * (DASH + GAP) < HALF * 2; i++) {
    const offset = -HALF + i * (DASH + GAP) + DASH / 2;

    // EW road center line — dashes along X
    const dEW = new THREE.Mesh(new THREE.PlaneGeometry(DASH, 0.18), lineMat);
    dEW.rotation.x = -Math.PI / 2;
    dEW.position.set(offset, 0.02, 0);
    scene.add(dEW);

    // NS road center line — dashes along Z
    const dNS = new THREE.Mesh(new THREE.PlaneGeometry(0.18, DASH), lineMat);
    dNS.rotation.x = -Math.PI / 2;
    dNS.position.set(0, 0.02, offset);
    scene.add(dNS);
  }

  // Sidewalk strips along road edges
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x2e2b27, roughness: 1 });
  const sidewalkW = 2;

  for (const sign of [-1, 1]) {
    const sEW = new THREE.Mesh(new THREE.PlaneGeometry(300, sidewalkW), sidewalkMat);
    sEW.rotation.x = -Math.PI / 2;
    sEW.position.set(0, 0.015, sign * (7 + sidewalkW / 2));
    scene.add(sEW);

    const sNS = new THREE.Mesh(new THREE.PlaneGeometry(sidewalkW, 300), sidewalkMat);
    sNS.rotation.x = -Math.PI / 2;
    sNS.position.set(sign * (7 + sidewalkW / 2), 0.015, 0);
    scene.add(sNS);
  }
}
