"use client";

import { useEffect, useRef, useState } from "react";
import type { Pointer, SceneFactory, SceneInstance } from "./types";
import styles from "./three-stage.module.scss";

const MAX_PIXEL_RATIO = 1.75;

/**
 * three.js の場面を描くキャンバス。
 * - three.js と場面のコードは、描けるとわかってから読み込む（load は動的 import を返す関数）
 * - 動きを減らす設定・WebGL が使えない環境では何も描かない（平面版がそのまま見える）
 * - 画面外・タブ非表示では描画を止める
 * 3D が描けたら data-three-ready を付ける。ページ側は
 * `.host:has([data-three-ready]) .flat { display: none }` のように平面版の装飾を隠す。
 */
export default function ThreeStage<Options>({
  load,
  options,
  interactive = false,
  className,
  label,
}: {
  load: () => Promise<{ default: SceneFactory<Options> }>;
  options: Options;
  /** true ならキャンバスがポインター操作（ドラッグ・クリック）を受け取る */
  interactive?: boolean;
  className?: string;
  /** 操作できる3Dのときの説明（読み上げ用）。装飾だけなら省略して aria-hidden にする */
  label?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const instanceRef = useRef<SceneInstance<Options> | null>(null);
  const optionsRef = useRef(options);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    optionsRef.current = options;
    instanceRef.current?.update?.(options);
  }, [options]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches) return;

    let disposed = false;
    let frameId = 0;
    let visible = true;
    let pageVisible = !document.hidden;
    let cleanup = () => {};
    const pointer: Pointer = { x: 0, y: 0, active: false };

    (async () => {
      const [THREE, scene] = await Promise.all([import("three"), load()]);
      if (disposed) return;

      let renderer: import("three").WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
      } catch {
        return; // WebGL が使えない：平面版のまま
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
      renderer.setClearColor(0x000000, 0);

      const rect = canvas.getBoundingClientRect();
      const width = Math.max(1, rect.width);
      const height = Math.max(1, rect.height);
      renderer.setSize(width, height, false);

      const instance = scene.default({ THREE, renderer, canvas, width, height, pointer, options: optionsRef.current });
      instanceRef.current = instance;

      const clock = new THREE.Clock();
      const loop = () => {
        frameId = requestAnimationFrame(loop);
        if (!visible || !pageVisible) {
          clock.getDelta();
          return;
        }
        const delta = Math.min(clock.getDelta(), 0.1);
        instance.frame(clock.elapsedTime, delta);
      };

      const resizeObserver = new ResizeObserver(([entry]) => {
        const w = Math.max(1, entry.contentRect.width);
        const h = Math.max(1, entry.contentRect.height);
        renderer.setSize(w, h, false);
        instance.resize(w, h);
      });
      resizeObserver.observe(canvas);

      const intersection = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
      intersection.observe(canvas);

      const onVisibility = () => { pageVisible = !document.hidden; };
      document.addEventListener("visibilitychange", onVisibility);

      const onPointer = (event: PointerEvent) => {
        pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
        pointer.y = -((event.clientY / window.innerHeight) * 2 - 1);
        pointer.active = true;
      };
      window.addEventListener("pointermove", onPointer, { passive: true });

      // 途中で動きを減らす設定に切り替えたら止める
      const onMotion = () => { if (motion.matches) cleanup(); };
      motion.addEventListener("change", onMotion);

      cleanup = () => {
        cancelAnimationFrame(frameId);
        resizeObserver.disconnect();
        intersection.disconnect();
        document.removeEventListener("visibilitychange", onVisibility);
        window.removeEventListener("pointermove", onPointer);
        motion.removeEventListener("change", onMotion);
        instance.dispose();
        renderer.dispose();
        instanceRef.current = null;
        setReady(false);
        cleanup = () => {};
      };

      instance.frame(0, 0);
      loop();
      setReady(true);
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, [load]);

  return (
    <canvas
      ref={canvasRef}
      className={`${styles.stage} ${interactive ? styles.interactive : ""} ${className ?? ""}`}
      data-three-ready={ready ? "" : undefined}
      {...(label && ready ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    />
  );
}
