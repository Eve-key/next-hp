import type * as THREE from "three";
import type { SceneFactory } from "../types";

/**
 * 背景に漂う星と蛍の粒子（登場人物・ギャラリー）。
 * - 小さな金の星：ゆっくり上へ流れ、またたく
 * - 黄緑の蛍：少数がふらふらとさまよい、明滅する
 * 粒子の位置はカメラの視野に対する割合で持ち、どの大きさのキャンバスでも埋まる。
 * ポインターでカメラを少しずらし、手前ほど大きく動く視差を出す。
 */
export type AmbientOptions = {
  density: "low" | "medium";
  /** 星（金）と蛍（黄緑）のどちらを多めにするか */
  tint?: "star" | "firefly";
};

const CAMERA_Z = 10;
const FOV = 50;

const COUNTS = {
  low: { stars: 80, fireflies: 9 },
  medium: { stars: 180, fireflies: 18 },
} as const;

const vertexShader = /* glsl */ `
  attribute vec4 aSeed;   // x,y: 視野内の位置（-1〜1） z: 奥行き w: 乱数
  attribute float aKind;  // 0 = 星, 1 = 蛍
  attribute float aSize;  // 基準距離での大きさ（CSS px）
  uniform float uTime;
  uniform float uAspect;
  uniform float uTanHalf;
  uniform float uPixelRatio;
  varying float vAlpha;
  varying float vKind;

  void main() {
    float seed = aSeed.w;
    float z = aSeed.z;
    vec2 n = aSeed.xy;

    if (aKind < 0.5) {
      // 星：ゆっくり上へ、わずかに横揺れ。上端まで行ったら下から戻る
      n.y = mod(n.y + uTime * (0.006 + seed * 0.01) + 1.0, 2.0) - 1.0;
      n.x += sin(uTime * 0.12 + seed * 40.0) * 0.012;
    } else {
      // 蛍：いくつかの正弦波を重ねてさまよう
      float t = uTime * (0.05 + seed * 0.04);
      n.x += sin(t * 2.3 + seed * 17.0) * 0.18 + sin(t * 5.1 + seed * 3.0) * 0.05;
      n.y += cos(t * 1.9 + seed * 11.0) * 0.14 + sin(t * 4.3 + seed * 7.0) * 0.05;
      z += sin(t * 1.3 + seed * 5.0) * 0.8;
    }

    // 視野に対する割合から、その奥行きでの実際の座標へ（少しはみ出させて端の欠けを防ぐ）
    float dist = ${CAMERA_Z.toFixed(1)} - z;
    float halfH = dist * uTanHalf * 1.1;
    vec3 world = vec3(n.x * halfH * uAspect, n.y * halfH, z);

    vec4 mv = modelViewMatrix * vec4(world, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * uPixelRatio * (${CAMERA_Z.toFixed(1)} / -mv.z);

    float alpha;
    if (aKind < 0.5) {
      float tw = sin(uTime * (0.6 + seed * 1.6) + seed * 60.0);
      alpha = 0.35 + 0.4 * (0.5 + 0.5 * tw);
      alpha *= 1.0 - smoothstep(0.82, 1.0, abs(n.y)); // 上下の端で消えて入れ替わる
    } else {
      float p = 0.5 + 0.5 * sin(uTime * (0.5 + seed * 0.5) + seed * 30.0);
      alpha = 0.12 + 0.75 * p * p * p;
    }
    // 遠いほど淡く
    alpha *= mix(0.55, 1.0, smoothstep(-6.0, 2.0, z));
    vAlpha = alpha;
    vKind = aKind;
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uStar;
  uniform vec3 uFirefly;
  varying float vAlpha;
  varying float vKind;

  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0; // 0（中心）〜1（端）
    if (d > 1.0) discard;
    float core = 1.0 - smoothstep(0.0, 0.35, d);
    float glow = exp(-d * d * 5.0) * (1.0 - d);
    vec3 color = mix(uStar, uFirefly, vKind);
    float a = (core * 0.9 + glow * 0.55) * vAlpha;
    gl_FragColor = vec4(color, a); // AdditiveBlending が a を掛ける
  }
`;

const createAmbient: SceneFactory<AmbientOptions> = ({ THREE: T, renderer, width, height, pointer, options }) => {
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(FOV, width / height, 0.1, 50);
  camera.position.set(0, 0, CAMERA_Z);

  const material = new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: T.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uAspect: { value: width / height },
      uTanHalf: { value: Math.tan(T.MathUtils.degToRad(FOV / 2)) },
      uPixelRatio: { value: renderer.getPixelRatio() },
      uStar: { value: new T.Color(0xe8c872) },
      uFirefly: { value: new T.Color(0xc8e66a) },
    },
  });

  let geometry: THREE.BufferGeometry | null = null;
  let points: THREE.Points | null = null;
  let current = "";

  const build = (opts: AmbientOptions) => {
    const key = `${opts.density}:${opts.tint ?? "star"}`;
    if (key === current) return;
    current = key;
    if (points) scene.remove(points);
    geometry?.dispose();

    const base = COUNTS[opts.density];
    const stars = opts.tint === "firefly" ? Math.round(base.stars * 0.6) : base.stars;
    const fireflies = opts.tint === "firefly" ? base.fireflies * 2 : base.fireflies;
    const total = stars + fireflies;

    const seeds = new Float32Array(total * 4);
    const kinds = new Float32Array(total);
    const sizes = new Float32Array(total);
    for (let i = 0; i < total; i++) {
      const firefly = i >= stars;
      seeds[i * 4] = Math.random() * 2 - 1;
      seeds[i * 4 + 1] = Math.random() * 2 - 1;
      seeds[i * 4 + 2] = firefly ? -3 + Math.random() * 5 : -6 + Math.random() * 8;
      seeds[i * 4 + 3] = Math.random();
      kinds[i] = firefly ? 1 : 0;
      // 星はたいてい小さく、まれに少し大きい
      sizes[i] = firefly ? 18 + Math.random() * 12 : 4 + Math.pow(Math.random(), 3) * 8;
    }

    geometry = new T.BufferGeometry();
    // position は使わないが、描画範囲の判定に要るので置いておく
    geometry.setAttribute("position", new T.BufferAttribute(new Float32Array(total * 3), 3));
    geometry.setAttribute("aSeed", new T.BufferAttribute(seeds, 4));
    geometry.setAttribute("aKind", new T.BufferAttribute(kinds, 1));
    geometry.setAttribute("aSize", new T.BufferAttribute(sizes, 1));

    points = new T.Points(geometry, material);
    points.frustumCulled = false;
    scene.add(points);
  };

  build(options);

  return {
    resize(w, h) {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      material.uniforms.uAspect.value = w / h;
      material.uniforms.uPixelRatio.value = renderer.getPixelRatio();
    },
    frame(time, delta) {
      material.uniforms.uTime.value = time;
      // ポインターの方へカメラをわずかにずらす（なめらかに追う）
      const tx = pointer.active ? pointer.x * 0.45 : 0;
      const ty = pointer.active ? pointer.y * 0.3 : 0;
      const k = 1 - Math.exp(-delta * 1.5);
      camera.position.x += (tx - camera.position.x) * k;
      camera.position.y += (ty - camera.position.y) * k;
      renderer.render(scene, camera);
    },
    update(next) {
      build(next);
    },
    dispose() {
      if (points) scene.remove(points);
      geometry?.dispose();
      material.dispose();
    },
  };
};

export default createAmbient;
