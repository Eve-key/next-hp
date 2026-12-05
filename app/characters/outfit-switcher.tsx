"use client";

import { useState, type ReactNode } from "react";
import { faceLabels, outfitLabels, type Face, type Outfit } from "../content/heroines";
import styles from "./characters.module.scss";

const outfits: readonly Outfit[] = ["yukata", "casual"];

/**
 * 立ち絵と衣装・表情の切り替え。絵はサーバーで描いたものを受け取って出し分ける。
 * 表情差分は浴衣にしかないので、私服では表情の選択肢を出さない。
 */
export default function OutfitSwitcher({
  stands,
  faces,
  badge,
  children,
}: {
  stands: Record<Outfit, ReactNode>;
  faces: readonly ReactNode[];
  badge: string;
  children: ReactNode;
}) {
  const [outfit, setOutfit] = useState<Outfit>("yukata");
  const [face, setFace] = useState<Face>(1);

  return (
    <div className={styles.showcase}>
      <div className={styles.stand}>
        <span className={styles.badge}>{badge}</span>
        {stands[outfit]}
        {outfit === "yukata" && <div className={styles.faceInset}>{faces[face - 1]}</div>}
      </div>

      <div className={styles.profile}>
        {children}

        <div className={styles.choice}>
          <span className={styles.choiceLabel}>衣装</span>
          <div role="group" aria-label="衣装を選ぶ" className={styles.outfits}>
            {outfits.map((value) => (
              <button key={value} type="button" aria-pressed={outfit === value} onClick={() => setOutfit(value)}>
                {outfitLabels[value]}
              </button>
            ))}
          </div>
        </div>

        {outfit === "yukata" && (
          <div className={styles.choice}>
            <span className={styles.choiceLabel}>表情</span>
            <div role="group" aria-label="表情を選ぶ" className={styles.faces}>
              {faceLabels.map((label, index) => (
                <button key={label} type="button" aria-pressed={face === index + 1} onClick={() => setFace((index + 1) as Face)}>
                  <span className={styles.faceThumb}>{faces[index]}</span>
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
