"use client";

import { useMemo } from "react";
import ThreeStage from "../three/three-stage";
import type { AmbientOptions } from "../three/scenes/ambient";

const loadAmbient = () => import("../three/scenes/ambient");

/**
 * 背後に漂う星と蛍の粒子（装飾のみ）。
 * 親の中で絶対配置にするので、置き場所と大きさは className で決める。
 * 動きを減らす設定・WebGL なしでは何も描かない。
 */
export default function AmbientBackdrop({
  density,
  tint,
  className,
}: AmbientOptions & { className?: string }) {
  const options = useMemo<AmbientOptions>(() => ({ density, tint }), [density, tint]);
  return (
    <div className={className} aria-hidden="true">
      <ThreeStage load={loadAmbient} options={options} />
    </div>
  );
}
