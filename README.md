# Silly City

A tiny open-world 3D playground built with Three.js — walk around, hop in a car, and deliver packages around town.

## Controls

**On foot**
| Key | Action |
| --- | --- |
| W / S | Move forward / back |
| A / D | Turn |
| Shift | Run |
| Space | Jump |
| E | Enter car |

**Driving**
| Key | Action |
| --- | --- |
| W / S | Gas / brake |
| A / D | Steer |
| Shift | Boost |
| Space | Honk |
| E | Exit car |

## Running locally

```bash
npm install
npm run dev
```

Then open the printed `localhost` URL.

## Stack

TypeScript, Three.js, and Vite. All sound (SFX + soundtrack) is synthesized on the fly with the Web Audio API — no audio assets required.
