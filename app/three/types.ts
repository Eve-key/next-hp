import type * as THREE from "three";

export type ThreeModule = typeof THREE;

/** 画面上のポインター位置（-1〜1）。値は毎フレーム書き換わる */
export type Pointer = { x: number; y: number; active: boolean };

export type SceneContext<Options> = {
  THREE: ThreeModule;
  renderer: THREE.WebGLRenderer;
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  pointer: Pointer;
  options: Options;
};

export type SceneInstance<Options> = {
  /** キャンバスの大きさが変わったとき（CSS px） */
  resize(width: number, height: number): void;
  /** 毎フレーム。time は開始からの秒、delta は前フレームからの秒。描画（renderer.render）もここで行う */
  frame(time: number, delta: number): void;
  /** options が変わったとき（星図の選択など） */
  update?(options: Options): void;
  /** 破棄。ジオメトリ・マテリアル・テクスチャ・イベントリスナーを解放する */
  dispose(): void;
};

export type SceneFactory<Options> = (context: SceneContext<Options>) => SceneInstance<Options>;
