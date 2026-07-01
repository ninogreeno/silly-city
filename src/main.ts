import * as THREE from 'three';
import { buildGround } from './world/ground';
import { World } from './world/buildings';
import { resolveAABB } from './world/collision';
import { Player } from './entities/player';
import { Car } from './entities/car';
import { NPC } from './entities/npc';
import { CameraSystem } from './systems/camera';
import { Input } from './systems/movement';
import { Objectives } from './systems/objectives';
import { AudioManager } from './systems/audio';
import { HUD } from './ui/hud';

// ── Scene ─────────────────────────────────────────────────────────────────────
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1a1614);
scene.fog = new THREE.FogExp2(0x1a1614, 0.008);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.1, 250);
camera.position.set(0, 8, 20);

// ── Lighting ──────────────────────────────────────────────────────────────────
const ambient = new THREE.AmbientLight(0xfff0e0, 0.55);
scene.add(ambient);

const sun = new THREE.DirectionalLight(0xfff8e8, 1.3);
sun.position.set(40, 80, 30);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 300;
sun.shadow.camera.left = sun.shadow.camera.bottom = -110;
sun.shadow.camera.right = sun.shadow.camera.top = 110;
sun.shadow.bias = -0.0003;
scene.add(sun);

// Subtle fill light from the opposite side
const fill = new THREE.DirectionalLight(0x8090c0, 0.3);
fill.position.set(-30, 20, -20);
scene.add(fill);

// ── World ─────────────────────────────────────────────────────────────────────
buildGround(scene);
const world = new World(scene);

// ── Entities ──────────────────────────────────────────────────────────────────
const player = new Player(scene);
player.setPosition(0, 0, 15);

const car = new Car(scene);
car.setPosition(4, 0, 15);

const npcs = [
  new NPC(scene, 0xE8501F, -20, 0,   3),
  new NPC(scene, 0x51E060,  25, 0, -18),
];

// ── Systems ───────────────────────────────────────────────────────────────────
const input      = new Input();
const camSystem  = new CameraSystem(camera);
const objectives = new Objectives(scene);
const hud        = new HUD();
const audio      = new AudioManager();

// ── Audio controls ────────────────────────────────────────────────────────────
const sfxBtn   = document.getElementById('sfxToggle') as HTMLButtonElement;
const musicBtn = document.getElementById('musicToggle') as HTMLButtonElement;

function refreshAudioButtons(): void {
  sfxBtn.textContent = `SFX: ${audio.sfxIsMuted ? 'OFF' : 'ON'}`;
  sfxBtn.classList.toggle('muted', audio.sfxIsMuted);
  musicBtn.textContent = `MUSIC: ${audio.musicIsMuted ? 'OFF' : 'ON'}`;
  musicBtn.classList.toggle('muted', audio.musicIsMuted);
}
refreshAudioButtons();

sfxBtn.addEventListener('click', () => { audio.toggleSfx(); refreshAudioButtons(); });
musicBtn.addEventListener('click', () => { audio.toggleMusic(); refreshAudioButtons(); });

function unlockAudioOnce(): void {
  audio.unlock();
  window.removeEventListener('keydown', unlockAudioOnce);
  window.removeEventListener('pointerdown', unlockAudioOnce);
}
window.addEventListener('keydown', unlockAudioOnce);
window.addEventListener('pointerdown', unlockAudioOnce);

// ── State ─────────────────────────────────────────────────────────────────────
let inCar = false;

function enterCar(): void {
  inCar = true;
  player.mesh.visible = false;
  car.speed = 0;
  hud.setMode('DRIVING');
  audio.playEnterCar();
}

function exitCar(): void {
  inCar = false;
  // Place player beside car
  const sideX = Math.sin(car.heading + Math.PI / 2) * 3;
  const sideZ = Math.cos(car.heading + Math.PI / 2) * 3;
  player.setPosition(car.position.x + sideX, 0, car.position.z + sideZ);
  player.heading = car.heading;
  player.mesh.visible = true;
  hud.setMode('WALKING');
  audio.playExitCar();
}

// ── Game loop ─────────────────────────────────────────────────────────────────
function update(dt: number): void {
  // Enter / exit car
  if (input.justPressed('e')) {
    if (!inCar) {
      const dx = player.position.x - car.position.x;
      const dz = player.position.z - car.position.z;
      if (Math.sqrt(dx * dx + dz * dz) < 4.5) enterCar();
    } else {
      exitCar();
    }
  }

  if (inCar) {
    if (input.jumpPressed) audio.playHonk();

    car.update(input, dt);
    resolveAABB(car.position, 1.1, 2.1, world.colliders);
    car.mesh.position.copy(car.position);

    camSystem.follow(car.mesh, car.heading, true);
    hud.setSpeed(car.kmh);

    const dxP = player.position.x - car.position.x;
    const dzP = player.position.z - car.position.z;
    const distToPlayer = Math.sqrt(dxP * dxP + dzP * dzP);
    hud.setHint('[E] EXIT CAR', true);
    void distToPlayer; // player hidden while driving
  } else {
    player.update(input, dt);
    if (player.justJumped) audio.playJump();
    resolveAABB(player.position, 0.45, 0.45, world.colliders);
    player.mesh.position.copy(player.position);

    camSystem.follow(player.mesh, player.heading, false);
    hud.setSpeed(0);

    const dx = player.position.x - car.position.x;
    const dz = player.position.z - car.position.z;
    const dist = Math.sqrt(dx * dx + dz * dz);
    hud.setHint('[E] ENTER CAR', dist < 6);
  }

  // NPCs
  for (const npc of npcs) {
    npc.update(dt, car.position, inCar);
  }

  // Objectives
  const activePos = inCar ? car.position : player.position;
  objectives.update(activePos, hud, dt, audio);

  hud.tick(dt);
  input.flush();
}

let lastTime = 0;
function animate(now: number): void {
  const dt = Math.min((now - lastTime) / 1000, 0.05); // cap at 50ms
  lastTime = now;

  update(dt);
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

requestAnimationFrame(animate);
