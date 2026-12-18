import * as THREE from 'three';
import { MapDef } from '../data/types';
import { audio } from './audio';
import { AnimState, createShinobiRig, ShinobiRig } from './characterMesh';
import { EffectsManager } from './effects';

export type EnemyAIState = 'chase' | 'circle' | 'telegraph' | 'attack' | 'retreat';

export interface EnemyEntity {
  id: number;
  name: string;
  isBoss: boolean;
  isElite: boolean;
  rig: ShinobiRig;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  yaw: number;
  hp: number;
  maxHp: number;
  damage: number;
  speed: number;
  xpReward: number;
  coinReward: number;
  aiState: EnemyAIState;
  stateTimer: number;
  stunTimer: number;
  hitFlash: number;
  phase: number;
  telegraphLabel: string | null;
  telegraphRing: THREE.Mesh | null;
  telegraphRadius: number;
  hpBarBg: THREE.Mesh;
  hpBarFill: THREE.Mesh;
  circleDir: number;
  dead: boolean;
}

export class EnemyManager {
  private scene: THREE.Scene;
  private effects: EffectsManager;
  enemies: EnemyEntity[] = [];
  private nextId = 1;
  wave = 1;
  private waveCooldown = 0;

  constructor(scene: THREE.Scene, effects: EffectsManager) {
    this.scene = scene;
    this.effects = effects;
  }

  clearAll() {
    for (const e of this.enemies) {
      this.scene.remove(e.rig.root);
      if (e.telegraphRing) this.scene.remove(e.telegraphRing);
    }
    this.enemies = [];
    this.wave = 1;
    this.waveCooldown = 0;
  }

  spawnWave(map: MapDef, playerLevel: number) {
    const isBossWave = this.wave % 3 === 0;
    const count = isBossWave ? 3 : Math.min(8, 3 + this.wave);

    for (let i = 0; i < count; i++) {
      const isBoss = isBossWave && i === 0;
      const isElite = !isBoss && (this.wave >= 2 && i === 1);
      this.spawnOne(map, playerLevel, isBoss, isElite, i, count);
    }
    if (isBossWave) {
      audio.playBossWarning();
    }
  }

  private spawnOne(
    map: MapDef,
    playerLevel: number,
    isBoss: boolean,
    isElite: boolean,
    idx: number,
    total: number
  ) {
    const angle = (idx / Math.max(1, total)) * Math.PI * 2 + Math.random() * 0.5;
    const dist = 14 + Math.random() * Math.max(4, map.arenaRadius - 20);
    const scale = isBoss ? map.bossScale : isElite ? 1.25 : 1.0;

    const rig = createShinobiRig({
      primaryColor: isBoss ? map.bossColor : isElite ? map.accentColor : map.enemyColor,
      scarfColor: isBoss ? '#11111a' : '#2a2238',
      eyeColor: isBoss ? '#ff3b5c' : isElite ? '#ffd45a' : '#ff5a5a',
      weaponType: isBoss ? 'scythe' : isElite ? 'katana' : 'twin_daggers',
      scale,
      isBoss,
      auraColor: isBoss ? map.bossColor : isElite ? map.accentColor : null,
    });

    const pos = new THREE.Vector3(Math.cos(angle) * dist, 0, Math.sin(angle) * dist);
    rig.root.position.copy(pos);

    // Floating mini HP bar above enemy
    const barW = isBoss ? 2.4 : 1.2;
    const hpBarBg = new THREE.Mesh(
      new THREE.PlaneGeometry(barW, 0.14),
      new THREE.MeshBasicMaterial({ color: 0x11111a, side: THREE.DoubleSide })
    );
    hpBarBg.position.set(0, 2.55 * scale, 0);
    const hpBarFill = new THREE.Mesh(
      new THREE.PlaneGeometry(barW - 0.04, 0.1),
      new THREE.MeshBasicMaterial({ color: isBoss ? 0xff3b5c : 0xff5a5a, side: THREE.DoubleSide })
    );
    hpBarFill.position.z = 0.01;
    hpBarBg.add(hpBarFill);
    rig.root.add(hpBarBg);

    this.scene.add(rig.root);

    const levelScale = 1 + (map.unlockLevel - 1) * 0.16 + (playerLevel - 1) * 0.06 + (this.wave - 1) * 0.14;
    const baseHp = isBoss ? 520 : isElite ? 165 : 78;
    const maxHp = Math.round(baseHp * levelScale);
    const damage = Math.round((isBoss ? 22 : isElite ? 13 : 8) * (1 + map.unlockLevel * 0.06 + this.wave * 0.05));

    let telegraphRing: THREE.Mesh | null = null;
    if (isBoss || isElite) {
      const tGeo = new THREE.RingGeometry(0.4, 1.0, 32);
      const tMat = new THREE.MeshBasicMaterial({
        color: 0xff3355,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.45,
      });
      telegraphRing = new THREE.Mesh(tGeo, tMat);
      telegraphRing.rotation.x = -Math.PI / 2;
      telegraphRing.position.y = 0.08;
      telegraphRing.visible = false;
      this.scene.add(telegraphRing);
    }

    this.enemies.push({
      id: this.nextId++,
      name: isBoss ? map.bossName : isElite ? map.eliteName : map.enemyName,
      isBoss,
      isElite,
      rig,
      pos,
      vel: new THREE.Vector3(),
      yaw: 0,
      hp: maxHp,
      maxHp,
      damage,
      speed: isBoss ? 5.6 : isElite ? 6.2 : 5.4,
      xpReward: Math.round((isBoss ? 140 : isElite ? 45 : 22) * (1 + map.unlockLevel * 0.06)),
      coinReward: Math.round((isBoss ? 95 : isElite ? 28 : 14) * (1 + map.unlockLevel * 0.05)),
      aiState: 'chase',
      stateTimer: 0.5,
      stunTimer: 0,
      hitFlash: 0,
      phase: 1,
      telegraphLabel: null,
      telegraphRing,
      telegraphRadius: isBoss ? 5.5 : 3.2,
      hpBarBg,
      hpBarFill,
      circleDir: Math.random() < 0.5 ? 1 : -1,
      dead: false,
    });
  }

  damageEnemy(
    enemy: EnemyEntity,
    amount: number,
    knockDir: THREE.Vector3,
    knockForce: number,
    onKill: (e: EnemyEntity) => void
  ) {
    if (enemy.dead) return;
    enemy.hp = Math.max(0, enemy.hp - amount);
    enemy.hitFlash = 0.16;
    enemy.vel.addScaledVector(knockDir, enemy.isBoss ? knockForce * 0.35 : knockForce);

    // Boss phase transitions (3 phases)
    if (enemy.isBoss) {
      const ratio = enemy.hp / enemy.maxHp;
      if (enemy.phase === 1 && ratio <= 0.66) {
        enemy.phase = 2;
        enemy.speed *= 1.18;
        this.effects.spawnRing(enemy.pos, '#ff4d6d', 8, 0.55);
      } else if (enemy.phase === 2 && ratio <= 0.33) {
        enemy.phase = 3;
        enemy.speed *= 1.15;
        this.effects.spawnRing(enemy.pos, '#ffd45a', 10, 0.65);
      }
    }

    if (enemy.hp <= 0) {
      enemy.dead = true;
      this.effects.spawnBurst(
        enemy.pos.clone().add(new THREE.Vector3(0, 1.2, 0)),
        enemy.isBoss ? '#ffd45a' : '#ff4d6d',
        enemy.isBoss ? 36 : 16,
        7,
        'shadow',
        enemy.isBoss ? 1.5 : 1
      );
      this.scene.remove(enemy.rig.root);
      if (enemy.telegraphRing) this.scene.remove(enemy.telegraphRing);
      onKill(enemy);
    }
  }

  update(
    dt: number,
    time: number,
    map: MapDef,
    playerLevel: number,
    playerPos: THREE.Vector3,
    cameraPos: THREE.Vector3,
    playerDodging: boolean,
    onHitPlayer: (dmg: number) => void
  ) {
    this.enemies = this.enemies.filter((e) => !e.dead);

    if (this.enemies.length === 0) {
      if (this.waveCooldown <= 0) {
        this.waveCooldown = 1.6;
      } else {
        this.waveCooldown -= dt;
        if (this.waveCooldown <= 0) {
          this.wave += 1;
          this.spawnWave(map, playerLevel);
        }
      }
      return;
    }

    for (const e of this.enemies) {
      // Billboard HP bar to camera
      e.hpBarBg.lookAt(cameraPos);
      const hpRatio = Math.max(0.001, e.hp / e.maxHp);
      e.hpBarFill.scale.x = hpRatio;
      e.hpBarFill.position.x = -(1 - hpRatio) * (e.isBoss ? 1.18 : 0.58);

      // Apply knockback velocity decay
      e.pos.addScaledVector(e.vel, dt);
      e.vel.multiplyScalar(Math.exp(-8 * dt));

      // Keep inside arena
      const distFromCenter = Math.hypot(e.pos.x, e.pos.z);
      if (distFromCenter > map.arenaRadius - 1.5) {
        const s = (map.arenaRadius - 1.5) / distFromCenter;
        e.pos.x *= s;
        e.pos.z *= s;
      }

      if (e.hitFlash > 0) e.hitFlash -= dt;

      if (e.stunTimer > 0) {
        e.stunTimer -= dt;
        if (e.telegraphRing) e.telegraphRing.visible = false;
        e.telegraphLabel = null;
        e.rig.root.position.copy(e.pos);
        e.rig.animate('hit', time, 0.5);
        continue;
      }

      const toPlayer = new THREE.Vector3().subVectors(playerPos, e.pos);
      toPlayer.y = 0;
      const dist = toPlayer.length();
      const dir = dist > 0.01 ? toPlayer.clone().divideScalar(dist) : new THREE.Vector3(0, 0, 1);

      e.yaw = Math.atan2(dir.x, dir.z);
      e.rig.root.rotation.y = e.yaw;

      let anim: AnimState = 'idle';
      let animProg = 0;
      e.stateTimer -= dt;

      if (e.aiState === 'chase') {
        anim = 'run';
        const stopDist = e.isBoss ? 3.2 : 2.1;
        if (dist > stopDist) {
          e.pos.addScaledVector(dir, e.speed * dt);
        } else {
          e.aiState = Math.random() < 0.35 && !e.isBoss ? 'circle' : 'telegraph';
          e.stateTimer = e.aiState === 'circle' ? 0.9 : e.isBoss ? (e.phase >= 2 ? 0.75 : 1.0) : 0.45;
          if (e.aiState === 'telegraph') {
            e.telegraphLabel = e.isBoss ? (e.phase === 3 ? 'SHADOW CATACLYSM' : 'HEAVY CLEAVE') : null;
          }
        }
      } else if (e.aiState === 'circle') {
        anim = 'run';
        const tangent = new THREE.Vector3(-dir.z * e.circleDir, 0, dir.x * e.circleDir);
        e.pos.addScaledVector(tangent, e.speed * 0.75 * dt);
        if (e.stateTimer <= 0) {
          e.aiState = 'telegraph';
          e.stateTimer = 0.42;
        }
      } else if (e.aiState === 'telegraph') {
        anim = 'cast';
        if (e.telegraphRing) {
          e.telegraphRing.visible = true;
          e.telegraphRing.position.set(e.pos.x, 0.08, e.pos.z);
          e.telegraphRing.scale.setScalar(e.telegraphRadius);
        }
        if (e.stateTimer <= 0) {
          e.aiState = 'attack';
          e.stateTimer = 0.32;
          if (e.telegraphRing) e.telegraphRing.visible = false;
          e.telegraphLabel = null;

          // Execute attack
          const hitRange = e.isBoss || e.isElite ? e.telegraphRadius : 2.5;
          if (dist <= hitRange && !playerDodging) {
            onHitPlayer(e.damage);
          }
          if (e.isBoss) {
            this.effects.spawnRing(e.pos, map.bossColor, e.telegraphRadius, 0.35);
            if (e.phase >= 2) {
              // Boss fires a spread of projectiles in phase 2/3
              const shots = e.phase === 3 ? 3 : 1;
              for (let s = 0; s < shots; s++) {
                const spread = (s - (shots - 1) / 2) * 0.32;
                const pDir = new THREE.Vector3(
                  dir.x * Math.cos(spread) - dir.z * Math.sin(spread),
                  0,
                  dir.x * Math.sin(spread) + dir.z * Math.cos(spread)
                );
                this.effects.spawnProjectile({
                  pos: e.pos.clone().add(new THREE.Vector3(0, 1.4, 0)),
                  dir: pDir,
                  speed: 15,
                  damage: Math.round(e.damage * 0.8),
                  radius: 1.3,
                  pierce: false,
                  color: map.bossColor,
                  element: 'shadow',
                  fromEnemy: true,
                });
              }
            }
          }
        }
      } else if (e.aiState === 'attack') {
        anim = 'attack1';
        animProg = 1 - Math.max(0, e.stateTimer / 0.32);
        if (e.stateTimer <= 0) {
          e.aiState = !e.isBoss && Math.random() < 0.4 ? 'retreat' : 'chase';
          e.stateTimer = e.aiState === 'retreat' ? 0.65 : 0.4;
        }
      } else if (e.aiState === 'retreat') {
        anim = 'run';
        e.pos.addScaledVector(dir, -e.speed * 0.7 * dt);
        if (e.stateTimer <= 0) {
          e.aiState = 'chase';
          e.stateTimer = 0.5;
        }
      }

      e.rig.root.position.copy(e.pos);
      e.rig.animate(e.hitFlash > 0 ? 'hit' : anim, time, animProg);
    }
  }
}
