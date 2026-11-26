import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import gsap from "gsap";
import {
  getAdCampaignById,
  type AdCampaignConfig,
  type AdCampaignId,
} from "@/data/adCampaigns";
import {
  drawInteriorPosterCanvas,
  drawVideoStandbyCanvas,
  getCachedCampaignImage,
  loadCampaignImage,
  renderExteriorCampaignAtlas,
} from "@/lib/trainCampaignTextures";
import {
  AdaptiveQualityMonitor,
  type QualityProfile,
  type QualityTier,
} from "@/lib/adaptiveQuality";

export type RouteStepId =
  | "exterior"
  | "entry"
  | "interior"
  | "video"
  | "audio"
  | "eticket"
  | "webapp";

export type HotspotId =
  | "exterior"
  | "interior-poster"
  | "video"
  | "audio"
  | "eticket"
  | "webapp";

export type ViewMode = "exterior" | "interior" | "digital";

export interface EngineHotspotSpec {
  id: HotspotId;
  routeStep: RouteStepId;
  scene: "exterior" | "interior" | "digital";
  targetProgress: number;
  position3D: [number, number, number];
  normal3D: [number, number, number];
}

export interface SharedSceneState {
  scrollProgress: number;
  smoothedProgress: number;
  isScrollTriggerActive: boolean;
  travelDistance: number;
  introOffset: { x: number; y: number; z: number };
  pointerParallax: { x: number; y: number; targetX: number; targetY: number };
  isMobile: boolean;
  reducedMotion: boolean;
  hoveredHotspotId: HotspotId | null;
  activeHotspotId: HotspotId | null;
  activeCampaignId: AdCampaignId;
  posterZoom: number;
  targetPosterZoom: number;
  isCabinVideoPlaying: boolean;
  viewportW: number;
  viewportH: number;
}

export interface HeroSceneController {
  applyCampaign: (campaign: AdCampaignConfig, animateFade: boolean) => void;
  playCabinVideo: (src: string, restart?: boolean) => Promise<boolean>;
  pauseCabinVideo: () => void;
  stopCabinVideo: () => void;
  notifyScrollActivity: () => void;
  dispose: () => void;
}

export interface MountHeroSceneOptions {
  section: HTMLElement;
  container: HTMLDivElement;
  heroCopyEl: HTMLDivElement | null;
  hotspotEls: Record<HotspotId, HTMLButtonElement | null>;
  hotspots: EngineHotspotSpec[];
  sceneState: SharedSceneState;
  onLoaded: () => void;
  onWebglError: () => void;
  onHoverHotspotChange: (id: HotspotId | null) => void;
  onCarrierClick: (id: HotspotId) => void;
  onSceneHiddenPause: () => void;
}

interface CameraKeyframe {
  progress: number;
  pos: [number, number, number];
  target: [number, number, number];
  fov: number;
}

/**
 * Calibrated 10-stage camera trajectory verified against P3010 GLB doorway & aisle coordinates:
 * - 0.00..0.12: General 3/4 exterior overview in Kazakhstan steppe
 * - 0.12..0.25: Sweeping pass along branded exterior body wrap
 * - 0.25..0.35: Approach right front doorway (Z=9.69, Y=1.05..2.98) as sliding doors dl_4/dr_3 open
 * - 0.35..0.45: Physical glide through open doorway into vestibule & align down central aisle (X=0)
 * - 0.45..0.60: Move down cabin aisle showing left A2 poster, upper cove strip, and right pier poster
 * - 0.60..0.70: Close-up on ceiling 24" 16:9 LCD video monitor [0.0, 2.91, 4.15]
 * - 0.70..0.80: Smooth tilt up to recessed ceiling PA speaker [0.0, 3.393, 5.42]
 * - 0.80..0.90: Calm cabin aisle backdrop + synchronized eTicket digital showcase
 * - 0.90..1.00: Synchronized Web/App showcase -> smooth release to following HTML sections
 */
const DESKTOP_JOURNEY_KEYFRAMES: CameraKeyframe[] = [
  { progress: 0.0, pos: [12.6, 2.85, 24.0], target: [-2.2, 2.15, 9.0], fov: 32 },
  { progress: 0.12, pos: [8.4, 2.25, 14.8], target: [0.3, 1.98, 7.6], fov: 34 },
  { progress: 0.22, pos: [5.2, 2.02, 8.6], target: [0.95, 1.85, 7.1], fov: 34 },
  { progress: 0.29, pos: [3.85, 2.08, 9.72], target: [0.65, 2.08, 9.55], fov: 37 },
  { progress: 0.35, pos: [2.15, 2.12, 9.69], target: [0.0, 2.12, 9.05], fov: 41 },
  { progress: 0.4, pos: [0.95, 2.14, 9.66], target: [0.0, 2.14, 7.4], fov: 44 },
  { progress: 0.45, pos: [0.05, 2.16, 9.42], target: [0.0, 2.14, 5.2], fov: 46 },
  { progress: 0.52, pos: [0.22, 2.36, 8.68], target: [-1.24, 2.42, 8.56], fov: 42 },
  { progress: 0.58, pos: [-0.1, 2.38, 7.15], target: [0.45, 2.5, 5.6], fov: 42 },
  { progress: 0.65, pos: [0.0, 2.84, 5.06], target: [0.0, 2.91, 4.15], fov: 34 },
  { progress: 0.71, pos: [0.0, 2.86, 5.75], target: [0.0, 3.18, 5.2], fov: 36 },
  { progress: 0.75, pos: [0.0, 2.9, 5.95], target: [0.0, 3.39, 5.42], fov: 34 },
  { progress: 0.85, pos: [0.0, 2.25, 6.4], target: [0.0, 2.18, 3.2], fov: 42 },
  { progress: 1.0, pos: [0.0, 2.2, 5.6], target: [0.0, 2.15, 2.2], fov: 42 },
];

const MOBILE_JOURNEY_KEYFRAMES: CameraKeyframe[] = [
  { progress: 0.0, pos: [12.8, 3.25, 24.4], target: [-1.2, 3.85, 9.6], fov: 48 },
  { progress: 0.12, pos: [11.0, 2.45, 15.2], target: [0.4, 2.4, 7.8], fov: 48 },
  { progress: 0.22, pos: [9.8, 2.18, 8.9], target: [0.9, 1.72, 6.8], fov: 48 },
  { progress: 0.29, pos: [5.4, 2.14, 9.72], target: [0.55, 2.08, 9.52], fov: 48 },
  { progress: 0.35, pos: [2.25, 2.14, 9.69], target: [0.0, 2.12, 9.05], fov: 50 },
  { progress: 0.4, pos: [0.98, 2.15, 9.66], target: [0.0, 2.14, 7.4], fov: 52 },
  { progress: 0.45, pos: [0.04, 2.18, 9.42], target: [0.0, 2.14, 5.2], fov: 54 },
  { progress: 0.52, pos: [0.24, 2.36, 8.72], target: [-1.24, 2.42, 8.56], fov: 50 },
  { progress: 0.58, pos: [-0.08, 2.38, 7.15], target: [0.4, 2.5, 5.6], fov: 48 },
  { progress: 0.65, pos: [0.0, 2.84, 5.18], target: [0.0, 2.91, 4.15], fov: 40 },
  { progress: 0.71, pos: [0.0, 2.86, 5.8], target: [0.0, 3.18, 5.2], fov: 42 },
  { progress: 0.75, pos: [0.0, 2.88, 6.02], target: [0.0, 3.39, 5.42], fov: 40 },
  { progress: 0.85, pos: [0.0, 2.25, 6.4], target: [0.0, 2.18, 3.2], fov: 48 },
  { progress: 1.0, pos: [0.0, 2.2, 5.6], target: [0.0, 2.15, 2.2], fov: 48 },
];

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function interpolateKeyframes(
  keyframes: CameraKeyframe[],
  progress: number,
  outPos: [number, number, number],
  outTarget: [number, number, number]
): number {
  const p = Math.max(0, Math.min(1, progress));
  let idx = 0;
  for (let i = 0; i < keyframes.length - 1; i++) {
    if (p >= keyframes[i].progress && p <= keyframes[i + 1].progress) {
      idx = i;
      break;
    }
  }
  const k0 = keyframes[idx];
  const k1 = keyframes[Math.min(idx + 1, keyframes.length - 1)];
  const span = k1.progress - k0.progress || 1;
  const localT = smoothstep(0, 1, (p - k0.progress) / span);

  outPos[0] = lerp(k0.pos[0], k1.pos[0], localT);
  outPos[1] = lerp(k0.pos[1], k1.pos[1], localT);
  outPos[2] = lerp(k0.pos[2], k1.pos[2], localT);

  outTarget[0] = lerp(k0.target[0], k1.target[0], localT);
  outTarget[1] = lerp(k0.target[1], k1.target[1], localT);
  outTarget[2] = lerp(k0.target[2], k1.target[2], localT);

  return lerp(k0.fov, k1.fov, localT);
}

function createConfiguredCanvasTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

function createSteppeDaylightEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x6e90a1);

  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(40, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
    new THREE.MeshBasicMaterial({ color: 0x628596, side: THREE.BackSide })
  );
  envScene.add(skyDome);

  const groundDome = new THREE.Mesh(
    new THREE.SphereGeometry(40, 20, 14, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5),
    new THREE.MeshBasicMaterial({ color: 0x4f4736, side: THREE.BackSide })
  );
  envScene.add(groundDome);

  const sunDisk = new THREE.Mesh(
    new THREE.CircleGeometry(4.2, 20),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(0xfff2d6).multiplyScalar(1.85),
      side: THREE.DoubleSide,
    })
  );
  sunDisk.position.set(22, 19, 20);
  sunDisk.lookAt(0, 0, 0);
  envScene.add(sunDisk);

  const horizonBand = new THREE.Mesh(
    new THREE.CylinderGeometry(38, 38, 6, 24, 1, true),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(0xb8b2a2).multiplyScalar(0.85),
      side: THREE.BackSide,
    })
  );
  horizonBand.position.y = 2.5;
  envScene.add(horizonBand);

  const renderTarget = pmrem.fromScene(envScene, 0.035);
  pmrem.dispose();
  skyDome.geometry.dispose();
  (skyDome.material as THREE.Material).dispose();
  groundDome.geometry.dispose();
  (groundDome.material as THREE.Material).dispose();
  sunDisk.geometry.dispose();
  (sunDisk.material as THREE.Material).dispose();
  horizonBand.geometry.dispose();
  (horizonBand.material as THREE.Material).dispose();

  return renderTarget.texture;
}

function createSteppeGrassCardTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);
    const bladeColors = ["#c5b17e", "#b69f68", "#9d8d5e", "#d4c291", "#8c865b", "#a99564"];
    for (let i = 0; i < 38; i++) {
      const baseX = 54 + ((i * 29) % 148);
      const lean = (((i * 19) % 100) - 50) * 1.45;
      const height = 95 + ((i * 43) % 130);
      const tipX = baseX + lean;
      const tipY = 252 - height;
      const ctrlX = baseX + lean * 0.42;
      const ctrlY = 252 - height * 0.62;

      ctx.strokeStyle = bladeColors[i % bladeColors.length];
      ctx.lineWidth = 1.6 + (i % 3) * 0.75;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(baseX, 254);
      ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
      ctx.stroke();

      if (i % 5 === 0) {
        ctx.strokeStyle = "#dfd0a6";
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(tipX + lean * 0.14, tipY + 12);
        ctx.stroke();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function createSlopedBallastGeometry(length: number): THREE.BufferGeometry {
  const halfLen = length * 0.5;
  const profile: [number, number, number][] = [
    [-4.3, -0.36, 0.0],
    [-2.55, -0.18, 0.22],
    [-1.65, -0.045, 0.34],
    [1.65, -0.045, 0.66],
    [2.55, -0.18, 0.78],
    [4.3, -0.36, 1.0],
  ];

  const zSegs = 20;
  const cols = profile.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  for (let zi = 0; zi <= zSegs; zi++) {
    const vz = zi / zSegs;
    const z = -halfLen + vz * length;
    const vCoord = vz * (length / 3.4);

    for (let xi = 0; xi < cols; xi++) {
      const [x, y, u] = profile[xi];
      positions.push(x, y, z);
      uvs.push(u * 2.2, vCoord);
      const isOuterEdge = xi === 0 || xi === cols - 1;
      const isMidShoulder = xi === 1 || xi === cols - 2;
      if (isOuterEdge) {
        colors.push(0.95, 0.87, 0.71);
      } else if (isMidShoulder) {
        colors.push(0.96, 0.93, 0.86);
      } else {
        colors.push(1.0, 1.0, 1.0);
      }
    }
  }

  for (let zi = 0; zi < zSegs; zi++) {
    for (let xi = 0; xi < cols - 1; xi++) {
      const a = zi * cols + xi;
      const b = a + 1;
      const c = (zi + 1) * cols + xi;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geom.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

function createKazakhstanSteppeWorld(
  isMobile: boolean,
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  anisotropy: number,
  initialGrassVisible: boolean
) {
  const worldGroup = new THREE.Group();
  worldGroup.name = "KazakhstanSteppeWorld";

  const texLoader = new THREE.TextureLoader();

  // 1. Distant Plane: Optimized WebP 360° Golden-Hour Kazakhstan Steppe Panorama & PMREM
  const fallbackSkyCanvas = document.createElement("canvas");
  fallbackSkyCanvas.width = 32;
  fallbackSkyCanvas.height = 256;
  const fCtx = fallbackSkyCanvas.getContext("2d");
  if (fCtx) {
    const grad = fCtx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, "#4f7293");
    grad.addColorStop(0.28, "#88a7bd");
    grad.addColorStop(0.46, "#dfd0b6");
    grad.addColorStop(0.51, "#e8d2a8");
    grad.addColorStop(0.6, "#b99c6b");
    grad.addColorStop(1.0, "#9d8356");
    fCtx.fillStyle = grad;
    fCtx.fillRect(0, 0, 32, 256);
  }
  const fallbackSkyTex = new THREE.CanvasTexture(fallbackSkyCanvas);
  fallbackSkyTex.colorSpace = THREE.SRGBColorSpace;

  const skyMat = new THREE.MeshBasicMaterial({
    map: fallbackSkyTex,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });

  const skySphere = new THREE.Mesh(new THREE.SphereGeometry(220, 40, 28), skyMat);
  skySphere.rotation.y = -Math.PI * 0.24;
  worldGroup.add(skySphere);

  let disposed = false;
  let pmremEnvTex: THREE.Texture | null = null;
  texLoader.load("/textures/hero/kazakhstan_steppe_sky_360.webp", (panoTex) => {
    if (disposed) {
      panoTex.dispose();
      return;
    }
    panoTex.colorSpace = THREE.SRGBColorSpace;
    panoTex.mapping = THREE.EquirectangularReflectionMapping;
    panoTex.minFilter = THREE.LinearFilter;
    panoTex.magFilter = THREE.LinearFilter;
    skyMat.map = panoTex;
    skyMat.needsUpdate = true;

    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const rt = pmrem.fromEquirectangular(panoTex);
    pmremEnvTex = rt.texture;
    scene.environment = pmremEnvTex;
    pmrem.dispose();
  });

  // 2. Midground & Foreground Steppe Terrain (Optimized WebP albedo + normal)
  const steppeAlbedo = texLoader.load("/textures/hero/steppe_ground_albedo.webp");
  steppeAlbedo.colorSpace = THREE.SRGBColorSpace;
  steppeAlbedo.wrapS = THREE.RepeatWrapping;
  steppeAlbedo.wrapT = THREE.RepeatWrapping;
  steppeAlbedo.repeat.set(22, 22);
  steppeAlbedo.anisotropy = Math.min(anisotropy, 8);

  const steppeNormal = texLoader.load("/textures/hero/steppe_ground_normal.webp");
  steppeNormal.colorSpace = THREE.NoColorSpace;
  steppeNormal.wrapS = THREE.RepeatWrapping;
  steppeNormal.wrapT = THREE.RepeatWrapping;
  steppeNormal.repeat.set(22, 22);
  steppeNormal.anisotropy = Math.min(anisotropy, 4);

  const getSteppeGroundY = (x: number, z: number) => {
    const distFromTrack = Math.abs(x);
    const nearFlat = smoothstep(5.5, 22.0, distFromTrack);
    const farRise = smoothstep(26.0, 120.0, distFromTrack);
    const microUndulation =
      (Math.sin(x * 0.11 + z * 0.09) * 0.16 + Math.cos(x * 0.07 - z * 0.13) * 0.14) * nearFlat;
    const distantHills =
      (Math.sin(x * 0.028 + z * 0.017) * 2.1 +
        Math.cos(x * 0.048 - z * 0.022) * 1.15 +
        1.4) *
      farRise;
    return -0.34 + microUndulation + distantHills;
  };

  const terrainSize = 360;
  const terrainSegs = isMobile ? 64 : 92;
  const terrainGeom = new THREE.PlaneGeometry(terrainSize, terrainSize, terrainSegs, terrainSegs);
  terrainGeom.rotateX(-Math.PI * 0.5);
  const tPos = terrainGeom.attributes.position;
  const tColors = new Float32Array(tPos.count * 3);

  for (let i = 0; i < tPos.count; i++) {
    const x = tPos.getX(i);
    const z = tPos.getZ(i);
    tPos.setY(i, getSteppeGroundY(x, z));

    const patch =
      0.92 +
      0.08 * Math.sin(x * 0.055 + z * 0.042) +
      0.05 * Math.cos(x * 0.095 - z * 0.075);
    const sageShift = 0.5 + 0.5 * Math.sin(x * 0.038 - z * 0.051);
    tColors[i * 3] = Math.min(1.06, patch * (0.98 + 0.04 * (1 - sageShift)));
    tColors[i * 3 + 1] = Math.min(1.06, patch * (0.97 + 0.03 * sageShift));
    tColors[i * 3 + 2] = Math.min(1.02, patch * (0.92 + 0.03 * sageShift));
  }
  terrainGeom.setAttribute("color", new THREE.BufferAttribute(tColors, 3));
  terrainGeom.computeVertexNormals();

  const steppePlane = new THREE.Mesh(
    terrainGeom,
    new THREE.MeshStandardMaterial({
      map: steppeAlbedo,
      normalMap: steppeNormal,
      normalScale: new THREE.Vector2(0.7, 0.7),
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.0,
      envMapIntensity: 0.28,
    })
  );
  steppePlane.receiveShadow = true;
  worldGroup.add(steppePlane);

  // 3. Low Natural Dry Steppe Grass Blades (Instanced crossed alpha-tested cards outside embankment)
  const grassCardTex = createSteppeGrassCardTexture(Math.min(anisotropy, 4));
  const gPlaneA = new THREE.PlaneGeometry(0.55, 0.28);
  gPlaneA.translate(0, 0.14, 0);
  const gPlaneB = new THREE.PlaneGeometry(0.55, 0.28);
  gPlaneB.rotateY(Math.PI * 0.5);
  gPlaneB.translate(0, 0.14, 0);

  const grassGeom = new THREE.BufferGeometry();
  const gPosA = gPlaneA.attributes.position.array as Float32Array;
  const gPosB = gPlaneB.attributes.position.array as Float32Array;
  const gUvA = gPlaneA.attributes.uv.array as Float32Array;
  const gUvB = gPlaneB.attributes.uv.array as Float32Array;
  const gIdxA = gPlaneA.index!.array;
  const gIdxB = gPlaneB.index!.array;

  const gPos = new Float32Array(gPosA.length + gPosB.length);
  gPos.set(gPosA, 0);
  gPos.set(gPosB, gPosA.length);
  const gUv = new Float32Array(gUvA.length + gUvB.length);
  gUv.set(gUvA, 0);
  gUv.set(gUvB, gUvA.length);
  const gIdx = new Uint16Array(gIdxA.length + gIdxB.length);
  gIdx.set(gIdxA, 0);
  for (let i = 0; i < gIdxB.length; i++) {
    gIdx[gIdxA.length + i] = gIdxB[i] + 4;
  }
  grassGeom.setAttribute("position", new THREE.BufferAttribute(gPos, 3));
  grassGeom.setAttribute("uv", new THREE.BufferAttribute(gUv, 2));
  grassGeom.setIndex(new THREE.BufferAttribute(gIdx, 1));
  grassGeom.computeVertexNormals();
  gPlaneA.dispose();
  gPlaneB.dispose();

  const grassMat = new THREE.MeshStandardMaterial({
    map: grassCardTex,
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    roughness: 0.9,
    metalness: 0.0,
    envMapIntensity: 0.25,
  });

  const grassCount = isMobile ? 120 : 260;
  const grassSpanZ = 110;
  const grassHalfZ = grassSpanZ * 0.5;
  const grassInstanced = new THREE.InstancedMesh(grassGeom, grassMat, grassCount);
  grassInstanced.receiveShadow = true;
  grassInstanced.visible = initialGrassVisible;

  const grassSeeds: { x: number; zOffset: number; sx: number; sy: number; rotY: number }[] = [];
  const tempColor = new THREE.Color();
  for (let i = 0; i < grassCount; i++) {
    const side = i % 3 === 0 ? -1 : 1;
    const randA = ((i * 73.13 + 17) % 100) / 100;
    const randB = ((i * 41.79 + 53) % 100) / 100;
    const distX = 4.2 + Math.pow(randA, 1.45) * 34.0;
    const zOffset = randB * grassSpanZ - grassHalfZ;
    const sx = 0.7 + ((i * 19) % 10) * 0.09;
    const sy = 0.65 + ((i * 23) % 10) * 0.065;
    grassSeeds.push({
      x: side * distX,
      zOffset,
      sx,
      sy,
      rotY: (i * 1.618) % (Math.PI * 2),
    });

    tempColor.setHSL(0.11 + (i % 7) * 0.008, 0.28 + (i % 5) * 0.03, 0.72 + (i % 4) * 0.05);
    grassInstanced.setColorAt(i, tempColor);
  }
  if (grassInstanced.instanceColor) grassInstanced.instanceColor.needsUpdate = true;
  worldGroup.add(grassInstanced);

  // 4. Foreground Plane: Sloped Crushed Granite Ballast Embankment (Optimized WebP)
  const ballastLength = 220;
  const ballastAlbedo = texLoader.load("/textures/hero/granite_ballast_albedo.webp");
  ballastAlbedo.colorSpace = THREE.SRGBColorSpace;
  ballastAlbedo.wrapS = THREE.RepeatWrapping;
  ballastAlbedo.wrapT = THREE.RepeatWrapping;
  ballastAlbedo.anisotropy = Math.min(anisotropy, 8);

  const ballastNormal = texLoader.load("/textures/hero/granite_ballast_normal.webp");
  ballastNormal.colorSpace = THREE.NoColorSpace;
  ballastNormal.wrapS = THREE.RepeatWrapping;
  ballastNormal.wrapT = THREE.RepeatWrapping;
  ballastNormal.anisotropy = Math.min(anisotropy, 4);

  const ballastGeom = createSlopedBallastGeometry(ballastLength);
  const ballastMesh = new THREE.Mesh(
    ballastGeom,
    new THREE.MeshStandardMaterial({
      map: ballastAlbedo,
      normalMap: ballastNormal,
      normalScale: new THREE.Vector2(1.25, 1.25),
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.04,
      envMapIntensity: 0.3,
    })
  );
  ballastMesh.receiveShadow = true;
  worldGroup.add(ballastMesh);

  // 5. Soft Contact Shadow directly beneath the 27.5m Train and Bogies
  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = 128;
  shadowCanvas.height = 256;
  const shCtx = shadowCanvas.getContext("2d");
  if (shCtx) {
    const grad = shCtx.createRadialGradient(64, 128, 7, 64, 128, 62);
    grad.addColorStop(0, "rgba(18, 22, 24, 0.88)");
    grad.addColorStop(0.5, "rgba(22, 26, 28, 0.52)");
    grad.addColorStop(1, "rgba(22, 26, 28, 0)");
    shCtx.fillStyle = grad;
    shCtx.fillRect(0, 0, 128, 256);
  }
  const shadowTex = new THREE.CanvasTexture(shadowCanvas);
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 30.8),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.9,
    })
  );
  shadowPlane.rotation.x = -Math.PI * 0.5;
  shadowPlane.position.set(-0.42, -0.022, 0);
  worldGroup.add(shadowPlane);

  // 6. Profiled Vignoles Steel Rails (shared geometries across both rails)
  const railLength = 210;
  const railHeadMat = new THREE.MeshStandardMaterial({
    color: 0x9aa4ab,
    metalness: 0.92,
    roughness: 0.18,
    envMapIntensity: 1.5,
  });
  const railBodyMat = new THREE.MeshStandardMaterial({
    color: 0x4b3f37,
    metalness: 0.72,
    roughness: 0.56,
    envMapIntensity: 0.6,
  });

  const railHeadGeom = new THREE.BoxGeometry(0.068, 0.022, railLength);
  const railWebGeom = new THREE.BoxGeometry(0.032, 0.075, railLength);
  const railFootGeom = new THREE.BoxGeometry(0.115, 0.018, railLength);

  for (const xRail of [-0.717, 0.717]) {
    const head = new THREE.Mesh(railHeadGeom, railHeadMat);
    head.position.set(xRail, -0.011, 0);
    head.receiveShadow = true;

    const web = new THREE.Mesh(railWebGeom, railBodyMat);
    web.position.set(xRail, -0.058, 0);
    web.receiveShadow = true;

    const foot = new THREE.Mesh(railFootGeom, railBodyMat);
    foot.position.set(xRail, -0.098, 0);
    foot.receiveShadow = true;

    worldGroup.add(head, web, foot);
  }

  // 7. Instanced Moving Concrete Sleepers + Steel Fasteners
  const sleeperSpacing = 0.62;
  const sleeperCount = isMobile ? 76 : 118;
  const sleeperSpan = sleeperCount * sleeperSpacing;
  const sleeperHalfSpan = sleeperSpan * 0.5;
  const sleeperGeom = new THREE.BoxGeometry(2.54, 0.065, 0.24);
  const sleeperMat = new THREE.MeshStandardMaterial({
    color: 0x8e887e,
    roughness: 0.9,
    metalness: 0.04,
    envMapIntensity: 0.28,
  });
  const sleepersInstanced = new THREE.InstancedMesh(sleeperGeom, sleeperMat, sleeperCount);
  sleepersInstanced.receiveShadow = true;
  worldGroup.add(sleepersInstanced);

  const clipGeom = new THREE.BoxGeometry(0.22, 0.03, 0.16);
  const clipMat = new THREE.MeshStandardMaterial({
    color: 0x3a3734,
    metalness: 0.75,
    roughness: 0.45,
  });
  const clipsInstanced = new THREE.InstancedMesh(clipGeom, clipMat, sleeperCount * 2);
  worldGroup.add(clipsInstanced);

  // 8. Clean Overhead Contact Wire & Far-Side Catenary Masts (shared mast geometries)
  const wireAlphaCanvas = document.createElement("canvas");
  wireAlphaCanvas.width = 8;
  wireAlphaCanvas.height = 256;
  const wCtx = wireAlphaCanvas.getContext("2d");
  if (wCtx) {
    const grad = wCtx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, "#000000");
    grad.addColorStop(0.086, "#ffffff");
    grad.addColorStop(0.81, "#ffffff");
    grad.addColorStop(1.0, "#000000");
    wCtx.fillStyle = grad;
    wCtx.fillRect(0, 0, 8, 256);
  }
  const wireAlphaTex = new THREE.CanvasTexture(wireAlphaCanvas);

  const wireMat = new THREE.MeshStandardMaterial({
    color: 0x4c4842,
    metalness: 0.78,
    roughness: 0.35,
    transparent: true,
    alphaMap: wireAlphaTex,
    depthWrite: false,
  });

  const contactWire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0055, 0.0055, 105, 6),
    wireMat
  );
  contactWire.rotation.x = Math.PI * 0.5;
  contactWire.position.set(0, 5.925, -37.5);
  worldGroup.add(contactWire);

  const mastSpacing = 48;
  const mastCount = 3;
  const mastSpan = mastCount * mastSpacing;
  const catenaryMasts: { group: THREE.Group; mat: THREE.MeshStandardMaterial }[] = [];

  const poleGeom = new THREE.BoxGeometry(0.15, 7.2, 0.15);
  const cantileverGeom = new THREE.CylinderGeometry(0.022, 0.022, 3.35, 6);
  const stayRodGeom = new THREE.CylinderGeometry(0.016, 0.016, 3.3, 6);
  const dropperGeom = new THREE.CylinderGeometry(0.009, 0.009, 0.54, 6);

  for (let i = 0; i < mastCount; i++) {
    const mastMat = new THREE.MeshStandardMaterial({
      color: 0x6f797d,
      metalness: 0.62,
      roughness: 0.44,
      envMapIntensity: 0.65,
      transparent: true,
      opacity: 1,
    });
    const mastGroup = new THREE.Group();

    const pole = new THREE.Mesh(poleGeom, mastMat);
    pole.position.set(-3.15, 3.3, 0);
    mastGroup.add(pole);

    const cantilever = new THREE.Mesh(cantileverGeom, mastMat);
    cantilever.rotation.z = Math.PI * 0.5;
    cantilever.position.set(-1.55, 6.45, 0);
    mastGroup.add(cantilever);

    const stayRod = new THREE.Mesh(stayRodGeom, mastMat);
    stayRod.rotation.z = Math.PI * 0.4;
    stayRod.position.set(-1.6, 6.08, 0);
    mastGroup.add(stayRod);

    const dropper = new THREE.Mesh(dropperGeom, mastMat);
    dropper.position.set(0, 6.19, 0);
    mastGroup.add(dropper);

    worldGroup.add(mastGroup);
    catenaryMasts.push({ group: mastGroup, mat: mastMat });
  }

  const dummy = new THREE.Object3D();

  const update = (travelDistance: number) => {
    const steppeOffset = ((-travelDistance / (terrainSize / 22)) % 1 + 1) % 1;
    steppeAlbedo.offset.y = steppeOffset;
    steppeNormal.offset.y = steppeOffset;

    ballastAlbedo.offset.y = (travelDistance / 3.4) % 1;
    ballastNormal.offset.y = ballastAlbedo.offset.y;

    const sleeperShift = travelDistance % sleeperSpacing;
    for (let i = 0; i < sleeperCount; i++) {
      const z = i * sleeperSpacing - sleeperHalfSpan - sleeperShift;
      dummy.position.set(0, -0.075, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      sleepersInstanced.setMatrixAt(i, dummy.matrix);

      dummy.position.set(-0.717, -0.06, z);
      dummy.updateMatrix();
      clipsInstanced.setMatrixAt(i * 2, dummy.matrix);

      dummy.position.set(0.717, -0.06, z);
      dummy.updateMatrix();
      clipsInstanced.setMatrixAt(i * 2 + 1, dummy.matrix);
    }
    sleepersInstanced.instanceMatrix.needsUpdate = true;
    clipsInstanced.instanceMatrix.needsUpdate = true;

    if (grassInstanced.visible) {
      for (let i = 0; i < grassCount; i++) {
        const seed = grassSeeds[i];
        let z = (seed.zOffset - travelDistance) % grassSpanZ;
        if (z < -grassHalfZ) z += grassSpanZ;
        if (z > grassHalfZ) z -= grassSpanZ;
        const groundY = getSteppeGroundY(seed.x, z);
        dummy.position.set(seed.x, groundY - 0.02, z);
        dummy.rotation.set(0, seed.rotY, 0);
        dummy.scale.set(seed.sx, seed.sy, seed.sx);
        dummy.updateMatrix();
        grassInstanced.setMatrixAt(i, dummy.matrix);
      }
      grassInstanced.instanceMatrix.needsUpdate = true;
    }

    const mastShift = travelDistance % mastSpacing;
    for (let i = 0; i < mastCount; i++) {
      const z = 8 - i * mastSpacing - mastShift;
      const wrappedZ = z < -mastSpan + 8 ? z + mastSpan : z;
      catenaryMasts[i].group.position.z = wrappedZ;
      const fade = 1 - smoothstep(2.0, 7.5, wrappedZ);
      catenaryMasts[i].mat.opacity = fade;
      catenaryMasts[i].group.visible = fade > 0.02;
    }
  };

  update(0);
  return {
    worldGroup,
    grassInstanced,
    update,
    disposeExtra: () => {
      disposed = true;
      if (pmremEnvTex) pmremEnvTex.dispose();
    },
  };
}

function createSpeakerGrilleTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const cx = 256;
    const cy = 256;
    ctx.fillStyle = "#1c2c35";
    ctx.fillRect(0, 0, 512, 512);

    const coneGrad = ctx.createRadialGradient(cx, cy, 16, cx, cy, 210);
    coneGrad.addColorStop(0, "#384e5a");
    coneGrad.addColorStop(0.22, "#192830");
    coneGrad.addColorStop(0.65, "#253944");
    coneGrad.addColorStop(0.88, "#16232a");
    coneGrad.addColorStop(1, "#2c404b");
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 220, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#0e181d";
    const step = 10;
    for (let y = -205; y <= 205; y += step) {
      const rowOffset = Math.round(y / step) % 2 === 0 ? 0 : step * 0.5;
      for (let x = -205; x <= 205; x += step) {
        const px = cx + x + rowOffset;
        const py = cy + y;
        const dist = Math.hypot(px - cx, py - cy);
        if (dist < 200 && dist > 26) {
          ctx.beginPath();
          ctx.arc(px, py, 2.7, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    ctx.fillStyle = "#20343F";
    ctx.beginPath();
    ctx.arc(cx, cy, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#B8C9CB";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#F0F0EA";
    ctx.font = "700 11px Inter, Segoe UI, Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("PA · КТЖ", cx, cy);
  }

  return createConfiguredCanvasTexture(canvas, anisotropy);
}

function createRealisticInteriorAdCarriers(
  anisotropy: number,
  isMobile: boolean,
  initialCampaign: AdCampaignConfig
) {
  const group = new THREE.Group();
  group.name = "RealisticInteriorAdCarriers";

  const interactiveMeshes: { id: HotspotId; mesh: THREE.Mesh; frameMat: THREE.MeshStandardMaterial }[] = [];

  const brushedAluminumMat = new THREE.MeshStandardMaterial({
    color: 0xc8d2d4,
    metalness: 0.82,
    roughness: 0.24,
    envMapIntensity: 1.0,
  });

  const aisleRunner = new THREE.Mesh(
    new THREE.PlaneGeometry(0.56, 10.2),
    new THREE.MeshStandardMaterial({
      color: 0x20343f,
      roughness: 0.78,
      metalness: 0.05,
      envMapIntensity: 0.25,
    })
  );
  aisleRunner.rotation.x = -Math.PI * 0.5;
  aisleRunner.position.set(0, 1.057, 5.95);
  aisleRunner.receiveShadow = true;
  group.add(aisleRunner);

  const createFlushWallPoster = (
    id: HotspotId,
    width: number,
    height: number,
    texture: THREE.CanvasTexture
  ) => {
    const posterGroup = new THREE.Group();
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x20343f,
      metalness: 0.55,
      roughness: 0.32,
      emissive: new THREE.Color(0x000000),
    });

    const frameMesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.007), frameMat);
    posterGroup.add(frameMesh);

    const printMat = new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 0.38,
      metalness: 0.02,
      envMapIntensity: 0.35,
    });
    const printFace = new THREE.Mesh(
      new THREE.PlaneGeometry(width - 0.022, height - 0.022),
      printMat
    );
    printFace.position.z = 0.0042;
    printFace.userData.hotspotId = id;
    posterGroup.add(printFace);

    interactiveMeshes.push({ id, mesh: printFace, frameMat });
    return posterGroup;
  };

  // Preserve crisp close-up resolution on cabin posters while keeping GPU memory disciplined
  const mainPosterCanvas = document.createElement("canvas");
  mainPosterCanvas.width = isMobile ? 768 : 1024;
  mainPosterCanvas.height = isMobile ? 960 : 1280;
  const mainPosterTex = createConfiguredCanvasTexture(mainPosterCanvas, anisotropy);

  const covePosterCanvas = document.createElement("canvas");
  covePosterCanvas.width = isMobile ? 1024 : 1280;
  covePosterCanvas.height = isMobile ? 256 : 300;
  const covePosterTex = createConfiguredCanvasTexture(covePosterCanvas, anisotropy);

  const rightPierCanvas = document.createElement("canvas");
  rightPierCanvas.width = isMobile ? 512 : 768;
  rightPierCanvas.height = isMobile ? 680 : 1024;
  const rightPierTex = createConfiguredCanvasTexture(rightPierCanvas, anisotropy);

  const leftWallPoster = createFlushWallPoster("interior-poster", 0.46, 0.58, mainPosterTex);
  leftWallPoster.position.set(-1.243, 2.38, 8.62);
  leftWallPoster.rotation.y = Math.PI * 0.5;
  group.add(leftWallPoster);

  const upperCovePoster = createFlushWallPoster("interior-poster", 1.04, 0.16, covePosterTex);
  upperCovePoster.position.set(-1.242, 2.965, 7.46);
  upperCovePoster.rotation.y = Math.PI * 0.5;
  group.add(upperCovePoster);

  const rightWallPoster = createFlushWallPoster("interior-poster", 0.34, 0.46, rightPierTex);
  rightWallPoster.position.set(1.243, 2.38, 6.472);
  rightWallPoster.rotation.y = -Math.PI * 0.5;
  group.add(rightWallPoster);

  // 24-inch 16:9 Passenger Cabin LCD Video Monitor
  const videoGroup = new THREE.Group();
  videoGroup.position.set(0.0, 2.91, 4.15);

  const monitorFrameMat = new THREE.MeshStandardMaterial({
    color: 0x1c2d36,
    metalness: 0.65,
    roughness: 0.28,
    emissive: new THREE.Color(0x000000),
  });

  const monitorHousing = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.3, 0.026),
    monitorFrameMat
  );
  videoGroup.add(monitorHousing);

  const trimBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.524, 0.01, 0.028),
    brushedAluminumMat
  );
  trimBar.position.y = 0.15;
  videoGroup.add(trimBar);

  const bracketGeom = new THREE.CylinderGeometry(0.011, 0.011, 0.34, 12);
  const bracketL = new THREE.Mesh(bracketGeom, brushedAluminumMat);
  bracketL.position.set(-0.18, 0.31, 0);
  const bracketR = new THREE.Mesh(bracketGeom, brushedAluminumMat);
  bracketR.position.set(0.18, 0.31, 0);
  videoGroup.add(bracketL, bracketR);

  const videoStandbyCanvas = document.createElement("canvas");
  videoStandbyCanvas.width = isMobile ? 960 : 1280;
  videoStandbyCanvas.height = isMobile ? 540 : 720;
  const videoStandbyTex = createConfiguredCanvasTexture(videoStandbyCanvas, anisotropy);

  const screenFaceMat = new THREE.MeshStandardMaterial({
    map: videoStandbyTex,
    roughness: 0.18,
    metalness: 0.05,
    envMapIntensity: 0.36,
    emissiveMap: videoStandbyTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.42,
  });

  const screenPlaneGeom = new THREE.PlaneGeometry(0.49, 0.274);
  const screenFace = new THREE.Mesh(screenPlaneGeom, screenFaceMat);
  screenFace.position.z = 0.014;
  screenFace.userData.hotspotId = "video";
  videoGroup.add(screenFace);

  const screenBackFace = new THREE.Mesh(screenPlaneGeom, screenFaceMat);
  screenBackFace.position.z = -0.014;
  screenBackFace.rotation.y = Math.PI;
  screenBackFace.userData.hotspotId = "video";
  videoGroup.add(screenBackFace);

  interactiveMeshes.push({ id: "video", mesh: screenFace, frameMat: monitorFrameMat });
  group.add(videoGroup);

  // Recessed Circular Ceiling PA Speaker Units (shared geometries & materials)
  const speakerTexture = createSpeakerGrilleTexture(Math.min(anisotropy, 8));
  const speakerFrameMat = new THREE.MeshStandardMaterial({
    color: 0xc8d2d4,
    metalness: 0.78,
    roughness: 0.25,
    emissive: new THREE.Color(0x000000),
  });
  const speakerGrilleMat = new THREE.MeshStandardMaterial({
    map: speakerTexture,
    roughness: 0.45,
    metalness: 0.35,
    envMapIntensity: 0.6,
  });
  const speakerInnerMat = new THREE.MeshStandardMaterial({
    color: 0x20343f,
    metalness: 0.5,
    roughness: 0.4,
  });
  const screwMat = new THREE.MeshStandardMaterial({
    color: 0x20343f,
    metalness: 0.8,
    roughness: 0.3,
  });

  const bezelGeom = new THREE.CylinderGeometry(0.145, 0.138, 0.018, 32);
  const innerStepGeom = new THREE.CylinderGeometry(0.122, 0.122, 0.02, 32);
  const grilleGeom = new THREE.CircleGeometry(0.116, 32);
  const screwGeom = new THREE.CylinderGeometry(0.004, 0.004, 0.021, 8);

  const buildCeilingSpeakerUnit = (zCoord: number, isPrimary: boolean) => {
    const spkGroup = new THREE.Group();
    spkGroup.position.set(0.0, 3.393, zCoord);

    spkGroup.add(new THREE.Mesh(bezelGeom, speakerFrameMat));

    const innerStepCyl = new THREE.Mesh(innerStepGeom, speakerInnerMat);
    innerStepCyl.position.y = -0.001;
    spkGroup.add(innerStepCyl);

    const grilleDisk = new THREE.Mesh(grilleGeom, speakerGrilleMat);
    grilleDisk.rotation.x = Math.PI * 0.5;
    grilleDisk.position.y = -0.0115;
    grilleDisk.userData.hotspotId = "audio";
    spkGroup.add(grilleDisk);

    for (let a = 0; a < 4; a++) {
      const angle = a * (Math.PI * 0.5) + Math.PI * 0.25;
      const screw = new THREE.Mesh(screwGeom, screwMat);
      screw.position.set(Math.cos(angle) * 0.13, -0.001, Math.sin(angle) * 0.13);
      spkGroup.add(screw);
    }

    if (isPrimary) {
      interactiveMeshes.push({ id: "audio", mesh: grilleDisk, frameMat: speakerFrameMat });
    }
    return spkGroup;
  };

  group.add(buildCeilingSpeakerUnit(5.42, true));
  group.add(buildCeilingSpeakerUnit(7.42, false));

  const updateCampaignCarriers = (campaign: AdCampaignConfig, keyImg?: HTMLImageElement | null) => {
    const img = keyImg !== undefined ? keyImg : getCachedCampaignImage(campaign.keyVisual);
    drawInteriorPosterCanvas(mainPosterCanvas, campaign, "wallMain", img);
    mainPosterTex.needsUpdate = true;

    drawInteriorPosterCanvas(covePosterCanvas, campaign, "coveStrip", img);
    covePosterTex.needsUpdate = true;

    drawInteriorPosterCanvas(rightPierCanvas, campaign, "wallRight", img);
    rightPierTex.needsUpdate = true;

    drawVideoStandbyCanvas(videoStandbyCanvas, campaign, img);
    videoStandbyTex.needsUpdate = true;
  };

  updateCampaignCarriers(initialCampaign);

  return {
    group,
    interactiveMeshes,
    screenFaceMat,
    videoStandbyTex,
    updateCampaignCarriers,
  };
}

/**
 * Mounts the production-optimized Three.js + GSAP ScrollTrigger P3010 train engine.
 * Loaded lazily via dynamic import so Three.js is split out of the initial SSR/hydration JS bundle.
 */
export function mountHeroTrainScene(opts: MountHeroSceneOptions): HeroSceneController | null {
  const { section, container, heroCopyEl, hotspotEls, hotspots, sceneState } = opts;

  const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  sceneState.reducedMotion = mediaQuery.matches;
  if (mediaQuery.matches) {
    sceneState.introOffset = { x: 0, y: 0, z: 0 };
  }

  const isMobileInit = window.innerWidth <= 980;
  sceneState.isMobile = isMobileInit;
  sceneState.viewportW = container.clientWidth || window.innerWidth;
  sceneState.viewportH = Math.max(container.clientHeight || window.innerHeight, 1);

  let renderer: THREE.WebGLRenderer;
  try {
    const testCanvas = document.createElement("canvas");
    const gl =
      testCanvas.getContext("webgl2") ||
      testCanvas.getContext("webgl") ||
      testCanvas.getContext("experimental-webgl");
    if (!gl) {
      opts.onWebglError();
      return null;
    }

    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
  } catch {
    opts.onWebglError();
    return null;
  }

  // Adaptive Quality Manager (HIGH / MEDIUM / LOW with hysteresis, never oscillating)
  let currentQuality: QualityProfile;
  let grassInstancedRef: THREE.InstancedMesh | null = null;
  let sunLightRef: THREE.DirectionalLight | null = null;

  const applyQualityProfile = (profile: QualityProfile) => {
    currentQuality = profile;
    const nextDpr = Math.min(window.devicePixelRatio || 1, profile.maxDpr);
    renderer.setPixelRatio(nextDpr);
    renderer.setSize(sceneState.viewportW, sceneState.viewportH, false);
    renderer.shadowMap.enabled = profile.shadowsEnabled;
    if (sunLightRef) {
      sunLightRef.castShadow = profile.shadowsEnabled && sceneState.smoothedProgress < 0.36;
    }
    if (grassInstancedRef) {
      grassInstancedRef.visible = profile.grassVisible;
    }
  };

  const qualityMonitor = new AdaptiveQualityMonitor(isMobileInit, applyQualityProfile);
  currentQuality = qualityMonitor.getProfile();

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, currentQuality.maxDpr));
  renderer.setSize(sceneState.viewportW, sceneState.viewportH);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = mediaQuery.matches ? 1.04 : 0.45;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = currentQuality.shadowsEnabled;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.innerHTML = "";
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xdccaa8);
  scene.fog = new THREE.FogExp2(0xdccaa8, 0.0044);

  const camera = new THREE.PerspectiveCamera(
    isMobileInit ? 48 : 32,
    sceneState.viewportW / sceneState.viewportH,
    0.12,
    280
  );

  const maxAnisotropy = Math.min(
    renderer.capabilities.getMaxAnisotropy(),
    currentQuality.anisotropyCap
  );
  const envTexture = createSteppeDaylightEnvironment(renderer);
  scene.environment = envTexture;

  const {
    worldGroup: steppeWorld,
    grassInstanced,
    update: updateSteppeWorld,
    disposeExtra: disposeSteppeExtra,
  } = createKazakhstanSteppeWorld(
    isMobileInit,
    renderer,
    scene,
    maxAnisotropy,
    currentQuality.grassVisible
  );
  grassInstancedRef = grassInstanced;
  scene.add(steppeWorld);

  const initialCampaign = getAdCampaignById(sceneState.activeCampaignId);
  const {
    group: realisticCarriersGroup,
    interactiveMeshes,
    screenFaceMat,
    videoStandbyTex,
    updateCampaignCarriers,
  } = createRealisticInteriorAdCarriers(maxAnisotropy, isMobileInit, initialCampaign);
  realisticCarriersGroup.visible = false; // Culled during exterior overview until doorway approach
  scene.add(realisticCarriersGroup);

  // Golden-Hour Lighting Rig
  const hemiLight = new THREE.HemisphereLight(0xb6d0e2, 0xc4a874, 0.86);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffe5bd, 2.85);
  sunLight.position.set(26, 12.5, 34);
  sunLight.castShadow = currentQuality.shadowsEnabled;
  sunLight.shadow.mapSize.width = currentQuality.shadowMapSize;
  sunLight.shadow.mapSize.height = currentQuality.shadowMapSize;
  sunLight.shadow.camera.near = 6;
  sunLight.shadow.camera.far = 84;
  sunLight.shadow.camera.left = -16;
  sunLight.shadow.camera.right = 16;
  sunLight.shadow.camera.top = 12;
  sunLight.shadow.camera.bottom = -12;
  sunLight.shadow.bias = -0.0004;
  sunLight.shadow.normalBias = 0.015;
  sunLightRef = sunLight;
  scene.add(sunLight);

  const skyFillLight = new THREE.DirectionalLight(0xd6e4ee, 0.76);
  skyFillLight.position.set(-18, 9, 24);
  scene.add(skyFillLight);

  const steppeBounceLight = new THREE.DirectionalLight(0xd9b882, 0.44);
  steppeBounceLight.position.set(16, -4, 18);
  scene.add(steppeBounceLight);

  // Balanced Interior Cabin Luminaires (gated off completely during exterior & digital stages!)
  const cabinLights: THREE.PointLight[] = [];
  const cabinZPositions = [9.2, 7.6, 5.6, 4.3, 2.4];
  cabinZPositions.forEach((zPos) => {
    const light = new THREE.PointLight(0xfff6e6, 0.0, 7.2, 1.45);
    light.position.set(0, 2.82, zPos);
    light.visible = false;
    scene.add(light);
    cabinLights.push(light);
  });

  // Bounded LRU Exterior Atlas Cache (zero persistent memory growth across 20+ campaign switches)
  const exteriorAtlasSize = currentQuality.exteriorAtlasSize;
  const maxCachedAtlases = isMobileInit ? 3 : 5;
  let bodyBaseImage: CanvasImageSource | null = null;
  let bodyPbrMat: THREE.MeshStandardMaterial | null = null;
  let liveBodyCanvas: HTMLCanvasElement | null = null;
  let prevBodyCanvas: HTMLCanvasElement | null = null;
  let liveBodyTex: THREE.CanvasTexture | null = null;
  let bodyFadeTween: gsap.core.Tween | null = null;
  const exteriorAtlasCache = new Map<AdCampaignId, { canvas: HTMLCanvasElement; hasPhoto: boolean }>();

  const getOrBuildExteriorAtlas = (
    campaign: AdCampaignConfig,
    keyImg: HTMLImageElement | null
  ): HTMLCanvasElement | null => {
    if (!bodyBaseImage) return null;
    const cached = exteriorAtlasCache.get(campaign.id);
    if (cached && (cached.hasPhoto || !keyImg)) {
      // Refresh LRU insertion order
      exteriorAtlasCache.delete(campaign.id);
      exteriorAtlasCache.set(campaign.id, cached);
      return cached.canvas;
    }

    if (cached) {
      cached.canvas.width = 0;
      cached.canvas.height = 0;
      exteriorAtlasCache.delete(campaign.id);
    }

    // Evict oldest canvas if LRU capacity reached
    while (exteriorAtlasCache.size >= maxCachedAtlases) {
      const oldestKey = exteriorAtlasCache.keys().next().value as AdCampaignId | undefined;
      if (!oldestKey) break;
      const oldEntry = exteriorAtlasCache.get(oldestKey);
      if (oldEntry) {
        oldEntry.canvas.width = 0;
        oldEntry.canvas.height = 0;
      }
      exteriorAtlasCache.delete(oldestKey);
    }

    const built = renderExteriorCampaignAtlas(bodyBaseImage, campaign, exteriorAtlasSize, keyImg);
    exteriorAtlasCache.set(campaign.id, { canvas: built, hasPhoto: Boolean(keyImg) });
    return built;
  };

  let isDisposed = false;

  const applyExteriorCampaign = (
    campaign: AdCampaignConfig,
    animateFade: boolean,
    keyImg: HTMLImageElement | null = getCachedCampaignImage(campaign.keyVisual)
  ) => {
    if (!liveBodyCanvas || !liveBodyTex || !bodyPbrMat) return;
    const targetAtlas = getOrBuildExteriorAtlas(campaign, keyImg);
    if (!targetAtlas) return;

    const liveCtx = liveBodyCanvas.getContext("2d");
    if (!liveCtx) return;

    if (bodyFadeTween) {
      bodyFadeTween.kill();
      bodyFadeTween = null;
    }

    if (!animateFade || sceneState.reducedMotion || !prevBodyCanvas) {
      liveCtx.globalAlpha = 1;
      liveCtx.drawImage(targetAtlas, 0, 0, exteriorAtlasSize, exteriorAtlasSize);
      liveBodyTex.needsUpdate = true;
      return;
    }

    const prevCtx = prevBodyCanvas.getContext("2d");
    if (!prevCtx) {
      liveCtx.drawImage(targetAtlas, 0, 0, exteriorAtlasSize, exteriorAtlasSize);
      liveBodyTex.needsUpdate = true;
      return;
    }

    prevCtx.globalAlpha = 1;
    prevCtx.drawImage(liveBodyCanvas, 0, 0, exteriorAtlasSize, exteriorAtlasSize);

    const blendState = { alpha: 0 };
    bodyFadeTween = gsap.to(blendState, {
      alpha: 1,
      duration: 0.36,
      ease: "power2.out",
      onUpdate: () => {
        if (isDisposed || !liveBodyTex || !prevBodyCanvas) return;
        liveCtx.globalAlpha = 1;
        liveCtx.drawImage(prevBodyCanvas, 0, 0, exteriorAtlasSize, exteriorAtlasSize);
        liveCtx.globalAlpha = blendState.alpha;
        liveCtx.drawImage(targetAtlas, 0, 0, exteriorAtlasSize, exteriorAtlasSize);
        liveCtx.globalAlpha = 1;
        liveBodyTex.needsUpdate = true;
      },
      onComplete: () => {
        bodyFadeTween = null;
      },
    });
  };

  const syncCampaignAssetsWithPhoto = (campaign: AdCampaignConfig, animateFade: boolean) => {
    const cachedImg = getCachedCampaignImage(campaign.keyVisual);
    applyExteriorCampaign(campaign, animateFade, cachedImg);
    updateCampaignCarriers(campaign, cachedImg);

    if (!cachedImg) {
      void loadCampaignImage(campaign.keyVisual).then((img) => {
        if (isDisposed || !img) return;
        if (sceneState.activeCampaignId === campaign.id) {
          applyExteriorCampaign(campaign, false, img);
          updateCampaignCarriers(campaign, img);
        }
      });
    }
  };

  syncCampaignAssetsWithPhoto(initialCampaign, false);

  // Lazy HTMLVideoElement + single reusable THREE.VideoTexture for Stage 04 monitor
  let videoEl: HTMLVideoElement | null = null;
  let videoTex: THREE.VideoTexture | null = null;
  let loadedVideoSrc: string | null = null;

  const bindVideoTexture = (tex: THREE.VideoTexture | null) => {
    if (tex) {
      screenFaceMat.map = tex;
      screenFaceMat.emissiveMap = tex;
      screenFaceMat.emissiveIntensity = 0.56;
    } else {
      screenFaceMat.map = videoStandbyTex;
      screenFaceMat.emissiveMap = videoStandbyTex;
      screenFaceMat.emissiveIntensity = 0.42;
    }
    screenFaceMat.needsUpdate = true;
  };

  const playCabinVideo = async (src: string, restart = false): Promise<boolean> => {
    if (typeof document === "undefined" || isDisposed) return false;

    if (!videoEl) {
      const v = document.createElement("video");
      v.muted = true;
      v.defaultMuted = true;
      v.playsInline = true;
      v.setAttribute("playsinline", "");
      v.setAttribute("muted", "");
      v.loop = true;
      v.preload = "none";
      v.crossOrigin = "anonymous";
      videoEl = v;
    }

    videoEl.muted = true;
    if (loadedVideoSrc !== src) {
      videoEl.src = src;
      loadedVideoSrc = src;
      videoEl.load();
    } else if (restart) {
      try {
        videoEl.currentTime = 0;
      } catch {
        // Ignore seek before ready
      }
    }

    if (!videoTex) {
      const tex = new THREE.VideoTexture(videoEl);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      videoTex = tex;
    }

    bindVideoTexture(videoTex);

    try {
      await videoEl.play();
      return true;
    } catch {
      return false;
    }
  };

  const pauseCabinVideo = () => {
    if (videoEl && !videoEl.paused) {
      videoEl.pause();
    }
  };

  const stopCabinVideo = () => {
    if (videoEl) {
      videoEl.pause();
      try {
        videoEl.currentTime = 0;
      } catch {
        // Ignore seek before ready
      }
    }
    bindVideoTexture(null);
  };

  // Load Meshopt + WebP optimized P3010 GLB (1,074.9 KB vs 4,154.5 KB, 50% less VRAM)
  const wheelMeshes: THREE.Object3D[] = [];
  const carBodySuspensionMeshes: { mesh: THREE.Object3D; baseY: number }[] = [];
  const slidingDoorsLeft: { mesh: THREE.Object3D; baseZ: number }[] = [];
  const slidingDoorsRight: { mesh: THREE.Object3D; baseZ: number }[] = [];
  const glassMaterials: THREE.MeshStandardMaterial[] = [];
  const occlusionMeshes: THREE.Mesh[] = [];
  let trainModelRoot: THREE.Object3D | null = null;

  const gltfLoader = new GLTFLoader();
  gltfLoader.setMeshoptDecoder(MeshoptDecoder);
  gltfLoader.load(
    "/models/ks_3010_opt.glb?v=5",
    (gltf) => {
      if (isDisposed) return;
      const trainModel = gltf.scene;
      trainModelRoot = trainModel;

      trainModel.traverse((child) => {
        if (/^w_[1-6]$/.test(child.name)) {
          wheelMeshes.push(child);
        } else if (
          child.name === "Body_1" ||
          child.name === "Body_2" ||
          child.name === "Center_Section"
        ) {
          carBodySuspensionMeshes.push({ mesh: child, baseY: child.position.y });
        }

        if (child.name === "dl_4" || child.name === "ldgl_3") {
          slidingDoorsLeft.push({ mesh: child, baseZ: child.position.z });
        } else if (child.name === "dr_3" || child.name === "rdgl_4") {
          slidingDoorsRight.push({ mesh: child, baseZ: child.position.z });
        }

        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          const isInteriorMesh = child.name === "Interior_1" || child.name === "Interior_2";
          // Never frustum-cull quantized train car meshes (prevents rear interior blinking on aisle shots)
          mesh.frustumCulled = false;
          // Never rasterize 11,566 interior triangles into the exterior sun shadow map
          mesh.castShadow = !isInteriorMesh;
          mesh.receiveShadow = true;

          if (child.name === "Interior_1" || child.name === "Body_1") {
            occlusionMeshes.push(mesh);
          }

          const mat = mesh.material as THREE.MeshStandardMaterial;
          if (!mat) return;

          if (mat.map) {
            mat.map.colorSpace = THREE.SRGBColorSpace;
            mat.map.anisotropy = maxAnisotropy;
          }
          for (const dataTex of [mat.normalMap, mat.roughnessMap, mat.metalnessMap, mat.aoMap]) {
            if (dataTex) {
              dataTex.colorSpace = THREE.NoColorSpace;
              dataTex.anisotropy = Math.min(maxAnisotropy, 4);
            }
          }

          if (mat.name === "Body_PBR") {
            mat.color.setHex(0xffffff);
            mat.envMapIntensity = 1.45;
            mat.aoMapIntensity = 0.56;
            mat.roughness = 0.88;
            mat.metalness = 0.72;
            if (mat.normalScale) mat.normalScale.set(1.05, 1.05);

            if (!bodyPbrMat && mat.map?.image) {
              bodyPbrMat = mat;
              bodyBaseImage = mat.map.image as CanvasImageSource;

              liveBodyCanvas = document.createElement("canvas");
              liveBodyCanvas.width = exteriorAtlasSize;
              liveBodyCanvas.height = exteriorAtlasSize;

              prevBodyCanvas = document.createElement("canvas");
              prevBodyCanvas.width = exteriorAtlasSize;
              prevBodyCanvas.height = exteriorAtlasSize;

              liveBodyTex = new THREE.CanvasTexture(liveBodyCanvas);
              liveBodyTex.flipY = false;
              liveBodyTex.colorSpace = THREE.SRGBColorSpace;
              liveBodyTex.anisotropy = maxAnisotropy;
              liveBodyTex.minFilter = THREE.LinearMipmapLinearFilter;
              liveBodyTex.magFilter = THREE.LinearFilter;

              const currentCamp = getAdCampaignById(sceneState.activeCampaignId);
              syncCampaignAssetsWithPhoto(currentCamp, false);
              mat.map = liveBodyTex;
              mat.needsUpdate = true;
            } else if (liveBodyTex && mat.map !== liveBodyTex) {
              mat.map = liveBodyTex;
              mat.needsUpdate = true;
            }
          } else if (mat.name === "Interior_PBR") {
            mat.color.setHex(0xd4dad8);
            mat.envMapIntensity = 0.58;
            mat.aoMapIntensity = 0.92;
            mat.roughness = 0.88;
            if (mat.normalScale) mat.normalScale.set(0.95, 0.95);
          } else if (mat.name === "Glass_PBR") {
            mesh.castShadow = false;
            mat.color.setHex(0x283d4a);
            mat.transparent = true;
            mat.opacity = 0.52;
            mat.roughness = 0.06;
            mat.metalness = 0.24;
            mat.envMapIntensity = 2.2;
            mat.depthWrite = false;
            mat.side = THREE.DoubleSide;
            mesh.renderOrder = 2;
            if (!glassMaterials.includes(mat)) {
              glassMaterials.push(mat);
            }
          } else if (mat.name === "Interior_Lights_PBR") {
            mesh.castShadow = false;
            mat.color.setHex(0xeee8da);
            mat.emissive = new THREE.Color(0xfff5e0);
            mat.emissiveIntensity = 0.58;
          }
        }
      });

      // Interior-only rear cab bulkhead shield behind Interior_2's cab door (Z=-11.25)
      // so the backface of Body_2's exterior nose (Z=-13.19) can never bleed into the aisle view.
      const rearCabShield = new THREE.Mesh(
        new THREE.PlaneGeometry(2.38, 2.2),
        new THREE.MeshStandardMaterial({
          color: 0xd0d5d3,
          roughness: 0.9,
          metalness: 0.04,
          side: THREE.FrontSide,
        })
      );
      rearCabShield.position.set(0, 2.22, -11.42);
      rearCabShield.frustumCulled = false;
      rearCabShield.castShadow = false;
      rearCabShield.receiveShadow = true;
      trainModel.add(rearCabShield);

      scene.add(trainModel);
      opts.onLoaded();

      if (!sceneState.reducedMotion) {
        gsap.to(renderer, {
          toneMappingExposure: 1.04,
          duration: 0.9,
          ease: "power2.out",
        });
        gsap.to(sceneState.introOffset, {
          x: 0,
          y: 0,
          z: 0,
          duration: 1.15,
          ease: "power3.out",
        });
      } else {
        renderer.toneMappingExposure = 1.04;
        sceneState.introOffset = { x: 0, y: 0, z: 0 };
      }
    },
    undefined,
    (err) => {
      console.error("Failed to load optimized 3D train model:", err);
      if (!isDisposed) opts.onWebglError();
    }
  );

  // Pointer & Click Raycasting
  const raycaster = new THREE.Raycaster();
  const occlusionRaycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();
  const carrierMeshObjects = interactiveMeshes.map((item) => item.mesh);

  const onPointerMove = (e: PointerEvent) => {
    const rect = renderer.domElement.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
    const ny = -((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 + 1;
    sceneState.pointerParallax.targetX = nx;
    sceneState.pointerParallax.targetY = -ny;

    if (sceneState.scrollProgress >= 0.44 && sceneState.scrollProgress < 0.8) {
      pointerNDC.set(nx, ny);
      raycaster.setFromCamera(pointerNDC, camera);
      const hits = raycaster.intersectObjects(carrierMeshObjects, false);
      const hitId = (hits[0]?.object?.userData?.hotspotId as HotspotId | undefined) ?? null;
      if (sceneState.hoveredHotspotId !== hitId) {
        sceneState.hoveredHotspotId = hitId;
        opts.onHoverHotspotChange(hitId);
        renderer.domElement.style.cursor = hitId ? "pointer" : "";
      }
    } else if (sceneState.hoveredHotspotId !== null) {
      sceneState.hoveredHotspotId = null;
      opts.onHoverHotspotChange(null);
      renderer.domElement.style.cursor = "";
    }
  };

  const onCanvasClick = (e: MouseEvent) => {
    const pNow = sceneState.scrollProgress;
    if (pNow < 0.44 || pNow >= 0.8) return;

    const rect = renderer.domElement.getBoundingClientRect();
    pointerNDC.set(
      ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1,
      -((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 + 1
    );
    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObjects(carrierMeshObjects, false);
    const hitId = hits[0]?.object?.userData?.hotspotId as HotspotId | undefined;
    if (hitId) {
      opts.onCarrierClick(hitId);
    }
  };

  window.addEventListener("pointermove", onPointerMove, { passive: true });
  renderer.domElement.addEventListener("click", onCanvasClick);

  // Cached viewport dimensions — ZERO layout reads inside renderFrame!
  const handleResize = () => {
    if (!container || isDisposed) return;
    const w = container.clientWidth || window.innerWidth;
    const h = Math.max(container.clientHeight || window.innerHeight, 1);
    const isMob = window.innerWidth <= 980;
    sceneState.isMobile = isMob;
    sceneState.viewportW = w;
    sceneState.viewportH = h;

    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, currentQuality.maxDpr));
    renderer.setSize(w, h);
  };
  window.addEventListener("resize", handleResize, { passive: true });

  // Visibility-Driven Loop Control (respects pinned ScrollTrigger active state + pin-spacer bounds!)
  let isSectionIntersecting = true;
  let isTabVisible = !document.hidden;
  let isLoopActive = false;
  let rafId = 0;

  const clock = new THREE.Clock();
  const WHEEL_RADIUS = 0.385575;
  const BASE_CRUISE_SPEED = 11.2;

  // Pre-allocated scratch vectors/tuples (ZERO per-frame object allocations in hot loop!)
  const projVec = new THREE.Vector3();
  const hsWorldVec = new THREE.Vector3();
  const rayDirVec = new THREE.Vector3();
  const hsNormalVec = new THREE.Vector3();
  const toCamVec = new THREE.Vector3();
  const lastRaycastCamPos = new THREE.Vector3(999, 999, 999);
  const posOut: [number, number, number] = [0, 0, 0];
  const targetOut: [number, number, number] = [0, 0, 0];
  const cachedOcclusion = new Map<HotspotId, boolean>();

  let frameCounter = 0;
  let fpsAccum = 0;
  let fpsFrames = 0;
  let currentFps = 60;

  const renderFrame = () => {
    if (isDisposed || !isLoopActive) return;
    rafId = requestAnimationFrame(renderFrame);

    const nowMs = performance.now();
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.getElapsedTime();
    frameCounter += 1;

    // Track rolling FPS & adaptive quality with hysteresis
    qualityMonitor.recordFrame(dt, nowMs);
    fpsAccum += dt;
    fpsFrames += 1;
    if (fpsAccum >= 0.5) {
      currentFps = Math.round(fpsFrames / fpsAccum);
      fpsAccum = 0;
      fpsFrames = 0;
    }

    const st = sceneState;
    const prevSmoothed = st.smoothedProgress;
    st.smoothedProgress = lerp(st.smoothedProgress, st.scrollProgress, 0.14);
    const p = st.smoothedProgress;
    const scrollVelocityBoost = Math.abs(p - prevSmoothed) * 180;

    const isDigitalStage = p >= 0.8;
    const isInside = p >= 0.44 && !isDigitalStage;

    // Doors open completely BEFORE camera passes doorway plane (0.24 -> 0.35)
    const doorOpenFactor = smoothstep(0.24, 0.35, p);
    // Smooth lighting & glass transition as camera physically enters vestibule (0.32 -> 0.44)
    const interiorFactor = smoothstep(0.32, 0.44, p);

    // Stage-Aware Culling & Light/Shadow Gating (never hides the train model or rear interior!)
    steppeWorld.visible = true;
    if (trainModelRoot) {
      trainModelRoot.visible = true;
    }
    realisticCarriersGroup.visible = p >= 0.25;

    // Gate interior point lights off on exterior, full warm balance inside cabin
    const cabinLightsActive = interiorFactor > 0.02;
    const targetCabinIntensity = lerp(0.0, 0.88, interiorFactor);
    for (let i = 0; i < cabinLights.length; i++) {
      cabinLights[i].visible = cabinLightsActive;
      if (cabinLightsActive) {
        cabinLights[i].intensity = targetCabinIntensity;
      }
    }

    // Gate exterior sun shadow pass off once fully inside the cabin
    sunLight.castShadow = currentQuality.shadowsEnabled && p < 0.44;

    // 1. Physical Train Movement & Wheel Rotation (gentle cruise on exterior & cabin windows)
    if (!st.reducedMotion) {
      const currentSpeed = BASE_CRUISE_SPEED + scrollVelocityBoost;
      st.travelDistance += currentSpeed * dt;
      const wheelAngle = st.travelDistance / WHEEL_RADIUS;

      if (p < 0.48) {
        for (let i = 0; i < wheelMeshes.length; i++) {
          wheelMeshes[i].rotation.x = wheelAngle;
        }
        const suspOffset = Math.sin(elapsed * 9.5) * 0.0009 + Math.cos(elapsed * 14.2) * 0.0005;
        for (let i = 0; i < carBodySuspensionMeshes.length; i++) {
          const item = carBodySuspensionMeshes[i];
          item.mesh.position.y = item.baseY + suspOffset;
        }
      }

      if (!isDigitalStage) {
        updateSteppeWorld(st.travelDistance);
      }
    }

    const keyframes = st.isMobile ? MOBILE_JOURNEY_KEYFRAMES : DESKTOP_JOURNEY_KEYFRAMES;
    const fov = interpolateKeyframes(keyframes, p, posOut, targetOut);

    // Gentle poster focus zoom strictly inside Stage 03 (0.45..0.60)
    const inInteriorStage = p >= 0.45 && p <= 0.6;
    const desiredZoom = inInteriorStage ? st.targetPosterZoom : 0;
    st.posterZoom = lerp(st.posterZoom, desiredZoom, 0.1);
    const pz = st.posterZoom;

    const camPosX = lerp(posOut[0], st.isMobile ? -0.08 : -0.18, pz);
    const camPosY = lerp(posOut[1], 2.38, pz);
    const camPosZ = lerp(posOut[2], 8.64, pz);
    const camTargetX = lerp(targetOut[0], -1.24, pz);
    const camTargetY = lerp(targetOut[1], 2.38, pz);
    const camTargetZ = lerp(targetOut[2], 8.62, pz);
    const camFov = lerp(fov, st.isMobile ? 43 : 35, pz);

    // Physical sliding doors (dl_4 / ldgl_3 slide +Z, dr_3 / rdgl_4 slide -Z by 0.68m = 1.36m clear doorway!)
    const doorShift = doorOpenFactor * 0.68;
    for (let i = 0; i < slidingDoorsLeft.length; i++) {
      slidingDoorsLeft[i].mesh.position.z = slidingDoorsLeft[i].baseZ + doorShift;
    }
    for (let i = 0; i < slidingDoorsRight.length; i++) {
      slidingDoorsRight[i].mesh.position.z = slidingDoorsRight[i].baseZ - doorShift;
    }
    const targetGlassOpacity = lerp(0.52, 0.15, interiorFactor);
    for (let i = 0; i < glassMaterials.length; i++) {
      glassMaterials[i].opacity = targetGlassOpacity;
    }

    sunLight.intensity = lerp(2.85, 0.85, interiorFactor);
    hemiLight.intensity = lerp(0.86, 0.52, interiorFactor);
    skyFillLight.intensity = lerp(0.76, 0.28, interiorFactor);
    steppeBounceLight.intensity = lerp(0.44, 0.12, interiorFactor);

    for (let i = 0; i < interactiveMeshes.length; i++) {
      const item = interactiveMeshes[i];
      const isHighlighted =
        st.activeHotspotId === item.id || st.hoveredHotspotId === item.id;
      item.frameMat.emissive.setHex(isHighlighted ? 0x1a333c : 0x000000);
    }

    if (heroCopyEl) {
      const copyFade = 1 - smoothstep(0.08, 0.16, p);
      const copyShiftY = -smoothstep(0.08, 0.16, p) * 20;
      heroCopyEl.style.opacity = copyFade.toFixed(3);
      heroCopyEl.style.transform = `translate3d(0, ${copyShiftY.toFixed(1)}px, 0)`;
      heroCopyEl.style.pointerEvents = copyFade < 0.25 ? "none" : "auto";
    }

    st.pointerParallax.x = lerp(st.pointerParallax.x, st.pointerParallax.targetX, 0.07);
    st.pointerParallax.y = lerp(st.pointerParallax.y, st.pointerParallax.targetY, 0.07);
    const lookOffsetX = !st.reducedMotion
      ? -st.pointerParallax.x * lerp(0.05, 0.11, interiorFactor) * (1 - pz * 0.65)
      : 0;
    const lookOffsetY = !st.reducedMotion
      ? -st.pointerParallax.y * lerp(0.025, 0.06, interiorFactor) * (1 - pz * 0.65)
      : 0;

    camera.position.set(
      camPosX + st.introOffset.x,
      camPosY + st.introOffset.y,
      camPosZ + st.introOffset.z
    );
    camera.lookAt(camTargetX + lookOffsetX, camTargetY + lookOffsetY, camTargetZ);
    if (Math.abs(camera.fov - camFov) > 0.04) {
      camera.fov = camFov;
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();

    // Project 3D Hotspots using CACHED viewportW/viewportH (zero DOM layout reads!)
    const cw = st.viewportW;
    const ch = st.viewportH;
    const shouldRefreshRaycast =
      frameCounter % 4 === 0 && camera.position.distanceToSquared(lastRaycastCamPos) > 0.00025;
    if (shouldRefreshRaycast) {
      lastRaycastCamPos.copy(camera.position);
    }

    for (let i = 0; i < hotspots.length; i++) {
      const hs = hotspots[i];
      const btn = hotspotEls[hs.id];
      if (!btn) continue;

      if (hs.scene === "digital" || isDigitalStage || (hs.id === "video" && st.isCabinVideoPlaying)) {
        if (btn.style.display !== "none") btn.style.display = "none";
        continue;
      }

      const showInCurrentMode = isInside
        ? hs.scene === "interior" && st.activeHotspotId === hs.id
        : hs.scene === "exterior" && p >= 0.12 && p < 0.26;

      if (!showInCurrentMode) {
        if (btn.style.display !== "none") btn.style.display = "none";
        continue;
      }

      hsWorldVec.set(hs.position3D[0], hs.position3D[1], hs.position3D[2]);
      const distToCamera = camera.position.distanceTo(hsWorldVec);

      hsNormalVec.set(hs.normal3D[0], hs.normal3D[1], hs.normal3D[2]).normalize();
      toCamVec.subVectors(camera.position, hsWorldVec).normalize();
      if (hsNormalVec.dot(toCamVec) < 0.08 || distToCamera > 12.0) {
        if (btn.style.display !== "none") btn.style.display = "none";
        continue;
      }

      let isOccluded = cachedOcclusion.get(hs.id) ?? false;
      if (isInside && occlusionMeshes.length > 0 && (shouldRefreshRaycast || !cachedOcclusion.has(hs.id))) {
        rayDirVec.subVectors(hsWorldVec, camera.position).normalize();
        occlusionRaycaster.set(camera.position, rayDirVec);
        occlusionRaycaster.near = 0.08;
        occlusionRaycaster.far = Math.max(0.1, distToCamera - 0.08);
        isOccluded = occlusionRaycaster.intersectObjects(occlusionMeshes, false).length > 0;
        cachedOcclusion.set(hs.id, isOccluded);
      }

      if (isOccluded) {
        if (btn.style.display !== "none") btn.style.display = "none";
        continue;
      }

      projVec.copy(hsWorldVec).project(camera);
      const x = (projVec.x * 0.5 + 0.5) * cw;
      const y = (-projVec.y * 0.5 + 0.5) * ch;
      const inFront =
        projVec.z < 0.992 &&
        projVec.z > -1.0 &&
        x > 40 &&
        x < cw - 40 &&
        y > 60 &&
        y < ch - 80;

      if (inFront) {
        btn.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
        if (btn.style.display !== "inline-flex") btn.style.display = "inline-flex";
      } else if (btn.style.display !== "none") {
        btn.style.display = "none";
      }
    }

    renderer.render(scene, camera);

    if (frameCounter % 30 === 0 && typeof window !== "undefined") {
      (window as unknown as Record<string, unknown>).__PROMOTION_3D_METRICS__ = {
        fps: currentFps,
        qualityTier: currentQuality.tier as QualityTier,
        dpr: renderer.getPixelRatio(),
        drawCalls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        geometries: renderer.info.memory.geometries,
        textures: renderer.info.memory.textures,
        activeCampaignId: st.activeCampaignId,
        scrollProgress: Number(st.scrollProgress.toFixed(3)),
        isScrollTriggerActive: st.isScrollTriggerActive,
        isLoopActive,
      };
    }
  };

  const syncLoopState = () => {
    // NEVER pause while Hero ScrollTrigger is active (pinned scroll journey in either direction!)
    const shouldRun =
      !isDisposed &&
      isTabVisible &&
      (sceneState.isScrollTriggerActive || isSectionIntersecting);

    if (shouldRun && !isLoopActive) {
      isLoopActive = true;
      clock.getDelta();
      qualityMonitor.resetWindow();
      rafId = requestAnimationFrame(renderFrame);
    } else if (!shouldRun && isLoopActive) {
      isLoopActive = false;
      cancelAnimationFrame(rafId);
      pauseCabinVideo();
      opts.onSceneHiddenPause();
    }
  };

  // Observe the GSAP pin-spacer wrapper if present (covers the full pinned scroll travel),
  // falling back to section itself so IntersectionObserver never prematurely reports offscreen.
  const observeTarget =
    section.parentElement && section.parentElement.classList.contains("pin-spacer")
      ? section.parentElement
      : section;

  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      const entry = entries[0];
      isSectionIntersecting = Boolean(entry?.isIntersecting);
      syncLoopState();
    },
    { rootMargin: "320px 0px" }
  );
  intersectionObserver.observe(observeTarget);

  const onVisibilityChange = () => {
    isTabVisible = !document.hidden;
    syncLoopState();
  };
  document.addEventListener("visibilitychange", onVisibilityChange);

  syncLoopState();

  return {
    applyCampaign: (campaign, animateFade) => {
      syncCampaignAssetsWithPhoto(campaign, animateFade);
    },
    playCabinVideo,
    pauseCabinVideo,
    stopCabinVideo,
    notifyScrollActivity: () => {
      syncLoopState();
    },
    dispose: () => {
      isDisposed = true;
      isLoopActive = false;
      cancelAnimationFrame(rafId);
      if (bodyFadeTween) bodyFadeTween.kill();
      intersectionObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("click", onCanvasClick);

      if (videoEl) {
        videoEl.pause();
        videoEl.removeAttribute("src");
        videoEl.load();
        videoEl = null;
      }
      if (videoTex) {
        videoTex.dispose();
        videoTex = null;
      }
      loadedVideoSrc = null;

      exteriorAtlasCache.forEach((entry) => {
        entry.canvas.width = 0;
        entry.canvas.height = 0;
      });
      exteriorAtlasCache.clear();
      if (liveBodyCanvas) {
        liveBodyCanvas.width = 0;
        liveBodyCanvas.height = 0;
      }
      if (prevBodyCanvas) {
        prevBodyCanvas.width = 0;
        prevBodyCanvas.height = 0;
      }
      if (liveBodyTex) liveBodyTex.dispose();

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          const materials = Array.isArray(m.material) ? m.material : [m.material];
          materials.forEach((mat) => {
            if (!mat) return;
            for (const key of Object.keys(mat)) {
              const val = (mat as unknown as Record<string, unknown>)[key];
              if (val && typeof val === "object" && "isTexture" in val) {
                (val as THREE.Texture).dispose();
              }
            }
            mat.dispose();
          });
        }
      });
      disposeSteppeExtra();
      envTexture.dispose();
      renderer.dispose();
    },
  };
}
