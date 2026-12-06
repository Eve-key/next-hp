"use client";

import { useState, type ReactNode } from "react";
import { outfitLabels, outfits, type Outfit } from "../content/heroines";
import styles from "./characters.module.scss";

/** 立ち絵と衣装（制服・私服）の切り替え。絵はサーバーで描いたものを受け取って出し分ける */
export default function OutfitSwitcher({
  stands,
  badge,
  children,
}: {
  stands: Record<Outfit, ReactNode>;
  badge: string;
  children: ReactNode;
}) {
  const [outfit, setOutfit] = useState<Outfit>("uniform");

  return (
    <div className={styles.showcase}>
      <div className={styles.stand}>
        <span className={styles.badge}>{badge}</span>
        {stands[outfit]}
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
      </div>
    </div>
  );
}
