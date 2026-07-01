import * as THREE from 'three';
import { AABB, buildAABB } from './collision';

interface BuildingDef {
  cx: number; cz: number;  // center x, center z
  hw: number; hd: number;  // half-width, half-depth
  h: number;               // full height
  color: number;
  accent?: number;
}

// All buildings are outside the main roads (NS: x∈[-7,7], EW: z∈[-7,7])
// Each has at least 1 unit clearance from road edge
const DEFS: BuildingDef[] = [
  // NW quadrant
  { cx: -22, cz: -22, hw: 7,  hd: 7,  h: 18, color: 0x3a3632, accent: 0xE8501F },
  { cx: -42, cz: -18, hw: 5,  hd: 4,  h: 12, color: 0xE8501F },
  { cx: -30, cz: -42, hw: 6,  hd: 5,  h: 16, color: 0x4a4440 },
  { cx: -55, cz: -32, hw: 4,  hd: 6,  h: 26, color: 0x51E060, accent: 0x3a3632 },
  { cx: -18, cz: -55, hw: 4,  hd: 4,  h: 10, color: 0x5a5450 },
  { cx: -52, cz: -52, hw: 5,  hd: 5,  h: 16, color: 0x3a3632 },

  // NE quadrant
  { cx: 22,  cz: -22, hw: 7,  hd: 7,  h: 20, color: 0xf2ede2, accent: 0x3a3632 },
  { cx: 42,  cz: -18, hw: 5,  hd: 4,  h: 35, color: 0x3a3632, accent: 0xE8501F },
  { cx: 32,  cz: -42, hw: 5,  hd: 5,  h: 16, color: 0xE8501F },
  { cx: 55,  cz: -38, hw: 5,  hd: 4,  h: 24, color: 0x51E060 },
  { cx: 18,  cz: -55, hw: 4,  hd: 4,  h: 12, color: 0x4a4440 },

  // SW quadrant
  { cx: -22, cz: 22,  hw: 7,  hd: 7,  h: 16, color: 0x51E060, accent: 0x3a3632 },
  { cx: -42, cz: 18,  hw: 5,  hd: 4,  h: 28, color: 0x3a3632, accent: 0xf2ede2 },
  { cx: -32, cz: 42,  hw: 6,  hd: 5,  h: 14, color: 0xE8501F },
  { cx: -55, cz: 35,  hw: 5,  hd: 6,  h: 20, color: 0x4a4440 },
  { cx: -18, cz: 58,  hw: 4,  hd: 4,  h: 10, color: 0xf2ede2 },

  // SE quadrant
  { cx: 22,  cz: 22,  hw: 6,  hd: 7,  h: 22, color: 0xE8501F, accent: 0x51E060 },
  { cx: 42,  cz: 18,  hw: 4,  hd: 4,  h: 14, color: 0x51E060 },
  { cx: 35,  cz: 42,  hw: 6,  hd: 5,  h: 28, color: 0x3a3632, accent: 0xE8501F },
  { cx: 55,  cz: 36,  hw: 5,  hd: 6,  h: 16, color: 0x4a4440 },
];

function addWindowStripe(
  group: THREE.Group,
  w: number, h: number, d: number,
  color: number,
  floors: number,
): void {
  const wMat = new THREE.MeshStandardMaterial({ color, roughness: 0.3, emissive: color, emissiveIntensity: 0.15 });
  const floorH = h / floors;
  for (let f = 1; f < floors; f++) {
    const y = f * floorH;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, 0.25, d + 0.02), wMat);
    stripe.position.y = y - h / 2 + 0.1;
    group.add(stripe);
  }
}

export class World {
  colliders: AABB[] = [];

  constructor(scene: THREE.Scene) {
    for (const def of DEFS) {
      this.colliders.push(buildAABB(def.cx, def.cz, def.hw, def.hd));
      const group = new THREE.Group();

      // Main body
      const mat = new THREE.MeshStandardMaterial({ color: def.color, roughness: 0.8 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(def.hw * 2, def.h, def.hd * 2), mat);
      body.position.y = def.h / 2;
      body.castShadow = true;
      body.receiveShadow = true;
      group.add(body);

      // Window strips on the two most visible faces
      if (def.h > 10) {
        const floors = Math.max(2, Math.floor(def.h / 4));
        const winColor = def.accent ?? 0x88aabb;
        addWindowStripe(group, def.hw * 2, def.h, def.hd * 2, winColor, floors);
      }

      // Rooftop accent box
      if (def.accent !== undefined) {
        const roofMat = new THREE.MeshStandardMaterial({ color: def.accent, roughness: 0.6 });
        const roofW = def.hw * 2 * 0.5;
        const roofD = def.hd * 2 * 0.5;
        const roofH = 1.2 + Math.random() * 1.5;
        const roofBox = new THREE.Mesh(new THREE.BoxGeometry(roofW, roofH, roofD), roofMat);
        roofBox.position.y = def.h + roofH / 2;
        roofBox.castShadow = true;
        group.add(roofBox);
      }

      group.position.set(def.cx, 0, def.cz);
      scene.add(group);
    }

    // Boundary walls (invisible collision, stops player leaving map)
    const EDGE = 90;
    const THICK = 2;
    const TALL = 20;
    this.colliders.push(buildAABB(0, -EDGE, EDGE, THICK));   // north
    this.colliders.push(buildAABB(0,  EDGE, EDGE, THICK));   // south
    this.colliders.push(buildAABB(-EDGE, 0, THICK, EDGE));   // west
    this.colliders.push(buildAABB( EDGE, 0, THICK, EDGE));   // east

    // A few street props: benches + trees
    this.addProps(scene);
  }

  private addProps(scene: THREE.Scene): void {
    const benchColor = 0x5a4a38;
    const trunkColor = 0x3a2810;
    const leafColor  = 0x2d6e30;

    const benchMat = new THREE.MeshStandardMaterial({ color: benchColor, roughness: 0.9 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: trunkColor, roughness: 1 });
    const leafMat  = new THREE.MeshStandardMaterial({ color: leafColor,  roughness: 0.8 });

    const benchSpots = [
      [12, -12], [-12, -12], [12, 12], [-12, 12],
      [45, 0], [-45, 0], [0, 45], [0, -45],
    ];

    for (const [bx, bz] of benchSpots) {
      const g = new THREE.Group();
      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.15, 0.6), benchMat);
      seat.position.y = 0.55;
      g.add(seat);
      const legGeo = new THREE.BoxGeometry(0.12, 0.55, 0.12);
      for (const [lx, lz] of [[-0.7,-0.2],[0.7,-0.2],[-0.7,0.2],[0.7,0.2]]) {
        const leg = new THREE.Mesh(legGeo, benchMat);
        leg.position.set(lx, 0.28, lz);
        g.add(leg);
      }
      g.position.set(bx, 0, bz);
      scene.add(g);
    }

    const treeSpots = [
      [16, -10], [-16, -10], [16, 10], [-16, 10],
      [16, -30], [-16, -30], [16, 30], [-16, 30],
      [35, -8], [-35, -8], [35, 8], [-35, 8],
    ];

    for (const [tx, tz] of treeSpots) {
      const g = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.4, 6), trunkMat);
      trunk.position.y = 0.7;
      g.add(trunk);
      const leaves = new THREE.Mesh(new THREE.SphereGeometry(1.1, 7, 6), leafMat);
      leaves.position.y = 2.4;
      leaves.scale.y = 1.2;
      g.add(leaves);
      g.position.set(tx, 0, tz);
      scene.add(g);
    }
  }
}
