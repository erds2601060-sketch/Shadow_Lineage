import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { MAPS } from '../data/maps';
import { SKILLS } from '../data/skills';
import { GraphicsQuality, SkillDef } from '../data/types';
import { computePlayerStats, useGameStore } from '../store/useGameStore';
import { audio } from './audio';
import { CameraController } from './cameraController';
import { AnimState, createShinobiRig, ShinobiRig } from './characterMesh';
import { EffectsManager } from './effects';
import { EnemyEntity, EnemyManager } from './enemyManager';
import { InputManager } from './inputManager';
import { PhysicsWorld } from './physics';
import { buildArenaWorld, BuiltWorld } from './worldBuilder';

export class GameEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private cameraCtrl: CameraController;
  private physics: PhysicsWorld;
  private effects: EffectsManager;
  private enemyMgr: EnemyManager;
  input: InputManager;

  private playerRig: ShinobiRig;
  private playerYaw = 0;
  private currentWorld: BuiltWorld | null = null;
  private loadedMapIndex = -1;
  private loadedHeroId = '';
  private loadedLineageId: string | null = null;
  private lastQuality: GraphicsQuality = 'medium';

  private hp = 120;
  private chakra = 70;
  private cooldowns: Record<string, number> = {};
  private buffMult = 1;
  private buffTimer = 0;

  private comboStep = 0;
  private comboResetTimer = 0;
  private attackTimer = 0;
  private dodgeTimer = 0;
  private dodgeCooldown = 0;
  private dodgeDir = new THREE.Vector3();
  private jumpsUsed = 0;
  private castTimer = 0;
  private hitFlashTimer = 0;
  private hitStopTimer = 0;
  private isDead = false;
  private respawnTimer = 0;
  private lockedEnemyId: number | null = null;

  private rafId = 0;
  private lastTime = performance.now();
  private elapsed = 0;
  private hudSyncTimer = 0;
  private fpsFrames = 0;
  private fpsAccum = 0;
  private currentFps = 60;
  private paused = false;

  constructor(container: HTMLElement) {
    this.container = container;
    const width = Math.max(320, container.clientWidth);
    const height = Math.max(240, container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.cameraCtrl = new CameraController(width / height);
    this.physics = new PhysicsWorld();
    this.effects = new EffectsManager(this.scene, 180);
    this.enemyMgr = new EnemyManager(this.scene, this.effects);
    this.input = new InputManager(this.renderer.domElement);

    const store = useGameStore.getState();
    const stats = computePlayerStats(store.save);
    this.hp = stats.maxHp;
    this.chakra = stats.maxChakra;

    this.playerRig = createShinobiRig({
      primaryColor: stats.hero.primaryColor,
      scarfColor: stats.hero.scarfColor,
      eyeColor: stats.hero.eyeColor,
      weaponType: stats.hero.weaponType,
      auraColor: stats.lineage?.auraColor ?? null,
    });
    this.scene.add(this.playerRig.root);
    this.loadedHeroId = stats.hero.id;
    this.loadedLineageId = stats.lineage?.id ?? null;

    this.setupPostProcessing(width, height, store.save.settings.quality);
    this.loadMap(store.save.selectedMapIndex, store.save.settings.quality);

    window.addEventListener('resize', this.onResize);
    this.rafId = requestAnimationFrame(this.loop);
  }

  private setupPostProcessing(width: number, height: number, quality: GraphicsQuality) {
    this.lastQuality = quality;
    const dpr = quality === 'low' ? 1 : quality === 'medium' ? Math.min(window.devicePixelRatio, 1.5) : Math.min(window.devicePixelRatio, 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.shadowMap.enabled = quality !== 'low';

    if (quality === 'low') {
      this.composer = null;
      this.bloomPass = null;
      return;
    }

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.cameraCtrl.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      quality === 'high' ? 0.55 : 0.35,
      0.5,
      0.82
    );
    this.composer.addPass(this.bloomPass);
  }

  private onResize = () => {
    const w = Math.max(320, this.container.clientWidth);
    const h = Math.max(240, this.container.clientHeight);
    this.cameraCtrl.camera.aspect = w / h;
    this.cameraCtrl.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setSize(w, h);
    }
  };

  setPaused(p: boolean) {
    this.paused = p;
  }

  loadMap(mapIndex: number, quality: GraphicsQuality) {
    const map = MAPS[mapIndex] || MAPS[0];
    this.loadedMapIndex = map.index;
    if (this.currentWorld) {
      this.scene.remove(this.currentWorld.group);
    }
    this.enemyMgr.clearAll();
    this.effects.clearProjectiles();
    this.lockedEnemyId = null;

    this.currentWorld = buildArenaWorld(this.scene, map, quality);
    this.physics.setArena(map.arenaRadius, this.currentWorld.obstacles);
    const save = useGameStore.getState().save;
    this.enemyMgr.spawnWave(map, save.level);
  }

  private syncStoreChanges() {
    const { save } = useGameStore.getState();
    audio.setMuted(save.settings.muted);

    if (save.settings.quality !== this.lastQuality) {
      const w = Math.max(320, this.container.clientWidth);
      const h = Math.max(240, this.container.clientHeight);
      this.setupPostProcessing(w, h, save.settings.quality);
      this.loadMap(save.selectedMapIndex, save.settings.quality);
      return;
    }

    if (save.selectedMapIndex !== this.loadedMapIndex) {
      this.loadMap(save.selectedMapIndex, save.settings.quality);
    }

    const stats = computePlayerStats(save);
    if (stats.hero.id !== this.loadedHeroId || (stats.lineage?.id ?? null) !== this.loadedLineageId) {
      this.loadedHeroId = stats.hero.id;
      this.loadedLineageId = stats.lineage?.id ?? null;
      this.playerRig.updateAppearance({
        primaryColor: stats.hero.primaryColor,
        scarfColor: stats.hero.scarfColor,
        eyeColor: stats.hero.eyeColor,
        weaponType: stats.hero.weaponType,
        auraColor: stats.lineage?.auraColor ?? null,
      });
    }
  }

  private projectToScreen(worldPos: THREE.Vector3): { x: number; y: number } {
    const v = worldPos.clone().project(this.cameraCtrl.camera);
    return {
      x: (v.x * 0.5 + 0.5),
      y: (-v.y * 0.5 + 0.5),
    };
  }

  private emitDamage(worldPos: THREE.Vector3, amount: number, crit: boolean, color: string, heal = false) {
    const pos = worldPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.6, 2.1, (Math.random() - 0.5) * 0.6));
    const screen = this.projectToScreen(pos);
    if (screen.x < 0 || screen.x > 1 || screen.y < 0 || screen.y > 1) return;
    useGameStore.getState().pushDamageNumber({
      x: screen.x,
      y: screen.y,
      amount: Math.round(amount),
      crit,
      heal,
      color,
    });
  }

  private dealDamageToEnemy(
    enemy: EnemyEntity,
    rawDmg: number,
    color: string,
    knockForce = 5,
    stunSec = 0
  ) {
    const store = useGameStore.getState();
    const stats = computePlayerStats(store.save);
    const crit = Math.random() < stats.critChance;
    const finalDmg = Math.round(rawDmg * this.buffMult * (crit ? 1.75 : 1) * (0.94 + Math.random() * 0.12));
    const playerPos = new THREE.Vector3(
      this.physics.playerBody.position.x,
      0,
      this.physics.playerBody.position.z
    );
    const knockDir = new THREE.Vector3().subVectors(enemy.pos, playerPos).setY(0);
    if (knockDir.lengthSq() > 0.001) knockDir.normalize();
    else knockDir.set(Math.sin(this.playerYaw), 0, Math.cos(this.playerYaw));

    if (stunSec > 0) {
      enemy.stunTimer = Math.max(enemy.stunTimer, stunSec);
    }

    audio.playHit(crit);
    this.emitDamage(enemy.pos, finalDmg, crit, crit ? '#ffd45a' : color);

    const prevLevel = store.save.level;
    this.enemyMgr.damageEnemy(enemy, finalDmg, knockDir, knockForce, (killed) => {
      store.grantCombatRewards(killed.xpReward, killed.coinReward, killed.isBoss);
      const newLevel = useGameStore.getState().save.level;
      if (newLevel > prevLevel) {
        const pPos = new THREE.Vector3(
          this.physics.playerBody.position.x,
          0.1,
          this.physics.playerBody.position.z
        );
        this.effects.spawnLevelUpBurst(pPos);
        audio.playLevelUp();
        this.hp = computePlayerStats(useGameStore.getState().save).maxHp;
      }
    });
  }

  private performBasicAttack() {
    const store = useGameStore.getState();
    const stats = computePlayerStats(store.save);
    this.comboStep = (this.comboStep % 3) + 1;
    this.comboResetTimer = 0.85;
    this.attackTimer = 0.24;

    const pPos = new THREE.Vector3(
      this.physics.playerBody.position.x,
      this.physics.playerBody.position.y - 0.55,
      this.physics.playerBody.position.z
    );
    this.effects.spawnSlashTrail(pPos, this.playerYaw, stats.hero.primaryColor, this.comboStep);
    audio.playSlash(this.comboStep);

    const forward = new THREE.Vector3(Math.sin(this.playerYaw), 0, Math.cos(this.playerYaw));
    const range = this.comboStep === 3 ? 3.8 : 3.1;
    const dmgMult = this.comboStep === 3 ? 1.45 : this.comboStep === 2 ? 1.15 : 1.0;

    let hitAny = false;
    for (const e of this.enemyMgr.enemies) {
      const toE = new THREE.Vector3().subVectors(e.pos, pPos).setY(0);
      const d = toE.length();
      if (d <= range) {
        const dot = d > 0.01 ? toE.normalize().dot(forward) : 1;
        if (dot > -0.15 || d < 1.6) {
          this.dealDamageToEnemy(e, stats.attack * dmgMult, stats.hero.primaryColor, this.comboStep === 3 ? 9 : 4);
          hitAny = true;
        }
      }
    }

    if (hitAny) {
      this.hitStopTimer = this.comboStep === 3 ? 0.045 : 0.02;
      this.cameraCtrl.addShake(this.comboStep === 3 ? 0.22 : 0.09);
    }
  }

  private performSkill(skill: SkillDef, isUltimate = false) {
    const store = useGameStore.getState();
    const stats = computePlayerStats(store.save);
    const cdKey = isUltimate ? 'ultimate' : skill.id;
    if ((this.cooldowns[cdKey] || 0) > 0) return;
    if (this.chakra < skill.chakraCost) {
      store.pushToast('Not enough Chakra!', '#3fa0ff');
      return;
    }

    this.chakra -= skill.chakraCost;
    this.cooldowns[cdKey] = skill.cooldown * stats.cooldownMult;
    this.castTimer = 0.28;
    audio.playSkill(skill.element);

    const pPos = new THREE.Vector3(
      this.physics.playerBody.position.x,
      this.physics.playerBody.position.y - 0.55,
      this.physics.playerBody.position.z
    );
    const forward = new THREE.Vector3(Math.sin(this.playerYaw), 0, Math.cos(this.playerYaw));
    const scaleDmg = stats.attack * (skill.damage / 18);

    if (skill.behavior === 'buff') {
      this.buffMult = skill.buffMult || 1.75;
      this.buffTimer = skill.buffDuration || 6;
      this.effects.spawnRing(pPos, skill.color, 4.5, 0.45);
      this.effects.spawnBurst(pPos.clone().add(new THREE.Vector3(0, 1, 0)), skill.color, 18, 6, skill.element);
      store.pushToast(`${skill.name} Active!`, skill.color);
      return;
    }

    if (skill.behavior === 'heal') {
      const healAmt = Math.round(stats.maxHp * (skill.healPct || 0.3));
      this.hp = Math.min(stats.maxHp, this.hp + healAmt);
      this.effects.spawnRing(pPos, skill.color, 4.5, 0.5);
      this.effects.spawnBurst(pPos.clone().add(new THREE.Vector3(0, 1, 0)), skill.color, 18, 5, skill.element);
      this.emitDamage(pPos, healAmt, false, '#4ade80', true);
      return;
    }

    if (skill.behavior === 'projectile' || skill.behavior === 'beam') {
      const spd = skill.behavior === 'beam' ? 30 : 21;
      this.effects.spawnProjectile({
        pos: pPos.clone().add(new THREE.Vector3(0, 1.25, 0)).addScaledVector(forward, 1.0),
        dir: forward,
        speed: spd,
        damage: scaleDmg,
        radius: skill.radius,
        pierce: !!skill.pierce,
        color: skill.color,
        element: skill.element,
      });
      this.cameraCtrl.addShake(0.14);
      return;
    }

    if (skill.behavior === 'dash') {
      this.dodgeTimer = 0.22;
      this.dodgeDir.copy(forward);
      this.physics.playerBody.velocity.x = forward.x * 26;
      this.physics.playerBody.velocity.z = forward.z * 26;
      this.effects.spawnBurst(pPos.clone().add(new THREE.Vector3(0, 1, 0)), skill.color, 20, 8, skill.element);
      for (const e of this.enemyMgr.enemies) {
        if (e.pos.distanceTo(pPos) <= skill.radius + 3.5) {
          this.dealDamageToEnemy(e, scaleDmg, skill.color, 8, skill.stunSec || 0);
        }
      }
      this.cameraCtrl.addShake(0.24);
      return;
    }

    // AoE or Meteor
    this.effects.spawnRing(pPos, skill.color, skill.radius, 0.48);
    this.effects.spawnBurst(
      pPos.clone().add(new THREE.Vector3(0, 1.2, 0)),
      skill.color,
      skill.behavior === 'meteor' ? 34 : 24,
      9,
      skill.element,
      1.3
    );
    this.cameraCtrl.addShake(skill.behavior === 'meteor' ? 0.42 : 0.28);

    for (const e of this.enemyMgr.enemies) {
      if (e.pos.distanceTo(pPos) <= skill.radius) {
        this.dealDamageToEnemy(e, scaleDmg, skill.color, 8, skill.stunSec || 0);
      }
    }
  }

  private loop = (now: number) => {
    this.rafId = requestAnimationFrame(this.loop);
    const rawDt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;

    if (this.paused) return;

    this.fpsFrames++;
    this.fpsAccum += rawDt;
    if (this.fpsAccum >= 0.5) {
      this.currentFps = Math.round(this.fpsFrames / this.fpsAccum);
      this.fpsFrames = 0;
      this.fpsAccum = 0;
    }

    this.syncStoreChanges();

    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= rawDt;
      this.renderFrame();
      return;
    }

    const dt = rawDt;
    this.elapsed += dt;
    const store = useGameStore.getState();
    const stats = computePlayerStats(store.save);
    const map = MAPS[store.save.selectedMapIndex] || MAPS[0];

    // Cooldowns & Regen
    for (const k of Object.keys(this.cooldowns)) {
      if (this.cooldowns[k] > 0) this.cooldowns[k] = Math.max(0, this.cooldowns[k] - dt);
    }
    if (this.buffTimer > 0) {
      this.buffTimer -= dt;
      if (this.buffTimer <= 0) this.buffMult = 1;
    }

    this.hp = Math.min(stats.maxHp, this.hp + stats.hpRegen * dt);
    this.chakra = Math.min(stats.maxChakra, this.chakra + stats.chakraRegen * dt);

    const inp = this.input.consume();
    if (inp.lookDeltaX !== 0 || inp.lookDeltaY !== 0) {
      this.cameraCtrl.addOrbit(inp.lookDeltaX, inp.lookDeltaY);
    }
    if (inp.zoomDelta !== 0) {
      this.cameraCtrl.addZoom(inp.zoomDelta);
    }

    const playerPos = new THREE.Vector3(
      this.physics.playerBody.position.x,
      this.physics.playerBody.position.y - 0.55,
      this.physics.playerBody.position.z
    );

    // Lock-on toggle
    if (inp.lockOnPressed) {
      if (this.lockedEnemyId !== null) {
        this.lockedEnemyId = null;
      } else if (this.enemyMgr.enemies.length > 0) {
        let best = this.enemyMgr.enemies[0];
        let bestD = best.pos.distanceTo(playerPos);
        for (const e of this.enemyMgr.enemies) {
          const d = e.pos.distanceTo(playerPos);
          if (d < bestD) {
            best = e;
            bestD = d;
          }
        }
        this.lockedEnemyId = best.id;
      }
    }

    const lockedEnemy = this.enemyMgr.enemies.find((e) => e.id === this.lockedEnemyId) || null;
    if (!lockedEnemy) this.lockedEnemyId = null;

    // Handle Death & Respawn
    if (this.isDead) {
      this.respawnTimer -= dt;
      if (this.respawnTimer <= 0) {
        this.isDead = false;
        this.hp = stats.maxHp;
        this.chakra = stats.maxChakra;
        this.physics.playerBody.position.set(0, 1.5, 0);
        this.physics.playerBody.velocity.set(0, 0, 0);
      }
    } else {
      // Movement relative to camera yaw
      const camYaw = this.cameraCtrl.yaw;
      const camForward = new THREE.Vector3(-Math.sin(camYaw), 0, -Math.cos(camYaw));
      const camRight = new THREE.Vector3(Math.cos(camYaw), 0, -Math.sin(camYaw));
      const moveVec = new THREE.Vector3()
        .addScaledVector(camRight, inp.moveX)
        .addScaledVector(camForward, -inp.moveZ);

      const isMoving = moveVec.lengthSq() > 0.01;
      if (isMoving) moveVec.normalize();

      if (this.dodgeCooldown > 0) this.dodgeCooldown -= dt;
      if (this.dodgeTimer > 0) {
        this.dodgeTimer -= dt;
        this.physics.playerBody.velocity.x = this.dodgeDir.x * 22;
        this.physics.playerBody.velocity.z = this.dodgeDir.z * 22;
      } else {
        const spd = stats.moveSpeed * (inp.sprint ? 1.42 : 1.0);
        this.physics.playerBody.velocity.x = moveVec.x * spd;
        this.physics.playerBody.velocity.z = moveVec.z * spd;
        if (isMoving) {
          const targetYaw = Math.atan2(moveVec.x, moveVec.z);
          let diff = targetYaw - this.playerYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.playerYaw += diff * Math.min(1, dt * 14);
        } else if (lockedEnemy) {
          const toL = new THREE.Vector3().subVectors(lockedEnemy.pos, playerPos);
          this.playerYaw = Math.atan2(toL.x, toL.z);
        }
      }

      // Jump & Double-Jump
      const grounded = this.physics.isGrounded();
      if (grounded) this.jumpsUsed = 0;
      if (inp.jumpPressed && this.jumpsUsed < 2) {
        this.physics.playerBody.velocity.y = this.jumpsUsed === 0 ? 11.5 : 10.5;
        this.jumpsUsed += 1;
        audio.playJump(this.jumpsUsed === 2);
        this.effects.spawnBurst(playerPos, stats.hero.primaryColor, 8, 4, 'wind', 0.7);
      }

      // Dodge-roll
      if (inp.dodgePressed && this.dodgeCooldown <= 0) {
        this.dodgeTimer = 0.28;
        this.dodgeCooldown = 0.7;
        this.dodgeDir.copy(
          isMoving
            ? moveVec
            : new THREE.Vector3(Math.sin(this.playerYaw), 0, Math.cos(this.playerYaw))
        );
        this.playerYaw = Math.atan2(this.dodgeDir.x, this.dodgeDir.z);
        audio.playDodge();
        this.effects.spawnBurst(playerPos.clone().add(new THREE.Vector3(0, 0.8, 0)), '#9b6bff', 10, 5, 'shadow', 0.8);
      }

      // Basic Attack & Combo
      if (this.comboResetTimer > 0) {
        this.comboResetTimer -= dt;
        if (this.comboResetTimer <= 0) this.comboStep = 0;
      }
      if (this.attackTimer > 0) this.attackTimer -= dt;
      if ((inp.attackPressed || inp.attackHeld) && this.attackTimer <= 0 && this.dodgeTimer <= 0) {
        this.performBasicAttack();
      }

      // Skills 1-4
      if (inp.skillPressed !== null) {
        const skId = store.save.equippedSkills[inp.skillPressed];
        const sk = SKILLS.find((s) => s.id === skId);
        if (sk) this.performSkill(sk, false);
      }

      // Ultimate R
      if (inp.ultimatePressed) {
        const ult = stats.hero.ultimate;
        this.performSkill(
          {
            id: 'ultimate',
            name: ult.name,
            behavior: 'aoe',
            element: ult.element,
            damage: ult.damage,
            chakraCost: ult.chakraCost,
            cooldown: ult.cooldown,
            unlockLevel: 1,
            rarity: 'Legendary',
            color: ult.color,
            description: ult.description,
            radius: ult.radius,
          },
          true
        );
      }
    }

    this.physics.step(dt);
    playerPos.set(
      this.physics.playerBody.position.x,
      this.physics.playerBody.position.y - 0.55,
      this.physics.playerBody.position.z
    );

    if (this.castTimer > 0) this.castTimer -= dt;
    if (this.hitFlashTimer > 0) this.hitFlashTimer -= dt;

    // Animate Player Rig
    this.playerRig.root.position.copy(playerPos);
    this.playerRig.root.rotation.y = this.playerYaw;
    let pAnim: AnimState = 'idle';
    let pProg = 0;
    const horizSpeed = Math.hypot(this.physics.playerBody.velocity.x, this.physics.playerBody.velocity.z);
    if (this.hitFlashTimer > 0) {
      pAnim = 'hit';
      pProg = 1 - this.hitFlashTimer / 0.18;
    } else if (this.dodgeTimer > 0) {
      pAnim = 'dodge';
      pProg = 1 - this.dodgeTimer / 0.28;
    } else if (this.attackTimer > 0) {
      pAnim = this.comboStep === 3 ? 'attack3' : this.comboStep === 2 ? 'attack2' : 'attack1';
      pProg = 1 - this.attackTimer / 0.24;
    } else if (this.castTimer > 0) {
      pAnim = 'cast';
    } else if (!this.physics.isGrounded()) {
      pAnim = 'jump';
    } else if (horizSpeed > 1.2) {
      pAnim = 'run';
    }
    this.playerRig.animate(pAnim, this.elapsed, pProg, inp.sprint ? 1.35 : 1);

    // Update Projectiles
    for (const pr of this.effects.projectiles) {
      if (!pr.active) continue;
      pr.life -= dt;
      if (pr.life <= 0) {
        pr.active = false;
        pr.mesh.visible = false;
        continue;
      }
      pr.mesh.position.x += pr.vx * dt;
      pr.mesh.position.y += pr.vy * dt;
      pr.mesh.position.z += pr.vz * dt;

      if (pr.fromEnemy) {
        if (this.dodgeTimer <= 0 && !this.isDead && pr.mesh.position.distanceTo(playerPos.clone().add(new THREE.Vector3(0, 1, 0))) <= pr.radius + 0.6) {
          this.onPlayerHit(pr.damage);
          pr.active = false;
          pr.mesh.visible = false;
        }
      } else {
        for (const e of this.enemyMgr.enemies) {
          if (pr.hitIds.has(e.id)) continue;
          const eCenter = e.pos.clone().add(new THREE.Vector3(0, 1.1, 0));
          if (pr.mesh.position.distanceTo(eCenter) <= pr.radius + 0.9) {
            pr.hitIds.add(e.id);
            this.effects.spawnBurst(eCenter, pr.color, 10, 6, pr.element);
            this.dealDamageToEnemy(e, pr.damage, pr.color, 5);
            if (!pr.pierce) {
              pr.active = false;
              pr.mesh.visible = false;
              break;
            }
          }
        }
      }
    }

    // Update Enemies
    this.enemyMgr.update(
      dt,
      this.elapsed,
      map,
      store.save.level,
      playerPos,
      this.cameraCtrl.camera.position,
      this.dodgeTimer > 0 || this.isDead,
      (dmg) => this.onPlayerHit(dmg)
    );

    this.effects.update(dt);
    this.cameraCtrl.update(dt, playerPos, lockedEnemy ? lockedEnemy.pos : null);
    this.renderFrame();

    // Throttled HUD sync
    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.08) {
      this.hudSyncTimer = 0;
      const boss = this.enemyMgr.enemies.find((e) => e.isBoss);
      store.setHud({
        hp: Math.round(this.hp),
        maxHp: Math.round(stats.maxHp),
        chakra: Math.round(this.chakra),
        maxChakra: Math.round(stats.maxChakra),
        cooldowns: { ...this.cooldowns },
        lockedEnemyName: lockedEnemy ? lockedEnemy.name : null,
        boss: boss
          ? {
              name: boss.name,
              hp: Math.round(boss.hp),
              maxHp: boss.maxHp,
              phase: boss.phase,
              telegraph: boss.telegraphLabel,
            }
          : null,
        wave: this.enemyMgr.wave,
        enemiesAlive: this.enemyMgr.enemies.length,
        comboStep: this.comboStep,
        isDead: this.isDead,
        respawnTimer: Math.max(0, Math.ceil(this.respawnTimer)),
        fps: this.currentFps,
      });
    }
  };

  private onPlayerHit(dmg: number) {
    if (this.isDead || this.dodgeTimer > 0) return;
    this.hp = Math.max(0, this.hp - dmg);
    this.hitFlashTimer = 0.18;
    this.cameraCtrl.addShake(0.28);
    audio.playHit(false);

    const pPos = new THREE.Vector3(
      this.physics.playerBody.position.x,
      this.physics.playerBody.position.y - 0.55,
      this.physics.playerBody.position.z
    );
    this.emitDamage(pPos, dmg, false, '#ff4d6d');

    if (this.hp <= 0) {
      this.isDead = true;
      this.respawnTimer = 3.0;
    }
  }

  private renderFrame() {
    if (this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.cameraCtrl.camera);
    }
  }

  dispose() {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResize);
    this.input.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
