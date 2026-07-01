import * as THREE from 'three';

export interface AABB {
  minX: number; maxX: number;
  minZ: number; maxZ: number;
}

export function buildAABB(cx: number, cz: number, hw: number, hd: number): AABB {
  return { minX: cx - hw, maxX: cx + hw, minZ: cz - hd, maxZ: cz + hd };
}

function overlaps(a: AABB, b: AABB): boolean {
  return a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;
}

// Pushes pos out of any overlapping boxes. hw/hd are the entity's half-extents.
export function resolveAABB(
  pos: THREE.Vector3,
  hw: number,
  hd: number,
  boxes: AABB[]
): void {
  for (let iter = 0; iter < 4; iter++) {
    let hit = false;
    for (const box of boxes) {
      const e: AABB = {
        minX: pos.x - hw, maxX: pos.x + hw,
        minZ: pos.z - hd, maxZ: pos.z + hd,
      };
      if (!overlaps(e, box)) continue;
      hit = true;

      const pushRight = box.maxX - e.minX; // move entity right
      const pushLeft  = e.maxX  - box.minX; // move entity left
      const pushFwd   = box.maxZ - e.minZ;  // move entity in +Z
      const pushBack  = e.maxZ  - box.minZ; // move entity in -Z

      const min = Math.min(pushRight, pushLeft, pushFwd, pushBack);
      if      (min === pushRight) pos.x += pushRight;
      else if (min === pushLeft)  pos.x -= pushLeft;
      else if (min === pushFwd)   pos.z += pushFwd;
      else                        pos.z -= pushBack;
    }
    if (!hit) break;
  }
}
