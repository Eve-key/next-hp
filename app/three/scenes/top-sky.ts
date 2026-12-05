import type * as THREE from "three";
import type { SceneFactory } from "../types";

/** TOP ヒーローの星空。設定は持たない */
export type TopSkyOptions = Record<string, never>;

const FOV = 55;
const SKY_DISTANCE = 400;
/** 星を撒く範囲（視線方向の接平面での半径）。回転・横長の画面でも端が切れないよう広めにとる */
const SKY_RADIUS = 1.9;
const STAR_COUNT = 4200;
const BAND_COUNT = 4800;
const HAZE_COUNT = 260;
const FIREFLY_COUNT = 64;
const SHOOT_DEPTH = 100;

/** sRGB の色をそのままシェーダーに渡す（色空間の変換をしない） */
function rgb(hex: number): [number, number, number] {
  return [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
}

const MOON = rgb(0xf2eee0);
const STAR = rgb(0xe8c872);
const ICE = rgb(0xcfdcff);
const BAND_COLORS = [rgb(0xb9c6f2), rgb(0xcdb9ee), rgb(0xe8d9b0), rgb(0x9fb4e8)];

/** 0〜1 の正規乱数っぽい値（中心に寄る） */
function gauss() {
  return (Math.random() + Math.random() + Math.random() + Math.random() - 2) / 2;
}

const skyVertex = /* glsl */ `
  attribute vec3 aColor;
  attribute vec4 aInfo; // size(px), phase, twinkle speed, brightness
  uniform float uTime;
  uniform float uPixelRatio;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vSoft;

  void main() {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    float wave = sin(uTime * aInfo.z + aInfo.y);
    float twinkle = 0.62 + 0.38 * wave * (0.6 + 0.4 * sin(uTime * aInfo.z * 0.37 + aInfo.y * 1.7));
    gl_PointSize = aInfo.x * uPixelRatio * (0.9 + 0.1 * twinkle);
    vAlpha = aInfo.w * twinkle;
    vColor = aColor;
    // 大きな粒（天の川のもや）は芯を持たない柔らかい光にする
    vSoft = smoothstep(20.0, 40.0, aInfo.x);
  }
`;

const skyFragment = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vSoft;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d2 = dot(c, c) * 4.0;
    if (d2 > 1.0) discard;
    float core = exp(-d2 * 14.0) * (1.0 - vSoft);
    float halo = exp(-d2 * 3.5) * mix(0.28, 1.0, vSoft);
    float a = (core + halo) * (1.0 - d2) * vAlpha;
    gl_FragColor = vec4(mix(vColor, vec3(1.0), core * 0.35), a);
  }
`;

const fireflyVertex = /* glsl */ `
  attribute vec4 aInfo; // phase, drift speed, size(px at depth 10), pulse speed
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uTanHalf;
  uniform float uAspect;
  varying float vAlpha;

  void main() {
    float depth = position.z;
    float t = uTime * aInfo.y + aInfo.x;
    float nx = position.x + 0.07 * sin(t * 0.7) + 0.025 * sin(t * 1.9 + 1.3);
    float ny = position.y + 0.07 * sin(t * 0.5 + 2.0) + 0.02 * sin(t * 2.3);
    vec3 world = vec3(nx * depth * uTanHalf * uAspect, ny * depth * uTanHalf, -depth);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(world, 1.0);
    float pulse = 0.5 + 0.5 * sin(uTime * aInfo.w + aInfo.x * 3.0);
    vAlpha = 0.12 + 0.88 * pulse * pulse;
    gl_PointSize = aInfo.z * uPixelRatio * (10.0 / depth) * (0.75 + 0.25 * pulse);
  }
`;

const fireflyFragment = /* glsl */ `
  uniform vec3 uColor;
  varying float vAlpha;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d2 = dot(c, c) * 4.0;
    if (d2 > 1.0) discard;
    float core = exp(-d2 * 40.0);
    float glow = exp(-d2 * 6.0) * 0.55;
    float a = (core + glow) * (1.0 - d2) * vAlpha;
    gl_FragColor = vec4(mix(uColor, vec3(1.0, 1.0, 0.85), core * 0.6), a);
  }
`;

const shootVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const shootFragment = /* glsl */ `
  uniform float uOpacity;
  uniform vec3 uColor;
  varying vec2 vUv;

  void main() {
    float y = (vUv.y - 0.5) * 2.0;
    float along = pow(vUv.x, 2.2);
    float width = mix(0.25, 1.0, vUv.x);
    float line = exp(-(y * y) / (width * width * 0.08));
    float head = exp(-((1.0 - vUv.x) * (1.0 - vUv.x)) * 900.0 - y * y * 6.0);
    float a = (line * along + head) * uOpacity;
    gl_FragColor = vec4(mix(uColor, vec3(1.0), head), a);
  }
`;

type Shooter = {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  start: number;
  duration: number;
  from: THREE.Vector2;
  dir: THREE.Vector2;
  travel: number;
  length: number;
  active: boolean;
};

const createTopSky: SceneFactory<TopSkyOptions> = ({ THREE, renderer, width, height, pointer }) => {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, width / height, 0.1, 1200);
  const lookTarget = new THREE.Vector3(0, 0, -60);
  const tanHalf = Math.tan(THREE.MathUtils.degToRad(FOV / 2));

  // ---- 星と天の川（1 回の描画） ----
  const total = STAR_COUNT + BAND_COUNT + HAZE_COUNT;
  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const info = new Float32Array(total * 4);
  const direction = new THREE.Vector3();

  const put = (index: number, x: number, y: number, color: readonly number[], size: number, speed: number, bright: number) => {
    const distance = SKY_DISTANCE * (0.9 + Math.random() * 0.2);
    direction.set(x, y, -1).normalize().multiplyScalar(distance);
    positions.set([direction.x, direction.y, direction.z], index * 3);
    colors.set(color, index * 3);
    info.set([size, Math.random() * Math.PI * 2, speed, bright], index * 4);
  };

  let index = 0;
  for (let i = 0; i < STAR_COUNT; i += 1, index += 1) {
    const r = SKY_RADIUS * Math.sqrt(Math.random());
    const a = Math.random() * Math.PI * 2;
    const roll = Math.random();
    const big = Math.pow(Math.random(), 9); // ごく一部だけ大きく明るい星
    const color = roll < 0.12 ? STAR : roll < 0.3 ? ICE : MOON;
    const size = 3 + Math.random() * 2.5 + big * 9;
    const bright = 0.3 + Math.random() * 0.45 + big * 0.5;
    put(index, Math.cos(a) * r, Math.sin(a) * r, color, size, 0.6 + Math.random() * 2.4, Math.min(bright, 1));
  }

  // 天の川：画面を斜めに横切る帯。中心線はゆるく波打ち、幅もむらをつける
  const bandAngle = 0.52;
  const ux = Math.cos(bandAngle);
  const uy = Math.sin(bandAngle);
  const bandPoint = (t: number, spread: number) => {
    const center = 0.06 * Math.sin(t * 2.1) + 0.12;
    const width = 0.16 * (1 + 0.35 * Math.sin(t * 3.3 + 0.8));
    const offset = center + gauss() * width * spread;
    return [ux * t - uy * offset, uy * t + ux * offset] as const;
  };
  for (let i = 0; i < BAND_COUNT; i += 1, index += 1) {
    const t = (Math.random() * 2 - 1) * SKY_RADIUS;
    const [x, y] = bandPoint(t, 1);
    const color = BAND_COLORS[Math.floor(Math.random() * BAND_COLORS.length)];
    put(index, x, y, color, 2.2 + Math.random() * 2.2, 0.4 + Math.random() * 1.6, 0.18 + Math.random() * 0.35);
  }
  for (let i = 0; i < HAZE_COUNT; i += 1, index += 1) {
    const t = (Math.random() * 2 - 1) * SKY_RADIUS;
    const [x, y] = bandPoint(t, 0.7);
    const color = BAND_COLORS[Math.floor(Math.random() * BAND_COLORS.length)];
    put(index, x, y, color, 40 + Math.random() * 60, 0, 0.022 + Math.random() * 0.028);
  }

  const skyGeometry = new THREE.BufferGeometry();
  skyGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  skyGeometry.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
  skyGeometry.setAttribute("aInfo", new THREE.BufferAttribute(info, 4));
  const skyUniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: renderer.getPixelRatio() },
  };
  const skyMaterial = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    vertexShader: skyVertex,
    fragmentShader: skyFragment,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
  });
  const sky = new THREE.Points(skyGeometry, skyMaterial);
  sky.frustumCulled = false;
  const skyGroup = new THREE.Group();
  skyGroup.add(sky);
  scene.add(skyGroup);

  // ---- 蛍（画面下寄り、森の手前を漂う） ----
  const flyPositions = new Float32Array(FIREFLY_COUNT * 3);
  const flyInfo = new Float32Array(FIREFLY_COUNT * 4);
  for (let i = 0; i < FIREFLY_COUNT; i += 1) {
    const low = Math.pow(Math.random(), 0.7);
    flyPositions.set([Math.random() * 2.3 - 1.15, -0.32 - low * 0.55, 6 + Math.random() * 12], i * 3);
    flyInfo.set([Math.random() * Math.PI * 2, 0.35 + Math.random() * 0.5, 16 + Math.random() * 18, 0.8 + Math.random() * 1.4], i * 4);
  }
  const flyGeometry = new THREE.BufferGeometry();
  flyGeometry.setAttribute("position", new THREE.BufferAttribute(flyPositions, 3));
  flyGeometry.setAttribute("aInfo", new THREE.BufferAttribute(flyInfo, 4));
  const flyUniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: renderer.getPixelRatio() },
    uTanHalf: { value: tanHalf },
    uAspect: { value: width / height },
    uColor: { value: new THREE.Vector3(...rgb(0xc8e66a)) },
  };
  const flyMaterial = new THREE.ShaderMaterial({
    uniforms: flyUniforms,
    vertexShader: fireflyVertex,
    fragmentShader: fireflyFragment,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
  });
  const fireflies = new THREE.Points(flyGeometry, flyMaterial);
  fireflies.frustumCulled = false;
  fireflies.renderOrder = 2;
  scene.add(fireflies);

  // ---- 流れ星（数秒おきに1本、画面に対して固定） ----
  const shootGeometry = new THREE.PlaneGeometry(1, 1);
  const shooters: Shooter[] = [0, 1].map(() => {
    const material = new THREE.ShaderMaterial({
      uniforms: { uOpacity: { value: 0 }, uColor: { value: new THREE.Vector3(...MOON) } },
      vertexShader: shootVertex,
      fragmentShader: shootFragment,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(shootGeometry, material);
    mesh.visible = false;
    mesh.frustumCulled = false;
    mesh.renderOrder = 1;
    mesh.position.z = -SHOOT_DEPTH;
    scene.add(mesh);
    return { mesh, start: 0, duration: 1, from: new THREE.Vector2(), dir: new THREE.Vector2(), travel: 0, length: 0, active: false };
  });

  let viewWidth = width;
  let viewHeight = height;
  let nextShoot = 1.5 + Math.random() * 2.5;

  const halfHeightAt = (depth: number) => depth * tanHalf;

  const launch = (time: number) => {
    const shooter = shooters.find((item) => !item.active);
    if (!shooter) return;
    const halfH = halfHeightAt(SHOOT_DEPTH);
    const halfW = halfH * (viewWidth / viewHeight);
    const leftward = Math.random() < 0.65;
    const angle = THREE.MathUtils.degToRad(18 + Math.random() * 22);
    shooter.dir.set(leftward ? -Math.cos(angle) : Math.cos(angle), -Math.sin(angle));
    shooter.from.set(
      (leftward ? 0.05 + Math.random() * 0.85 : -0.9 + Math.random() * 0.85) * halfW,
      (0.25 + Math.random() * 0.65) * halfH,
    );
    shooter.travel = halfH * (0.5 + Math.random() * 0.5);
    shooter.length = halfH * (0.22 + Math.random() * 0.18);
    shooter.duration = 0.8 + Math.random() * 0.7;
    shooter.start = time;
    shooter.active = true;
    shooter.mesh.visible = true;
    shooter.mesh.rotation.z = Math.atan2(shooter.dir.y, shooter.dir.x);
  };

  const updateShooters = (time: number) => {
    const unitPerPx = (halfHeightAt(SHOOT_DEPTH) * 2) / viewHeight;
    for (const shooter of shooters) {
      if (!shooter.active) continue;
      const p = (time - shooter.start) / shooter.duration;
      if (p >= 1) {
        shooter.active = false;
        shooter.mesh.visible = false;
        continue;
      }
      const eased = 1 - Math.pow(1 - p, 2);
      const tail = shooter.length * Math.min(1, p * 2.5) * (1 - p * 0.4);
      const headX = shooter.from.x + shooter.dir.x * shooter.travel * eased;
      const headY = shooter.from.y + shooter.dir.y * shooter.travel * eased;
      shooter.mesh.position.x = headX - (shooter.dir.x * tail) / 2;
      shooter.mesh.position.y = headY - (shooter.dir.y * tail) / 2;
      shooter.mesh.scale.set(Math.max(tail, unitPerPx), unitPerPx * 7, 1);
      shooter.mesh.material.uniforms.uOpacity.value = Math.pow(Math.sin(Math.PI * p), 0.7) * 0.95;
    }
  };

  const resize = (w: number, h: number) => {
    viewWidth = w;
    viewHeight = h;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const pixelRatio = renderer.getPixelRatio();
    skyUniforms.uPixelRatio.value = pixelRatio;
    flyUniforms.uPixelRatio.value = pixelRatio;
    flyUniforms.uAspect.value = w / h;
    // 狭い画面では蛍を減らす
    flyGeometry.setDrawRange(0, w < 700 ? Math.round(FIREFLY_COUNT * 0.6) : FIREFLY_COUNT);
  };
  resize(width, height);

  const parallax = new THREE.Vector2();

  return {
    resize,
    frame(time, delta) {
      skyUniforms.uTime.value = time;
      flyUniforms.uTime.value = time;

      // 空はゆっくり回る（北極星を中心に回るように、視線の軸まわり）
      skyGroup.rotation.z = time * 0.006;

      // ポインターへ少しずつ寄る視差
      const ease = 1 - Math.exp(-delta * 2.2);
      parallax.x += (pointer.x * 0.45 - parallax.x) * ease;
      parallax.y += (pointer.y * 0.28 - parallax.y) * ease;
      camera.position.set(parallax.x, parallax.y, 0);
      camera.lookAt(lookTarget);

      if (time >= nextShoot) {
        launch(time);
        nextShoot = time + 3 + Math.random() * 5;
      }
      updateShooters(time);

      renderer.render(scene, camera);
    },
    dispose() {
      skyGeometry.dispose();
      skyMaterial.dispose();
      flyGeometry.dispose();
      flyMaterial.dispose();
      shootGeometry.dispose();
      for (const shooter of shooters) shooter.mesh.material.dispose();
      scene.clear();
    },
  };
};

export default createTopSky;
