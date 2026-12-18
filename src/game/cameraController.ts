import * as THREE from 'three';

export class CameraController {
  camera: THREE.PerspectiveCamera;
  yaw = 0;
  pitch = 0.42;
  distance = 9.5;
  private currentPos = new THREE.Vector3(0, 6, 10);
  private currentLook = new THREE.Vector3(0, 1.5, 0);
  private shakeTrauma = 0;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(58, aspect, 0.2, 260);
  }

  addOrbit(dx: number, dy: number) {
    this.yaw -= dx * 0.0055;
    this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.0045, 0.14, 1.18);
  }

  addZoom(delta: number) {
    this.distance = THREE.MathUtils.clamp(this.distance + delta * 0.01, 5.5, 16);
  }

  addShake(amount: number) {
    this.shakeTrauma = Math.min(1, this.shakeTrauma + amount);
  }

  update(
    dt: number,
    playerPos: THREE.Vector3,
    lockTarget: THREE.Vector3 | null
  ) {
    if (lockTarget) {
      const toTarget = new THREE.Vector3().subVectors(lockTarget, playerPos);
      const targetYaw = Math.atan2(toTarget.x, toTarget.z) + Math.PI;
      // Smoothly slerp yaw toward locked enemy
      let diff = targetYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * Math.min(1, dt * 7);
    }

    const horizDist = Math.cos(this.pitch) * this.distance;
    const vertDist = Math.sin(this.pitch) * this.distance;

    const desiredPos = new THREE.Vector3(
      playerPos.x + Math.sin(this.yaw) * horizDist,
      playerPos.y + 1.4 + vertDist,
      playerPos.z + Math.cos(this.yaw) * horizDist
    );

    const desiredLook = new THREE.Vector3(
      playerPos.x,
      playerPos.y + 1.5,
      playerPos.z
    );
    if (lockTarget) {
      desiredLook.lerp(lockTarget.clone().add(new THREE.Vector3(0, 1.2, 0)), 0.3);
    }

    const smooth = 1 - Math.exp(-12 * dt);
    this.currentPos.lerp(desiredPos, smooth);
    this.currentLook.lerp(desiredLook, smooth);

    this.camera.position.copy(this.currentPos);
    if (this.shakeTrauma > 0.001) {
      const mag = this.shakeTrauma * this.shakeTrauma * 0.45;
      this.camera.position.x += (Math.random() - 0.5) * mag;
      this.camera.position.y += (Math.random() - 0.5) * mag;
      this.camera.position.z += (Math.random() - 0.5) * mag;
      this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 2.6);
    }

    this.camera.lookAt(this.currentLook);
  }
}
