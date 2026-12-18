export interface InputState {
  moveX: number; // -1..1
  moveZ: number; // -1..1 (forward is -1)
  sprint: boolean;
  jumpPressed: boolean;
  dodgePressed: boolean;
  attackHeld: boolean;
  attackPressed: boolean;
  skillPressed: number | null; // 0..3
  ultimatePressed: boolean;
  lockOnPressed: boolean;
  lookDeltaX: number;
  lookDeltaY: number;
  zoomDelta: number;
}

export class InputManager {
  private keys = new Set<string>();
  private jumpQueued = false;
  private dodgeQueued = false;
  private attackHeld = false;
  private attackQueued = false;
  private skillQueued: number | null = null;
  private ultQueued = false;
  private lockQueued = false;
  private lookDX = 0;
  private lookDY = 0;
  private zoomDelta = 0;

  // Mobile virtual joystick vector
  private joyX = 0;
  private joyY = 0;

  private canvas: HTMLCanvasElement;
  private isDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.bind();
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    const code = e.code;
    if (!this.keys.has(code)) {
      if (code === 'Space') this.jumpQueued = true;
      if (code === 'KeyQ' || code === 'KeyC') this.dodgeQueued = true;
      if (code === 'KeyJ') {
        this.attackQueued = true;
        this.attackHeld = true;
      }
      if (code === 'Digit1') this.skillQueued = 0;
      if (code === 'Digit2') this.skillQueued = 1;
      if (code === 'Digit3') this.skillQueued = 2;
      if (code === 'Digit4') this.skillQueued = 3;
      if (code === 'KeyR') this.ultQueued = true;
      if (code === 'Tab' || code === 'KeyE') {
        e.preventDefault();
        this.lockQueued = true;
      }
    }
    this.keys.add(code);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
    if (e.code === 'KeyJ') this.attackHeld = false;
  };

  private onMouseDown = (e: MouseEvent) => {
    if (e.button === 0) {
      this.attackHeld = true;
      this.attackQueued = true;
      this.isDragging = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    } else if (e.button === 2) {
      this.dodgeQueued = true;
    }
  };

  private onMouseUp = (e: MouseEvent) => {
    if (e.button === 0) {
      this.attackHeld = false;
      this.isDragging = false;
    }
  };

  private onMouseMove = (e: MouseEvent) => {
    if (document.pointerLockElement === this.canvas) {
      this.lookDX += e.movementX;
      this.lookDY += e.movementY;
    } else if (this.isDragging) {
      this.lookDX += e.clientX - this.lastPointerX;
      this.lookDY += e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    }
  };

  private onWheel = (e: WheelEvent) => {
    this.zoomDelta += e.deltaY;
  };

  private onContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private bind() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    this.canvas.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('mousemove', this.onMouseMove);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: true });
    this.canvas.addEventListener('contextmenu', this.onContextMenu);
  }

  dispose() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.canvas.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    this.canvas.removeEventListener('wheel', this.onWheel);
    this.canvas.removeEventListener('contextmenu', this.onContextMenu);
  }

  // Mobile / UI button hooks
  setJoystick(x: number, y: number) {
    this.joyX = x;
    this.joyY = y;
  }
  triggerJump() {
    this.jumpQueued = true;
  }
  triggerDodge() {
    this.dodgeQueued = true;
  }
  triggerAttack() {
    this.attackQueued = true;
  }
  triggerSkill(slot: number) {
    this.skillQueued = slot;
  }
  triggerUltimate() {
    this.ultQueued = true;
  }
  triggerLockOn() {
    this.lockQueued = true;
  }
  addTouchLook(dx: number, dy: number) {
    this.lookDX += dx;
    this.lookDY += dy;
  }

  consume(): InputState {
    let mx = 0;
    let mz = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) mz -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) mz += 1;

    if (Math.abs(this.joyX) > 0.05 || Math.abs(this.joyY) > 0.05) {
      mx = this.joyX;
      mz = this.joyY;
    }

    const len = Math.hypot(mx, mz);
    if (len > 1) {
      mx /= len;
      mz /= len;
    }

    const state: InputState = {
      moveX: mx,
      moveZ: mz,
      sprint: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'),
      jumpPressed: this.jumpQueued,
      dodgePressed: this.dodgeQueued,
      attackHeld: this.attackHeld,
      attackPressed: this.attackQueued,
      skillPressed: this.skillQueued,
      ultimatePressed: this.ultQueued,
      lockOnPressed: this.lockQueued,
      lookDeltaX: this.lookDX,
      lookDeltaY: this.lookDY,
      zoomDelta: this.zoomDelta,
    };

    this.jumpQueued = false;
    this.dodgeQueued = false;
    this.attackQueued = false;
    this.skillQueued = null;
    this.ultQueued = false;
    this.lockQueued = false;
    this.lookDX = 0;
    this.lookDY = 0;
    this.zoomDelta = 0;

    return state;
  }
}
