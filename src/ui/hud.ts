export class HUD {
  private modeLabel: HTMLElement;
  private deliveryCount: HTMLElement;
  private hintText: HTMLElement;
  private speedDisplay: HTMLElement;
  private speedValue: HTMLElement;
  private flashText: HTMLElement;
  private targetText: HTMLElement;
  private legendWalk: HTMLElement;
  private legendDrive: HTMLElement;
  private flashTimer = 0;

  constructor() {
    this.modeLabel     = document.getElementById('modeLabel')!;
    this.deliveryCount = document.getElementById('deliveryCount')!;
    this.hintText      = document.getElementById('hintText')!;
    this.speedDisplay  = document.getElementById('speedDisplay')!;
    this.speedValue    = document.getElementById('speedValue')!;
    this.flashText     = document.getElementById('flashText')!;
    this.targetText    = document.getElementById('targetText')!;
    this.legendWalk    = document.getElementById('legendWalk')!;
    this.legendDrive   = document.getElementById('legendDrive')!;
  }

  setMode(mode: 'WALKING' | 'DRIVING'): void {
    this.modeLabel.textContent = mode;

    if (mode === 'DRIVING') {
      this.speedDisplay.classList.add('visible');
      this.legendWalk.style.display = 'none';
      this.legendDrive.style.display = '';
    } else {
      this.speedDisplay.classList.remove('visible');
      this.legendWalk.style.display = '';
      this.legendDrive.style.display = 'none';
    }
  }

  setDeliveries(n: number): void {
    this.deliveryCount.textContent = String(n);
  }

  setHint(text: string, visible: boolean): void {
    this.hintText.textContent = text;
    this.hintText.classList.toggle('visible', visible);
  }

  setSpeed(kmh: number): void {
    this.speedValue.textContent = String(kmh);
  }

  setTarget(text: string): void {
    this.targetText.textContent = text;
    this.targetText.classList.add('visible');
  }

  flash(text: string): void {
    this.flashText.textContent = text;
    this.flashText.classList.add('show');
    this.flashTimer = 2;
  }

  tick(dt: number): void {
    if (this.flashTimer > 0) {
      this.flashTimer -= dt;
      if (this.flashTimer <= 0) {
        this.flashText.classList.remove('show');
      }
    }
  }
}
