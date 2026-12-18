import * as THREE from 'three';
import { GraphicsQuality, MapDef } from '../data/types';
import { ObstacleCollider } from './physics';

export interface BuiltWorld {
  group: THREE.Group;
  obstacles: ObstacleCollider[];
}

export function buildArenaWorld(
  scene: THREE.Scene,
  map: MapDef,
  quality: GraphicsQuality
): BuiltWorld {
  const group = new THREE.Group();
  const obstacles: ObstacleCollider[] = [];

  // Fog
  scene.fog = new THREE.FogExp2(map.fogColor, map.fogDensity);

  // Sky dome with vertical gradient shader
  const skyGeo = new THREE.SphereGeometry(140, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(map.skyTop) },
      bottomColor: { value: new THREE.Color(map.skyBottom) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y * 0.5 + 0.5;
        gl_FragColor = vec4(mix(bottomColor, topColor, pow(clamp(h, 0.0, 1.0), 1.2)), 1.0);
      }
    `,
  });
  group.add(new THREE.Mesh(skyGeo, skyMat));

  // Lighting
  const hemi = new THREE.HemisphereLight(map.ambientColor, map.groundColor, 1.1);
  group.add(hemi);

  const dir = new THREE.DirectionalLight(map.sunColor, 1.6);
  dir.position.set(18, 32, 16);
  dir.castShadow = quality !== 'low';
  if (dir.castShadow) {
    const res = quality === 'high' ? 2048 : 1024;
    dir.shadow.mapSize.set(res, res);
    dir.shadow.camera.near = 2;
    dir.shadow.camera.far = 90;
    const d = map.arenaRadius + 6;
    dir.shadow.camera.left = -d;
    dir.shadow.camera.right = d;
    dir.shadow.camera.top = d;
    dir.shadow.camera.bottom = -d;
  }
  group.add(dir);

  // Arena Ground Disc
  const groundGeo = new THREE.CylinderGeometry(map.arenaRadius, map.arenaRadius + 2, 1.5, 48);
  const groundMat = new THREE.MeshToonMaterial({ color: map.groundColor });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.position.y = -0.75;
  ground.receiveShadow = true;
  group.add(ground);

  // Glowing Arena Boundary Ring
  const ringGeo = new THREE.RingGeometry(map.arenaRadius - 0.5, map.arenaRadius, 64);
  const ringMat = new THREE.MeshBasicMaterial({
    color: map.accentColor,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.65,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  group.add(ring);

  // Inner subtle dojo/arena circle
  const innerGeo = new THREE.RingGeometry(7.8, 8.1, 48);
  const innerMat = new THREE.MeshBasicMaterial({
    color: map.accentColor,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.25,
  });
  const innerRing = new THREE.Mesh(innerGeo, innerMat);
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = 0.025;
  group.add(innerRing);

  // Instanced Props per Theme
  const propCount = quality === 'low' ? 18 : quality === 'medium' ? 30 : 42;
  let propGeo: THREE.BufferGeometry;
  let propColor = map.accentColor;
  let emissiveColor = '#000000';
  let propRadius = 0.9;
  let baseY = 2.0;

  switch (map.theme) {
    case 'forest':
      propGeo = new THREE.CylinderGeometry(0.28, 0.35, 7.5, 6);
      propColor = '#2d6a4f';
      propRadius = 0.55;
      baseY = 3.75;
      break;
    case 'desert':
      propGeo = new THREE.BoxGeometry(1.5, 4.2, 1.5);
      propColor = '#b07d4f';
      propRadius = 1.05;
      baseY = 2.1;
      break;
    case 'dojo':
      propGeo = new THREE.CylinderGeometry(0.45, 0.55, 4.4, 8);
      propColor = '#5e3023';
      emissiveColor = '#4a1c0f';
      propRadius = 0.7;
      baseY = 2.2;
      break;
    case 'hideout':
      propGeo = new THREE.ConeGeometry(1.1, 4.8, 5);
      propColor = '#3a1a2b';
      emissiveColor = '#591127';
      propRadius = 1.0;
      baseY = 2.4;
      break;
    case 'cave':
      propGeo = new THREE.OctahedronGeometry(1.2, 0);
      propColor = '#38bdf8';
      emissiveColor = '#0284c7';
      propRadius = 1.1;
      baseY = 1.6;
      break;
    case 'boss_arena':
      propGeo = new THREE.BoxGeometry(1.3, 6.2, 1.3);
      propColor = '#2e1a47';
      emissiveColor = '#6b21a8';
      propRadius = 0.95;
      baseY = 3.1;
      break;
    case 'summit':
      propGeo = new THREE.ConeGeometry(1.0, 5.5, 4);
      propColor = '#4c3575';
      emissiveColor = '#ca8a04';
      propRadius = 0.95;
      baseY = 2.75;
      break;
  }

  const propMat = new THREE.MeshToonMaterial({
    color: propColor,
    emissive: emissiveColor,
    emissiveIntensity: emissiveColor === '#000000' ? 0 : 0.45,
  });

  const inst = new THREE.InstancedMesh(propGeo, propMat, propCount);
  inst.castShadow = quality !== 'low';
  inst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  for (let i = 0; i < propCount; i++) {
    // Place props in an outer ring + a few mid-arena pillars, keeping center clear for spawn
    const isOuter = i < propCount * 0.7;
    const angle = (i / propCount) * Math.PI * 2 * 2.37 + (i % 3) * 0.4;
    const dist = isOuter
      ? map.arenaRadius - 2.4 - (i % 4) * 1.4
      : 10.5 + ((i * 5.3) % (map.arenaRadius - 15));
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    const scaleY = 0.75 + ((i * 0.37) % 0.75);
    dummy.position.set(x, baseY * scaleY, z);
    dummy.rotation.set(0, angle, 0);
    dummy.scale.set(1, scaleY, 1);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);

    obstacles.push({ x, z, radius: propRadius });
  }
  inst.instanceMatrix.needsUpdate = true;
  group.add(inst);

  scene.add(group);
  return { group, obstacles };
}
