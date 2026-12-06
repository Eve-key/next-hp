"use client";

import Link from "next/link";
import { useCallback, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { findHeroine } from "../content/heroines";
import { nightLabel, places } from "../content/places";
import ThreeStage from "../three/three-stage";
import styles from "./starmap.module.scss";

const loadStarMap = () => import("../three/scenes/star-map");

/** ボタンの名前がキャンバスからはみ出さないよう、左右に残す余白（px） */
const EDGE = 44;

function StarShape({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 10 10" className={className}>
      <path d="M5 0 L6.2 3.8 L10 5 L6.2 6.2 L5 10 L3.8 6.2 L0 5 L3.8 3.8 Z" />
    </svg>
  );
}

const deskLine = places.map((place) => `${place.x},${place.y}`).join(" ");
const mobileLine = places.map((place) => `${place.mx},${place.my}`).join(" ");

/** 森の七つの場所を星座のように結んだ星図。arts はサーバーで描いた各場所の絵 */
export default function StarMap({ arts, avatars }: { arts: readonly ReactNode[]; avatars: Readonly<Record<string, ReactNode>> }) {
  const [selected, setSelected] = useState(0);
  const count = places.length;
  const place = places[selected];
  const heroine = place.who === "all" ? undefined : findHeroine(place.who);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const onPick = useCallback((index: number) => setSelected(index), []);
  // 3D の星の画面上の位置へボタンを動かす（キャンバス左上からの px）
  const onProject = useCallback((points: Float32Array, width: number, height: number) => {
    buttons.current.forEach((button, index) => {
      if (!button) return;
      const x = Math.min(Math.max(points[index * 3], EDGE), width - EDGE);
      const y = Math.min(Math.max(points[index * 3 + 1], 12), height - 36);
      button.style.setProperty("--sx", `${x.toFixed(1)}px`);
      button.style.setProperty("--sy", `${y.toFixed(1)}px`);
      button.style.setProperty("--sd", points[index * 3 + 2].toFixed(2));
    });
  }, []);
  const stageOptions = useMemo(() => ({ selected, onPick, onProject }), [selected, onPick, onProject]);

  return (
    <>
      <section className={styles.chartSection} aria-label="星図">
        <div className={styles.chartFrame}>
          <ThreeStage interactive load={loadStarMap} options={stageOptions} label="森の七つの場所の立体星図" />
          <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className={styles.grid}>
            <g fill="none" stroke="rgba(242,238,224,.07)" strokeWidth=".3" vectorEffect="non-scaling-stroke">
              <ellipse cx="50" cy="50" rx="46" ry="46" /><ellipse cx="50" cy="50" rx="32" ry="32" /><ellipse cx="50" cy="50" rx="18" ry="18" />
              <line x1="50" y1="0" x2="50" y2="100" /><line x1="0" y1="50" x2="100" y2="50" />
            </g>
          </svg>
          <div className={styles.chart} role="group" aria-label="森の七つの場所">
            <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className={`${styles.path} ${styles.desk}`}>
              <polyline points={deskLine} vectorEffect="non-scaling-stroke" />
            </svg>
            <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className={`${styles.path} ${styles.mobile}`}>
              <polyline points={mobileLine} vectorEffect="non-scaling-stroke" />
            </svg>
            {places.map((item, index) => (
              <button
                key={item.id}
                ref={(element) => { buttons.current[index] = element; }}
                type="button"
                className={`${styles.star} ${index === selected ? styles.on : ""}`}
                aria-pressed={index === selected}
                onClick={() => setSelected(index)}
                style={{ "--x": `${item.x}%`, "--y": `${item.y}%`, "--mx": `${item.mx}%`, "--my": `${item.my}%` } as CSSProperties}
              >
                <span className={styles.ring} aria-hidden="true" />
                <StarShape className={styles.core} />
                <span className={styles.starLabel}>{nightLabel(item.night)} {item.name}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.detail} aria-live="polite" key={place.id}>
        <div className={styles.detailArt}>{arts[selected]}</div>
        <div className={styles.detailText}>
          <div className={styles.placeHead}>
            <span>{nightLabel(place.night)}</span>
            <h2>{place.name}</h2>
            <span className={styles.kana}>{place.kana}</span>
          </div>
          <div className={styles.event}>
            <h3>{place.title}</h3>
            <p>{place.text}</p>
          </div>
          <div className={styles.who}>
            <span className={styles.avatar} aria-hidden="true">{heroine ? avatars[heroine.id] : null}</span>
            <span className={styles.whoText}>
              <span>この夜に会える人</span>
              <strong>{heroine?.name ?? "全員"}</strong>
            </span>
            <Link href={heroine ? `/characters/${heroine.id}/` : "/characters/"} className={styles.whoLink}>紹介を見る</Link>
          </div>
          <div className={styles.steps}>
            <button type="button" aria-label="前の夜" onClick={() => setSelected((selected + count - 1) % count)}>
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
            </button>
            <button type="button" aria-label="次の夜" className={styles.nextStep} onClick={() => setSelected((selected + 1) % count)}>
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18l6-6-6-6" /></svg>
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
