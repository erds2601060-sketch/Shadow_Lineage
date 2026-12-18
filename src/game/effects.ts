import * as THREE from 'three';
import { ElementType } from '../data/types';

interface ParticleItem {
  mesh: THREE.Mesh;
  active: boolean;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  gravity: number;
  startScale: number;
}

interface RingEffect {
  mesh: THREE.Mesh;
  active: boolean;
  life: number;
  maxLife: number;
  startScale: number;
  endScale: number;
  isSlash: boolean;
}

export interface ProjectileItem {
  mesh: THREE.Mesh;
  active: boolean;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  damage: number;
  radius: number;
  pierce: boolean;
  color: string;
  element: ElementType;
  hitIds: Set<number>;
  fromEnemy: boolean;
}

export class EffectsManager {
  private scene: THREE.Scene;
  private particles: ParticleItem[] = [];
  private rings: RingEffect[] = [];
  projectiles: ProjectileItem[] = [];
  private maxParticles = 180;

  constructor(scene: THREE.Scene, maxParticles = 180) {
    this.scene = scene;
    this.maxParticles = maxParticles;

    const pGeo = new THREE.OctahedronGeometry(0.16, 0);
    for (let i = 0; i < this.maxParticles; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 1,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(pGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        active: false,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        gravity: 0,
        startScale: 1,
      });
    }

    const ringGeo = new THREE.RingGeometry(0.75, 1.0, 28);
    for (let i = 0; i < 24; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.rings.push({
        mesh,
        active: false,
        life: 0,
        maxLife: 0.5,
        startScale: 0.5,
        endScale: 5,
        isSlash: false,
      });
    }

    const projGeo = new THREE.SphereGeometry(0.38, 10, 10);
    for (let i = 0; i < 32; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xff7a30,
        transparent: true,
        opacity: 0.95,
      });
      const mesh = new THREE.Mesh(projGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.projectiles.push({
        mesh,
        active: false,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        damage: 0,
        radius: 1.5,
        pierce: false,
        color: '#ff7a30',
        element: 'fire',
        hitIds: new Set(),
        fromEnemy: false,
      });
    }
  }

  spawnBurst(
    pos: THREE.Vector3,
    color: string,
    count = 14,
    speed = 6,
    element: ElementType = 'fire',
    scale = 1
  ) {
    let spawned = 0;
    for (const p of this.particles) {
      if (p.active) continue;
      p.active = true;
      p.mesh.visible = true;
      p.mesh.position.copy(pos);
      const mat = p.mesh.material as THREE.MeshBasicMaterial;
      mat.color.set(color);
      mat.opacity = 1;

      const angle = Math.random() * Math.PI * 2;
      const elev = (Math.random() - 0.2) * Math.PI;
      const spd = speed * (0.45 + Math.random() * 0.75);
      p.vx = Math.cos(angle) * Math.cos(elev) * spd;
      p.vy = (element === 'fire' || element === 'wind' ? Math.abs(Math.sin(elev)) + 0.4 : Math.sin(elev)) * spd;
      p.vz = Math.sin(angle) * Math.cos(elev) * spd;
      p.maxLife = 0.28 + Math.random() * 0.32;
      p.life = p.maxLife;
      p.gravity = element === 'earth' || element === 'water' ? -14 : element === 'fire' ? 3 : -2;
      p.startScale = scale * (0.7 + Math.random() * 0.7);
      p.mesh.scale.setScalar(p.startScale);

      spawned++;
      if (spawned >= count) break;
    }
  }

  spawnRing(pos: THREE.Vector3, color: string, endScale = 6, duration = 0.42, tiltX = -Math.PI / 2) {
    for (const r of this.rings) {
      if (r.active) continue;
      r.active = true;
      r.mesh.visible = true;
      r.mesh.position.copy(pos);
      r.mesh.position.y = Math.max(0.12, pos.y);
      r.mesh.rotation.set(tiltX, 0, Math.random() * Math.PI);
      const mat = r.mesh.material as THREE.MeshBasicMaterial;
      mat.color.set(color);
      mat.opacity = 0.9;
      r.life = duration;
      r.maxLife = duration;
      r.startScale = 0.5;
      r.endScale = endScale;
      r.isSlash = tiltX !== -Math.PI / 2;
      r.mesh.scale.setScalar(r.startScale);
      break;
    }
  }

  spawnSlashTrail(pos: THREE.Vector3, yaw: number, color: string, comboStep: number) {
    const slashPos = pos.clone().add(new THREE.Vector3(Math.sin(yaw) * 1.1, 1.1, Math.cos(yaw) * 1.1));
    const tilt = comboStep === 2 ? -Math.PI / 3 : comboStep === 3 ? -Math.PI / 2 : -Math.PI / 2.4;
    this.spawnRing(slashPos, color, 2.6, 0.22, tilt);
    this.spawnBurst(slashPos, color, 7, 4.5, 'physical', 0.7);
  }

  spawnLevelUpBurst(pos: THREE.Vector3) {
    this.spawnRing(pos, '#ffd45a', 7.5, 0.7);
    this.spawnBurst(pos.clone().add(new THREE.Vector3(0, 1.2, 0)), '#ffd45a', 28, 9, 'fire', 1.4);
    this.spawnBurst(pos.clone().add(new THREE.Vector3(0, 1.2, 0)), '#9b6bff', 18, 7, 'shadow', 1.2);
  }

  spawnProjectile(opts: {
    pos: THREE.Vector3;
    dir: THREE.Vector3;
    speed: number;
    damage: number;
    radius: number;
    pierce: boolean;
    color: string;
    element: ElementType;
    fromEnemy?: boolean;
  }) {
    for (const pr of this.projectiles) {
      if (pr.active) continue;
      pr.active = true;
      pr.mesh.visible = true;
      pr.mesh.position.copy(opts.pos);
      pr.mesh.scale.setScalar(Math.max(0.7, opts.radius * 0.45));
      (pr.mesh.material as THREE.MeshBasicMaterial).color.set(opts.color);
      pr.vx = opts.dir.x * opts.speed;
      pr.vy = opts.dir.y * opts.speed;
      pr.vz = opts.dir.z * opts.speed;
      pr.life = 1.6;
      pr.damage = opts.damage;
      pr.radius = opts.radius;
      pr.pierce = opts.pierce;
      pr.color = opts.color;
      pr.element = opts.element;
      pr.hitIds.clear();
      pr.fromEnemy = !!opts.fromEnemy;
      break;
    }
  }

  update(dt: number) {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.vy += p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += dt * 6;
      p.mesh.rotation.y += dt * 5;
      const t = p.life / p.maxLife;
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = t;
      p.mesh.scale.setScalar(p.startScale * t);
    }

    for (const r of this.rings) {
      if (!r.active) continue;
      r.life -= dt;
      if (r.life <= 0) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      const prog = 1 - r.life / r.maxLife;
      const sc = THREE.MathUtils.lerp(r.startScale, r.endScale, prog);
      r.mesh.scale.setScalar(sc);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - prog) * 0.85;
    }
  }

  clearProjectiles() {
    for (const pr of this.projectiles) {
      pr.active = false;
      pr.mesh.visible = false;
    }
  }
}
