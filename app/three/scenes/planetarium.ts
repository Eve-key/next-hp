import type * as THREE from "three";
import type { SceneFactory, ThreeModule } from "../types";

/** STORY 見出しのプラネタリウム。設定は持たない */
export type PlanetariumOptions = Record<string, never>;

/** ドーム（半球）の半径。中心は原点、床は y = 0 */
const DOME_RADIUS = 14;
/** ドームの立ち上がり（壁の上端＝金の線）の高さ */
const SPRING = 2.4;
/** 星を映す球の半径（ドームの少し内側） */
const SKY_RADIUS = 13.5;
const STAR_COUNT = 5200;
const BAND_COUNT = 3400;
const HAZE_COUNT = 200;
/** 横方向に見せたい画角（度）。縦の画角はここから決める */
const HORIZONTAL_FOV = 112;
const MIN_FOV = 36;
const MAX_FOV = 68;
/** 星空の回転（ラジアン/秒）。約20分で一周 */
const SKY_SPEED = 0.0052;

const CAMERA_POSITION: [number, number, number] = [0, 1.1, 3.5];
const HEAD_POSITION: [number, number, number] = [0, 1.25, -4.5];
/** 天の北極（星空の回転軸）。正面から少し左、仰角およそ40度 */
const POLE_TILT = -0.88;
const POLE_TURN = 0.5;

/** sRGB の色をそのままシェーダーに渡す（色空間の変換をしない） */
function rgb(hex: number): [number, number, number] {
  return [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
}

const MOON = rgb(0xf2eee0);
const STAR = rgb(0xe8c872);
const ICE = rgb(0xcfdcff);
const BAND_COLORS = [rgb(0xb9c6f2), rgb(0xcdb9ee), rgb(0xe8d9b0), rgb(0x9fb4e8)];
const HAZE_COLOR = rgb(0x8e9fdc);

/** 中心に寄った -1〜1 の乱数 */
function gauss() {
  return (Math.random() + Math.random() + Math.random() + Math.random() - 2) / 2;
}

/** 星座（極からの角度, 方位, 大きさ）。極のまわりを回り、地平線に沈まない */
const CONSTELLATION: [number, number, number][] = [
  [7, 20, 6.5], [11, 50, 5], [15, 74, 7], [12, 104, 5.2], [18, 124, 5.8], [21, 94, 4.6],
];
const CONSTELLATION_LINKS: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5]];

/** 星を映すドーム内側の点。星・天の川・もや・星座の明るい星を一つの描画にまとめる */
const skyVertex = /* glsl */ `
  attribute vec4 aColor; // rgb, soft(0 = 星, 1 = もや)
  attribute vec4 aInfo;  // size(px), phase, twinkle speed, brightness
  uniform float uTime;
  uniform float uPixelRatio;
  varying vec4 vColor;
  varying float vAlpha;

  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * viewMatrix * world;
    float wave = sin(uTime * aInfo.z + aInfo.y);
    float twinkle = 0.6 + 0.4 * wave * (0.6 + 0.4 * sin(uTime * aInfo.z * 0.37 + aInfo.y * 1.7));
    twinkle = mix(twinkle, 1.0, aColor.w);
    gl_PointSize = aInfo.x * uPixelRatio * (0.9 + 0.1 * twinkle);
    // 壁の金の線より下には映さない
    float horizon = smoothstep(${(SPRING + 0.3).toFixed(2)}, ${(SPRING + 1.8).toFixed(2)}, world.y);
    vAlpha = aInfo.w * twinkle * horizon;
    vColor = aColor;
  }
`;

const skyFragment = /* glsl */ `
  varying vec4 vColor;
  varying float vAlpha;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d2 = dot(c, c) * 4.0;
    if (d2 > 1.0 || vAlpha <= 0.001) discard;
    float core = exp(-d2 * 14.0);
    float halo = exp(-d2 * 3.5) * 0.28;
    float star = (core + halo) * (1.0 - d2);
    float haze = exp(-d2 * 3.0) * (1.0 - d2);
    float a = mix(star, haze, vColor.w) * vAlpha;
    gl_FragColor = vec4(mix(vColor.rgb, vec3(1.0), core * 0.35 * (1.0 - vColor.w)), a);
  }
`;

const lineVertex = /* glsl */ `
  varying float vHorizon;

  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * viewMatrix * world;
    vHorizon = smoothstep(${(SPRING + 0.3).toFixed(2)}, ${(SPRING + 1.8).toFixed(2)}, world.y);
  }
`;

const lineFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vHorizon;

  void main() {
    gl_FragColor = vec4(uColor, uOpacity * vHorizon);
  }
`;

/** ドームの内壁。濃紺のグラデーション、ごく淡いパネルの継ぎ目、光の筋が当たる所のほのかな明るさ */
const domeVertex = /* glsl */ `
  varying vec3 vDir;

  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const domeFragment = /* glsl */ `
  uniform vec3 uHits[6];
  uniform vec3 uLow;
  uniform vec3 uHigh;
  uniform vec3 uGlow;
  varying vec3 vDir;

  void main() {
    vec3 d = normalize(vDir);
    float elevation = asin(clamp(d.y, -1.0, 1.0));
    float h = elevation / 1.5708;
    vec3 color = mix(uLow, uHigh, smoothstep(0.0, 1.0, h));

    // パネルの継ぎ目（緯線と経線）
    float azimuth = atan(d.z, d.x);
    float lat = abs(fract(h * 7.0) - 0.5);
    float lon = abs(fract(azimuth / 6.2832 * 32.0) - 0.5) * cos(elevation);
    float seam = (1.0 - smoothstep(0.0, 0.012, lat)) + (1.0 - smoothstep(0.0, 0.01, lon)) * (1.0 - smoothstep(0.75, 0.95, h));
    color += vec3(0.02, 0.026, 0.045) * clamp(seam, 0.0, 1.0);

    // 投影機の光が当たる所
    float glow = 0.0;
    for (int i = 0; i < 6; i++) {
      glow += exp(-(1.0 - dot(d, uHits[i])) * 160.0);
    }
    color += uGlow * glow;

    // 地平線に近いほど暗く（縁取り）
    float rim = smoothstep(0.0, 0.32, h);
    color *= mix(0.45, 1.0, rim);
    gl_FragColor = vec4(color, mix(0.97, 0.86, rim));
  }
`;

/** 立ち上がりの壁。上端に細い金の線 */
const wallVertex = /* glsl */ `
  varying float vY;

  void main() {
    vY = position.y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const wallFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uGold;
  varying float vY;

  void main() {
    float top = ${SPRING.toFixed(2)};
    float line = 1.0 - smoothstep(0.0, 0.035, abs(vY - top + 0.03));
    float glow = exp(-abs(vY - top) * 6.0) * 0.18;
    float shade = smoothstep(-1.0, top, vY);
    vec3 color = uColor * (0.55 + 0.45 * shade) + uGold * (line * 0.55 + glow * 0.4);
    gl_FragColor = vec4(color, 1.0);
  }
`;

/** 投影機から立ちのぼる光の円錐。根元が明るく、先へ行くほど・縁ほど薄い */
const beamVertex = /* glsl */ `
  attribute float aT;
  varying float vT;
  varying vec3 vNormal;
  varying vec3 vView;

  void main() {
    vT = aT;
    vec4 view = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-view.xyz);
    gl_Position = projectionMatrix * view;
  }
`;

const beamFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime;
  varying float vT;
  varying vec3 vNormal;
  varying vec3 vView;

  void main() {
    float facing = abs(dot(normalize(vNormal), normalize(vView)));
    float along = pow(1.0 - vT, 1.6) * smoothstep(0.0, 0.06, vT);
    float shimmer = 0.85 + 0.15 * sin(uTime * 0.7 + vT * 9.0);
    float a = facing * facing * along * shimmer * 0.11;
    gl_FragColor = vec4(uColor, a);
  }
`;

/** 投影機の球に開いた小さな穴の光 */
const holeVertex = /* glsl */ `
  attribute vec2 aInfo; // size(px), phase
  uniform float uTime;
  uniform float uPixelRatio;
  varying float vAlpha;

  void main() {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    vAlpha = 0.65 + 0.35 * sin(uTime * 1.3 + aInfo.y);
    gl_PointSize = aInfo.x * uPixelRatio;
  }
`;

const holeFragment = /* glsl */ `
  uniform vec3 uColor;
  varying float vAlpha;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d2 = dot(c, c) * 4.0;
    if (d2 > 1.0) discard;
    float a = (exp(-d2 * 10.0) + exp(-d2 * 3.0) * 0.25) * (1.0 - d2) * vAlpha;
    gl_FragColor = vec4(mix(uColor, vec3(1.0), exp(-d2 * 18.0) * 0.5), a);
  }
`;

/** 極からの角度・方位（度）を、回転軸 +Y の座標の単位ベクトルにする */
function polar(T: ThreeModule, theta: number, phi: number) {
  const t = T.MathUtils.degToRad(theta);
  const p = T.MathUtils.degToRad(phi);
  return new T.Vector3(Math.sin(t) * Math.cos(p), Math.cos(t), Math.sin(t) * Math.sin(p));
}

function randomDirection(T: ThreeModule) {
  const z = Math.random() * 2 - 1;
  const a = Math.random() * Math.PI * 2;
  const r = Math.sqrt(1 - z * z);
  return new T.Vector3(r * Math.cos(a), z, r * Math.sin(a));
}

function createSky(T: ThreeModule, pixelRatio: number) {
  const total = STAR_COUNT + BAND_COUNT + HAZE_COUNT + CONSTELLATION.length;
  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 4);
  const infos = new Float32Array(total * 4);
  let i = 0;
  const push = (dir: THREE.Vector3, color: [number, number, number], soft: number, size: number, speed: number, brightness: number) => {
    positions.set([dir.x * SKY_RADIUS, dir.y * SKY_RADIUS, dir.z * SKY_RADIUS], i * 3);
    colors.set([color[0], color[1], color[2], soft], i * 4);
    infos.set([size, Math.random() * Math.PI * 2, speed, brightness], i * 4);
    i += 1;
  };

  for (let n = 0; n < STAR_COUNT; n += 1) {
    const m = Math.random();
    const bright = m > 0.985;
    const size = bright ? 5 + Math.random() * 3 : 1.9 + Math.pow(Math.random(), 2.2) * 2.8;
    const pick = Math.random();
    const color = pick < 0.68 ? MOON : pick < 0.88 ? ICE : STAR;
    push(randomDirection(T), color, 0, size, 0.6 + Math.random() * 2.2, bright ? 1 : 0.55 + Math.random() * 0.45);
  }

  // 天の川：傾いた大円のまわりに細かい星ともやを寄せる
  const normal = new T.Vector3(0.62, 0.28, 0.73).normalize();
  const axisA = new T.Vector3().crossVectors(normal, new T.Vector3(0, 1, 0)).normalize();
  const axisB = new T.Vector3().crossVectors(normal, axisA).normalize();
  const bandPoint = (spread: number) => {
    const t = Math.random() * Math.PI * 2;
    const width = spread * (0.75 + 0.45 * Math.sin(t * 2.0 + 0.8));
    return new T.Vector3()
      .addScaledVector(axisA, Math.cos(t))
      .addScaledVector(axisB, Math.sin(t))
      .addScaledVector(normal, gauss() * width)
      .normalize();
  };
  for (let n = 0; n < BAND_COUNT; n += 1) {
    const color = BAND_COLORS[n % BAND_COLORS.length];
    push(bandPoint(0.16), color, 0, 1 + Math.random() * 1.2, 0.8 + Math.random() * 2, 0.22 + Math.random() * 0.35);
  }
  for (let n = 0; n < HAZE_COUNT; n += 1) {
    push(bandPoint(0.11), HAZE_COLOR, 1, 40 + Math.random() * 50, 0, 0.035 + Math.random() * 0.03);
  }

  const constellation = CONSTELLATION.map(([theta, phi]) => polar(T, theta, phi));
  constellation.forEach((dir, n) => push(dir, STAR, 0, CONSTELLATION[n][2], 0.9 + n * 0.17, 1));

  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.BufferAttribute(positions, 3));
  geometry.setAttribute("aColor", new T.BufferAttribute(colors, 4));
  geometry.setAttribute("aInfo", new T.BufferAttribute(infos, 4));
  const uniforms = { uTime: { value: 0 }, uPixelRatio: { value: pixelRatio } };
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader: skyVertex,
    fragmentShader: skyFragment,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const points = new T.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 1;

  // 星座の線（星の縁で切って、点と重ならないようにする）
  const linePositions: number[] = [];
  for (const [a, b] of CONSTELLATION_LINKS) {
    const from = constellation[a];
    const to = constellation[b];
    const start = from.clone().lerp(to, 0.12).normalize().multiplyScalar(SKY_RADIUS - 0.02);
    const end = from.clone().lerp(to, 0.88).normalize().multiplyScalar(SKY_RADIUS - 0.02);
    linePositions.push(start.x, start.y, start.z, end.x, end.y, end.z);
  }
  const lineGeometry = new T.BufferGeometry();
  lineGeometry.setAttribute("position", new T.Float32BufferAttribute(linePositions, 3));
  const lineMaterial = new T.ShaderMaterial({
    uniforms: { uColor: { value: new T.Vector3(...STAR) }, uOpacity: { value: 0.5 } },
    vertexShader: lineVertex,
    fragmentShader: lineFragment,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const lines = new T.LineSegments(lineGeometry, lineMaterial);
  lines.frustumCulled = false;
  lines.renderOrder = 2;

  return { points, lines, uniforms };
}

/** 光の筋（ローカル方向, 出どころの球）。投影機の頭と一緒にゆっくり回る */
const BEAMS: { dir: [number, number, number]; side: -1 | 1; spread: number }[] = [
  { dir: [-0.62, 0.74, -0.28], side: -1, spread: 0.075 },
  { dir: [-0.28, 0.93, 0.22], side: -1, spread: 0.055 },
  { dir: [-0.78, 0.5, 0.32], side: -1, spread: 0.09 },
  { dir: [0.52, 0.79, -0.33], side: 1, spread: 0.065 },
  { dir: [0.74, 0.56, 0.24], side: 1, spread: 0.085 },
  { dir: [0.18, 0.96, -0.12], side: 1, spread: 0.05 },
];
const BEAM_LENGTH = 12;
const LOBE_OFFSET = 0.62;
const LOBE_RADIUS = 0.34;

/** ConeGeometry を何本か一つにまとめる（先端が出どころ、aT は先端 0 → 底 1） */
function createBeams(T: ThreeModule) {
  const positions: number[] = [];
  const normals: number[] = [];
  const ts: number[] = [];
  const down = new T.Vector3(0, -1, 0);
  const matrix = new T.Matrix4();
  const quaternion = new T.Quaternion();
  for (const beam of BEAMS) {
    const dir = new T.Vector3(...beam.dir).normalize();
    const cone = new T.ConeGeometry(BEAM_LENGTH * beam.spread, BEAM_LENGTH, 28, 1, true).toNonIndexed();
    cone.translate(0, -BEAM_LENGTH / 2, 0);
    const position = cone.getAttribute("position");
    for (let v = 0; v < position.count; v += 1) ts.push(-position.getY(v) / BEAM_LENGTH);
    quaternion.setFromUnitVectors(down, dir);
    matrix.compose(new T.Vector3(beam.side * LOBE_OFFSET, 0, 0), quaternion, new T.Vector3(1, 1, 1));
    cone.applyMatrix4(matrix);
    positions.push(...(cone.getAttribute("position").array as Float32Array));
    normals.push(...(cone.getAttribute("normal").array as Float32Array));
    cone.dispose();
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
  geometry.setAttribute("aT", new T.Float32BufferAttribute(ts, 1));
  const uniforms = { uColor: { value: new T.Vector3(...rgb(0xf6e7b8)) }, uTime: { value: 0 } };
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader: beamVertex,
    fragmentShader: beamFragment,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  return { mesh, uniforms };
}

/** 星の投影機：台座・柱・腕と、穴の開いた二つの球（頭） */
function createProjector(T: ThreeModule, pixelRatio: number) {
  const root = new T.Group();
  root.position.set(HEAD_POSITION[0], 0, HEAD_POSITION[2]);

  const metal = new T.MeshStandardMaterial({ color: 0x2b3456, metalness: 0.72, roughness: 0.36 });
  const darkMetal = new T.MeshStandardMaterial({ color: 0x161d36, metalness: 0.6, roughness: 0.5 });
  const gold = new T.MeshBasicMaterial({ color: 0xc9a85a });

  const base = new T.Mesh(new T.CylinderGeometry(0.62, 0.78, 0.22, 40), darkMetal);
  base.position.y = 0.11;
  const column = new T.Mesh(new T.CylinderGeometry(0.11, 0.17, HEAD_POSITION[1] - 0.3, 24), metal);
  column.position.y = 0.22 + (HEAD_POSITION[1] - 0.3) / 2;
  const collar = new T.Mesh(new T.TorusGeometry(0.16, 0.025, 10, 40), gold);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = HEAD_POSITION[1] - 0.12;
  root.add(base, column, collar);

  // 頭：ゆっくり回る。腕・二つの球・穴・光の筋が一緒に回る
  const head = new T.Group();
  head.position.y = HEAD_POSITION[1];
  const tilt = new T.Group();
  tilt.rotation.z = 0.32;
  head.add(tilt);

  const bar = new T.Mesh(new T.CylinderGeometry(0.075, 0.075, LOBE_OFFSET * 2, 20), metal);
  bar.rotation.z = Math.PI / 2;
  const hub = new T.Mesh(new T.SphereGeometry(0.15, 24, 16), darkMetal);
  const lobeGeometry = new T.SphereGeometry(LOBE_RADIUS, 40, 28);
  const ringGeometry = new T.TorusGeometry(LOBE_RADIUS + 0.012, 0.012, 8, 56);
  tilt.add(bar, hub);

  const holePositions: number[] = [];
  const holeInfos: number[] = [];
  for (const side of [-1, 1] as const) {
    const lobe = new T.Mesh(lobeGeometry, metal);
    lobe.position.x = side * LOBE_OFFSET;
    const ring = new T.Mesh(ringGeometry, gold);
    ring.position.x = side * LOBE_OFFSET;
    ring.rotation.y = Math.PI / 2;
    tilt.add(lobe, ring);
    for (let n = 0; n < 70; n += 1) {
      const dir = randomDirection(T);
      // 腕の付け根側には穴を開けない
      if (dir.x * side < -0.35) continue;
      holePositions.push(side * LOBE_OFFSET + dir.x * (LOBE_RADIUS + 0.008), dir.y * (LOBE_RADIUS + 0.008), dir.z * (LOBE_RADIUS + 0.008));
      holeInfos.push(1.6 + Math.random() * 2.2, Math.random() * Math.PI * 2);
    }
  }

  const holeGeometry = new T.BufferGeometry();
  holeGeometry.setAttribute("position", new T.Float32BufferAttribute(holePositions, 3));
  holeGeometry.setAttribute("aInfo", new T.Float32BufferAttribute(holeInfos, 2));
  const holeUniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: pixelRatio },
    uColor: { value: new T.Vector3(...rgb(0xf8e6ad)) },
  };
  const holeMaterial = new T.ShaderMaterial({
    uniforms: holeUniforms,
    vertexShader: holeVertex,
    fragmentShader: holeFragment,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const holes = new T.Points(holeGeometry, holeMaterial);
  holes.renderOrder = 4;
  tilt.add(holes);

  const beams = createBeams(T);
  tilt.add(beams.mesh);
  root.add(head);

  const beamDirs = BEAMS.map((beam) => new T.Vector3(...beam.dir).normalize());
  const beamOrigins = BEAMS.map((beam) => new T.Vector3(beam.side * LOBE_OFFSET, 0, 0));

  return { root, head, tilt, beamDirs, beamOrigins, holeUniforms, beamUniforms: beams.uniforms };
}

const createPlanetarium: SceneFactory<PlanetariumOptions> = ({ THREE: T, renderer, width, height, pointer }) => {
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(50, width / height, 0.1, 100);
  camera.position.set(...CAMERA_POSITION);
  camera.rotation.order = "YXZ";
  let pixelRatio = renderer.getPixelRatio();

  // ドーム
  const hits = BEAMS.map(() => new T.Vector3(0, 1, 0));
  const domeMaterial = new T.ShaderMaterial({
    uniforms: {
      uHits: { value: hits },
      uLow: { value: new T.Vector3(...rgb(0x0a1228)) },
      uHigh: { value: new T.Vector3(...rgb(0x15224a)) },
      uGlow: { value: new T.Vector3(0.05, 0.045, 0.035) },
    },
    vertexShader: domeVertex,
    fragmentShader: domeFragment,
    transparent: true,
    depthWrite: false,
    side: T.BackSide,
  });
  const dome = new T.Mesh(new T.SphereGeometry(DOME_RADIUS, 72, 36, 0, Math.PI * 2, 0, Math.PI / 2), domeMaterial);
  // 中心は原点。金の線より下は手前の壁が隠す
  dome.renderOrder = -2;

  const wallMaterial = new T.ShaderMaterial({
    uniforms: {
      uColor: { value: new T.Vector3(...rgb(0x070c1d)) },
      uGold: { value: new T.Vector3(...STAR) },
    },
    vertexShader: wallVertex,
    fragmentShader: wallFragment,
    side: T.BackSide,
  });
  const wallGeometry = new T.CylinderGeometry(DOME_RADIUS - 0.05, DOME_RADIUS - 0.05, SPRING + 1, 96, 1, true);
  wallGeometry.translate(0, (SPRING - 1) / 2, 0);
  const wall = new T.Mesh(wallGeometry, wallMaterial);
  scene.add(dome, wall);

  // 星空：傾いた回転軸のまわりをゆっくり回る
  const sky = createSky(T, pixelRatio);
  const poleFrame = new T.Group();
  poleFrame.rotation.order = "YXZ";
  poleFrame.rotation.set(POLE_TILT, POLE_TURN, 0);
  const spinner = new T.Group();
  spinner.add(sky.points, sky.lines);
  poleFrame.add(spinner);
  scene.add(poleFrame);

  // 投影機と光
  const projector = createProjector(T, pixelRatio);
  scene.add(projector.root);
  const hemisphere = new T.HemisphereLight(0x7d8ccc, 0x080c1c, 1.1);
  const rim = new T.DirectionalLight(0xe8c872, 1.6);
  rim.position.set(-3, 6, -6);
  const fill = new T.DirectionalLight(0xaebcff, 0.9);
  fill.position.set(2, 3, 6);
  const glow = new T.PointLight(0xf6e2a8, 2.2, 4, 2);
  glow.position.set(HEAD_POSITION[0], HEAD_POSITION[1] + 0.9, HEAD_POSITION[2] + 0.6);
  scene.add(hemisphere, rim, fill, glow);

  // 画面の下端がほぼ水平線、投影機の頭が下寄りの中央に来るよう見上げる
  let basePitch = 0.3;
  const resize = (w: number, h: number) => {
    const aspect = w / h;
    const halfH = T.MathUtils.degToRad(HORIZONTAL_FOV / 2);
    const fov = T.MathUtils.clamp(T.MathUtils.radToDeg(2 * Math.atan(Math.tan(halfH) / aspect)), MIN_FOV, MAX_FOV);
    camera.aspect = aspect;
    camera.fov = fov;
    camera.updateProjectionMatrix();
    basePitch = T.MathUtils.degToRad(fov / 2 - 1.5);
    pixelRatio = renderer.getPixelRatio();
    sky.uniforms.uPixelRatio.value = pixelRatio;
    projector.holeUniforms.uPixelRatio.value = pixelRatio;
  };
  resize(width, height);

  const sway = { x: 0, y: 0 };
  const scratch = new T.Vector3();
  const origin = new T.Vector3();

  return {
    resize,
    frame(time, delta) {
      const ease = 1 - Math.exp(-delta * 1.8);
      const tx = pointer.active ? pointer.x : 0;
      const ty = pointer.active ? pointer.y : 0;
      sway.x += (tx - sway.x) * ease;
      sway.y += (ty - sway.y) * ease;
      camera.rotation.y = -sway.x * 0.045 + Math.sin(time * 0.05) * 0.008;
      camera.rotation.x = basePitch + sway.y * 0.025 + Math.sin(time * 0.07) * 0.004;

      spinner.rotation.y = time * SKY_SPEED;
      projector.head.rotation.y = time * 0.035;

      // 光の筋がドームに当たる所
      projector.tilt.updateMatrixWorld(true);
      const m = projector.tilt.matrixWorld;
      for (let n = 0; n < hits.length; n += 1) {
        origin.copy(projector.beamOrigins[n]).applyMatrix4(m);
        scratch.copy(projector.beamDirs[n]).transformDirection(m);
        hits[n].copy(origin).addScaledVector(scratch, DOME_RADIUS).normalize();
      }

      sky.uniforms.uTime.value = time;
      projector.holeUniforms.uTime.value = time;
      projector.beamUniforms.uTime.value = time;
      renderer.render(scene, camera);
    },
    dispose() {
      const geometries = new Set<THREE.BufferGeometry>();
      const materials = new Set<THREE.Material>();
      scene.traverse((object) => {
        const item = object as THREE.Mesh;
        if (item.geometry) geometries.add(item.geometry);
        if (item.material) {
          for (const material of Array.isArray(item.material) ? item.material : [item.material]) materials.add(material);
        }
      });
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => material.dispose());
      hemisphere.dispose();
      rim.dispose();
      fill.dispose();
      glow.dispose();
      scene.clear();
    },
  };
};

export default createPlanetarium;
