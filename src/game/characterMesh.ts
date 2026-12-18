import * as THREE from 'three';
import { HeroDef } from '../data/types';

export type AnimState = 'idle' | 'run' | 'jump' | 'dodge' | 'attack1' | 'attack2' | 'attack3' | 'cast' | 'hit';

let sharedGradientMap: THREE.DataTexture | null = null;
function getToonGradient(): THREE.DataTexture {
  if (sharedGradientMap) return sharedGradientMap;
  const colors = new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 255, 255, 255, 255]);
  const tex = new THREE.DataTexture(colors, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  sharedGradientMap = tex;
  return tex;
}

const outlineMat = new THREE.MeshBasicMaterial({ color: 0x09090f, side: THREE.BackSide });

function makeToonMesh(
  geo: THREE.BufferGeometry,
  color: string | number,
  options?: { emissive?: string | number; emissiveIntensity?: number; outline?: boolean }
): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshToonMaterial({
    color,
    gradientMap: getToonGradient(),
    emissive: options?.emissive ?? 0x000000,
    emissiveIntensity: options?.emissiveIntensity ?? 0,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  if (options?.outline !== false) {
    const out = new THREE.Mesh(geo, outlineMat);
    out.scale.setScalar(1.07);
    group.add(out);
  }
  return group;
}

export interface ShinobiRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  scarfSegments: THREE.Group[];
  headbandTails: THREE.Group[];
  auraRing: THREE.Mesh;
  weaponGroup: THREE.Group;
  updateAppearance: (opts: {
    primaryColor: string;
    scarfColor: string;
    eyeColor: string;
    weaponType: HeroDef['weaponType'];
    auraColor?: string | null;
  }) => void;
  animate: (state: AnimState, time: number, animProgress: number, speedFactor?: number) => void;
}

export function createShinobiRig(opts: {
  primaryColor: string;
  scarfColor: string;
  eyeColor: string;
  weaponType: HeroDef['weaponType'];
  scale?: number;
  isBoss?: boolean;
  auraColor?: string | null;
}): ShinobiRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Torso
  const torso = makeToonMesh(new THREE.BoxGeometry(0.68, 0.78, 0.38), opts.primaryColor);
  torso.position.y = 1.08;
  bodyGroup.add(torso);

  // Sash / Belt
  const belt = makeToonMesh(new THREE.BoxGeometry(0.72, 0.14, 0.42), '#171724');
  belt.position.y = 0.76;
  bodyGroup.add(belt);

  // Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.68, 0);
  bodyGroup.add(headGroup);

  const head = makeToonMesh(new THREE.BoxGeometry(0.52, 0.5, 0.48), '#f5d0b5');
  headGroup.add(head);

  // Spiky anime hair
  const hairTop = makeToonMesh(new THREE.ConeGeometry(0.36, 0.35, 6), '#181826');
  hairTop.position.set(0, 0.34, -0.02);
  headGroup.add(hairTop);

  const hairBack = makeToonMesh(new THREE.BoxGeometry(0.54, 0.36, 0.24), '#181826');
  hairBack.position.set(0, 0.08, -0.18);
  headGroup.add(hairBack);

  // Headband
  const headband = makeToonMesh(new THREE.BoxGeometry(0.56, 0.12, 0.52), '#151522');
  headband.position.y = 0.14;
  headGroup.add(headband);

  const plate = makeToonMesh(new THREE.BoxGeometry(0.28, 0.09, 0.04), '#c8d0e0', { outline: false });
  plate.position.set(0, 0.14, 0.26);
  headGroup.add(plate);

  // Glowing Anime Eyes
  const eyeGeo = new THREE.BoxGeometry(0.11, 0.06, 0.03);
  const leftEye = makeToonMesh(eyeGeo, opts.eyeColor, {
    emissive: opts.eyeColor,
    emissiveIntensity: 1.6,
    outline: false,
  });
  leftEye.position.set(-0.12, 0.01, 0.24);
  const rightEye = makeToonMesh(eyeGeo, opts.eyeColor, {
    emissive: opts.eyeColor,
    emissiveIntensity: 1.6,
    outline: false,
  });
  rightEye.position.set(0.12, 0.01, 0.24);
  headGroup.add(leftEye, rightEye);

  // Optional Boss Horns
  if (opts.isBoss) {
    const hornGeo = new THREE.ConeGeometry(0.08, 0.38, 5);
    const lHorn = makeToonMesh(hornGeo, opts.eyeColor, { emissive: opts.eyeColor, emissiveIntensity: 0.7 });
    lHorn.position.set(-0.22, 0.36, 0.12);
    lHorn.rotation.z = 0.35;
    const rHorn = makeToonMesh(hornGeo, opts.eyeColor, { emissive: opts.eyeColor, emissiveIntensity: 0.7 });
    rHorn.position.set(0.22, 0.36, 0.12);
    rHorn.rotation.z = -0.35;
    headGroup.add(lHorn, rHorn);
  }

  // Headband trailing ribbons (2)
  const headbandTails: THREE.Group[] = [];
  for (let i = 0; i < 2; i++) {
    const tail = makeToonMesh(new THREE.BoxGeometry(0.07, 0.04, 0.38), '#1c1c2e', { outline: false });
    tail.position.set(i === 0 ? -0.1 : 0.1, 0.12, -0.36);
    headGroup.add(tail);
    headbandTails.push(tail);
  }

  // Flowing Scarf (3 linked cloth segments behind torso)
  const scarfCollar = makeToonMesh(new THREE.BoxGeometry(0.6, 0.15, 0.44), opts.scarfColor);
  scarfCollar.position.set(0, 1.44, 0);
  bodyGroup.add(scarfCollar);

  const scarfSegments: THREE.Group[] = [];
  let parentScarf: THREE.Object3D = bodyGroup;
  for (let i = 0; i < 3; i++) {
    const seg = makeToonMesh(new THREE.BoxGeometry(0.28 - i * 0.04, 0.07, 0.36), opts.scarfColor, {
      outline: i === 0,
    });
    if (i === 0) {
      seg.position.set(0, 1.4, -0.32);
    } else {
      seg.position.set(0, -0.02, -0.32);
    }
    parentScarf.add(seg);
    scarfSegments.push(seg);
    parentScarf = seg;
  }

  // Arms
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.46, 1.38, 0);
  bodyGroup.add(leftArm);
  const lArmMesh = makeToonMesh(new THREE.BoxGeometry(0.22, 0.62, 0.22), '#1b1b2b');
  lArmMesh.position.y = -0.24;
  leftArm.add(lArmMesh);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.46, 1.38, 0);
  bodyGroup.add(rightArm);
  const rArmMesh = makeToonMesh(new THREE.BoxGeometry(0.22, 0.62, 0.22), '#1b1b2b');
  rArmMesh.position.y = -0.24;
  rightArm.add(rArmMesh);

  // Weapon Group attached to rightArm
  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0, -0.5, 0.12);
  rightArm.add(weaponGroup);

  const buildWeapon = (wType: HeroDef['weaponType'], accent: string) => {
    while (weaponGroup.children.length > 0) {
      weaponGroup.remove(weaponGroup.children[0]);
    }
    if (wType === 'katana') {
      const hilt = makeToonMesh(new THREE.BoxGeometry(0.06, 0.22, 0.06), '#222230', { outline: false });
      const blade = makeToonMesh(new THREE.BoxGeometry(0.05, 0.95, 0.09), '#e2e8f0', {
        emissive: accent,
        emissiveIntensity: 0.25,
      });
      blade.position.y = 0.56;
      weaponGroup.add(hilt, blade);
      weaponGroup.rotation.x = Math.PI / 2.3;
    } else if (wType === 'twin_daggers') {
      const dagger = makeToonMesh(new THREE.ConeGeometry(0.06, 0.55, 4), accent, {
        emissive: accent,
        emissiveIntensity: 0.35,
      });
      dagger.position.y = 0.25;
      weaponGroup.add(dagger);
      weaponGroup.rotation.x = Math.PI / 2;
    } else if (wType === 'scythe') {
      const pole = makeToonMesh(new THREE.CylinderGeometry(0.035, 0.035, 1.45, 6), '#1f1f2e');
      pole.position.y = 0.45;
      const blade = makeToonMesh(new THREE.BoxGeometry(0.58, 0.14, 0.05), accent, {
        emissive: accent,
        emissiveIntensity: 0.45,
      });
      blade.position.set(0.24, 1.1, 0);
      blade.rotation.z = -0.25;
      weaponGroup.add(pole, blade);
      weaponGroup.rotation.x = Math.PI / 2.6;
    } else if (wType === 'staff') {
      const pole = makeToonMesh(new THREE.CylinderGeometry(0.04, 0.04, 1.55, 6), '#3b2820');
      pole.position.y = 0.45;
      const orb = makeToonMesh(new THREE.OctahedronGeometry(0.14, 0), accent, {
        emissive: accent,
        emissiveIntensity: 0.9,
      });
      orb.position.y = 1.24;
      weaponGroup.add(pole, orb);
      weaponGroup.rotation.x = Math.PI / 2.8;
    } else if (wType === 'fan') {
      const fan = makeToonMesh(new THREE.CylinderGeometry(0.35, 0.05, 0.04, 6), accent, {
        emissive: accent,
        emissiveIntensity: 0.3,
      });
      fan.rotation.x = Math.PI / 2;
      fan.position.y = 0.3;
      weaponGroup.add(fan);
      weaponGroup.rotation.x = Math.PI / 2.4;
    } else {
      // gauntlets
      const fist = makeToonMesh(new THREE.BoxGeometry(0.26, 0.26, 0.26), accent, {
        emissive: accent,
        emissiveIntensity: 0.35,
      });
      fist.position.y = 0.04;
      weaponGroup.add(fist);
      weaponGroup.rotation.x = 0;
    }
  };
  buildWeapon(opts.weaponType, opts.primaryColor);

  // Legs
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.18, 0.7, 0);
  bodyGroup.add(leftLeg);
  const lLegMesh = makeToonMesh(new THREE.BoxGeometry(0.24, 0.65, 0.24), '#141420');
  lLegMesh.position.y = -0.32;
  leftLeg.add(lLegMesh);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.18, 0.7, 0);
  bodyGroup.add(rightLeg);
  const rLegMesh = makeToonMesh(new THREE.BoxGeometry(0.24, 0.65, 0.24), '#141420');
  rLegMesh.position.y = -0.32;
  rightLeg.add(rLegMesh);

  // Ground Chakra Aura Ring
  const auraGeo = new THREE.RingGeometry(0.75, 1.05, 28);
  const auraMat = new THREE.MeshBasicMaterial({
    color: opts.auraColor || opts.primaryColor,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: opts.auraColor ? 0.55 : 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const auraRing = new THREE.Mesh(auraGeo, auraMat);
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.06;
  root.add(auraRing);

  if (opts.scale) {
    root.scale.setScalar(opts.scale);
  }

  const updateAppearance: ShinobiRig['updateAppearance'] = (next) => {
    const setMeshColor = (grp: THREE.Group, col: string, emissive?: string) => {
      const m = grp.children[0] as THREE.Mesh | undefined;
      if (m && m.material instanceof THREE.MeshToonMaterial) {
        m.material.color.set(col);
        if (emissive !== undefined) m.material.emissive.set(emissive);
      }
    };
    setMeshColor(torso, next.primaryColor);
    setMeshColor(scarfCollar, next.scarfColor);
    scarfSegments.forEach((s) => setMeshColor(s, next.scarfColor));
    setMeshColor(leftEye, next.eyeColor, next.eyeColor);
    setMeshColor(rightEye, next.eyeColor, next.eyeColor);
    buildWeapon(next.weaponType, next.primaryColor);

    const aMat = auraRing.material as THREE.MeshBasicMaterial;
    if (next.auraColor) {
      aMat.color.set(next.auraColor);
      aMat.opacity = 0.6;
    } else {
      aMat.opacity = 0;
    }
  };

  const animate: ShinobiRig['animate'] = (state, time, p, speedFactor = 1) => {
    // Reset base transforms smoothly
    bodyGroup.position.y = 0;
    bodyGroup.rotation.set(0, 0, 0);
    headGroup.rotation.set(0, 0, 0);
    leftArm.rotation.set(0, 0, 0);
    rightArm.rotation.set(0, 0, 0);
    leftLeg.rotation.set(0, 0, 0);
    rightLeg.rotation.set(0, 0, 0);

    // Cloth motion for scarf & headband ribbons
    const windAmp = state === 'run' || state === 'dodge' ? 0.35 : 0.14;
    scarfSegments.forEach((seg, idx) => {
      seg.rotation.x = Math.sin(time * (6 + speedFactor * 3) - idx * 0.9) * windAmp + (state === 'run' ? 0.25 : 0.08);
      seg.rotation.y = Math.cos(time * 4 - idx * 0.7) * 0.12;
    });
    headbandTails.forEach((tail, idx) => {
      tail.rotation.x = Math.sin(time * 8 + idx) * windAmp;
      tail.rotation.y = (idx === 0 ? -0.25 : 0.25) + Math.cos(time * 5 + idx) * 0.15;
    });

    // Aura pulse
    if ((auraRing.material as THREE.MeshBasicMaterial).opacity > 0.01) {
      const s = 1 + Math.sin(time * 4) * 0.08;
      auraRing.scale.set(s, s, 1);
      auraRing.rotation.z = time * 1.1;
    }

    if (state === 'idle') {
      bodyGroup.position.y = Math.sin(time * 2.8) * 0.035;
      leftArm.rotation.z = 0.14 + Math.sin(time * 2.8) * 0.04;
      rightArm.rotation.z = -0.14 - Math.sin(time * 2.8) * 0.04;
      rightArm.rotation.x = -0.25;
    } else if (state === 'run') {
      const cycle = time * 12 * speedFactor;
      bodyGroup.position.y = Math.abs(Math.sin(cycle)) * 0.09;
      bodyGroup.rotation.x = 0.22; // anime ninja forward lean!
      leftLeg.rotation.x = Math.sin(cycle) * 0.85;
      rightLeg.rotation.x = -Math.sin(cycle) * 0.85;
      // Naruto-style swept-back arms
      leftArm.rotation.x = 0.75 + Math.sin(cycle) * 0.15;
      leftArm.rotation.z = 0.22;
      rightArm.rotation.x = 0.75 - Math.sin(cycle) * 0.15;
      rightArm.rotation.z = -0.22;
    } else if (state === 'jump') {
      bodyGroup.rotation.x = 0.12;
      leftLeg.rotation.x = -0.45;
      rightLeg.rotation.x = 0.35;
      leftArm.rotation.z = 0.55;
      rightArm.rotation.z = -0.55;
    } else if (state === 'dodge') {
      bodyGroup.rotation.x = p * Math.PI * 2;
      bodyGroup.position.y = Math.sin(p * Math.PI) * 0.35;
    } else if (state === 'attack1') {
      const swing = Math.sin(p * Math.PI);
      bodyGroup.rotation.y = -0.4 + swing * 0.9;
      rightArm.rotation.x = -1.6 + swing * 2.1;
      rightArm.rotation.z = -0.5;
      leftArm.rotation.x = 0.4;
    } else if (state === 'attack2') {
      const swing = Math.sin(p * Math.PI);
      bodyGroup.rotation.y = 0.5 - swing * 1.1;
      rightArm.rotation.x = -1.1;
      rightArm.rotation.y = -0.9 + swing * 1.8;
      leftArm.rotation.x = -0.6;
    } else if (state === 'attack3') {
      bodyGroup.rotation.y = p * Math.PI * 2;
      bodyGroup.position.y = Math.sin(p * Math.PI) * 0.4;
      rightArm.rotation.x = -Math.PI / 2;
      rightArm.rotation.z = -0.6;
    } else if (state === 'cast') {
      bodyGroup.position.y = 0.08;
      leftArm.rotation.x = -1.4;
      rightArm.rotation.x = -1.4;
      leftArm.rotation.z = 0.3;
      rightArm.rotation.z = -0.3;
    } else if (state === 'hit') {
      bodyGroup.rotation.x = -0.35 * Math.sin(p * Math.PI);
      headGroup.rotation.x = -0.25;
    }
  };

  return {
    root,
    bodyGroup,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    scarfSegments,
    headbandTails,
    auraRing,
    weaponGroup,
    updateAppearance,
    animate,
  };
}
