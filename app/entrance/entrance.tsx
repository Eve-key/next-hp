"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type SyntheticEvent } from "react";
import { siteTitle } from "../content/site";
import { hasSeenEntrance, markEntranceSeen, sessionStore } from "./entrance-state";
import styles from "./entrance.module.scss";

const noopSubscribe = () => () => {};

const backgroundStars = [
  [160, 320, 1.4, .1], [230, 210, 1.2, .25], [300, 300, 1, .4], [350, 150, 1.3, .5], [470, 90, 1.1, .65],
  [540, 280, 1.4, .75], [610, 200, 1, .9], [660, 330, 1.2, 1], [420, 250, 1, 1.1], [270, 120, 1, 1.2], [580, 130, 1.1, 1.3],
] as const;

const sevenStars = [
  [268, 262, 5, .3], [322, 198, 4, .55], [392, 176, 6, .8], [452, 206, 4.5, 1.05],
  [506, 162, 5.5, 1.3], [560, 214, 4, 1.55], [524, 270, 5, 1.8],
] as const;

const treeline = "M0 140 L0 70 L30 40 L55 72 L80 30 L110 66 L140 20 L170 62 L200 44 L230 80 L260 26 L295 70 L330 50 L360 84 L395 18 L430 64 L460 46 L495 78 L530 30 L565 70 L600 52 L640 86 L675 24 L710 66 L745 44 L780 80 L815 20 L850 64 L885 48 L920 82 L955 28 L990 70 L1025 50 L1060 84 L1095 22 L1130 66 L1165 46 L1200 80 L1235 30 L1270 70 L1305 52 L1340 84 L1375 26 L1410 64 L1440 48 L1440 140 Z";

/**
 * 星見館の入口。TOP を初めて開いたときだけ重ねて表示する。
 * サーバー出力には含めず（見たことにしておく）、ブラウザで記録を読んでから出す。
 */
export default function Entrance() {
  const seen = useSyncExternalStore(noopSubscribe, () => hasSeenEntrance(sessionStore()), () => true);
  const [closed, setClosed] = useState(false);
  const [lit, setLit] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const lightButton = useRef<HTMLButtonElement>(null);
  const enterButton = useRef<HTMLButtonElement>(null);
  const open = !seen && !closed;

  // ネイティブのモーダルにして、フォーカスの閉じ込め・Esc・背面の操作不可をブラウザに任せる
  useEffect(() => {
    const element = dialog.current;
    if (!open || !element || element.open) return;
    element.showModal();
    lightButton.current?.focus();
  }, [open]);

  // 「森へ入る」が現れたら、そこへフォーカスを移す（演出があるときは現れるのを待つ）
  useEffect(() => {
    if (!lit) return;
    // 押したボタンは消えるので、まずダイアログ自体にフォーカスを預ける
    dialog.current?.focus();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = window.setTimeout(() => enterButton.current?.focus(), reduced ? 0 : 4300);
    return () => window.clearTimeout(id);
  }, [lit]);

  if (!open) return null;

  function close() {
    markEntranceSeen(sessionStore());
    dialog.current?.close();
    setClosed(true);
    requestAnimationFrame(() => document.getElementById("title")?.focus());
  }

  // Esc（ブラウザの「閉じる」要求）はスキップと同じ扱いにする
  function onCancel(event: SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault();
    close();
  }

  return (
    <dialog ref={dialog} tabIndex={-1} className={`${styles.entrance} ${lit ? styles.lit : ""}`} aria-label="星見館の入口" onCancel={onCancel}>
      <div className={styles.top}>
        <p>灯森村 星見館</p>
        <button type="button" className={styles.skip} onClick={close}>
          スキップしてTOPへ
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </button>
      </div>

      <div className={styles.stage}>
        <svg role="img" aria-label="星見館のドームに投影された七つ星" viewBox="0 0 800 420" className={styles.dome}>
          <path d="M40 400 A360 360 0 0 1 760 400" fill="#101c3b" stroke="rgba(232,200,114,.35)" strokeWidth="1.5" />
          <path d="M100 400 A300 300 0 0 1 700 400" fill="none" stroke="rgba(242,238,224,.06)" />
          <path d="M180 400 A220 220 0 0 1 620 400" fill="none" stroke="rgba(242,238,224,.05)" />
          <path className={styles.beam} d="M400 420 L250 120 L560 110 Z" fill="#e8c872" />
          <g fill="#f2eee0">
            {backgroundStars.map(([cx, cy, r, delay]) => (
              <circle key={`${cx}-${cy}`} className={styles.star} cx={cx} cy={cy} r={r} style={{ transitionDelay: `${delay}s` }} />
            ))}
          </g>
          <path className={styles.line} d="M268 262 L322 198 L392 176 L452 206 L506 162 L560 214 L524 270" fill="none" stroke="#e8c872" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" opacity=".85" />
          <g className={styles.seven} fill="#e8c872">
            {sevenStars.map(([cx, cy, r, delay]) => (
              <circle key={`${cx}-${cy}`} className={styles.star} cx={cx} cy={cy} r={r} style={{ transitionDelay: `${delay}s` }} />
            ))}
          </g>
          <g transform="translate(400 392)">
            <rect x="-6" y="-6" width="12" height="34" fill="#3a4466" />
            <ellipse cx="0" cy="-16" rx="26" ry="16" fill="#4a5578" stroke="#e8c872" strokeWidth="1" />
            <g fill="#e8c872"><circle cx="-12" cy="-18" r="2" /><circle cx="0" cy="-24" r="2" /><circle cx="12" cy="-18" r="2" /><circle cx="-6" cy="-10" r="1.6" /><circle cx="8" cy="-10" r="1.6" /></g>
          </g>
        </svg>

        <p className={styles.title}>{siteTitle}</p>

        {lit ? (
          <div key="after" className={styles.after}>
            <button ref={enterButton} type="button" className={styles.enter} onClick={close}>
              森へ入る
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </button>
            <p role="status" className={styles.whisper}>――七つの夜が、はじまる。</p>
          </div>
        ) : (
          <div key="before" className={styles.before}>
            <button ref={lightButton} type="button" className={styles.light} onClick={() => setLit(true)}>星を灯す</button>
            <p>押すとドームに星が投影され、森の入口が開きます</p>
          </div>
        )}
      </div>

      <svg aria-hidden="true" viewBox="0 0 1440 140" preserveAspectRatio="none" className={styles.forest}>
        <path d={treeline} fill="#1c3a30" />
      </svg>
    </dialog>
  );
}
