import * as CANNON from 'cannon-es';

export interface ObstacleCollider {
  x: number;
  z: number;
  radius: number;
}

export class PhysicsWorld {
  world: CANNON.World;
  playerBody: CANNON.Body;
  obstacles: ObstacleCollider[] = [];
  arenaRadius = 34;

  constructor() {
    this.world = new CANNON.World({
      gravity: new CANNON.Vec3(0, -28, 0),
    });
    this.world.broadphase = new CANNON.SAPBroadphase(this.world);

    const groundBody = new CANNON.Body({
      type: CANNON.Body.STATIC,
      shape: new CANNON.Plane(),
    });
    groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    this.world.addBody(groundBody);

    this.playerBody = new CANNON.Body({
      mass: 70,
      shape: new CANNON.Sphere(0.55),
      position: new CANNON.Vec3(0, 1.2, 0),
      linearDamping: 0.05,
      fixedRotation: true,
    });
    this.world.addBody(this.playerBody);
  }

  setArena(radius: number, obstacles: ObstacleCollider[]) {
    this.arenaRadius = radius;
    this.obstacles = obstacles;
    this.playerBody.position.set(0, 1.2, 0);
    this.playerBody.velocity.set(0, 0, 0);
  }

  step(dt: number) {
    this.world.step(1 / 60, dt, 3);

    // Keep player inside arena boundary
    const px = this.playerBody.position.x;
    const pz = this.playerBody.position.z;
    const dist = Math.hypot(px, pz);
    const maxR = this.arenaRadius - 1.2;
    if (dist > maxR && dist > 0.001) {
      const s = maxR / dist;
      this.playerBody.position.x = px * s;
      this.playerBody.position.z = pz * s;
    }

    // Resolve horizontal obstacle collisions smoothly
    const playerR = 0.65;
    for (const obs of this.obstacles) {
      const dx = this.playerBody.position.x - obs.x;
      const dz = this.playerBody.position.z - obs.z;
      const d = Math.hypot(dx, dz);
      const minD = playerR + obs.radius;
      if (d < minD && d > 0.0001) {
        const push = (minD - d) / d;
        this.playerBody.position.x += dx * push;
        this.playerBody.position.z += dz * push;
      }
    }

    if (this.playerBody.position.y < 0.55) {
      this.playerBody.position.y = 0.55;
      if (this.playerBody.velocity.y < 0) this.playerBody.velocity.y = 0;
    }
  }

  isGrounded(): boolean {
    return this.playerBody.position.y <= 0.68 && Math.abs(this.playerBody.velocity.y) < 1.5;
  }
}
