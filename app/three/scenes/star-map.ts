import type * as THREE from "three";
import { places } from "../../content/places";
import type { SceneFactory } from "../types";

/**
 * 星図の立体版。森の七つの場所を3D空間の星座として描く。
 * - 背景：またたく深い星空（粒子）
 * - 七つの金の星（一夜目は手前・左下 → 七夜目は奥・右上）と、それを結ぶ光の線
 * - 選んだ星は大きく明るく、脈打つ光輪を付ける。ほかは淡く
 * - ドラッグで回転（慣性つき・上下は制限）、しばらく触らなければゆっくり揺れる
 * - 星をクリック／タップすると onPick(index)。選択が変わるとその星を中央へ寄せる
 * - 毎フレーム、各星の画面上の位置を onProject で渡す（HTML のボタンを星に合わせるため）
 */
export type StarMapOptions = {
  selected: number;
  onPick: (index: number) => void;
  /** points は [x, y, 奥行き(0=手前〜1=奥)] × 7（キャンバス左上からの CSS px） */
  onProject?: (points: Float32Array, width: number, height: number) => void;
};

const FOV = 38;
const BG_COUNT = 1400;
const COUNT = places.length;
/** 選んだ星を中央へどれだけ寄せるか（1 で真ん中） */
const FOCUS_PULL = 0.45;
/** 星図の大きさ（ワールド単位）。PC は横長、スマホは縦長 */
const DESK = { w: 10, h: 4.6 };
const MOBILE = { w: 5.6, h: 9.4 };
const DEPTH = 1.5;
const JITTER = [0, 0.35, -0.25, 0.3, -0.35, 0.2, 0];

const PALE = [0.79, 0.82, 0.87] as const; // #c9d0de
const GOLD = [0.91, 0.78, 0.45] as const; // --star #e8c872

/* ---------- 背景の星空 ---------- */
const bgVertex = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uPixelRatio;
  varying float vAlpha;
  varying vec3 vColor;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float tw = 0.55 + 0.45 * sin(uTime * (0.6 + fract(aPhase * 7.3) * 1.8) + aPhase * 6.2831);
    vAlpha = tw;
    vColor = aColor;
    gl_PointSize = aSize * uPixelRatio * (40.0 / -mv.z);
  }
`;
const bgFragment = /* glsl */ `
  varying float vAlpha;
  varying vec3 vColor;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float d = length(p);
    float a = smoothstep(0.5, 0.0, d);
    a = a * a;
    gl_FragColor = vec4(vColor, a * vAlpha);
  }
`;

/* ---------- 七つの星（カメラを向く板） ---------- */
const billboardVertex = /* glsl */ `
  uniform float uScale;
  varying vec2 vUv;
  void main() {
    vUv = position.xy;
    vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    mv.xy += position.xy * uScale;
    gl_Position = projectionMatrix * mv;
  }
`;
const starFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  uniform float uTime;
  uniform float uPhase;
  varying vec2 vUv;
  void main() {
    vec2 p = vUv * 2.0;            // -1〜1
    float d = length(p);
    float core = smoothstep(0.16, 0.0, d);
    float glow = exp(-d * d * 7.0) * 0.75;
    // 十字の光芒
    float rays = (exp(-abs(p.x) * 26.0) * exp(-abs(p.y) * 2.6) + exp(-abs(p.y) * 26.0) * exp(-abs(p.x) * 2.6)) * 0.55;
    float tw = 0.9 + 0.1 * sin(uTime * 2.1 + uPhase * 6.2831);
    float a = (core + glow + rays) * uIntensity * tw * smoothstep(1.0, 0.7, d);
    vec3 col = mix(uColor, vec3(1.0, 0.98, 0.92), core * 0.8);
    gl_FragColor = vec4(col, a);
  }
`;
const haloFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime;
  uniform float uIntensity;
  varying vec2 vUv;
  void main() {
    float d = length(vUv * 2.0);
    float a = 0.0;
    // 外へ広がって消える二重の輪
    for (int i = 0; i < 2; i++) {
      float t = fract(uTime * 0.42 + float(i) * 0.5);
      float r = mix(0.22, 0.95, t);
      float ring = exp(-pow((d - r) * 28.0, 2.0));
      a += ring * (1.0 - t) * 0.8;
    }
    a += exp(-d * d * 10.0) * 0.18;
    a *= uIntensity * smoothstep(1.0, 0.9, d);
    gl_FragColor = vec4(uColor, a);
  }
`;

/* ---------- 星座の線（太さのある光の帯） ---------- */
const lineVertex = /* glsl */ `
  attribute vec3 aStart;
  attribute vec3 aEnd;
  attribute float aSide;
  attribute float aT;
  attribute float aSeg;
  uniform float uWidth;
  varying float vSide;
  varying float vT;
  varying float vSeg;
  void main() {
    vec4 a = modelViewMatrix * vec4(aStart, 1.0);
    vec4 b = modelViewMatrix * vec4(aEnd, 1.0);
    vec2 dir = normalize(b.xy - a.xy + vec2(1e-5, 0.0));
    vec2 n = vec2(-dir.y, dir.x);
    vec4 mv = mix(a, b, aT);
    mv.xy += n * aSide * uWidth;
    gl_Position = projectionMatrix * mv;
    vSide = aSide;
    vT = aT;
    vSeg = aSeg;
  }
`;
const lineFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime;
  uniform float uSelected;
  varying float vSide;
  varying float vT;
  varying float vSeg;
  void main() {
    float glow = exp(-vSide * vSide * 9.0);
    float core = exp(-vSide * vSide * 120.0);
    // 一夜目から七夜目へ流れる光
    float along = vSeg + vT;
    float flow = pow(0.5 + 0.5 * sin(along * 3.2 - uTime * 1.6), 6.0);
    // 端は星に溶ける
    float ends = smoothstep(0.0, 0.12, vT) * (1.0 - smoothstep(0.88, 1.0, vT));
    // 選んだ夜までの道のりは明るく
    float walked = vSeg < uSelected ? 1.0 : 0.45;
    float a = (glow * 0.4 + core * 0.9 + flow * glow * 0.7) * walked * mix(0.35, 1.0, ends);
    gl_FragColor = vec4(uColor, a);
  }
`;

function damp(current: number, target: number, rate: number, delta: number) {
  return current + (target - current) * (1 - Math.exp(-rate * delta));
}

const starMap: SceneFactory<StarMapOptions> = (ctx) => {
  const { THREE, renderer, canvas } = ctx;
  let options = ctx.options;
  let width = ctx.width;
  let height = ctx.height;
  const pixelRatio = renderer.getPixelRatio();

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, width / height, 0.1, 200);

  // orbit（回転） > focus（選んだ星を中央へ寄せる平行移動） > 星と線
  const orbit = new THREE.Group();
  const focus = new THREE.Group();
  orbit.add(focus);
  scene.add(orbit);

  /* 背景の星空 */
  const bgPositions = new Float32Array(BG_COUNT * 3);
  const bgSizes = new Float32Array(BG_COUNT);
  const bgPhases = new Float32Array(BG_COUNT);
  const bgColors = new Float32Array(BG_COUNT * 3);
  const tints = [[0.95, 0.93, 0.88], [0.75, 0.82, 1.0], [0.98, 0.86, 0.6], [0.66, 0.7, 0.8]];
  for (let i = 0; i < BG_COUNT; i++) {
    // 球殻に散らし、天の川のような帯に少し集める
    const u = Math.random() * 2 - 1;
    const theta = Math.random() * Math.PI * 2;
    let y = u;
    if (Math.random() < 0.45) y = (Math.random() - 0.5) * 0.35 + Math.sin(theta * 1.0) * 0.25;
    const r = 34 + Math.random() * 26;
    const s = Math.sqrt(Math.max(0, 1 - y * y));
    bgPositions[i * 3] = Math.cos(theta) * s * r;
    bgPositions[i * 3 + 1] = y * r;
    bgPositions[i * 3 + 2] = Math.sin(theta) * s * r;
    bgSizes[i] = 1.2 + Math.pow(Math.random(), 3) * 4.5;
    bgPhases[i] = Math.random();
    const tint = tints[Math.floor(Math.random() * tints.length)];
    const k = 0.45 + Math.random() * 0.55;
    bgColors[i * 3] = tint[0] * k;
    bgColors[i * 3 + 1] = tint[1] * k;
    bgColors[i * 3 + 2] = tint[2] * k;
  }
  const bgGeometry = new THREE.BufferGeometry();
  bgGeometry.setAttribute("position", new THREE.BufferAttribute(bgPositions, 3));
  bgGeometry.setAttribute("aSize", new THREE.BufferAttribute(bgSizes, 1));
  bgGeometry.setAttribute("aPhase", new THREE.BufferAttribute(bgPhases, 1));
  bgGeometry.setAttribute("aColor", new THREE.BufferAttribute(bgColors, 3));
  const bgMaterial = new THREE.ShaderMaterial({
    vertexShader: bgVertex,
    fragmentShader: bgFragment,
    uniforms: { uTime: { value: 0 }, uPixelRatio: { value: pixelRatio } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const background = new THREE.Points(bgGeometry, bgMaterial);
  background.frustumCulled = false;
  scene.add(background);

  /* 七つの星 */
  const plane = new THREE.PlaneGeometry(1, 1);
  const stars = places.map((_, index) => {
    const material = new THREE.ShaderMaterial({
      vertexShader: billboardVertex,
      fragmentShader: starFragment,
      uniforms: {
        uScale: { value: 1 },
        uColor: { value: new THREE.Color(...PALE) },
        uIntensity: { value: 0.6 },
        uTime: { value: 0 },
        uPhase: { value: index / COUNT },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(plane, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = 2;
    focus.add(mesh);
    return { mesh, material, emphasis: index === options.selected ? 1 : 0 };
  });

  const haloMaterial = new THREE.ShaderMaterial({
    vertexShader: billboardVertex,
    fragmentShader: haloFragment,
    uniforms: {
      uScale: { value: 1.6 },
      uColor: { value: new THREE.Color(...GOLD) },
      uTime: { value: 0 },
      uIntensity: { value: 1 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const halo = new THREE.Mesh(plane, haloMaterial);
  halo.frustumCulled = false;
  halo.renderOrder = 3;
  focus.add(halo);

  /* 当たり判定用の見えない球 */
  const hitGeometry = new THREE.SphereGeometry(0.42, 10, 8);
  const hitMaterial = new THREE.MeshBasicMaterial({ visible: false });
  const hits = places.map((_, index) => {
    const mesh = new THREE.Mesh(hitGeometry, hitMaterial);
    mesh.userData.index = index;
    focus.add(mesh);
    return mesh;
  });

  /* 星座の線 */
  const segments = COUNT - 1;
  const lineGeometry = new THREE.BufferGeometry();
  const aStart = new Float32Array(segments * 4 * 3);
  const aEnd = new Float32Array(segments * 4 * 3);
  const aSide = new Float32Array(segments * 4);
  const aT = new Float32Array(segments * 4);
  const aSeg = new Float32Array(segments * 4);
  const lineIndex: number[] = [];
  for (let s = 0; s < segments; s++) {
    for (let v = 0; v < 4; v++) {
      const i = s * 4 + v;
      aSide[i] = v % 2 === 0 ? -1 : 1;
      aT[i] = v < 2 ? 0 : 1;
      aSeg[i] = s;
    }
    const o = s * 4;
    lineIndex.push(o, o + 1, o + 2, o + 2, o + 1, o + 3);
  }
  // position は使わないが、描画する頂点数を three に知らせるために置く
  lineGeometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(segments * 4 * 3), 3));
  const startAttr = new THREE.BufferAttribute(aStart, 3);
  const endAttr = new THREE.BufferAttribute(aEnd, 3);
  lineGeometry.setAttribute("aStart", startAttr);
  lineGeometry.setAttribute("aEnd", endAttr);
  lineGeometry.setAttribute("aSide", new THREE.BufferAttribute(aSide, 1));
  lineGeometry.setAttribute("aT", new THREE.BufferAttribute(aT, 1));
  lineGeometry.setAttribute("aSeg", new THREE.BufferAttribute(aSeg, 1));
  lineGeometry.setIndex(lineIndex);
  const lineMaterial = new THREE.ShaderMaterial({
    vertexShader: lineVertex,
    fragmentShader: lineFragment,
    uniforms: {
      uColor: { value: new THREE.Color(...GOLD) },
      uTime: { value: 0 },
      uWidth: { value: 0.09 },
      uSelected: { value: options.selected },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    // 線の四角形は星の並ぶ向きによって裏返るので、両面を描く
    side: THREE.DoubleSide,
  });
  const line = new THREE.Mesh(lineGeometry, lineMaterial);
  line.frustumCulled = false;
  line.renderOrder = 1;
  focus.add(line);

  /* 配置（PC とスマホで並びを変える） */
  const positions = places.map(() => new THREE.Vector3());
  let layout: "desk" | "mobile" | null = null;
  let extent = DESK;

  function applyLayout(next: "desk" | "mobile") {
    if (next === layout) return;
    layout = next;
    extent = next === "desk" ? DESK : MOBILE;
    places.forEach((place, index) => {
      const x = next === "desk" ? place.x : place.mx;
      const y = next === "desk" ? place.y : place.my;
      const t = (place.night - 1) / (COUNT - 1);
      positions[index].set(
        ((x - 50) / 50) * (extent.w / 2),
        ((50 - y) / 50) * (extent.h / 2),
        DEPTH - t * DEPTH * 2 + JITTER[index],
      );
      stars[index].mesh.position.copy(positions[index]);
      hits[index].position.copy(positions[index]);
    });
    for (let s = 0; s < segments; s++) {
      const a = positions[s];
      const b = positions[s + 1];
      for (let v = 0; v < 4; v++) {
        const i = (s * 4 + v) * 3;
        aStart[i] = a.x; aStart[i + 1] = a.y; aStart[i + 2] = a.z;
        aEnd[i] = b.x; aEnd[i + 1] = b.y; aEnd[i + 2] = b.z;
      }
    }
    startAttr.needsUpdate = true;
    endAttr.needsUpdate = true;
    focusCurrent.copy(focusTarget());
  }

  function focusTarget() {
    return positions[options.selected].clone().multiplyScalar(-FOCUS_PULL);
  }

  const focusCurrent = new THREE.Vector3();

  function fitCamera() {
    camera.aspect = width / height;
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const hx = extent.w / 2 + 0.9;
    const hy = extent.h / 2 + 0.9;
    const distance = Math.max(hy / tanHalf, hx / (tanHalf * camera.aspect)) + DEPTH * 0.6;
    camera.position.set(0, 0, distance);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    // 星の大きさは画面の大きさにあまり左右されないよう、距離に合わせる
    starScale = distance * 0.075;
  }

  let starScale = 1;
  applyLayout(width / height < 0.9 ? "mobile" : "desk");
  fitCamera();

  /* ドラッグで回転・クリックで選ぶ */
  let yaw = 0;
  let pitch = 0.06;
  let yawVelocity = 0;
  let pitchVelocity = 0;
  let dragging = false;
  let pointerId = -1;
  let downX = 0;
  let downY = 0;
  let lastX = 0;
  let lastY = 0;
  let lastMove = 0;
  let moved = 0;
  let idleSince = 0;
  let clock = 0;
  const PITCH_LIMIT = 0.55;
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  function pick(clientX: number, clientY: number) {
    const rect = canvas.getBoundingClientRect();
    ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObjects(hits, false)[0];
    return hit ? (hit.object.userData.index as number) : -1;
  }

  function onPointerDown(event: PointerEvent) {
    if (event.button !== 0 || dragging) return;
    dragging = true;
    pointerId = event.pointerId;
    downX = lastX = event.clientX;
    downY = lastY = event.clientY;
    lastMove = performance.now();
    moved = 0;
    yawVelocity = 0;
    pitchVelocity = 0;
    try { canvas.setPointerCapture(event.pointerId); } catch { /* 捕捉できなくても動く */ }
  }

  function onPointerMove(event: PointerEvent) {
    if (!dragging) {
      if (event.pointerType === "mouse") canvas.style.cursor = pick(event.clientX, event.clientY) >= 0 ? "pointer" : "";
      return;
    }
    if (event.pointerId !== pointerId) return;
    const now = performance.now();
    const dt = Math.max(1, now - lastMove) / 1000;
    const dx = event.clientX - lastX;
    const dy = event.clientY - lastY;
    lastX = event.clientX;
    lastY = event.clientY;
    lastMove = now;
    moved = Math.max(moved, Math.hypot(event.clientX - downX, event.clientY - downY));
    const k = 3.2 / Math.max(320, Math.min(width, 900));
    yaw += dx * k;
    pitch = THREE.MathUtils.clamp(pitch + dy * k, -PITCH_LIMIT, PITCH_LIMIT);
    yawVelocity = (dx * k) / dt;
    pitchVelocity = (dy * k) / dt;
    idleSince = clock;
  }

  function endDrag(event: PointerEvent, cancelled: boolean) {
    if (!dragging || event.pointerId !== pointerId) return;
    dragging = false;
    pointerId = -1;
    idleSince = clock;
    // 少し止まってから離したら慣性は付けない
    if (performance.now() - lastMove > 90) {
      yawVelocity = 0;
      pitchVelocity = 0;
    }
    if (!cancelled && moved < 6) {
      yawVelocity = 0;
      pitchVelocity = 0;
      const index = pick(event.clientX, event.clientY);
      if (index >= 0) options.onPick(index);
    }
  }
  const onPointerUp = (event: PointerEvent) => endDrag(event, false);
  const onPointerCancel = (event: PointerEvent) => endDrag(event, true);
  const onPointerLeave = () => { if (!dragging) canvas.style.cursor = ""; };

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerCancel);
  canvas.addEventListener("pointerleave", onPointerLeave);

  /* 画面上の位置を HTML のボタンへ */
  const projected = new Float32Array(COUNT * 3);
  const world = new THREE.Vector3();

  function project() {
    if (!options.onProject) return;
    for (let i = 0; i < COUNT; i++) {
      world.copy(positions[i]);
      focus.localToWorld(world);
      const viewZ = world.distanceTo(camera.position);
      world.project(camera);
      projected[i * 3] = (world.x * 0.5 + 0.5) * width;
      projected[i * 3 + 1] = (-world.y * 0.5 + 0.5) * height;
      projected[i * 3 + 2] = THREE.MathUtils.clamp((viewZ - camera.position.z + DEPTH) / (DEPTH * 2), 0, 1);
    }
    options.onProject(projected, width, height);
  }

  const target = new THREE.Vector3();

  return {
    resize(w, h) {
      width = w;
      height = h;
      applyLayout(w / h < 0.9 ? "mobile" : "desk");
      fitCamera();
    },

    update(next) {
      const changed = next.selected !== options.selected;
      options = next;
      if (changed) {
        lineMaterial.uniforms.uSelected.value = next.selected;
        idleSince = clock;
      }
    },

    frame(time, delta) {
      clock = time;

      // 回転：ドラッグ中は指に追従、離したら慣性、しばらくしたらゆっくり正面付近で揺れる
      if (!dragging) {
        yaw += yawVelocity * delta;
        pitch = THREE.MathUtils.clamp(pitch + pitchVelocity * delta, -PITCH_LIMIT, PITCH_LIMIT);
        const decay = Math.exp(-3.2 * delta);
        yawVelocity *= decay;
        pitchVelocity *= decay;
        if (time - idleSince > 2.5) {
          const home = Math.round(yaw / (Math.PI * 2)) * Math.PI * 2;
          yaw = damp(yaw, home + Math.sin(time * 0.13) * 0.32, 0.35, delta);
          pitch = damp(pitch, 0.06 + Math.sin(time * 0.09) * 0.06, 0.35, delta);
        }
      }
      orbit.rotation.set(pitch, yaw, 0, "YXZ");

      // 選んだ星を中央へ
      target.copy(positions[options.selected]).multiplyScalar(-FOCUS_PULL);
      const f = 1 - Math.exp(-2.6 * delta);
      focusCurrent.lerp(target, delta === 0 ? 0 : f);
      focus.position.copy(focusCurrent);

      // 星：選んだものは大きく金色に、ほかは淡く
      for (let i = 0; i < COUNT; i++) {
        const star = stars[i];
        star.emphasis = damp(star.emphasis, i === options.selected ? 1 : 0, 6, delta);
        const e = star.emphasis;
        const u = star.material.uniforms;
        u.uTime.value = time;
        u.uScale.value = starScale * (0.75 + e * 0.75);
        u.uIntensity.value = 0.55 + e * 0.6;
        (u.uColor.value as THREE.Color).setRGB(
          PALE[0] + (GOLD[0] - PALE[0]) * (0.3 + e * 0.7),
          PALE[1] + (GOLD[1] - PALE[1]) * (0.3 + e * 0.7),
          PALE[2] + (GOLD[2] - PALE[2]) * (0.3 + e * 0.7),
        );
      }
      halo.position.copy(positions[options.selected]);
      haloMaterial.uniforms.uTime.value = time;
      haloMaterial.uniforms.uScale.value = starScale * 2.4;
      haloMaterial.uniforms.uIntensity.value = stars[options.selected].emphasis;

      lineMaterial.uniforms.uTime.value = time;
      lineMaterial.uniforms.uWidth.value = starScale * 0.26;
      bgMaterial.uniforms.uTime.value = time;
      // 背景は回転の一部だけ追従させ、遠さを出す
      background.rotation.set(pitch * 0.4, yaw * 0.4 + time * 0.004, 0, "YXZ");

      scene.updateMatrixWorld();
      project();
      renderer.render(scene, camera);
    },

    dispose() {
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerCancel);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      canvas.style.cursor = "";
      bgGeometry.dispose();
      bgMaterial.dispose();
      plane.dispose();
      stars.forEach((star) => star.material.dispose());
      haloMaterial.dispose();
      hitGeometry.dispose();
      hitMaterial.dispose();
      lineGeometry.dispose();
      lineMaterial.dispose();
    },
  };
};

export default starMap;
