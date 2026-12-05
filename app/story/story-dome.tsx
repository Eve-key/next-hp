"use client";

import ThreeStage from "../three/three-stage";
import type { PlanetariumOptions } from "../three/scenes/planetarium";

// ThreeStage は load の参照が変わると作り直すので、モジュールの外側に置く
const loadPlanetarium = () => import("../three/scenes/planetarium");
const options: PlanetariumOptions = {};

/** STORY 見出しの3Dのプラネタリウム（飾り。読み上げない） */
export default function StoryDome({ className }: { className?: string }) {
  return <ThreeStage load={loadPlanetarium} options={options} className={className} />;
}
