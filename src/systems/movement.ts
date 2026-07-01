export class Input {
  keys: Record<string, boolean> = {};
  private _justPressed: Set<string> = new Set();

  constructor() {
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (!this.keys[k]) this._justPressed.add(k);
      this.keys[k] = true;
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
        e.preventDefault();
      }
    });
    window.addEventListener('keyup', (e) => {
      this.keys[e.key.toLowerCase()] = false;
    });
  }

  justPressed(key: string): boolean {
    return this._justPressed.has(key.toLowerCase());
  }

  isDown(key: string): boolean {
    return !!this.keys[key.toLowerCase()];
  }

  get forward(): boolean { return this.isDown('w') || this.isDown('arrowup'); }
  get backward(): boolean { return this.isDown('s') || this.isDown('arrowdown'); }
  get left(): boolean { return this.isDown('a') || this.isDown('arrowleft'); }
  get right(): boolean { return this.isDown('d') || this.isDown('arrowright'); }
  get run(): boolean { return this.isDown('shift'); }
  get jumpPressed(): boolean { return this.justPressed(' '); }

  flush(): void {
    this._justPressed.clear();
  }
}
