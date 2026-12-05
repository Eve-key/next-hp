"use client";

import ThreeStage from "./three/three-stage";
import type { TopSkyOptions } from "./three/scenes/top-sky";

// ThreeStage は load の参照が変わると作り直すので、モジュールの外側に置く
const loadSky = () => import("./three/scenes/top-sky");
const options: TopSkyOptions = {};

/** TOP ヒーローの3Dの星空（飾り。読み上げない） */
export default function TopSkyStage({ className }: { className?: string }) {
  return <ThreeStage load={loadSky} options={options} className={className} />;
}
