import * as THREE from 'three';

const WALK_DIST  = 9;
const WALK_UP    = 5;
const DRIVE_DIST = 13;
const DRIVE_UP   = 6;
const LERP_WALK  = 0.1;
const LERP_DRIVE = 0.07;

export class CameraSystem {
  private camera: THREE.PerspectiveCamera;
  private _lookatTarget = new THREE.Vector3();

  constructor(camera: THREE.PerspectiveCamera) {
    this.camera = camera;
  }

  follow(target: THREE.Object3D, heading: number, driving: boolean): void {
    const dist = driving ? DRIVE_DIST : WALK_DIST;
    const up   = driving ? DRIVE_UP   : WALK_UP;
    const lerp = driving ? LERP_DRIVE : LERP_WALK;

    // Position behind the entity
    const behind = new THREE.Vector3(
      Math.sin(heading) * dist,
      up,
      Math.cos(heading) * dist,
    );

    const desired = target.position.clone().add(behind);
    this.camera.position.lerp(desired, lerp);

    // Look at entity head level
    this._lookatTarget.copy(target.position).add(new THREE.Vector3(0, 1.4, 0));
    this.camera.lookAt(this._lookatTarget);
  }
}
